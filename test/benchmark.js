const s = require('../services/harga');
async function ukur(fn) {
  const mulai = performance.now();
  await fn();
  return performance.now() - mulai;
}
(async () => {
  const seri = await ukur(() => s.bandingkanBerurutan('beras'));
  const paralel = await ukur(() => s.bandingkan('beras'));
  console.table({ berurutan: { ms: Math.round(seri) }, paralel: { ms: Math.round(paralel) } });
  console.log(`Paralel ${(seri / paralel).toFixed(1)}x lebih cepat`);
})().catch(console.error);
