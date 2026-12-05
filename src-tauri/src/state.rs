use crate::{
    slack::{users::UserCache, web::SlackWeb},
    tokens::TokenStore,
};

pub struct AppState {
    pub tokens: TokenStore,
    pub slack: SlackWeb,
    pub users: UserCache,
}

impl AppState {
    pub fn new() -> Result<Self, String> {
        Ok(Self {
            tokens: TokenStore,
            slack: SlackWeb::new()?,
            users: UserCache::default(),
        })
    }
}
