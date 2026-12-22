import express from "express";      // Express'i projeye al
import { urunleriOku } from "./depo.js";
import { KATEGORILER } from "./denetim.js";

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

app.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});