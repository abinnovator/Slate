use serde::Serialize;
use tauri::State;

use crate::{slack::models::Conversation, state::AppState};

#[derive(Serialize)]
pub struct ConversationItem {
    pub id: String,
    pub name: String,
    pub display_name: Option<String>,
    pub is_private: bool,
    pub is_im: bool,
    pub is_mpim: bool,
    pub unread_count: u32,
}

#[derive(Serialize)]
pub struct ConversationList {
    pub workspace_name: String,
    pub conversations: Vec<ConversationItem>,
}

#[tauri::command]
pub async fn list_conversations(state: State<'_, AppState>) -> Result<ConversationList, String> {
    let token = state
        .tokens
        .user_token()?
        .ok_or_else(|| "Sign in to load conversations".to_owned())?;
    let workspace_name = state.slack.auth_test(&token).await?.team;
    let mut conversations = Vec::new();
    let mut cursor = None;

    loop {
        let response = state
            .slack
            .users_conversations(
                &token,
                "public_channel,private_channel",
                200,
                cursor.as_deref(),
            )
            .await?;
        for conversation in response.channels {
            conversations.push(conversation_item(&state, &token, conversation).await?);
        }

        let next_cursor = response.response_metadata.next_cursor;
        if next_cursor.is_empty() {
            break;
        }
        cursor = Some(next_cursor);
    }

    let response = state
        .slack
        .users_conversations(&token, "im,mpim", 10, None)
        .await?;
    for conversation in response.channels {
        conversations.push(conversation_item(&state, &token, conversation).await?);
    }

    Ok(ConversationList {
        workspace_name,
        conversations,
    })
}

pub(crate) async fn conversation_item(
    state: &AppState,
    token: &str,
    conversation: Conversation,
) -> Result<ConversationItem, String> {
    let display_name = match conversation.user.as_deref() {
        Some(user_id) if conversation.is_im => Some(
            state
                .users
                .display_name(&state.slack, token, user_id)
                .await?,
        ),
        _ => None,
    };

    Ok(ConversationItem {
        id: conversation.id,
        name: conversation.name,
        display_name,
        is_private: conversation.is_private,
        is_im: conversation.is_im,
        is_mpim: conversation.is_mpim,
        unread_count: conversation.unread_count,
    })
}
