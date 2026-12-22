import express from "express";      // Express'i projeye al
import cors from "cors";
import { urunleriOku, urunleriYaz, siparisleriOku, siparisleriYaz } from "./depo.js";
import { KATEGORILER, urunDenetle, siparisDenetle, DURUMLAR, SONRAKI_DURUM } from "./denetim.js";

const app = express();              // sunucuyu oluştur
const PORT = process.env.PORT || 3000;  // Render kendi portunu verir, yoksa 3000

// Yalnızca GitHub Pages adresim ve geliştirme sunucusu API'yi kullanabilir
app.use(cors({ origin: ["https://ismetbaran25.github.io", "http://localhost:5173"] }));

app.use(express.json());            // gelen JSON gövdeleri okunabilsin

// GET / : tarayıcıda ana adrese girilince ne dönecek
app.get("/", (req, res) => {
  res.json({
    ad: "Steel Series API",
    yollar: [
      "GET /api/urunler",
      "GET /api/urunler/istatistik",
      "GET /api/urunler/:id",
      "POST /api/urunler",
      "PUT /api/urunler/:id",
      "DELETE /api/urunler/:id",
      "GET /api/siparisler",
      "GET /api/siparisler/:id",
      "POST /api/siparisler",
      "PUT /api/siparisler/:id",
      "DELETE /api/siparisler/:id",
    ],
  });
});

app.get("/api/urunler", async (req, res) => {
  const { kategori, ara, vejetaryen, stokta, enFazlaFiyat, sirala } = req.query;

  // 1) Önce gelen parametreleri denetle; geçersizse 400 dön
  if (kategori !== undefined && !KATEGORILER.includes(kategori)) {
    return res.status(400).json({ hata: "Geçersiz kategori." });
  }
  if (vejetaryen !== undefined && vejetaryen !== "true") {
    return res.status(400).json({ hata: "vejetaryen yalnızca true olabilir." });
  }
  if (stokta !== undefined && stokta !== "true") {
    return res.status(400).json({ hata: "stokta yalnızca true olabilir." });
  }
  if (enFazlaFiyat !== undefined &&
      (enFazlaFiyat.trim() === "" || Number.isNaN(Number(enFazlaFiyat)))) {
    return res.status(400).json({ hata: "enFazlaFiyat bir sayı olmalı." });
  }
  if (sirala !== undefined && sirala !== "fiyat-artan" && sirala !== "fiyat-azalan") {
    return res.status(400).json({ hata: "sirala fiyat-artan ya da fiyat-azalan olmalı." });
  }

  // 2) Veriyi oku ve gelen her parametreye göre süz
  const urunler = await urunleriOku();
  let sonuc = [...urunler];   // kopya: dosyadan okunan dizi değişmesin

  if (kategori) {
    sonuc = sonuc.filter((urun) => urun.kategori === kategori);
  }
  if (ara) {
    const aranan = ara.toLocaleLowerCase("tr");
    sonuc = sonuc.filter((urun) =>
      urun.ad.toLocaleLowerCase("tr").includes(aranan) ||
      urun.aciklama.toLocaleLowerCase("tr").includes(aranan)
    );
  }
  if (vejetaryen) {
    sonuc = sonuc.filter((urun) => urun.vejetaryen === true);
  }
  if (stokta) {
    sonuc = sonuc.filter((urun) => urun.stokta === true);
  }
  if (enFazlaFiyat !== undefined) {
    sonuc = sonuc.filter((urun) => urun.fiyat <= Number(enFazlaFiyat));
  }

  // 3) Sırala (kopya üzerinde)
  if (sirala === "fiyat-artan") {
    sonuc.sort((a, b) => a.fiyat - b.fiyat);
  } else if (sirala === "fiyat-azalan") {
    sonuc.sort((a, b) => b.fiyat - a.fiyat);
  }

  res.json(sonuc);
});


// İstatistik: /api/urunler/:id yolundan ÖNCE tanımlanmalı.
// Yoksa Express "istatistik" kelimesini bir id sanar.
app.get("/api/urunler/istatistik", async (req, res) => {
  const urunler = await urunleriOku();

  const kategoriler = {};
  for (const kategori of KATEGORILER) {
    kategoriler[kategori] = 0;          // önce her kategoriye 0 ver
  }

  let toplamFiyat = 0;
  let stoktaOlmayan = 0;
  for (const urun of urunler) {
    kategoriler[urun.kategori] += 1;    // ürünün kategorisini bir artır
    toplamFiyat += urun.fiyat;
    if (!urun.stokta) {
      stoktaOlmayan += 1;
    }
  }

  const ortalamaFiyat = urunler.length === 0 ? 0 : Math.round(toplamFiyat / urunler.length);

  res.json({ urunSayisi: urunler.length, ortalamaFiyat, stoktaOlmayan, kategoriler });
});

// Tek ürün
app.get("/api/urunler/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ hata: "Ürün numarası bir tam sayı olmalı." });
  }
  const urunler = await urunleriOku();
  const urun = urunler.find((u) => u.id === id);
  if (!urun) {
    return res.status(404).json({ hata: "Ürün bulunamadı." });
  }
  res.json(urun);
});

// Yeni ürün ekle
app.post("/api/urunler", async (req, res) => {
  const govde = req.body || {};               // gövdesiz istekte undefined olmasın
  const hatalar = urunDenetle(govde);
  if (hatalar.length > 0) {
    return res.status(400).json({ hata: "Ürün bilgileri geçersiz.", ayrintilar: hatalar });
  }

  const urunler = await urunleriOku();
  const enBuyukId = urunler.reduce((enBuyuk, u) => Math.max(enBuyuk, u.id), 0);

  // İstemciden gelen id dikkate alınmaz; alanları tek tek alıyoruz
  const yeniUrun = {
    id: enBuyukId + 1,
    ad: govde.ad.trim(),
    kategori: govde.kategori,
    fiyat: govde.fiyat,
    aciklama: govde.aciklama,
    vejetaryen: govde.vejetaryen,
    stokta: govde.stokta,
  };

  await urunleriYaz([...urunler, yeniUrun]);
  res.status(201).json(yeniUrun);
});

// Ürünü güncelle (bütün alanlar gönderilir)
app.put("/api/urunler/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ hata: "Ürün numarası bir tam sayı olmalı." });
  }

  const urunler = await urunleriOku();
  if (!urunler.some((u) => u.id === id)) {
    return res.status(404).json({ hata: "Ürün bulunamadı." });
  }

  const govde = req.body || {};
  const hatalar = urunDenetle(govde);
  if (hatalar.length > 0) {
    return res.status(400).json({ hata: "Ürün bilgileri geçersiz.", ayrintilar: hatalar });
  }

  const guncelUrun = {
    id,
    ad: govde.ad.trim(),
    kategori: govde.kategori,
    fiyat: govde.fiyat,
    aciklama: govde.aciklama,
    vejetaryen: govde.vejetaryen,
    stokta: govde.stokta,
  };

  await urunleriYaz(urunler.map((u) => (u.id === id ? guncelUrun : u)));
  res.json(guncelUrun);
});

// Ürünü sil
app.delete("/api/urunler/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ hata: "Ürün numarası bir tam sayı olmalı." });
  }

  const urunler = await urunleriOku();
  if (!urunler.some((u) => u.id === id)) {
    return res.status(404).json({ hata: "Ürün bulunamadı." });
  }

  await urunleriYaz(urunler.filter((u) => u.id !== id));
  res.status(204).end();                      // 204: gövdesiz cevap
});
// Sipariş listesi: en yeni en üstte, ?durum= ile süzülebilir
app.get("/api/siparisler", async (req, res) => {
  const { durum } = req.query;
  if (durum !== undefined && !DURUMLAR.includes(durum)) {
    return res.status(400).json({ hata: "Geçersiz durum." });
  }

  const siparisler = await siparisleriOku();
  let sonuc = [...siparisler];
  if (durum) {
    sonuc = sonuc.filter((s) => s.durum === durum);
  }
  sonuc.sort((a, b) => b.id - a.id);
  res.json(sonuc);
});

// Tek sipariş (müşterinin takip ekranı)
app.get("/api/siparisler/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ hata: "Sipariş numarası bir tam sayı olmalı." });
  }
  const siparisler = await siparisleriOku();
  const siparis = siparisler.find((s) => s.id === id);
  if (!siparis) {
    return res.status(404).json({ hata: "Sipariş bulunamadı." });
  }
  res.json(siparis);
});

// Yeni sipariş: fiyatlar ve toplam SUNUCUDA hesaplanır
app.post("/api/siparisler", async (req, res) => {
  const govde = req.body || {};
  const urunler = await urunleriOku();
  const hatalar = siparisDenetle(govde, urunler);
  if (hatalar.length > 0) {
    return res.status(400).json({ hata: "Sipariş geçersiz.", ayrintilar: hatalar });
  }

  // Ürünün o anki adı ve fiyatı siparişe kopyalanır
  const kalemler = govde.kalemler.map((kalem) => {
    const urun = urunler.find((u) => u.id === kalem.urunId);
    return {
      urunId: urun.id,
      ad: urun.ad,
      adet: kalem.adet,
      birimFiyat: urun.fiyat,
      araToplam: urun.fiyat * kalem.adet,
    };
  });
  const toplam = kalemler.reduce((t, k) => t + k.araToplam, 0);

  const siparisler = await siparisleriOku();
  const enBuyukId = siparisler.reduce((enBuyuk, s) => Math.max(enBuyuk, s.id), 0);

  const yeniSiparis = {
    id: enBuyukId + 1,
    masaNo: govde.masaNo,
    kalemler,
    toplam,
    durum: "hazirlaniyor",
    olusturmaTarihi: new Date().toISOString(),
  };

  await siparisleriYaz([...siparisler, yeniSiparis]);
  res.status(201).json(yeniSiparis);
});

// Durumu bir sonrakine geçir: hazirlaniyor → hazir → teslim-edildi
app.put("/api/siparisler/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ hata: "Sipariş numarası bir tam sayı olmalı." });
  }
  const siparisler = await siparisleriOku();
  const siparis = siparisler.find((s) => s.id === id);
  if (!siparis) {
    return res.status(404).json({ hata: "Sipariş bulunamadı." });
  }

  const govde = req.body || {};
  if (siparis.durum === "teslim-edildi") {
    return res.status(400).json({ hata: "Teslim edilmiş bir sipariş değiştirilemez." });
  }
  if (govde.durum !== SONRAKI_DURUM[siparis.durum]) {
    const mesaj = siparis.durum === "hazirlaniyor"
      ? "Hazırlanan bir sipariş önce hazır durumuna geçmeli."
      : "Hazır bir sipariş yalnızca teslim edildi durumuna geçebilir.";
    return res.status(400).json({ hata: mesaj });
  }

  const guncelSiparis = { ...siparis, durum: govde.durum };
  await siparisleriYaz(siparisler.map((s) => (s.id === id ? guncelSiparis : s)));
  res.json(guncelSiparis);
});

// İptal: yalnızca "hazirlaniyor" durumundaki sipariş silinebilir
app.delete("/api/siparisler/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ hata: "Sipariş numarası bir tam sayı olmalı." });
  }
  const siparisler = await siparisleriOku();
  const siparis = siparisler.find((s) => s.id === id);
  if (!siparis) {
    return res.status(404).json({ hata: "Sipariş bulunamadı." });
  }
  if (siparis.durum !== "hazirlaniyor") {
    return res.status(400).json({ hata: "Hazırlanmış bir sipariş iptal edilemez." });
  }

  await siparisleriYaz(siparisler.filter((s) => s.id !== id));
  res.status(204).end();
});
// Tanımlanmamış bütün adresler: 404 (bütün yolların EN ALTINDA olmalı)
app.use((req, res) => {
  res.status(404).json({ hata: "Böyle bir adres yok." });
});

// Hata yakalayıcı: beklenmeyen hatalar ve bozuk JSON gövdeler
app.use((hata, req, res, next) => {
  if (hata.type === "entity.parse.failed") {
    return res.status(400).json({ hata: "İstek gövdesi geçerli bir JSON değil." });
  }
  console.error(hata);
  res.status(500).json({ hata: "Sunucuda beklenmeyen bir hata oluştu." });
});

app.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});