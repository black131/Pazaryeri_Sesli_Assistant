// ÖRNEK VERİ: gerçek çekirdek komutları gelince bu dosya silinecek.
export const sampleQuestions = [
  { id: "s1", product: "Su Geçirmez Outdoor Mont", question: "1,78 boy 80 kilo için hangi beden uygun?",
    hoursLeft: 3, draft: "", facts: [] as string[] },
  { id: "s2", product: "Paslanmaz Çelik Termos 750 ml", question: "Sıcak içeceği kaç saat sıcak tutar?",
    hoursLeft: 9, draft: "Merhaba, termosumuz sıcak içecekleri yaklaşık 12 saat sıcak tutar.",
    facts: ["Sıcak tutma süresi: 12 saat"] },
  { id: "s3", product: "Pamuklu Nevresim Takımı", question: "Kumaşı yüzde yüz pamuk mu?",
    hoursLeft: 20, draft: "Merhaba, ürünümüzün kumaşı %100 pamuktur.", facts: ["Malzeme: %100 pamuk"] },
];

// Tutarlar hazır gelir: arayüz kâr hesaplamaz.
export const sampleProducts = [
  { id: "u1", name: "Bluetooth Kulaklık", price: "249.90", cost: "190.00", commission: "44.98", cargo: "33.32", profit: "-18.40" },
  { id: "u2", name: "Su Geçirmez Outdoor Mont", price: "1299.90", cost: "720.00", commission: "233.98", cargo: "45.00", profit: "300.92" },
  { id: "u3", name: "Paslanmaz Çelik Termos 750 ml", price: "449.90", cost: "210.00", commission: "80.98", cargo: "45.00", profit: "113.92" },
  { id: "u4", name: "Pamuklu Nevresim Takımı", price: "799.90", cost: null, commission: "143.98", cargo: "62.00", profit: null },
];

export const sampleLosses = sampleProducts
  .filter((p) => p.profit?.startsWith("-"))
  .map((p) => ({ product: p.name, unitProfit: p.profit as string }));

export const sampleDrafts = [
  { id: "t1", title: "Fiyat değişikliği: Bluetooth Kulaklık", before: "249,90 TL", after: "279,90 TL",
    reason: "Ürün her satışta zarar ediyor." },
  { id: "t2", title: "Açıklama güncellemesi: Paslanmaz Çelik Termos", before: "Çelik termos.",
    after: "750 ml paslanmaz çelik termos. Sıcak içecekleri yaklaşık 12 saat sıcak tutar.",
    reason: "Açıklama çok kısa." },
];
