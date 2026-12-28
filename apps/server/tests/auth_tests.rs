use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use http_body_util::BodyExt;
use pazaryeri_server::build_app;
use serde_json::{json, Value};
use sqlx::postgres::PgPoolOptions;
use tower::ServiceExt;

/// Çalıştırmak için:
/// DATABASE_URL=postgres://postgres:postgres@localhost:5432/pazaryeri cargo test -- --ignored
#[tokio::test]
#[ignore = "Çalışan bir PostgreSQL veritabanı gerektirir (docker compose up -d db)"]
async fn register_login_and_invalid_login_flow() {
    let url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:postgres@localhost:5432/pazaryeri".into());
    let db = PgPoolOptions::new().connect(&url).await.unwrap();
    sqlx::migrate!("./migrations").run(&db).await.unwrap();

    let app = build_app(db, 24, 50);
    let email = format!("test-{}@example.com", uuid::Uuid::new_v4());

    // 1. Kayıt
    let res = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/v1/accounts")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({ "email": email, "password": "GucluSifre123!" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::CREATED);

    // 2. Aynı e-posta ile tekrar kayıt -> 409
    let dup = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/v1/accounts")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({ "email": email, "password": "GucluSifre123!" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(dup.status(), StatusCode::CONFLICT);

    // 3. Başarılı giriş -> 201 + token
    let login = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/v1/sessions")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({ "email": email, "password": "GucluSifre123!" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(login.status(), StatusCode::CREATED);
    let body_bytes = login.into_body().collect().await.unwrap().to_bytes();
    let body: Value = serde_json::from_slice(&body_bytes).unwrap();
    assert!(body["token"].as_str().unwrap().len() >= 32);

    // Sesli asistan: belirteçsiz 401, geçerli belirteçle 200, çıkıştan sonra 401
    let auth = format!("Bearer {}", body["token"].as_str().unwrap());
    for (method, uri, token, expected) in [
        (
            "POST",
            "/v1/assistant/command",
            None,
            StatusCode::UNAUTHORIZED,
        ),
        ("POST", "/v1/assistant/command", Some(&auth), StatusCode::OK),
        (
            "POST",
            "/v1/assistant/voice",
            Some(&auth),
            StatusCode::SERVICE_UNAVAILABLE,
        ),
        (
            "DELETE",
            "/v1/sessions",
            Some(&auth),
            StatusCode::NO_CONTENT,
        ),
        (
            "POST",
            "/v1/assistant/command",
            Some(&auth),
            StatusCode::UNAUTHORIZED,
        ),
    ] {
        let mut req = Request::builder()
            .method(method)
            .uri(uri)
            .header("content-type", "application/json");
        if let Some(t) = token {
            req = req.header("authorization", t);
        }
        let req = req
            .body(Body::from(
                json!({ "text": "bekleyen sorular" }).to_string(),
            ))
            .unwrap();
        let res = app.clone().oneshot(req).await.unwrap();
        assert_eq!(res.status(), expected, "{method} {uri}");
    }

    // 4. Hatalı şifre -> 401
    let bad = app
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/v1/sessions")
                .header("content-type", "application/json")
                .body(Body::from(
                    json!({ "email": email, "password": "YanlisSifre!" }).to_string(),
                ))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(bad.status(), StatusCode::UNAUTHORIZED);
}
