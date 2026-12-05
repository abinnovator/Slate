use serde::Serialize;
use tauri::{AppHandle, State};

use crate::state::AppState;

#[derive(Serialize)]
pub struct AuthSession {
    pub user_name: String,
}

#[derive(Serialize)]
pub struct AuthStatus {
    pub signed_in: bool,
}

#[tauri::command]
pub async fn sign_in(
    app: AppHandle,
    state: State<'_, AppState>,
    user_token: String,
    app_token: String,
) -> Result<AuthSession, String> {
    if !user_token.starts_with("xoxp-") {
        return Err("User token must start with xoxp-".to_owned());
    }
    if !app_token.starts_with("xapp-") {
        return Err("App token must start with xapp-".to_owned());
    }

    let account = state.slack.auth_test(&user_token).await?;
    state.tokens.save(&user_token, &app_token)?;
    state
        .socket
        .start(app, state.slack.clone(), state.users.clone(), app_token)?;

    Ok(AuthSession {
        user_name: account.user,
    })
}

#[tauri::command]
pub fn auth_status(state: State<'_, AppState>) -> Result<AuthStatus, String> {
    let user_token = state.tokens.user_token()?.is_some();
    let app_token = state.tokens.app_token()?.is_some();

    Ok(AuthStatus {
        signed_in: user_token && app_token,
    })
}

#[tauri::command]
pub fn sign_out(state: State<'_, AppState>) -> Result<(), String> {
    state.socket.stop()?;
    state.tokens.clear()
}
