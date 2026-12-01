'use strict';
// L(2026-12-01): オッズ50〜300倍の12点(検出器の確率×妙味の順)・12点の確率計>=0.155 の判定・通知・画面・カード作成(実際のPython)の試験。
const fs = require('fs'), path = require('path'), assert = require('assert'), os = require('os');
const ROOT = path.join(__dirname, '..');
const W = require(path.join(ROOT, 'scripts', 'lib', 'wild_live.js'));
let pass = 0, fail = 0; const t = (n, f) => { try { f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + ': ' + String(e.message).split('\n')[0]); } };
const mkLines = (p) => Array.from({ length: 12 }, (_, i) => ({ combo: `${(i % 5) + 2}-1-${(i % 4) + 3}`, odds: 60 + i, pct: p, r: 1.1 }));
const card = (p12, isL) => ({ raceDate: '2026-12-02', aiPick: { L: { isL, p12, gosei: 5.1, lines: mkLines(p12 * 100 / 12) } }, entry: {} });
t('lInfo: p12が0.155以上・isL・12点そろいでLになる', () => {
  assert(W.lInfo(card(0.155, true))); assert(W.lInfo(card(0.30, true))); assert.strictEqual(W.lInfo(card(0.154, true)), null); assert.strictEqual(W.lInfo(card(0.30, false)), null);
  const c = card(0.2, true); c.aiPick.L.lines.pop(); assert.strictEqual(W.lInfo(c), null); assert.strictEqual(W.lInfo({}), null); assert.strictEqual(W.lInfo(null), null);
});
t('通知: キー・題名・本文・優先度・締切3分前を切ったら送らない', () => {
  const row = { l: true, lP12: 0.171, lGosei: 5.1, date: '2026-12-02', venue: '桐生', race: 5, deadline: '13:00', upset: 0.55, top: { winner: 3, tech: 'まくり', scenarioPct: 21 }, rec: false };
  const dl = W.deadlineMs('2026-12-02', '13:00'); const n = W.wildLNotificationFor(row, dl - 6 * 60 * 1000);
  assert(n); assert.strictEqual(n.key, 'L_桐生_5'); assert(n.title.includes('【WILD L】桐生5R 締切13:00')); assert.strictEqual(n.priority, 4);
  assert(n.body.includes('合成5.1倍') && n.body.includes('17.1%') && n.body.includes('3号艇 まくり(21%)'), n.body);
  assert.strictEqual(W.wildLNotificationFor(row, dl - 100 * 1000), null); assert.strictEqual(W.wildLNotificationFor(Object.assign({}, row, { l: false }), dl - 6 * 60 * 1000), null);
  assert.strictEqual(W.wildKNotificationFor(Object.assign({}, row, { k: false }), dl - 6 * 60 * 1000), null);   // Kの通知は変わらない
});
t('indexRow: l・lP12・lGosei・lLines が載る(Lでないカードは false/null)', () => {
  const base = (c) => ({ ok: true, venue: '桐生', race: 5, deadline: '13:00', capturedAt: 'x', card: Object.assign({ overview: { upset: 0.5, boatWin: [0.5, 0.1, 0.1, 0.1, 0.1, 0.1] }, scenarios: [], boats: [], entry: {}, aiPick: {} }, c) });
  const a = W.indexRow(base({ raceDate: '2026-12-02', aiPick: card(0.2, true).aiPick })); assert.strictEqual(a.l, true); assert.strictEqual(a.lP12, 0.2); assert.strictEqual(a.lLines.length, 12);
  const b = W.indexRow(base({ raceDate: '2026-12-02', aiPick: {} })); assert.strictEqual(b.l, false); assert.strictEqual(b.lLines, null);
});
function screen(file) {
  const html = fs.readFileSync(file, 'utf8'); const g = (re, opt) => { const m = html.match(re); if (!m) { if (opt) return ''; throw new Error('抽出失敗 ' + re); } return m[0]; };
  const code = [g(/const PLAN_POINTS[^\n]*\n/), g(/const X_ODDS_MIN[^\n]*\n/), g(/const M_UPSET_MIN[^\n]*\n/), g(/const PLAN_MIN_POINTS[\s\S]*?function variableK[\s\S]*?return n;\s*\}/), g(/function planKey[^\n]*\n/), g(/function hasExcluded[^\n]*\n/), g(/const esc = [^\n]*\n/), g(/function mOfCard[\s\S]*?\n\}\r?\n/), g(/function mCorrOn[^\n]*\n/), g(/function mBCard[^\n]*\n/, true), g(/function mBLines[^\n]*\n/, true), g(/function mBOn[^\n]*\n/, true), g(/function mDetOn[^\n]*\n/), g(/const PLAN_HEAD1_NONTARGET[^\n]*\n/, true) || 'const PLAN_HEAD1_NONTARGET = 0;', g(/function kOfCard[^\n]*\n/, true), g(/const SAB_HEAD1_FROM[^\n]*\n/, true), g(/function sabHead1Target[^\n]*\n/, true), g(/function isNonTarget[^\n]*\n/, true) || 'function isNonTarget(){return false;}', g(/const L_P12_MIN[^\n]*\n/), g(/function lOfCard[^\n]*\n/), g(/function lDefault[^\n]*\n/), g(/function autoPlan[\s\S]*?\n\}\r?\n/)].join('\n');
  return new Function(code + ';let S=null;return {autoPlan,lOfCard,lDefault,setS:v=>{S=v;}};')();
}
const SC = screen(path.join(ROOT, 'garon_wild.html'));
const all = (p) => p.blocks.flatMap(b => b.combos);
t('画面: lOfCard は wild_live.lInfo と同じ判定', () => { for (const [p, isL] of [[0.155, true], [0.154, true], [0.3, false], [0.3, true]]) assert.strictEqual(!!SC.lOfCard(card(p, isL)), !!W.lInfo(card(p, isL))); });
t('画面: lmodeのおまかせ案=Lの12点そのまま・消した艇は外す', () => {
  const c = card(0.2, true); c.combos = {}; c.scenarios = []; c.aiPick.lines = []; SC.setS({ lmode: true });
  const p = SC.autoPlan(c, null, [], undefined); assert.deepStrictEqual(all(p).sort(), c.aiPick.L.lines.map(l => l.combo).sort());
  const q = SC.autoPlan(c, null, [3], undefined); assert(all(q).length < 12 && all(q).every(x => !x.includes('3')));
});
t('画面: Lだけのカードは既定でlmode(S/A/B・Xのカードは既定でない)', () => {
  const c = card(0.2, true); c.combos = {}; assert.strictEqual(SC.lDefault(c), true);
  const d = card(0.2, true); d.entry = { rank: 'B' }; d.combos = {}; assert.strictEqual(SC.lDefault(d), false);
  const e = card(0.2, true); e.entry = { x: true }; e.combos = {}; assert.strictEqual(SC.lDefault(e), false);
});
t('画面: 一覧の取得(listRaces)がl・lP12・lGoseiを落とさない(2026-12-01に落として、Lのレースが画面に出なかった)', () => {
  const html = fs.readFileSync(path.join(ROOT, 'garon_wild.html'), 'utf8'), tpl = fs.readFileSync(path.join(ROOT, 'scripts', 'wild', 'wild_template.html'), 'utf8');
  for (const h of [html, tpl]) assert(h.includes('l: !!x.l, lP12: x.lP12 == null ? null : x.lP12, lGosei: x.lGosei == null ? null : x.lGosei'), 'listRaces に l が無い');
});
// 実際のPython(l_model.py)でカード作成: 保存済みのライブ入力で、50〜300倍の12点が作られること
const { applyL } = require(path.join(ROOT, 'scripts', 'lib', 'l_apply.js'));
const inp = path.join(ROOT, 'research', 'L_forward_20261130', 'inputs_0919.jsonl');
if (fs.existsSync(inp)) {
  const last = fs.readFileSync(inp, 'utf8').trim().split('\n').pop(), e = JSON.parse(last);
  const CK = []; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) for (let z = 1; z <= 6; z++) if (x !== y && y !== z && x !== z) CK.push(`${x}-${y}-${z}`);
  const mk = () => { const combos = {}; CK.forEach((k, i) => { combos[k] = { odds: e.odds[i], enginePct: 1 }; }); return { ok: true, card: { raceDate: e.input.raceDate, combos, aiPick: {} } }; };
  t('カード作成: 実際のl_model.pyで12点(50〜300倍)・p12・isLが付く', () => {
    const ei = Object.assign({}, e.input, { raceDate: '2999-01-01' }); const res = mk(); res.card.raceDate = '2999-01-01'; const r = applyL(res, { engineInput: ei }, { from: '2000-01-01' }); assert.strictEqual(r.applied, true, JSON.stringify(r));
    const L = res.card.aiPick.L; assert.strictEqual(L.lines.length, 12); assert(L.lines.every(l => l.odds >= 50 && l.odds < 300)); assert(L.p12 > 0.05 && L.p12 < 0.6, String(L.p12));
    assert.strictEqual(L.isL, L.p12 >= 0.155); const ps = L.lines.map(l => l.pct * l.r); for (let i = 1; i < ps.length; i++) assert(ps[i - 1] >= ps[i] - 0.02, '確率×妙味の順');
    assert(Math.abs(L.p12 * 100 - L.lines.reduce((s, l) => s + l.pct, 0)) < 0.2);
  });
  t('カード作成: 停止ファイル・適用開始前・オッズ欠損では何もしない(失敗でもカードは壊れない)', () => {
    const tmp = path.join(os.tmpdir(), 'l_disable_test_' + process.pid); fs.writeFileSync(tmp, '1');
    const a = mk(); assert.strictEqual(applyL(a, { engineInput: e.input }, { from: '2000-01-01', disableFile: tmp }).reason, 'disabled'); assert.strictEqual(a.card.aiPick.L, undefined); fs.unlinkSync(tmp);
    const b = mk(); assert.strictEqual(applyL(b, { engineInput: e.input }, { from: '2999-01-01' }).reason, 'before_start');
    const c = mk(); c.card.combos['1-2-3'].odds = null; assert.strictEqual(applyL(c, { engineInput: e.input }, { from: '2000-01-01' }).reason, 'odds_missing');
    assert.strictEqual(applyL(null, {}, {}).applied, false);
  });
}
console.log(`\n合格 ${pass} / 失敗 ${fail}`); process.exit(fail ? 1 : 0);
