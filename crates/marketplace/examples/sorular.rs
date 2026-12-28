//! Kendi hesabınla dene (stage için TRENDYOL_STAGE=1). Yalnızca okur.
use std::{env, time::SystemTime};

use marketplace::{trendyol::*, MarketplaceAdapter};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let base = if env::var("TRENDYOL_STAGE").is_ok() {
        STAGE_URL
    } else {
        PROD_URL
    };
    let api = Trendyol::new(
        base,
        env::var("TRENDYOL_SELLER_ID")?.parse()?,
        env::var("TRENDYOL_API_KEY")?,
        env::var("TRENDYOL_API_SECRET")?,
        "SelfIntegration",
    )?;
    let now = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)?
        .as_millis() as i64;
    let page = api.fetch_questions(now - 13 * 86_400_000, now, 0).await?;
    println!("{} soru ({} sayfa)", page.questions.len(), page.total_pages);
    for q in page.questions {
        println!("- [{}] {}: {}", q.id, q.product_name, q.text);
    }
    Ok(())
}
