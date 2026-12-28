use std::time::Duration;

use reqwest::{header::USER_AGENT, StatusCode};
use serde::Deserialize;

use crate::{MarketplaceAdapter, MarketplaceError, Question, QuestionPage};

pub const PROD_URL: &str = "https://apigw.trendyol.com";
pub const STAGE_URL: &str = "https://stageapigw.trendyol.com";
const MAX_WINDOW_MS: i64 = 14 * 24 * 60 * 60 * 1000;
const ATTEMPTS: u32 = 3;

pub struct Trendyol {
    base_url: String,
    seller_id: u64,
    api_key: String,
    api_secret: String,
    integrator: String,
    http: reqwest::Client,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawPage {
    content: Vec<RawQuestion>,
    total_pages: u32,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawQuestion {
    id: u64,
    text: String,
    creation_date: i64,
    #[serde(default)]
    product_name: String,
}

impl Trendyol {
    pub fn new(
        base_url: &str,
        seller_id: u64,
        api_key: String,
        api_secret: String,
        integrator: &str,
    ) -> Result<Self, MarketplaceError> {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(20))
            .build()
            .map_err(|_| MarketplaceError::Network)?;
        Ok(Self {
            base_url: base_url.trim_end_matches('/').to_string(),
            seller_id,
            api_key,
            api_secret,
            integrator: integrator.to_string(),
            http,
        })
    }

    async fn get(
        &self,
        url: &str,
        query: &[(&str, String)],
    ) -> Result<reqwest::Response, MarketplaceError> {
        let mut last = MarketplaceError::Network;
        for attempt in 0..ATTEMPTS {
            if attempt > 0 {
                tokio::time::sleep(Duration::from_millis(500 << attempt)).await;
            }
            let sent = self
                .http
                .get(url)
                .basic_auth(&self.api_key, Some(&self.api_secret))
                .header(
                    USER_AGENT,
                    format!("{} - {}", self.seller_id, self.integrator),
                )
                .query(query)
                .send()
                .await;
            let Ok(response) = sent else { continue };
            match response.status() {
                s if s.is_success() => return Ok(response),
                StatusCode::UNAUTHORIZED | StatusCode::FORBIDDEN => {
                    return Err(MarketplaceError::Auth)
                }
                StatusCode::TOO_MANY_REQUESTS => last = MarketplaceError::RateLimited,
                s if s.is_server_error() => last = MarketplaceError::Http(s.as_u16()),
                s => return Err(MarketplaceError::Http(s.as_u16())),
            }
        }
        Err(last)
    }
}

impl MarketplaceAdapter for Trendyol {
    async fn fetch_questions(
        &self,
        start_ms: i64,
        end_ms: i64,
        page: u32,
    ) -> Result<QuestionPage, MarketplaceError> {
        if end_ms < start_ms || end_ms - start_ms > MAX_WINDOW_MS {
            return Err(MarketplaceError::InvalidWindow);
        }
        let url = format!(
            "{}/integration/qna/sellers/{}/questions/filter",
            self.base_url, self.seller_id
        );
        let query = [
            ("startDate", start_ms.to_string()),
            ("endDate", end_ms.to_string()),
            ("status", "WAITING_FOR_ANSWER".to_string()),
            ("page", page.to_string()),
            ("size", "50".to_string()),
        ];
        let raw: RawPage = self
            .get(&url, &query)
            .await?
            .json()
            .await
            .map_err(|_| MarketplaceError::Network)?;
        Ok(QuestionPage {
            total_pages: raw.total_pages,
            questions: raw
                .content
                .into_iter()
                .map(|q| Question {
                    id: q.id.to_string(),
                    product_name: q.product_name,
                    text: q.text,
                    created_at_ms: q.creation_date,
                })
                .collect(),
        })
    }
}
