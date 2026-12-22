// Çalıştırma: node --test tests/calc.test.js
// index.html içindeki saf hesapları (DOM öncesi bölüm) yükler.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf("'use strict';"), b = html.indexOf('\n', html.indexOf('module.exports = {'));
const m = {exports:{}}; new Function('module', html.slice(a, b))(m); const C = m.exports;
const sum = bl => bl.reduce((x, y) => x + y.min, 0);
const cand = (l, o) => Object.assign({exam:'TYT', lesson:l, topic:'', tur:'soru', key:l}, o);

test('birleştirme: yeni olan kalır, silinen geri gelmez, geri yüklenen kalır', () => {
  const r = C.mergeById([{id:'a', v:1, upd:5}, {id:'b'}], [{id:'a', v:2, upd:9}, {id:'c'}, {id:'d', upd:20}], {b:10, c:10, d:10});
  assert.deepStrictEqual(r, [{id:'a', v:2, upd:9}, {id:'d', upd:20}]);
});
test('kaçan net: 4 yanlış + 1 boş = 6 net', () => {
  const L = C.lostNets([{id:'1', detay:[{ders:'Matematik', soru:30, net:20}], konular:[{ders:'Matematik', konu:'Türev', y:4, b:1}]}], 4);
  assert.strictEqual(L.topics[0].lost, 6); assert.strictEqual(L.lessons[0].avg, 10);
  assert.deepStrictEqual(C.lostNets([{id:'x'}], 4), {lessons:[], topics:[]});
});
test('paket: her süre ve durumda toplam tam tutar', () => {
  for (let min = 20; min <= 240; min += 5) for (const due of [0, 1, 7, 50]) for (let n = 0; n < 7; n++) for (const max of [0, 5, 25, 60]) for (const tur of ['soru', 'konu']){
    const c = Array.from({length:n}, (_, i) => cand('L' + i, {max, tur})), p = C.buildPack(min, {due, cands:c});
    if (!n && !due){ assert.strictEqual(p.length, 0); continue; }
    assert.strictEqual(sum(p), min, JSON.stringify({min, due, n, max, p})); assert.ok(p.every(x => x.min > 0)); assert.notStrictEqual(p[p.length - 1].kind, 'break');
  }
});
test('paket: 45 dakika = tekrar + çalışma + arşiv', () => {
  const p = C.buildPack(45, {due:4, cands:[cand('Fizik')]});
  assert.deepStrictEqual(p.map(x => [x.kind, x.min]), [['rev', 10], ['work', 30], ['add', 5]]);
});
test('plan onarma: sınırı aşmaz, boş günü atlar, yarım işin kalanını taşır', () => {
  const T = [{id:'1', day:'2026-12-20', min:60, recs:{}}, {id:'2', day:'2026-12-21', min:60, recs:{r:30}}, {id:'3', day:'2026-12-22', min:90, recs:{}}, {id:'4', day:'2026-12-20', min:60, ok:true}, {id:'5', day:'2026-12-20', min:60, del:true}];
  const mv = C.healPlan(T, '2026-12-22', 120, [2], 1); // 23 Aralık Çarşamba boş gün
  assert.deepStrictEqual(mv.map(t => [t.id, t.day, t.from]), [['1', '2026-12-24', '2026-12-20'], ['2', '2026-12-22', '2026-12-21']]);
  assert.strictEqual(C.dayLoad(T, '2026-12-22'), 120); assert.strictEqual(T[3].day, '2026-12-20');
  assert.strictEqual(C.healPlan(T, '2026-12-22', 120).length, 0);
});
test('plan doldurma: günlük sınır ve ders dengesi', () => {
  const ls = [{exam:'TYT', lesson:'A', weight:6, queue:[{topic:'x', tur:'konu'}]}, {exam:'TYT', lesson:'B', weight:2}, {exam:'TYT', lesson:'C', weight:2}];
  const p = C.fillPlan([], ['2026-12-22', '2026-12-23'], 120, ls);
  assert.strictEqual(sum(p), 240); assert.strictEqual(p[0].topic, 'x'); assert.strictEqual(p.filter(t => t.lesson === 'A').length, 2);
  assert.strictEqual(C.fillPlan(p.map((t, i) => ({id:'' + i, recs:{}, ...t})), ['2026-12-22', '2026-12-23'], 120, ls).length, 0);
});
test('PDF: xref konumları doğru', () => {
  const t = Buffer.from(C.jpegsToPdf([{bytes:new Uint8Array([255, 216, 255, 217]), w:1, h:1}, {bytes:new Uint8Array([255, 216]), w:1, h:1}])).toString('latin1');
  const off = [...t.matchAll(/(\d{10}) 00000 n/g)].map(x => Number(x[1])); assert.strictEqual(off.length, 8);
  off.forEach((o, i) => assert.ok(t.slice(o).startsWith((i + 1) + ' 0 obj'))); assert.ok(t.slice(Number(t.match(/startxref\n(\d+)/)[1])).startsWith('xref'));
});
