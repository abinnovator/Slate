use crate::{slack::web::SlackWeb, tokens::TokenStore};

pub struct AppState {
    pub tokens: TokenStore,
    pub slack: SlackWeb,
}

impl AppState {
    pub fn new() -> Result<Self, String> {
        Ok(Self {
            tokens: TokenStore,
            slack: SlackWeb::new()?,
        })
    }
}
