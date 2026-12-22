import { readFile, writeFile } from "node:fs/promises";

// Dosyayı metin olarak oku, JSON.parse ile diziye çevir
export async function urunleriOku() {
  const metin = await readFile("urunler.json", "utf8");
  return JSON.parse(metin);
}

// Diziyi okunur JSON metnine çevirip dosyaya yaz
export async function urunleriYaz(urunler) {
  await writeFile("urunler.json", JSON.stringify(urunler, null, 2));
}

export async function siparisleriOku() {
  const metin = await readFile("siparisler.json", "utf8");
  return JSON.parse(metin);
}

export async function siparisleriYaz(siparisler) {
  await writeFile("siparisler.json", JSON.stringify(siparisler, null, 2));
}