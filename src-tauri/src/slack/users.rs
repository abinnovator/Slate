use std::{collections::HashMap, sync::Mutex};

use super::web::SlackWeb;

#[derive(Default)]
pub struct UserCache {
    names: Mutex<HashMap<String, String>>,
}

impl UserCache {
    pub async fn display_name(
        &self,
        web: &SlackWeb,
        token: &str,
        user_id: &str,
    ) -> Result<String, String> {
        if let Some(name) = self
            .names
            .lock()
            .map_err(|_| "User cache is unavailable".to_owned())?
            .get(user_id)
            .cloned()
        {
            return Ok(name);
        }

        let user = web.users_info(token, user_id).await?.user;
        let name = user
            .profile
            .as_ref()
            .map(|profile| profile.display_name.trim())
            .filter(|name| !name.is_empty())
            .or_else(|| user.real_name.as_deref().filter(|name| !name.is_empty()))
            .unwrap_or(&user.name)
            .to_owned();

        self.names
            .lock()
            .map_err(|_| "User cache is unavailable".to_owned())?
            .insert(user_id.to_owned(), name.clone());

        Ok(name)
    }
}

pub fn mentioned_user_ids(text: &str) -> impl Iterator<Item = String> + '_ {
    let mut users = std::collections::HashSet::new();
    let mut rest = text;

    while let Some(start) = rest.find("<@") {
        rest = &rest[start + 2..];
        let Some(end) = rest.find('>') else {
            break;
        };
        let user_id = rest[..end].split('|').next().unwrap_or_default();
        if !user_id.is_empty() {
            users.insert(user_id.to_owned());
        }
        rest = &rest[end + 1..];
    }

    users.into_iter()
}
