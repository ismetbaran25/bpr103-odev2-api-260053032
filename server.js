import express from "express";      // Express'i projeye al

const app = express();              // sunucuyu oluştur
const PORT = process.env.PORT || 3000;  // Render kendi portunu verir, yoksa 3000

app.use(express.json());            // gelen JSON gövdeleri okunabilsin

// GET / : tarayıcıda ana adrese girilince ne dönecek
app.get("/", (req, res) => {
  res.json({ ad: "Steel Series API", yollar: ["GET /api/urunler"] });
});

app.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});