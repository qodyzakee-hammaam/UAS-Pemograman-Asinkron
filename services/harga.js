const fs = require('fs');
const path = require('path');

const FILE_HARGA = path.join(__dirname, '../data/harga.json');
const FILE_RIWAYAT = path.join(__dirname, '../data/riwayat.json');
const FILE_LOG = path.join(__dirname, '../data/aktivitas.log');

// ASYNCHRONOUS I/O + ASYNC/AWAIT: membaca dan menulis file tanpa memblokir server
const baca = async (file) => JSON.parse(await fs.promises.readFile(file, 'utf8'));
const tulis = (file, data) => fs.promises.writeFile(file, JSON.stringify(data, null, 2));

// Antrean tulis berbasis PROMISE agar dua penulisan tidak saling menimpa
let antrean = Promise.resolve();
function berurutanTulis(tugas) {
  const hasil = antrean.then(tugas);
  antrean = hasil.catch(() => {});
  return hasil;
}

// CALLBACK: dipanggil setelah log selesai ditulis (gaya error-first)
function catatLog(pesan, callback) {
  fs.appendFile(FILE_LOG, `${new Date().toISOString()} ${pesan}\n`, callback);
}

// PROMISE: simulasi API sebuah pasar dengan jeda jaringan
function apiPasar(pasar, komoditas, { jeda = 1000, gagal = false } = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(async () => {
      try {
        if (gagal) throw new Error(`${pasar} tidak merespons`);
        const harga = (await baca(FILE_HARGA))[pasar][komoditas];
        resolve({ pasar, harga });
      } catch (err) {
        reject(err);
      }
    }, jeda);
  });
}

async function daftarPasar() {
  return Object.keys(await baca(FILE_HARGA));
}

// CONCURRENT PROCESSING: semua pasar diminta bersamaan.
// allSettled membuat satu pasar yang gagal tidak membatalkan yang lain.
async function bandingkan(komoditas, { pasarGagal, jeda } = {}) {
  const pasar = await daftarPasar();
  const hasil = await Promise.allSettled(
    pasar.map((p) => apiPasar(p, komoditas, { jeda, gagal: p === pasarGagal }))
  );
  const berhasil = hasil.filter((h) => h.status === 'fulfilled')
    .map((h) => h.value).sort((a, b) => a.harga - b.harga);
  const gagal = hasil.filter((h) => h.status === 'rejected').map((h) => h.reason.message);
  return { komoditas, berhasil, gagal, termurah: berhasil[0] || null };
}

// Pembanding untuk benchmark: satu per satu
async function bandingkanBerurutan(komoditas, { jeda } = {}) {
  const hasil = [];
  for (const p of await daftarPasar()) hasil.push(await apiPasar(p, komoditas, { jeda }));
  return hasil;
}

function ubahHarga(pasar, komoditas, harga) {
  return berurutanTulis(async () => {
    const data = await baca(FILE_HARGA);
    if (!Object.hasOwn(data, pasar) || !Object.hasOwn(data[pasar], komoditas)) {
      throw new Error('Pasar atau komoditas tidak dikenal');
    }
    data[pasar][komoditas] = harga;
    await tulis(FILE_HARGA, data);
  });
}

function simpanRiwayat(entri) {
  return berurutanTulis(async () => {
    const data = await baca(FILE_RIWAYAT);
    data.unshift({ ...entri, waktu: new Date().toISOString() });
    await tulis(FILE_RIWAYAT, data.slice(0, 10));
  });
}

const riwayat = () => baca(FILE_RIWAYAT);

// EVENT LOOP: urutan eksekusi callback
function demoEventLoop() {
  return new Promise((resolve) => {
    fs.readFile(FILE_HARGA, () => {
      const urutan = ['1. kode sinkron'];
      setTimeout(() => { urutan.push('5. setTimeout (timers)'); resolve(urutan); }, 0);
      setImmediate(() => urutan.push('4. setImmediate (check)'));
      Promise.resolve().then(() => urutan.push('3. Promise (microtask)'));
      process.nextTick(() => urutan.push('2. process.nextTick'));
    });
  });
}

module.exports = { bandingkan, bandingkanBerurutan, ubahHarga, simpanRiwayat, riwayat, catatLog, demoEventLoop };
