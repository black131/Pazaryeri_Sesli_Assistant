use marketplace::{trendyol::Trendyol, MarketplaceAdapter, MarketplaceError};
use serde_json::json;
use wiremock::{matchers::*, Mock, MockServer, ResponseTemplate};

async fn client(response: ResponseTemplate) -> (MockServer, Trendyol) {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/integration/qna/sellers/42/questions/filter"))
        .and(query_param("status", "WAITING_FOR_ANSWER"))
        .respond_with(response)
        .mount(&server)
        .await;
    let api = Trendyol::new(&server.uri(), 42, "k".into(), "s".into(), "SelfIntegration").unwrap();
    (server, api)
}

#[tokio::test]
async fn reads_questions_and_maps_errors() {
    let body = json!({"totalPages": 1, "content": [
        {"id": 7, "text": "Beden uyar mı?", "creationDate": 1000, "customerId": 99, "productName": "Mont"}
    ]});
    let (_server, api) = client(ResponseTemplate::new(200).set_body_json(body)).await;
    let page = api.fetch_questions(0, 1000, 0).await.unwrap();
    assert_eq!(page.questions[0].id, "7");
    assert_eq!(page.questions[0].product_name, "Mont");

    let (_server, api) = client(ResponseTemplate::new(401)).await;
    assert!(matches!(
        api.fetch_questions(0, 1000, 0).await,
        Err(MarketplaceError::Auth)
    ));
    assert!(matches!(
        api.fetch_questions(0, i64::MAX, 0).await,
        Err(MarketplaceError::InvalidWindow)
    ));
}
