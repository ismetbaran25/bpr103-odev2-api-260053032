# BPR 103 Ödev 2 – Kafe Sipariş Sistemi

- Ders Kodu: BPR 103
- Ders Adı: Web Tasarımı ve Kodlama
- Dönem: 2026-2027 Güz
- Öğretim Elemanı: Öğr. Gör. Hüseyin Umut Yüksel
- Ödev No: 2
- Ödev Adı: Kafe Sipariş Sistemi
- Öğrenci Adı Soyadı: İsmet Baran Kargaoğlu
- Öğrenci No: 260053032
- Program: Bilgisayar Programcılığı
- GitHub Kullanıcı Adı: ismetbaran25
- GitHub Repo Linki: https://github.com/ismetbaran25/bpr103-odev2-api-260053032, https://github.com/ismetbaran25/bpr103-odev2-web-260053032
- Yayın Adresi (Ön Yüz): https://ismetbaran25.github.io/bpr103-odev2-web-260053032/
- API Adresi: https://bpr103-odev2-api-260053032.onrender.com

## Steel Series API

Steel Series kafesinin ürünlerini ve siparişlerini JSON dosyalarında (`urunler.json`, `siparisler.json`) saklayan bir REST API. Node.js ve Express ile yazıldı, Render'da yayında.

| Dosya | Görevi |
|---|---|
| `server.js` | Yollar, CORS, 404 ve hata yakalayıcı |
| `depo.js` | `readFile` / `writeFile` ile dosya okuma ve yazma |
| `denetim.js` | `KATEGORILER`, `urunDenetle`, `siparisDenetle` |
| `urunler.json` | 16 ürün (4 kategori, 2'si stokta yok) |
| `siparisler.json` | Siparişler (başlangıçta `[]`) |

## Kendi bilgisayarında çalıştırma

```
git clone https://github.com/ismetbaran25/bpr103-odev2-api-260053032.git
cd bpr103-odev2-api-260053032
npm install
npm run dev
```

Sunucu `http://localhost:3000` adresinde açılır (`PORT` ortam değişkeni varsa o port kullanılır).

## Yollar

Kategoriler: `kahve`, `soguk-icecek`, `atistirmalik`, `tatli` · Sipariş durumları: `hazirlaniyor` → `hazir` → `teslim-edildi`

| Yöntem | Yol | Sorgu parametreleri / gövde | Başarılı | Hatalı |
|---|---|---|---|---|
| GET | `/` | — | 200 | — |
| GET | `/api/urunler` | `kategori`, `ara`, `vejetaryen=true`, `stokta=true`, `enFazlaFiyat`, `sirala=fiyat-artan\|fiyat-azalan` | 200 | 400 |
| GET | `/api/urunler/istatistik` | — | 200 | — |
| GET | `/api/urunler/:id` | — | 200 | 400, 404 |
| POST | `/api/urunler` | `{ ad, kategori, fiyat, aciklama, vejetaryen, stokta }` | 201 | 400 |
| PUT | `/api/urunler/:id` | `{ ad, kategori, fiyat, aciklama, vejetaryen, stokta }` | 200 | 400, 404 |
| DELETE | `/api/urunler/:id` | — | 204 | 400, 404 |
| GET | `/api/siparisler` | `durum` | 200 | 400 |
| GET | `/api/siparisler/:id` | — | 200 | 400, 404 |
| POST | `/api/siparisler` | `{ masaNo, kalemler: [{ urunId, adet }] }` | 201 | 400 |
| PUT | `/api/siparisler/:id` | `{ durum }` (yalnızca bir sonraki durum) | 200 | 400, 404 |
| DELETE | `/api/siparisler/:id` | — (yalnızca `hazirlaniyor` iken) | 204 | 400, 404 |
| * | Tanımlanmamış adresler | — | — | 404 |

Bütün hatalar aynı biçimdedir: `{ "hata": "..." }`. POST ve PUT gövdesinin denetim hatalarında `ayrintilar` listesi de gelir: `{ "hata": "...", "ayrintilar": ["...", "..."] }`.

`enFazlaFiyat` ön yüzde kullanılmıyor; tarayıcının adres çubuğundan denenebilir:

- https://bpr103-odev2-api-260053032.onrender.com/api/urunler?enFazlaFiyat=100
- https://bpr103-odev2-api-260053032.onrender.com/api/urunler?enFazlaFiyat=100&sirala=fiyat-azalan
- https://bpr103-odev2-api-260053032.onrender.com/api/urunler?enFazlaFiyat=abc (400)

## Örnek istekler

Aşağıdaki kodlar API adresi tarayıcıda açıkken o sekmenin konsolunda (F12 → Console) çalıştırılabilir. Başka bir sitenin sekmesinden çalıştırılırsa CORS engeline takılır.

```js
const API = "https://bpr103-odev2-api-260053032.onrender.com";
async function dene(yol, yontem = "GET", govde) {
  const secenekler = { method: yontem };
  if (govde) {
    secenekler.headers = { "Content-Type": "application/json" };
    secenekler.body = JSON.stringify(govde);
  }
  const cevap = await fetch(API + yol, secenekler);
  console.log(cevap.status, cevap.status === 204 ? "(gövdesiz)" : await cevap.json());
}
```

### GET /
```js
await dene("/");
```

### GET /api/urunler
```js
await dene("/api/urunler?kategori=tatli&sirala=fiyat-azalan");
```

### GET /api/urunler/istatistik
```js
await dene("/api/urunler/istatistik");
```

### GET /api/urunler/:id
```js
await dene("/api/urunler/3");
```

### POST /api/urunler
```js
await dene("/api/urunler", "POST", {
  ad: "Sahlep", kategori: "kahve", fiyat: 75,
  aciklama: "Tarçınlı sıcak sahlep.", vejetaryen: true, stokta: true,
});
```

### PUT /api/urunler/:id
```js
await dene("/api/urunler/17", "PUT", {
  ad: "Sahlep", kategori: "kahve", fiyat: 80,
  aciklama: "Tarçınlı sıcak sahlep.", vejetaryen: true, stokta: false,
});
```

### DELETE /api/urunler/:id
```js
await dene("/api/urunler/17", "DELETE");
```

### POST /api/siparisler
```js
await dene("/api/siparisler", "POST", {
  masaNo: 12,
  kalemler: [{ urunId: 5, adet: 2 }, { urunId: 13, adet: 1 }],
});
```

### GET /api/siparisler
```js
await dene("/api/siparisler?durum=hazirlaniyor");
```

### GET /api/siparisler/:id
```js
await dene("/api/siparisler/1");
```

### PUT /api/siparisler/:id
```js
// hazirlaniyor → hazir → teslim-edildi (her istekte yalnızca bir sonraki durum)
await dene("/api/siparisler/1", "PUT", { durum: "teslim-edildi" });
```
![Durum değiştirme](ekran-goruntuleri/siparis-durum.jpeg)

### DELETE /api/siparisler/:id
```js
await dene("/api/siparisler/2", "DELETE");
```

### Hatalı istekler

Denetim hatası (400): tek harfli ad, metin olarak fiyat, olmayan kategori.
```js
await dene("/api/urunler", "POST", { ad: "A", kategori: "pizza", fiyat: "85", aciklama: "", vejetaryen: true, stokta: true });
```
![Denetim hatası](ekran-goruntuleri/hata-denetim.jpeg)

Bulunamayan kayıt (404):
```js
await dene("/api/urunler/999");
```
![Bulunamayan kayıt](ekran-goruntuleri/hata-bulunamadi.jpeg)

Geçersiz durum geçişi (400): teslim edilmiş siparişi geri almak.
```js
await dene("/api/siparisler/1", "PUT", { durum: "hazirlaniyor" });
```
![Geçersiz durum geçişi](ekran-goruntuleri/hata-durum.jpeg)

Tanımlanmamış adres (404):
```js
await dene("/api/olmayan-adres");
```
![Tanımlanmamış adres](ekran-goruntuleri/hata-adres.jpeg)

## Bilinen sınırlar

Render'ın ücretsiz planında sunucu 15 dakika istek almazsa uyur; ilk istek bir dakikaya kadar sürebilir. Veriler JSON dosyalarında durduğu için sunucu yeniden başladığında ya da yeniden yayınlandığında eklenen ürünler ve siparişler silinir, dosyalar depodaki ilk haline döner.

