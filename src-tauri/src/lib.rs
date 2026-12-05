pub mod slack;
mod commands;
mod state;
mod tokens;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let state = state::AppState::new().expect("could not initialize Slate");
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(state)
        .invoke_handler(tauri::generate_handler![
            commands::auth::auth_status,
            commands::auth::sign_in,
            commands::auth::sign_out,
            commands::conversations::list_conversations,
            commands::messages::load_history
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
