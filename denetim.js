export const KATEGORILER = ["kahve", "soguk-icecek", "atistirmalik", "tatli"];

// Ürün gövdesini denetler; bulunan BÜTÜN hataların listesini döndürür
export function urunDenetle(govde) {
  const hatalar = [];
  const { ad, kategori, fiyat, aciklama, vejetaryen, stokta } = govde;

  if (typeof ad !== "string" || ad.trim().length < 2 || ad.trim().length > 40) {
    hatalar.push("Ad 2 ile 40 karakter arasında olmalı.");
  }
  if (!KATEGORILER.includes(kategori)) {
    hatalar.push("Kategori şunlardan biri olmalı: " + KATEGORILER.join(", ") + ".");
  }
  if (!Number.isInteger(fiyat) || fiyat < 1 || fiyat > 2000) {
    hatalar.push("Fiyat 1 ile 2000 arasında bir tam sayı olmalı.");
  }
  if (typeof aciklama !== "string" || aciklama.length > 200) {
    hatalar.push("Açıklama en fazla 200 karakterlik bir metin olmalı.");
  }
  if (typeof vejetaryen !== "boolean") {
    hatalar.push("Vejetaryen bilgisi true ya da false olmalı.");
  }
  if (typeof stokta !== "boolean") {
    hatalar.push("Stok bilgisi true ya da false olmalı.");
  }

  return hatalar;
}