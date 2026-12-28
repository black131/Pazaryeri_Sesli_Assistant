# Sonra / plan dışı işler

## Sesli asistan (görev planında yok; görev koduyla plana eklenmeli)

Yapıldı (sunucu): oturum belirteciyle korunan iki uç nokta.

- `POST /v1/assistant/command` `{"text":"bekleyen sorular"}`
- `POST /v1/assistant/voice` gövde: ham ses, `Content-Type: audio/wav|webm|ogg|mpeg`, en fazla 5 MB. `STT_*` tanımlı değilse 503.

Yanıt: `{"intent":"pending_questions","speech":"...","requires_confirmation":false}`

Kalanlar:

- Masaüstünde mikrofon düğmesi, niyete göre ekran açma, `speech` metnini seslendirme (Tauri komutu üzerinden).
- `voice` açılmadan önce: ham sesten kişisel veri temizlenemez. Aydınlatma metni güncellenmeli ya da tanıma cihazda yapılmalı.
- STT model adı şu an `STT_MODEL` ortam değişkeninden okunuyor.
