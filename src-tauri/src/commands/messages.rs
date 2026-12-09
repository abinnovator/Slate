use std::collections::HashMap;

use serde::Serialize;
use tauri::State;

use crate::{
    slack::{models::Message, users::mentioned_user_ids},
    state::AppState,
};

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

#[tauri::command]
pub async fn load_replies(
    state: State<'_, AppState>,
    channel: String,
    thread_ts: String,
) -> Result<MessagePage, String> {
    let token = state
        .tokens
        .user_token()?
        .ok_or_else(|| "Sign in to load thread replies".to_owned())?;
    let response = state
        .slack
        .conversations_replies(&token, &channel, &thread_ts, None)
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

#[tauri::command]
pub async fn send_message(
    state: State<'_, AppState>,
    channel: String,
    text: String,
    thread_ts: Option<String>,
) -> Result<MessageItem, String> {
    if text.trim().is_empty() {
        return Err("Message cannot be empty".to_owned());
    }

    let token = state
        .tokens
        .user_token()?
        .ok_or_else(|| "Sign in to send messages".to_owned())?;
    let response = state
        .slack
        .chat_post_message(&token, &channel, &text, thread_ts.as_deref())
        .await?;
    message_item(&state, &token, response.message).await
}

pub(crate) async fn message_item(
    state: &AppState,
    token: &str,
    message: Message,
) -> Result<MessageItem, String> {
    let user_name = match message.user.as_deref() {
        Some(user_id) => {
            state
                .users
                .display_name(&state.slack, token, user_id)
                .await?
        }
        None => "Slack".to_owned(),
    };
    let mut mentions = HashMap::new();
    for user_id in mentioned_user_ids(&message.text) {
        let name = state
            .users
            .display_name(&state.slack, token, &user_id)
            .await?;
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
