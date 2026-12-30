const test = require('node:test');
const assert = require('node:assert');
const s = require('../services/harga');
const app = require('../server');

test('membandingkan 3 pasar dan mengurutkan termurah', async () => {
  const h = await s.bandingkan('beras', { jeda: 10 });
  assert.strictEqual(h.berhasil.length, 3);
  assert.strictEqual(h.termurah.harga, Math.min(...h.berhasil.map((x) => x.harga)));
});
test('satu pasar gagal, lainnya tetap tampil', async () => {
  const h = await s.bandingkan('beras', { jeda: 10, pasarGagal: 'Pasar Dinoyo' });
  assert.strictEqual(h.berhasil.length, 2);
  assert.strictEqual(h.gagal.length, 1);
});
test('urutan event loop benar', async () => {
  assert.deepStrictEqual((await s.demoEventLoop()).map((x) => x[0]), ['1', '2', '3', '4', '5']);
});
test('API menolak input salah', async () => {
  const server = app.listen(0);
  const url = `http://localhost:${server.address().port}/api`;
  try {
    assert.strictEqual((await fetch(`${url}/harga/emas`)).status, 404);
    const r = await fetch(`${url}/harga`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"harga":-1}' });
    assert.strictEqual(r.status, 400);
  } finally { server.close(); }
});
