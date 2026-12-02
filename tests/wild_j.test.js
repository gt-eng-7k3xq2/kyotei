'use strict';
// J(軸型L、2026-12-02、CEO指示): Lと同じ検出器・50〜300倍・12点のP合計>=0.155のうち、検出器の軸の出目が12点中8点以上のレース。判定・買い目・通知・画面の試験。
const fs = require('fs'), path = require('path'), assert = require('assert'), os = require('os');
const ROOT = path.join(__dirname, '..');
const W = require(path.join(ROOT, 'scripts', 'lib', 'wild_live.js'));
let pass = 0, fail = 0; const t = (n, f) => { try { f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + ': ' + String(e.message).split('\n')[0]); } };
const mkLines = (axis, pts) => Array.from({ length: 12 }, (_, i) => ({ combo: i < pts ? `${axis}-${(i % 5) + 1 === axis ? 6 : (i % 5) + 1}-${((i + 2) % 6) + 1}` : `${axis === 1 ? 2 : 1}-${axis}-${(i % 4) + 3}`, odds: 60 + i, pct: 1.5, r: 1.2 }));
const card = (p12, isJ, pts) => ({ raceDate: '2026-12-03', aiPick: { J: { isJ, p12, gosei: 5.1, lines: mkLines(5, pts == null ? 8 : pts), axis: { lane: 5, pts: pts == null ? 8 : pts, winP: 0.3, marketWinP: 0.1, pop: 3 } } }, entry: {} });
t('jInfo: p12>=0.155・isJ・12点・軸8点以上でJ(軸7点以下・p12不足・isJ偽はJでない)', () => {
  assert(W.jInfo(card(0.144, true, 8))); assert(W.jInfo(card(0.3, true, 10)));
  assert.strictEqual(W.jInfo(card(0.143, true, 8)), null); assert.strictEqual(W.jInfo(card(0.150, true, 8)).strong, false); assert.strictEqual(W.jInfo(card(0.155, true, 8)).strong, true); assert.strictEqual(W.jInfo(card(0.3, false, 8)), null); assert.strictEqual(W.jInfo(card(0.3, true, 7)), null);
  const c = card(0.2, true, 8); c.aiPick.J.lines.pop(); assert.strictEqual(W.jInfo(c), null); assert.strictEqual(W.jInfo({}), null); assert.strictEqual(W.jInfo(null), null);
});
t('Lの判定はJで変わらない(Jだけのカードは、Lにならない)', () => { assert.strictEqual(W.lInfo(card(0.3, true, 8)), null); });
t('通知: キー・題名・本文・優先度・締切3分前を切ったら送らない', () => {
  const row = { j: true, jStrong: true, jP12: 0.171, jGosei: 5.1, jAxis: 5, date: '2026-12-03', venue: '桐生', race: 5, deadline: '13:00', upset: 0.55, top: { winner: 3, tech: 'まくり', scenarioPct: 21 }, rec: false };
  const dl = W.deadlineMs('2026-12-03', '13:00'); const n = W.wildJNotificationFor(row, dl - 6 * 60 * 1000);
  assert(n); assert.strictEqual(n.key, 'J_桐生_5'); assert(n.title.includes('🔥【WILD J】桐生5R 締切13:00')); assert(!W.wildJNotificationFor(Object.assign({}, row, { jStrong: false, rec: true }), dl - 6 * 60 * 1000).title.includes('🔥'), '0.155未満に🔥が付いた'); assert.strictEqual(n.priority, 4);
  assert(n.body.includes('5号艇を軸に') && n.body.includes('合成5.1倍') && n.body.includes('17.1%'), n.body);
  assert.strictEqual(W.wildJNotificationFor(row, dl - 100 * 1000), null); assert.strictEqual(W.wildJNotificationFor(Object.assign({}, row, { j: false }), dl - 6 * 60 * 1000), null);
  assert.strictEqual(W.wildLNotificationFor(Object.assign({}, row, { l: false }), dl - 6 * 60 * 1000), null);   // Lの通知は変わらない
});
t('indexRow: j・jP12・jGosei・jAxis・jLines が載る(Jでないカードは false/null)', () => {
  const base = (c) => ({ ok: true, venue: '桐生', race: 5, deadline: '13:00', capturedAt: 'x', card: Object.assign({ overview: { upset: 0.5, boatWin: [0.5, 0.1, 0.1, 0.1, 0.1, 0.1] }, scenarios: [], boats: [], entry: {}, aiPick: {} }, c) });
  const a = W.indexRow(base({ raceDate: '2026-12-03', aiPick: card(0.2, true, 9).aiPick })); assert.strictEqual(a.j, true); assert.strictEqual(a.jP12, 0.2); assert.strictEqual(a.jAxis, 5); assert.strictEqual(a.jLines.length, 12);
  const b = W.indexRow(base({ raceDate: '2026-12-03', aiPick: {} })); assert.strictEqual(b.j, false); assert.strictEqual(b.jLines, null);
});
const html = fs.readFileSync(path.join(ROOT, 'garon_wild.html'), 'utf8'), tpl = fs.readFileSync(path.join(ROOT, 'scripts', 'wild', 'wild_template.html'), 'utf8');
t('画面: listRacesが j を落とさない・jOfCard とタグ・買い方ボタン・Jの12点の表がある(ひな型と再生成後で一致)', () => {
  for (const h of [html, tpl]) { assert(h.includes('j: !!x.j, jStrong: !!x.jStrong, jP12: x.jP12 == null ? null : x.jP12'), 'listRaces に j が無い'); assert(h.includes('function jOfCard') && h.includes('function jCard') && h.includes("btn('j', 'J(軸型L)')") && h.includes("(r.jStrong ? '🔥J' : 'J')"), '画面の部品が無い'); }
});
t('画面: jOfCard は wild_live.jInfo と同じ判定', () => {
  const g = (re) => html.match(re)[0]; const code = [g(/const J_P12_MIN[^\n]*\n/), g(/function jOfCard[^\n]*\n/)].join('\n'); const f = new Function(code + ';return {jOfCard};')();
  for (const [p, isJ, pts] of [[0.155, true, 8], [0.144, true, 8], [0.143, true, 8], [0.3, false, 8], [0.3, true, 7], [0.3, true, 10]]) assert.strictEqual(!!f.jOfCard(card(p, isJ, pts)), !!W.jInfo(card(p, isJ, pts)));
});
t('画面: jmodeのおまかせ案=Jの12点そのまま・消した艇は外す', () => {
  const get = (re, opt) => { const m = html.match(re); if (!m) { if (opt) return ''; throw new Error('抽出失敗 ' + re); } return m[0]; };
  const code = [get(/const PLAN_POINTS[^\n]*\n/), get(/const X_ODDS_MIN[^\n]*\n/), get(/const M_UPSET_MIN[^\n]*\n/), get(/const PLAN_MIN_POINTS[\s\S]*?function variableK[\s\S]*?return n;\s*\}/), get(/function planKey[^\n]*\n/), get(/function hasExcluded[^\n]*\n/), get(/const esc = [^\n]*\n/), get(/function mOfCard[\s\S]*?\n\}\r?\n/), get(/function mCorrOn[^\n]*\n/), get(/function mBCard[^\n]*\n/, true), get(/function mBLines[^\n]*\n/, true), get(/function mBOn[^\n]*\n/, true), get(/function mDetOn[^\n]*\n/), get(/const PLAN_HEAD1_NONTARGET[^\n]*\n/, true) || 'const PLAN_HEAD1_NONTARGET = 0;', get(/function kOfCard[^\n]*\n/, true), get(/const SAB_HEAD1_FROM[^\n]*\n/, true), get(/function sabHead1Target[^\n]*\n/, true), get(/function isNonTarget[^\n]*\n/, true) || 'function isNonTarget(){return false;}', get(/const L_P12_MIN[^\n]*\n/), get(/const J_P12_MIN[^\n]*\n/), get(/function lOfCard[^\n]*\n/), get(/function jOfCard[^\n]*\n/), get(/function lDefault[^\n]*\n/), get(/function autoPlan[\s\S]*?\n\}\r?\n/)].join('\n');
  const SC = new Function(code + ';let S=null;return {autoPlan,setS:v=>{S=v;}};')();
  const c = card(0.2, true, 9); c.combos = {}; c.scenarios = []; c.aiPick.lines = []; SC.setS({ jmode: true });
  const p = SC.autoPlan(c, null, [], undefined), all = p.blocks.flatMap(b => b.combos); assert.deepStrictEqual(all.sort(), c.aiPick.J.lines.map(l => l.combo).sort());
  const q = SC.autoPlan(c, null, [3], undefined); const aq = q.blocks.flatMap(b => b.combos); assert(aq.length < 12 && aq.every(x => !x.includes('3')));
});
const { applyL } = require(path.join(ROOT, 'scripts', 'lib', 'l_apply.js'));
const inp = path.join(ROOT, 'research', 'L_forward_20261130', 'inputs_0919.jsonl');
if (fs.existsSync(inp)) {
  const lines = fs.readFileSync(inp, 'utf8').trim().split('\n').slice(-120), CK = []; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) for (let z = 1; z <= 6; z++) if (x !== y && y !== z && x !== z) CK.push(`${x}-${y}-${z}`);
  const mk = (e) => { const combos = {}; CK.forEach((k, i) => { combos[k] = { odds: e.odds[i], enginePct: 1 }; }); return { ok: true, card: { raceDate: '2999-01-01', combos, aiPick: {}, boats: [1, 2, 3, 4, 5, 6].map(l => ({ lane: l, name: '姓' + l + ' 名' + l, motT2: 30 + l, exhibit: 6.8 - l * 0.01, avgSt: 0.15 + l * 0.01 })), overview: { upset: 0.6 } } }; };
  t('実際のl_model.py: Jは軸の出目が8点以上・12点・50〜300倍・p12>=0.155でisJ・Lのカード(aiPick.L)は従来どおり', () => {
    let n = 0, nJ = 0;
    for (const ln of lines) {
      const e = JSON.parse(ln), res = mk(e), ei = Object.assign({}, e.input, { raceDate: '2999-01-01' });
      const r = applyL(res, { engineInput: ei }, { from: '2000-01-01' }); if (!r.applied) continue; n++;
      const ap = res.card.aiPick; assert.strictEqual(ap.L.version, 'GARON-L-V2');
      if (!ap.J) { assert(ap.jReason, 'Jなしなのに理由が無い'); continue; }
      assert.strictEqual(ap.J.lines.length, 12); assert(ap.J.lines.every(l => l.odds >= 50 && l.odds < 300));
      const pts = ap.J.lines.filter(l => Number(l.combo[0]) === ap.J.axis.lane).length; assert.strictEqual(pts, ap.J.axis.pts);
      assert.strictEqual(!!ap.J.isJ, ap.J.p12 >= 0.144 && pts >= 8, 'isJの判定が規則と違う ' + JSON.stringify({ p12: ap.J.p12, pts, isJ: ap.J.isJ }));
      if (ap.J.isJ) { nJ++; assert(W.jInfo(res.card)); assert(ap.J.comment && ap.J.comment.lines.length >= 2); }
    }
    assert(n >= 60, '作れたレースが少ない ' + n); console.log('   (' + n + '件中 J=' + nJ + ')');
  });
  t('停止ファイル(logs/.j_disable)・適用開始前ではJを作らない(Lは作る)', () => {
    const e = JSON.parse(lines[lines.length - 1]); const ei = Object.assign({}, e.input, { raceDate: '2999-01-01' });
    const a = mk(e); applyL(a, { engineInput: ei }, { from: '2000-01-01' }); assert(a.card.aiPick.L);
    const jd = path.join(ROOT, 'logs', '.j_disable'), had = fs.existsSync(jd);
    try { if (!had) fs.writeFileSync(jd, '1'); const b = mk(e); applyL(b, { engineInput: ei }, { from: '2000-01-01' }); assert(b.card.aiPick.L && !b.card.aiPick.J); } finally { if (!had) fs.unlinkSync(jd); }
    const c = mk(e); c.card.raceDate = '2026-12-01'; applyL(c, { engineInput: ei }, { from: '2000-01-01' });   // 2026-12-01 < J_APPLY_FROM(12-02)
    assert(c.card.aiPick.L && !c.card.aiPick.J, 'J適用開始前なのにJがある');
  });
}
console.log(`\n合格 ${pass} / 失敗 ${fail}`); process.exit(fail ? 1 : 0);
