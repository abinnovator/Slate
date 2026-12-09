mod commands;
pub mod slack;
mod state;
mod tokens;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let state = state::AppState::new().expect("could not initialize Slate");
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(state)
        .setup(|app| {
            let state = app.state::<state::AppState>();
            if let Some(token) = state.tokens.app_token().map_err(std::io::Error::other)? {
                state
                    .socket
                    .start(
                        app.handle().clone(),
                        state.slack.clone(),
                        state.users.clone(),
                        token,
                    )
                    .map_err(std::io::Error::other)?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::activity::load_activity,
            commands::auth::auth_status,
            commands::auth::sign_in,
            commands::auth::sign_out,
            commands::conversations::list_conversations,
            commands::messages::load_history,
            commands::messages::load_replies,
            commands::messages::send_message
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
