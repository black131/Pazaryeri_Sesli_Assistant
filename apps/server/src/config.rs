use std::env;

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub database_url: String,
    pub bind_addr: String,
    pub session_ttl_hours: i64,
    pub auth_rate_limit_per_min: usize,
    pub db_max_connections: u32,
    pub trust_proxy: bool,
    pub stt: Option<SttConfig>,
}

/// OpenAI uyumlu ses tanıma servisi. Debug türetilmez: anahtar loga sızmasın.
#[derive(Clone)]
pub struct SttConfig {
    pub url: String,
    pub api_key: String,
    pub model: String,
}

impl std::fmt::Debug for SttConfig {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("SttConfig(<gizli>)")
    }
}

impl AppConfig {
    pub fn from_env() -> Result<Self, String> {
        let database_url = env::var("DATABASE_URL")
            .map_err(|_| "DATABASE_URL ortam değişkeni tanımlı değil".to_string())?;
        if database_url.trim().is_empty() {
            return Err("DATABASE_URL boş olamaz".to_string());
        }
        let bind_addr = env::var("SERVER_BIND_ADDR").unwrap_or_else(|_| "0.0.0.0:8080".to_string());
        let session_ttl_hours =
            parse_i64_env("SESSION_TTL_HOURS", 24 * 30, 1, 24 * 365)?;
        let auth_rate_limit_per_min =
            parse_usize_env("AUTH_RATE_LIMIT_PER_MIN", 10, 1, 10_000)?;
        let db_max_connections =
            parse_u32_env("DB_MAX_CONNECTIONS", 10, 1, 100)?;

        let trust_proxy = parse_bool_env("TRUST_PROXY", false)?;
        // Üçü birden tanımlı değilse sesli uç nokta kapalıdır.
        let var = |k: &str| env::var(k).ok().filter(|v| !v.is_empty());
        let stt_url = var("STT_URL");
        let stt_api_key = var("STT_API_KEY");
        let stt_model = var("STT_MODEL");
        let stt = match (stt_url, stt_api_key, stt_model) {
            (None, None, None) => None,
            (Some(url), Some(api_key), Some(model)) => Some(SttConfig { url, api_key, model }),
            _ => {
                return Err(
                    "STT_URL, STT_API_KEY ve STT_MODEL birlikte tanımlanmalı".to_string(),
                )
            }
        };

        Ok(Self {
            trust_proxy,
            stt,
            database_url,
            bind_addr,
            session_ttl_hours,
            auth_rate_limit_per_min,
            db_max_connections,
        })
    }
}

fn parse_bool_env(name: &str, default: bool) -> Result<bool, String> {
    match env::var(name) {
        Ok(value) => match value.trim().to_ascii_lowercase().as_str() {
            "true" | "1" | "yes" => Ok(true),
            "false" | "0" | "no" => Ok(false),
            _ => Err(format!("{name} true/false olmalı")),
        },
        Err(_) => Ok(default),
    }
}

fn parse_i64_env(name: &str, default: i64, min: i64, max: i64) -> Result<i64, String> {
    match env::var(name) {
        Ok(value) => {
            let parsed = value
                .parse::<i64>()
                .map_err(|_| format!("{name} geçerli bir tam sayı olmalı"))?;
            if !(min..=max).contains(&parsed) {
                return Err(format!("{name} {min}-{max} arasında olmalı"));
            }
            Ok(parsed)
        }
        Err(_) => Ok(default),
    }
}

fn parse_usize_env(name: &str, default: usize, min: usize, max: usize) -> Result<usize, String> {
    match env::var(name) {
        Ok(value) => {
            let parsed = value
                .parse::<usize>()
                .map_err(|_| format!("{name} geçerli bir tam sayı olmalı"))?;
            if !(min..=max).contains(&parsed) {
                return Err(format!("{name} {min}-{max} arasında olmalı"));
            }
            Ok(parsed)
        }
        Err(_) => Ok(default),
    }
}

fn parse_u32_env(name: &str, default: u32, min: u32, max: u32) -> Result<u32, String> {
    match env::var(name) {
        Ok(value) => {
            let parsed = value
                .parse::<u32>()
                .map_err(|_| format!("{name} geçerli bir tam sayı olmalı"))?;
            if !(min..=max).contains(&parsed) {
                return Err(format!("{name} {min}-{max} arasında olmalı"));
            }
            Ok(parsed)
        }
        Err(_) => Ok(default),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uses_safe_defaults_for_missing_numeric_values() {
        assert_eq!(
            parse_u32_env("__PAZARYERI_TEST_DB_POOL__", 10, 1, 100),
            Ok(10)
        );
    }
}
