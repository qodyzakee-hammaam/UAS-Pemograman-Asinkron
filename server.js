const express = require('express');
const path = require('path');
const s = require('./services/harga');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const KOMODITAS = ['beras', 'cabai', 'telur'];
// Meneruskan error dari fungsi async ke penangan error
const aman = (fn) => (req, res, next) => fn(req, res).catch(next);

app.get('/api/harga/:komoditas', aman(async (req, res) => {
  const { komoditas } = req.params;
  if (!KOMODITAS.includes(komoditas)) return res.status(404).json({ error: 'Komoditas tidak ditemukan' });
  const mulai = Date.now();
  const hasil = await s.bandingkan(komoditas, { pasarGagal: req.query.gagal });
  await s.simpanRiwayat({ komoditas, termurah: hasil.termurah });
  s.catatLog(`cek ${komoditas}`, (err) => { if (err) console.error('Log gagal:', err.message); });
  res.json({ ...hasil, durasiMs: Date.now() - mulai });
}));

app.post('/api/harga', aman(async (req, res) => {
  const { pasar, komoditas, harga } = req.body || {};
  if (!Number.isInteger(harga) || harga <= 0) return res.status(400).json({ error: 'Harga harus bilangan bulat positif' });
  try {
    await s.ubahHarga(pasar, komoditas, harga);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  res.json({ pesan: 'Harga diperbarui' });
}));

app.get('/api/riwayat', aman(async (req, res) => res.json(await s.riwayat())));
app.get('/api/event-loop', aman(async (req, res) => res.json(await s.demoEventLoop())));
app.get('/api/status', (req, res) => res.json({ status: 'server responsif' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: 'Terjadi kesalahan pada server' });
});

if (require.main === module) {
  app.listen(3000, () => console.log('Buka http://localhost:3000'));
}
module.exports = app;
