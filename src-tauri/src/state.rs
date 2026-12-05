use crate::{
    slack::{socket::SocketController, users::UserCache, web::SlackWeb},
    tokens::TokenStore,
};
use std::sync::Arc;

pub struct AppState {
    pub tokens: TokenStore,
    pub slack: SlackWeb,
    pub users: Arc<UserCache>,
    pub socket: SocketController,
}

impl AppState {
    pub fn new() -> Result<Self, String> {
        Ok(Self {
            tokens: TokenStore,
            slack: SlackWeb::new()?,
            users: Arc::new(UserCache::default()),
            socket: SocketController::default(),
        })
    }
}
