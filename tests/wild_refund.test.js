'use strict';
// 返還艇(フライング等)を成績に反映する(2026-11-28、CEO指示「フライングを加味しないと回収率も変わる」)。
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const RF = require('../scripts/lib/wild_refund');
const A = require('../scripts/lib/wild_alloc_perf');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + '\n  ' + e.message); } };

t('結果ページの『返還』欄の読み取り: 艇あり/なし/欄なし', () => {
  const withBoat = '<table><thead><tr><th>返還</th></tr></thead><tbody><tr><td><div class="numberSet1"><div class="numberSet1_row"><span class="numberSet1_number is-type1">1</span><span class="numberSet1_number is-type4">4</span></div></div></td></tr></tbody></table>';
  assert.deepStrictEqual(RF.parseRefundBoats(withBoat), [1, 4]);
  const none = '<table><thead><tr><th>返還</th></tr></thead><tbody><tr><td></td></tr></tbody></table><table><tr><td><span class="numberSet1_number is-type5">5</span></td></tr></table>';
  assert.deepStrictEqual(RF.parseRefundBoats(none), []);   // 返還欄の後の別の表の数字は拾わない
  assert.deepStrictEqual(RF.parseRefundBoats('<html>返還欄なし</html>'), []);
});

t('買い目が返還艇を含むか', () => {
  assert.ok(RF.isRefunded('3-1-6', [1])); assert.ok(RF.isRefunded('1-3-2', [1])); assert.ok(!RF.isRefunded('3-5-6', [1]));
  assert.ok(RF.isRefunded('3-5-6', [5, 2])); assert.ok(!RF.isRefunded('3-5-6', [])); assert.ok(!RF.isRefunded('3-5-6', null));
});

t('実データ: 公式の結果ページの返還欄と一致(2026-11-28 蒲郡10R=1号艇、他に出た8レースは手で突き合わせ済み)', () => {
  const s = RF.readStore();
  const known = { '2026-10-25|若松|8': [6], '2026-11-18|常滑|7': [1, 3], '2026-11-20|平和島|7': [5, 6], '2026-11-27|宮島|8': [2], '2026-11-27|尼崎|12': [6], '2026-11-17|唐津|4': [1, 2], '2026-11-17|尼崎|3': [6], '2026-11-09|多摩川|6': [1] };
  for (const [k, b] of Object.entries(known)) { const [d, v, r] = k.split('|'); assert.deepStrictEqual(RF.refundBoats(d, v, r, s), b, k); }
  assert.deepStrictEqual(RF.refundBoats('2026-11-17', '桐生', 1, s), []);   // 調べ済みの日で返還艇なし
  assert.strictEqual(RF.refundBoats('2030-01-01', '桐生', 1, s), null);     // 未調べ
});

// 12点・オッズ・確率がそろった合成カード(1号艇を含む点が複数)
const combos = ['3-5-1', '3-1-6', '3-1-2', '3-5-6', '3-1-4', '3-5-2', '3-2-5', '3-2-1', '5-1-3', '5-3-1', '1-3-2', '1-5-3'];
const card = { combos: {} }; combos.forEach((c, i) => { card.combos[c] = { odds: 10 + i * 5, enginePct: 4 + (i % 3) }; });
const lines = combos.map(c => ({ combo: c, odds: card.combos[c].odds, enginePct: card.combos[c].enginePct }));

t('evalLines: 返還艇(1号艇)の点は投資から引く。払戻は変わらない', () => {
  const none = A.evalLines(card, lines, { chakuju: '3-5-6', payout: 680 }), rf = A.evalLines(card, lines, { chakuju: '3-5-6', payout: 680 }, { refund: [1] });
  const nRf = combos.filter(c => c.split('-').includes('1')).length;   // 9点
  assert.strictEqual(nRf, 9); assert.strictEqual(rf.refundPts, 9);
  assert.strictEqual(rf.flat.inv, 1200 - 900); assert.strictEqual(none.flat.inv, 1200);
  assert.strictEqual(rf.flat.pay, none.flat.pay); assert.strictEqual(rf.alloc.pay, none.alloc.pay);
  assert.ok(rf.alloc.inv < none.alloc.inv && none.alloc.inv - rf.alloc.inv > 0);
});

t('simForEntry: 損益=払戻−(投資−返還)。蒲郡10Rの手計算(12点中9点が返還・的中3-5-6 680円)', () => {
  const sim = A.simForEntry(card, { chakuju: '3-5-6', payout: 680 }, lines, [1]);
  const rfAlloc = sim.lines.filter(l => l.refund).reduce((a, l) => a + l.alloc, 0), allocAll = sim.lines.reduce((a, l) => a + l.alloc, 0);
  assert.strictEqual(sim.refundPts, 9); assert.strictEqual(sim.flatInv, 300); assert.strictEqual(sim.allocInv, allocAll - rfAlloc);
  assert.strictEqual(sim.result.flat.net, 680 - 300);
  assert.strictEqual(sim.result.alloc.net, sim.result.alloc.pay - sim.allocInv);
  const miss = A.simForEntry(card, { chakuju: '2-4-6', payout: 5000 }, lines, [1]);
  assert.strictEqual(miss.result.state, 'miss'); assert.strictEqual(miss.result.flat.net, -300); assert.strictEqual(miss.result.alloc.net, -sim.allocInv);
  const plain = A.simForEntry(card, { chakuju: '2-4-6', payout: 5000 }, lines);   // 返還艇の指定なし=従来どおり
  assert.strictEqual(plain.result.flat.net, -1200); assert.strictEqual(plain.refundPts, 0);
});

t('refundAmount: 買い目の金額から返還分だけ引く', () => {
  const s = RF.readStore(); const k = Object.keys(s.races).find(x => s.races[x].boats.join() === '6' && x.startsWith('2026-11-27|尼崎'));
  const [d, v, r] = k.split('|');
  assert.strictEqual(RF.refundAmount(d, v, r, [{ c: '1-2-6', a: 300 }, { c: '1-2-3', a: 700 }, { c: '6-1-2', a: 100 }]), 400);
  assert.strictEqual(RF.refundAmount('2030-01-01', '桐生', 1, [{ c: '1-2-6', a: 300 }]), 0);   // 未調べは引かない
});

t('実データ: 返還を反映した投資は、反映前以下。返還のあったレースが全カードで数えられている', () => {
  const r = A.computeAllocPerf({ cache: false });
  const all = r.tiers['全カード']; assert.ok(all.refundRaces > 20, '返還のあったレース数: ' + all.refundRaces);
  assert.ok(all.flat.inv < all.n * 1200 && all.alloc.inv < all.n * 5000 + all.n * 300);
  console.log(`  (全カード ${all.n}レース中 返還のあるレース ${all.refundRaces}。平買い投資 ${all.n * 1200}→${all.flat.inv}、回収率 ${(all.flat.pay / all.flat.inv * 100).toFixed(1)}% / 配分 ${(all.alloc.pay / all.alloc.inv * 100).toFixed(1)}%)`);
});

t('分離: 本番の判定・買い目・通知のコードは返還の集計を読み込んでいない', () => {
  for (const f of ['scripts/lib/wild_live.js', 'scripts/wild/race_card.py', 'scripts/lib/m_correct_apply.js']) assert.ok(!/wild_refund/.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')), f);
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
