use std::collections::{HashMap, HashSet};

use serde::Serialize;
use tauri::State;

use crate::{slack::models::Message, state::AppState};

#[derive(Serialize)]
pub struct MessageItem {
    pub ts: String,
    pub user_id: Option<String>,
    pub user_name: String,
    pub text: String,
    pub thread_ts: Option<String>,
    pub reply_count: u32,
    pub mentions: HashMap<String, String>,
}

#[derive(Serialize)]
pub struct MessagePage {
    pub messages: Vec<MessageItem>,
    pub next_cursor: String,
    pub has_more: bool,
}

#[tauri::command]
pub async fn load_history(
    state: State<'_, AppState>,
    channel: String,
    cursor: Option<String>,
) -> Result<MessagePage, String> {
    let token = state
        .tokens
        .user_token()?
        .ok_or_else(|| "Sign in to load messages".to_owned())?;
    let response = state
        .slack
        .conversations_history(&token, &channel, cursor.as_deref())
        .await?;
    let mut messages = Vec::with_capacity(response.messages.len());

    for message in response.messages {
        messages.push(message_item(&state, &token, message).await?);
    }

    Ok(MessagePage {
        messages,
        next_cursor: response.response_metadata.next_cursor,
        has_more: response.has_more,
    })
}

async fn message_item(
    state: &AppState,
    token: &str,
    message: Message,
) -> Result<MessageItem, String> {
    let user_name = match message.user.as_deref() {
        Some(user_id) => state.users.display_name(&state.slack, token, user_id).await?,
        None => "Slack".to_owned(),
    };
    let mut mentions = HashMap::new();
    for user_id in mentioned_user_ids(&message.text) {
        let name = state.users.display_name(&state.slack, token, &user_id).await?;
        mentions.insert(user_id, name);
    }

    Ok(MessageItem {
        ts: message.ts,
        user_id: message.user,
        user_name,
        text: message.text,
        thread_ts: message.thread_ts,
        reply_count: message.reply_count,
        mentions,
    })
}

fn mentioned_user_ids(text: &str) -> HashSet<String> {
    let mut users = HashSet::new();
    let mut rest = text;

    while let Some(start) = rest.find("<@") {
        rest = &rest[start + 2..];
        let Some(end) = rest.find('>') else {
            break;
        };
        let user_id = rest[..end].split('|').next().unwrap_or_default();
        if !user_id.is_empty() {
            users.insert(user_id.to_owned());
        }
        rest = &rest[end + 1..];
    }

    users
}
