use std::{
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

use futures_util::{SinkExt, StreamExt};
use serde::Serialize;
use serde_json::Value;
use tauri::{
    AppHandle, Emitter,
    async_runtime::{self, JoinHandle},
};
use tokio::sync::mpsc;
use tokio_tungstenite::{connect_async, tungstenite::Message as WsMessage};

use super::{
    models::Message,
    users::{UserCache, mentioned_user_ids},
    web::SlackWeb,
};

#[derive(Default)]
pub struct SocketController {
    task: Mutex<Option<JoinHandle<()>>>,
}

impl SocketController {
    pub fn start(
        &self,
        app: AppHandle,
        slack: SlackWeb,
        users: Arc<UserCache>,
        token: String,
    ) -> Result<(), String> {
        let mut task = self
            .task
            .lock()
            .map_err(|_| "Socket controller is unavailable".to_owned())?;
        if let Some(previous) = task.take() {
            previous.abort();
        }
        *task = Some(async_runtime::spawn(run_socket(app, slack, users, token)));
        Ok(())
    }

    pub fn stop(&self) -> Result<(), String> {
        let mut task = self
            .task
            .lock()
            .map_err(|_| "Socket controller is unavailable".to_owned())?;
        if let Some(task) = task.take() {
            task.abort();
        }
        Ok(())
    }
}

#[derive(Clone, Serialize)]
struct SocketStatus {
    connected: bool,
    error: Option<String>,
}

#[derive(Clone, Serialize)]
pub struct LiveMessage {
    pub ts: String,
    pub user_id: Option<String>,
    pub user_name: String,
    pub text: String,
    pub thread_ts: Option<String>,
    pub reply_count: u32,
    pub mentions: std::collections::HashMap<String, String>,
}

#[derive(Clone, Serialize)]
pub struct MessageEvent {
    pub channel: String,
    pub action: String,
    pub ts: String,
    pub thread_ts: Option<String>,
    pub message: Option<LiveMessage>,
}

async fn run_socket(app: AppHandle, slack: SlackWeb, users: Arc<UserCache>, token: String) {
    let mut backoff = Duration::from_secs(1);

    loop {
        let started = Instant::now();
        match slack.apps_connections_open(&token).await {
            Ok(connection) => match connect_async(&connection.url).await {
                Ok((socket, _)) => {
                    emit_status(&app, true, None);
                    if let Err(error) = read_socket(
                        socket,
                        app.clone(),
                        slack.clone(),
                        users.clone(),
                        token.clone(),
                    )
                    .await
                    {
                        emit_status(&app, false, Some(error));
                    }
                }
                Err(error) => emit_status(&app, false, Some(error.to_string())),
            },
            Err(error) => emit_status(&app, false, Some(error)),
        }

        let delay = backoff;
        if started.elapsed() > Duration::from_secs(30) {
            backoff = Duration::from_secs(1);
        } else {
            backoff = (backoff * 2).min(Duration::from_secs(30));
        }
        emit_status(&app, false, None);
        tokio::time::sleep(delay).await;
    }
}

async fn read_socket(
    mut socket: tokio_tungstenite::WebSocketStream<
        tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>,
    >,
    app: AppHandle,
    slack: SlackWeb,
    users: Arc<UserCache>,
    token: String,
) -> Result<(), String> {
    let (sender, mut receiver) = mpsc::unbounded_channel::<Value>();
    let worker_app = app.clone();
    tokio::spawn(async move {
        while let Some(event) = receiver.recv().await {
            if let Err(error) =
                emit_message_event(&worker_app, &slack, &users, &token, &event).await
            {
                emit_status(&worker_app, true, Some(error));
            }
        }
    });

    while let Some(frame) = socket.next().await {
        let frame = frame.map_err(|error| format!("Socket closed: {error}"))?;
        let Some(text) = frame_text(frame) else {
            continue;
        };
        let envelope: Value = match serde_json::from_str(&text) {
            Ok(envelope) => envelope,
            Err(_) => continue,
        };

        if let Some(envelope_id) = envelope.get("envelope_id").and_then(Value::as_str) {
            let ack = serde_json::json!({ "envelope_id": envelope_id }).to_string();
            socket
                .send(WsMessage::Text(ack.into()))
                .await
                .map_err(|error| format!("Could not acknowledge Slack event: {error}"))?;
        }

        if envelope.get("type").and_then(Value::as_str) == Some("disconnect") {
            break;
        }
        if let Some(event) = envelope.pointer("/payload/event") {
            sender
                .send(event.clone())
                .map_err(|_| "Could not queue Slack event".to_owned())?;
        }
    }
    Ok(())
}

fn frame_text(frame: WsMessage) -> Option<String> {
    match frame {
        WsMessage::Text(text) => Some(text.to_string()),
        WsMessage::Binary(bytes) => String::from_utf8(bytes.to_vec()).ok(),
        WsMessage::Ping(_) | WsMessage::Pong(_) | WsMessage::Close(_) | WsMessage::Frame(_) => None,
    }
}

async fn emit_message_event(
    app: &AppHandle,
    slack: &SlackWeb,
    users: &UserCache,
    token: &str,
    event: &Value,
) -> Result<(), String> {
    let event_type = event.get("type").and_then(Value::as_str);
    if !matches!(
        event_type,
        Some("message" | "message_changed" | "message_deleted")
    ) {
        return Ok(());
    }

    let subtype = event.get("subtype").and_then(Value::as_str);
    let channel = event
        .get("channel")
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_owned();

    if channel.is_empty() {
        return Ok(());
    }

    let event_kind = subtype.or(event_type);
    let message_thread_ts = event
        .get("message")
        .and_then(|message| message.get("thread_ts"))
        .and_then(Value::as_str);
    let previous_thread_ts = event
        .get("previous_message")
        .and_then(|message| message.get("thread_ts"))
        .and_then(Value::as_str);
    let thread_ts = event
        .get("thread_ts")
        .and_then(Value::as_str)
        .or(message_thread_ts)
        .or(previous_thread_ts)
        .map(str::to_owned);
    let (action, message_value, ts) = match event_kind {
        Some("message_changed") => {
            let message = event.get("message").cloned().unwrap_or(Value::Null);
            let ts = message
                .get("ts")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_owned();
            ("changed", Some(message), ts)
        }
        Some("message_deleted") => (
            "deleted",
            None,
            event
                .get("deleted_ts")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_owned(),
        ),
        _ => {
            if event.get("text").and_then(Value::as_str).is_none() {
                return Ok(());
            }
            let ts = event
                .get("ts")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_owned();
            ("new", Some(event.clone()), ts)
        }
    };

    if ts.is_empty() {
        return Ok(());
    }

    let message = match message_value {
        Some(value) => Some(live_message(slack, users, token, value).await?),
        None => None,
    };
    app.emit(
        "slack-message",
        MessageEvent {
            channel,
            action: action.to_owned(),
            ts,
            thread_ts,
            message,
        },
    )
    .map_err(|error| format!("Could not forward Slack event: {error}"))
}

async fn live_message(
    slack: &SlackWeb,
    users: &UserCache,
    token: &str,
    value: Value,
) -> Result<LiveMessage, String> {
    let message: Message = serde_json::from_value(value)
        .map_err(|error| format!("Could not decode live Slack message: {error}"))?;
    let user_name = match message.user.as_deref() {
        Some(user_id) => users.display_name(slack, token, user_id).await?,
        None => "Slack".to_owned(),
    };
    let mut mentions = std::collections::HashMap::new();
    for user_id in mentioned_user_ids(&message.text) {
        let name = users.display_name(slack, token, &user_id).await?;
        mentions.insert(user_id, name);
    }

    Ok(LiveMessage {
        ts: message.ts,
        user_id: message.user,
        user_name,
        text: message.text,
        thread_ts: message.thread_ts,
        reply_count: message.reply_count,
        mentions,
    })
}

fn emit_status(app: &AppHandle, connected: bool, error: Option<String>) {
    if let Err(error) = app.emit("slack-connection-status", SocketStatus { connected, error }) {
        eprintln!("Could not report Slack connection status: {error}");
    }
}
