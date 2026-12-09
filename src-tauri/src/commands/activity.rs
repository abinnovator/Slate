use serde::Serialize;
use tauri::State;

use crate::{
    commands::conversations::{ConversationItem, conversation_item},
    slack::models::{Conversation, SearchMessage},
    state::AppState,
};

use super::messages::{MessageItem, message_item};

#[derive(Serialize)]
pub struct ActivityItem {
    pub conversation: ConversationItem,
    pub message: MessageItem,
}

#[derive(Serialize)]
pub struct ActivityFeed {
    pub mentions: Vec<ActivityItem>,
    pub recent: Vec<ActivityItem>,
}

#[tauri::command]
pub async fn load_activity(state: State<'_, AppState>) -> Result<ActivityFeed, String> {
    let token = state
        .tokens
        .user_token()?
        .ok_or_else(|| "Sign in to load activity".to_owned())?;
    let user_id = state.slack.auth_test(&token).await?.user;
    let response = state.slack.search_recent_messages(&token).await?;
    let mut mentions = Vec::new();
    let mut recent = Vec::new();

    for search_message in response.messages.matches {
        let is_mention = is_ping_or_mention(&search_message.text, &user_id);
        let activity = activity_item(&state, &token, search_message).await?;
        if is_mention {
            mentions.push(activity);
        } else {
            recent.push(activity);
        }
    }

    Ok(ActivityFeed { mentions, recent })
}

async fn activity_item(
    state: &AppState,
    token: &str,
    search_message: SearchMessage,
) -> Result<ActivityItem, String> {
    let username = search_message.username.clone();
    let is_im = search_message.conversation_type == "im";
    let is_mpim = search_message.conversation_type == "group";
    let conversation = Conversation {
        id: search_message.channel.id,
        name: if is_mpim {
            "Group DM".to_owned()
        } else {
            search_message.channel.name.clone()
        },
        is_private: search_message.channel.is_private || is_mpim,
        is_im,
        is_mpim,
        is_member: true,
        unread_count: 0,
        user: is_im.then_some(search_message.channel.name),
    };
    let conversation = conversation_item(state, token, conversation).await?;
    let message = crate::slack::models::Message {
        ts: search_message.ts,
        user: search_message.user,
        text: search_message.text,
        thread_ts: search_message.thread_ts,
        reply_count: 0,
        subtype: None,
        edited: None,
    };
    let mut message = message_item(state, token, message).await?;
    if let Some(username) = username.filter(|name| !name.is_empty()) {
        message.user_name = username;
    }

    Ok(ActivityItem {
        conversation,
        message,
    })
}

fn is_ping_or_mention(text: &str, user_id: &str) -> bool {
    text.contains(&format!("<@{user_id}"))
        || text.contains("<!here>")
        || text.contains("<!channel>")
        || text.contains("<!everyone>")
}
