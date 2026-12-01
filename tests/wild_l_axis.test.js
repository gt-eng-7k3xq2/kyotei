'use strict';
// L V2(2026-12-01、CEO承認): 軸(AIの最有力頭)を最低3点入れる+軸の事実だけのコメント(2〜3行、嘘の展開・仕組みの言葉を入れない)の試験。文はCEO指定(2026-12-01夜)。
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const { buildLComment, FALLBACK_DEFAULT } = require(path.join(ROOT, 'scripts', 'lib', 'l_comment.js'));
let pass = 0, fail = 0; const t = (n, f) => { try { f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + ': ' + String(e.message).split('\n')[0]); } };
const NL = String.fromCharCode(10);
const mkBoats = (o) => [1, 2, 3, 4, 5, 6].map(l => Object.assign({ lane: l, name: '姓' + l + ' 名' + l, motT2: 30 + l, exhibit: 6.8 - l * 0.01, avgSt: 0.15 + l * 0.01 }, (o || {})[l] || {}));
const mkL = (combos, axis) => ({ lines: combos.map((c, i) => ({ combo: c, odds: 60 + i })), axis: Object.assign({ lane: 5, pop: 5, winP: 0.3, marketWinP: 0.1 }, axis || {}) });
const BASE = ['5-3-2', '5-4-3', '5-6-1', '3-5-2', '3-4-6', '4-5-6', '4-2-3', '2-3-4', '2-4-5', '5-1-3', '3-6-1', '4-3-2'];   // 1号艇は2着にも3着にもある・頭には無い
const mkCombos = (favLane) => { const cb = {}; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) for (let z = 1; z <= 6; z++) if (x !== y && y !== z && x !== z) cb[`${x}-${y}-${z}`] = { odds: x === favLane ? 5 : 40 }; return cb; };
const FORBID = /AI|エンジン|ランク|歪み|検出|展開を読|予測モデル/;   // 『妙味』『オッズ』の語は、CEO指定の文に含まれる
t('事実あり: 「❺姓5名5は狙い目。モーター2位、展示2位で、この人気は低すぎる。」/「❶姓1名1は2・3着まで。頭は気配のいい❺姓5名5から。」', () => {
  const c = buildLComment({ boats: mkBoats({ 5: { motT2: 60 }, 3: { motT2: 70 } }) }, mkL(BASE), 'k1');
  assert(c && c.lines.length === 2, JSON.stringify(c)); assert.strictEqual(c.lines[0], '❺姓5名5は狙い目。モーター2位、展示2位で、この人気は低すぎる。'); assert.strictEqual(c.lines[1], '❶姓1名1は2・3着まで。頭は気配のいい❺姓5名5から。'); assert(!FORBID.test(c.text));
});
t('「この人気は低すぎる」は、AIの確率が市場より高く軸が1番人気でないときだけ。1号艇の位置は買い目のとおり(2着だけ→2着まで、3着だけ→3着まで)', () => {
  const b = mkBoats({ 5: { motT2: 60 }, 3: { motT2: 70 } });
  assert.strictEqual(buildLComment({ boats: b }, mkL(BASE, { winP: 0.1, marketWinP: 0.3 }), 'k').lines[0], '❺姓5名5は狙い目。モーター2位、展示2位。');
  assert.strictEqual(buildLComment({ boats: b }, mkL(BASE, { pop: 1 }), 'k').lines[0], '❺姓5名5は狙い目。モーター2位、展示2位。');
  const sec = BASE.map(x => x === '5-6-1' ? '5-6-3' : x === '3-6-1' ? '3-6-2' : x), thd = BASE.map(x => x === '5-1-3' ? '5-3-6' : x);
  assert.strictEqual(buildLComment({ boats: b }, mkL(sec), 'k').lines[1], '❶姓1名1は2着まで。頭は気配のいい❺姓5名5から。'); assert.strictEqual(buildLComment({ boats: b }, mkL(thd), 'k').lines[1], '❶姓1名1は3着まで。頭は気配のいい❺姓5名5から。');
});
t('STだけが上位のとき: 「頭はスタートの速い❺姓5名5から」(気配とは書かない)', () => {
  const c = buildLComment({ boats: mkBoats({ 5: { motT2: 10, exhibit: 7.5, avgSt: 0.10 } }) }, mkL(BASE), 'k');
  assert.strictEqual(c.lines[0], '❺姓5名5は狙い目。ST1位で、この人気は低すぎる。'); assert.strictEqual(c.lines[1], '❶姓1名1は2・3着まで。頭はスタートの速い❺姓5名5から。');
});
t('事実なし: 1番人気の艇が頭に無い→「人気の❶姓1名1は嫌いたい」「上位人気は軽視」が使える。荒れ0.5以上→「ここは荒れる」。ローテーションする', () => {
  const boats = mkBoats({ 5: { motT2: 10, exhibit: 7.5, avgSt: 0.3 } }), seen = new Set();
  for (let i = 0; i < 60; i++) { const c = buildLComment({ boats, combos: mkCombos(1), overview: { upset: 0.7 } }, mkL(BASE), 'race' + i); assert(c.tpl.startsWith('fallback')); seen.add(c.text); }
  assert.deepStrictEqual([...seen].sort(), ['上位人気は軽視。' + NL + '妙味のある目だけを買う。', '人気の❶姓1名1は嫌いたい。' + NL + 'ここは配当を取りにいく。', 'ここは荒れると見る。' + NL + '穴目から狙う。'].sort());
  const same = () => buildLComment({ boats, combos: mkCombos(1), overview: { upset: 0.7 } }, mkL(BASE), 'same').text; assert.strictEqual(same(), same());
});
t('事実なし: 文が嘘になるレースでは使わない(1番人気の艇が頭に入る→嫌いたい/軽視は出ない、荒れ0.5未満→荒れるは出ない、どれも使えない→無難な文)', () => {
  const boats = mkBoats({ 5: { motT2: 10, exhibit: 7.5, avgSt: 0.3 } }), withHead = BASE.slice(0, 11).concat(['1-5-6']);   // ❶姓1名1が頭に入る
  for (let i = 0; i < 60; i++) { const a = buildLComment({ boats, combos: mkCombos(1), overview: { upset: 0.7 } }, mkL(withHead), 'r' + i).text; assert(a === 'ここは荒れると見る。' + NL + '穴目から狙う。', a); const b = buildLComment({ boats, combos: mkCombos(1), overview: { upset: 0.3 } }, mkL(BASE), 'r' + i).text; assert(!b.includes('荒れると見る'), b); }
  assert.strictEqual(buildLComment({ boats, combos: mkCombos(1), overview: { upset: 0.3 } }, mkL(withHead), 'x').text, FALLBACK_DEFAULT); assert.strictEqual(buildLComment({ boats }, mkL(BASE), 'x').text, FALLBACK_DEFAULT);
  const c3 = buildLComment({ boats, combos: mkCombos(3), overview: { upset: 0.3 } }, mkL(BASE.slice(0, 11).concat(['3-5-6'])), 'x'); assert.strictEqual(c3.text, FALLBACK_DEFAULT, '1番人気❸姓3名3が頭にあるのに嫌いたいと書いた');
  const c4 = buildLComment({ boats, combos: mkCombos(6), overview: { upset: 0.3 } }, mkL(BASE), 'x'); assert(/人気の❻姓6名6は嫌いたい|上位人気は軽視/.test(c4.text), c4.text);   // 1番人気が❶姓1名1以外のときは、その艇を書く
});
t('軸が1号艇・1号艇が頭にもある・6艇そろわない・軸なし・12点に満たない', () => {
  const b = buildLComment({ boats: mkBoats({ 1: { motT2: 80 } }) }, mkL(['1-3-2', '1-4-3', '1-5-6', '3-5-2', '3-4-6', '4-5-6', '4-2-3', '2-3-4', '2-4-5', '5-2-3', '3-6-1', '4-3-2'], { lane: 1, pop: 1 }), 'k'); assert(/^❶姓1名1は狙い目。モーター1位、ST1位。$/.test(b.lines[0]) && b.lines[1] === '❶姓1名1頭を中心に、2・3着は人気薄を拾う。', JSON.stringify(b.lines));
  const a = buildLComment({ boats: mkBoats({ 5: { motT2: 60 }, 3: { motT2: 70 } }) }, mkL(BASE.slice(0, 11).concat(['1-5-6'])), 'k'); assert(/^頭は❺姓5名5中心、/.test(a.lines[1]) && /まで。$/.test(a.lines[1]) && !a.lines[1].includes('押さえ'), a.lines[1]);
  assert.strictEqual(buildLComment({ boats: mkBoats() }, { lines: BASE.slice(0, 3).map(c => ({ combo: c })), axis: { lane: 5 } }, 'k'), null); assert.strictEqual(buildLComment({ boats: mkBoats() }, { lines: mkL(BASE).lines }, 'k'), null);
  const n = buildLComment({ boats: mkBoats({ 5: { motT2: null, exhibit: null, avgSt: null } }) }, mkL(BASE), 'k'); assert(n.tpl.startsWith('fallback'), '順位が6艇そろわない項目は事実に使わない');
  [a, b, n].forEach(c => { assert(c.lines.length >= 2 && c.lines.length <= 3); assert(!FORBID.test(c.text), c.text); });
});
const { applyL } = require(path.join(ROOT, 'scripts', 'lib', 'l_apply.js'));
const inp = path.join(ROOT, 'research', 'L_forward_20261130', 'inputs_0919.jsonl');
if (fs.existsSync(inp)) {
  const lines = fs.readFileSync(inp, 'utf8').trim().split('\n'), CK = []; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) for (let z = 1; z <= 6; z++) if (x !== y && y !== z && x !== z) CK.push(`${x}-${y}-${z}`);
  t('実際のl_model.py: 最近の30レースで、軸(最有力頭)の出目が最低3点・12点・50〜300倍・コメント2〜3行・仕組みの言葉なし', () => {
    let n = 0, withComment = 0;
    for (const ln of lines.slice(-30)) {
      const e = JSON.parse(ln), combos = {}; CK.forEach((k, i) => { combos[k] = { odds: e.odds[i], enginePct: 1 }; });
      const ei = Object.assign({}, e.input, { raceDate: '2999-01-01' }), res = { ok: true, card: { raceDate: '2999-01-01', combos, aiPick: {}, boats: mkBoats(), overview: { upset: 0.6 } } };
      const r = applyL(res, { engineInput: ei }, { from: '2000-01-01' }); if (!r.applied) continue; n++;
      const L = res.card.aiPick.L; assert.strictEqual(L.version, 'GARON-L-V2'); assert.strictEqual(L.lines.length, 12); assert(L.lines.every(l => l.odds >= 50 && l.odds < 300));
      const ax = L.axis; assert(ax && ax.lane >= 1 && ax.lane <= 6); const pts = L.lines.filter(l => Number(l.combo[0]) === ax.lane).length; assert(pts >= Math.min(3, ax.fixedPts) && pts >= 1, '軸の点数 ' + pts); assert(ax.fixedPts <= 3);
      if (L.comment) { withComment++; assert(L.comment.lines.length >= 2 && L.comment.lines.length <= 3); assert(!FORBID.test(L.comment.text), L.comment.text); }
    }
    assert(n >= 20, '作れたレースが少ない ' + n); assert(withComment === n, 'コメントが付かないレースがある');
  });
}
console.log(`\n合格 ${pass} / 失敗 ${fail}`); process.exit(fail ? 1 : 0);
