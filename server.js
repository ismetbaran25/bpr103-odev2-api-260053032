import express from "express";      // Express'i projeye al
import { urunleriOku, urunleriYaz } from "./depo.js";
import { KATEGORILER, urunDenetle } from "./denetim.js";

const app = express();              // sunucuyu oluştur
const PORT = process.env.PORT || 3000;  // Render kendi portunu verir, yoksa 3000

app.use(express.json());            // gelen JSON gövdeleri okunabilsin

// GET / : tarayıcıda ana adrese girilince ne dönecek
app.get("/", (req, res) => {
  res.json({ ad: "Steel Series API", yollar: ["GET /api/urunler"] });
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