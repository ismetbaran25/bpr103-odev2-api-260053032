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

// Sipariş durumları ve her durumdan sonra gelen durum
export const DURUMLAR = ["hazirlaniyor", "hazir", "teslim-edildi"];
export const SONRAKI_DURUM = { hazirlaniyor: "hazir", hazir: "teslim-edildi" };

// Siparişi denetler; urunler: dosyadaki güncel ürün listesi
export function siparisDenetle(govde, urunler) {
  const hatalar = [];
  const { masaNo, kalemler } = govde;

  if (!Number.isInteger(masaNo) || masaNo < 1 || masaNo > 30) {
    hatalar.push("Masa numarası 1 ile 30 arasında bir tam sayı olmalı.");
  }
  if (!Array.isArray(kalemler) || kalemler.length === 0) {
    hatalar.push("Sipariş en az bir kalem içermeli.");
    return hatalar;                       // kalem yoksa kalem denetimine geçme
  }

  const gorulenUrunler = [];
  kalemler.forEach((kalem, sira) => {
    const onEk = `${sira + 1}. kalem: `;  // "2. kalem: ..." gibi

    if (typeof kalem !== "object" || kalem === null) {
      hatalar.push(onEk + "Kalem geçerli bir nesne olmalı.");
      return;                             // bu kalemin geri kalanını atla
    }

    const urun = urunler.find((u) => u.id === kalem.urunId);
    if (!urun) {
      hatalar.push(onEk + "Böyle bir ürün yok.");
    } else if (!urun.stokta) {
      hatalar.push(onEk + "Bu ürün şu an stokta yok.");
    }
    if (!Number.isInteger(kalem.adet) || kalem.adet < 1 || kalem.adet > 10) {
      hatalar.push(onEk + "Adet 1 ile 10 arasında bir tam sayı olmalı.");
    }
    if (gorulenUrunler.includes(kalem.urunId)) {
      hatalar.push(onEk + "Bu ürün başka bir kalemde zaten var.");
    }
    gorulenUrunler.push(kalem.urunId);
  });

  return hatalar;
}
