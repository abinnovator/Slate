use keyring::{Entry, Error};

const SERVICE: &str = "dev.abinnovator.slate";

#[derive(Default)]
pub struct TokenStore;

impl TokenStore {
    pub fn save(&self, user_token: &str, app_token: &str) -> Result<(), String> {
        self.entry("app-token")?
            .set_password(app_token)
            .map_err(|error| format!("Could not save app token: {error}"))?;

        if let Err(error) = self
            .entry("user-token")
            .and_then(|entry| entry.set_password(user_token).map_err(keyring_error))
        {
            let _ = self
                .entry("app-token")
                .and_then(|entry| entry.delete_credential().map_err(keyring_error));
            return Err(format!("Could not save user token: {error}"));
        }

        Ok(())
    }

    pub fn user_token(&self) -> Result<Option<String>, String> {
        self.get("user-token")
    }

    pub fn app_token(&self) -> Result<Option<String>, String> {
        self.get("app-token")
    }

    pub fn clear(&self) -> Result<(), String> {
        self.delete("user-token")?;
        self.delete("app-token")
    }

    fn get(&self, account: &str) -> Result<Option<String>, String> {
        match self.entry(account)?.get_password() {
            Ok(token) => Ok(Some(token)),
            Err(Error::NoEntry) => Ok(None),
            Err(error) => Err(format!("Could not read token from keychain: {error}")),
        }
    }

    fn delete(&self, account: &str) -> Result<(), String> {
        match self.entry(account)?.delete_credential() {
            Ok(()) | Err(Error::NoEntry) => Ok(()),
            Err(error) => Err(format!("Could not remove token from keychain: {error}")),
        }
    }

    fn entry(&self, account: &str) -> Result<Entry, String> {
        Entry::new(SERVICE, account).map_err(|error| format!("Could not access keychain: {error}"))
    }
}

fn keyring_error(error: Error) -> String {
    error.to_string()
}
