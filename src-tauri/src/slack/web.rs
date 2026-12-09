use std::time::Duration;

use reqwest::{Client, StatusCode};
use serde::de::DeserializeOwned;
use serde_json::Value;

use super::models::{
    AuthTestResponse, ConversationsResponse, HistoryResponse, PostMessageResponse,
    SearchMessagesResponse, SocketConnectionResponse, UserInfoResponse,
};

const API_URL: &str = "https://slack.com/api";

#[derive(Clone)]
pub struct SlackWeb {
    client: Client,
}

impl SlackWeb {
    pub fn new() -> Result<Self, String> {
        let client = Client::builder()
            .user_agent(concat!("Slate/", env!("CARGO_PKG_VERSION")))
            .build()
            .map_err(|error| format!("Could not create Slack client: {error}"))?;

        Ok(Self { client })
    }

    pub async fn users_conversations(
        &self,
        token: &str,
        types: &str,
        limit: usize,
        cursor: Option<&str>,
    ) -> Result<ConversationsResponse, String> {
        let mut params = vec![("types", types.to_owned()), ("limit", limit.to_string())];
        add_param(&mut params, "cursor", cursor);
        self.call(token, "users.conversations", params).await
    }

    pub async fn search_recent_messages(
        &self,
        token: &str,
    ) -> Result<SearchMessagesResponse, String> {
        self.call(
            token,
            "search.messages",
            vec![
                ("query", "after:2000-01-01".to_owned()),
                ("count", "100".to_owned()),
                ("sort", "timestamp".to_owned()),
                ("sort_dir", "desc".to_owned()),
            ],
        )
        .await
    }

    pub async fn auth_test(&self, token: &str) -> Result<AuthTestResponse, String> {
        self.call(token, "auth.test", Vec::new()).await
    }

    pub async fn apps_connections_open(
        &self,
        token: &str,
    ) -> Result<SocketConnectionResponse, String> {
        self.call(token, "apps.connections.open", Vec::new()).await
    }

    pub async fn conversations_history(
        &self,
        token: &str,
        channel: &str,
        cursor: Option<&str>,
    ) -> Result<HistoryResponse, String> {
        let mut params = vec![("channel", channel.to_owned()), ("limit", "100".to_owned())];
        add_param(&mut params, "cursor", cursor);
        self.call(token, "conversations.history", params).await
    }

    pub async fn conversations_replies(
        &self,
        token: &str,
        channel: &str,
        thread_ts: &str,
        cursor: Option<&str>,
    ) -> Result<HistoryResponse, String> {
        let mut params = vec![
            ("channel", channel.to_owned()),
            ("ts", thread_ts.to_owned()),
            ("limit", "100".to_owned()),
        ];
        add_param(&mut params, "cursor", cursor);
        self.call(token, "conversations.replies", params).await
    }

    pub async fn users_info(&self, token: &str, user: &str) -> Result<UserInfoResponse, String> {
        self.call(token, "users.info", vec![("user", user.to_owned())])
            .await
    }

    pub async fn chat_post_message(
        &self,
        token: &str,
        channel: &str,
        text: &str,
        thread_ts: Option<&str>,
    ) -> Result<PostMessageResponse, String> {
        let mut params = vec![("channel", channel.to_owned()), ("text", text.to_owned())];
        add_param(&mut params, "thread_ts", thread_ts);
        self.call(token, "chat.postMessage", params).await
    }

    async fn call<T: DeserializeOwned>(
        &self,
        token: &str,
        method: &str,
        params: Vec<(&str, String)>,
    ) -> Result<T, String> {
        loop {
            let response = self
                .client
                .post(format!("{API_URL}/{method}"))
                .bearer_auth(token)
                .form(&params)
                .send()
                .await
                .map_err(|error| format!("Slack request failed: {error}"))?;

            if response.status() == StatusCode::TOO_MANY_REQUESTS {
                let retry_after = response
                    .headers()
                    .get(reqwest::header::RETRY_AFTER)
                    .and_then(|value| value.to_str().ok())
                    .and_then(|value| value.parse::<u64>().ok())
                    .unwrap_or(1);
                tokio::time::sleep(Duration::from_secs(retry_after)).await;
                continue;
            }

            let value: Value = response
                .error_for_status()
                .map_err(|error| format!("Slack request failed: {error}"))?
                .json()
                .await
                .map_err(|error| format!("Could not read Slack response: {error}"))?;

            if value.get("ok").and_then(Value::as_bool) != Some(true) {
                let error = value
                    .get("error")
                    .and_then(Value::as_str)
                    .unwrap_or("unknown_error");
                return Err(format!("Slack API {method} failed: {error}"));
            }

            return serde_json::from_value(value)
                .map_err(|error| format!("Could not decode Slack response: {error}"));
        }
    }
}

fn add_param(params: &mut Vec<(&'static str, String)>, key: &'static str, value: Option<&str>) {
    if let Some(value) = value.filter(|value| !value.is_empty()) {
        params.push((key, value.to_owned()));
    }
}
