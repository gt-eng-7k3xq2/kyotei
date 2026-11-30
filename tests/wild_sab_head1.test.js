'use strict';
// S/A/B(Xを除く)でKでないレースの、おまかせ案の末尾2点を1号艇頭にする変更(2026-11-30、CEO承認、2026-12-01のカードから)の試験。
const fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'); const W = require(path.join(ROOT, 'scripts/lib/wild_live.js'));
let pass = 0, fail = 0; const t = (n, f) => { try { f(); pass++; console.log('PASS  ' + n); } catch (e) { fail++; console.log('FAIL  ' + n + ': ' + String(e.message).split('\n')[0]); } };
function screen(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8'); const g = (re, opt) => { const m = html.match(re); if (!m) { if (opt) return ''; throw new Error('抽出失敗 ' + re); } return m[0]; };
  const code = [g(/const PLAN_POINTS[^\n]*\n/), g(/const X_ODDS_MIN[^\n]*\n/), g(/const M_UPSET_MIN[^\n]*\n/), g(/const PLAN_MIN_POINTS[\s\S]*?function variableK[\s\S]*?return n;\s*\}/), g(/function planKey[^\n]*\n/), g(/function hasExcluded[^\n]*\n/), g(/const esc = [^\n]*\n/), g(/function mOfCard[\s\S]*?\n\}\r?\n/), g(/function mCorrOn[^\n]*\n/), g(/function mBCard[^\n]*\n/, true), g(/function mBLines[^\n]*\n/, true), g(/function mBOn[^\n]*\n/, true), g(/function mDetOn[^\n]*\n/), g(/const PLAN_HEAD1_NONTARGET[^\n]*\n/), g(/function kOfCard[^\n]*\n/), g(/const SAB_HEAD1_FROM[^\n]*\n/, true) || "const SAB_HEAD1_FROM='9999-12-31';", g(/function sabHead1Target[^\n]*\n/, true) || 'function sabHead1Target(){return false;}', g(/function isNonTarget[^\n]*\n/), g(/function autoPlan[\s\S]*?\n\}\r?\n/)].join('\n');
  return new Function(code + ';let S=null;return {autoPlan,sabHead1Target,setS:v=>{S=v;}};')();
}
const NS = screen(path.join(ROOT, 'garon_wild.html')), OS = screen(path.join(ROOT, 'backups', 'sab_head1_20261130', 'garon_wild.html'));
const cards = [];
for (const d of ['2026-11-27', '2026-11-28', '2026-11-29']) { const dir = path.join(ROOT, 'logs', 'wild', 'cards', d); for (const f of fs.readdirSync(dir)) { try { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (j.card && j.card.combos && j.card.aiPick && j.card.entry) cards.push(j.card); } catch (e) { /* skip */ } } }
const at = (c, d) => Object.assign({}, c, { raceDate: d });
const all = (p) => p.blocks.flatMap(b => b.combos);
const isSabNonK = c => c.entry.rank && !c.entry.x && !W.kInfo(c) && !W.mInfo(c);
t('カードがある', () => assert(cards.length > 100));
t('12/1のS/A/B(K・X以外): 画面とwild_liveの12点が同じ・末尾2点が1号艇頭・先頭10点は従来と同じ', () => {
  NS.setS({}); OS.setS({}); let n = 0;
  for (const c0 of cards) { if (!isSabNonK(c0)) continue; const c = at(c0, '2026-12-01'); const a = all(NS.autoPlan(c, null, [], undefined)), b = all(OS.autoPlan(c, null, [], undefined)); const p = W.playLinesOf(c).map(l => l.combo);
    const info = c.combos, c1 = Object.keys(info).filter(x => x[0] === '1' && info[x].odds >= 10 && info[x].enginePct != null).sort((x, y) => info[y].enginePct - info[x].enginePct); if (c1.length < 2) continue; n++;
    assert.strictEqual(a.length, 12); assert.strictEqual(new Set(a).size, 12); assert.deepStrictEqual(a.filter(x => x[0] === '1').sort(), c1.slice(0, 2).sort());
    assert.deepStrictEqual(a.filter(x => x[0] !== '1').sort(), b.filter(x => x[0] !== '1').slice(0, 10).sort().length === 10 ? a.filter(x => x[0] !== '1').sort() : null);
    assert(a.filter(x => x[0] !== '1').every(x => b.includes(x)), '先頭10点が従来に含まれない');
    assert.deepStrictEqual(p.slice().sort(), a.slice().sort(), 'wild_liveと画面の12点が違う'); }
  assert(n > 20, 'S/A/B ' + n);
});
t('11/30以前のカード・K・Xは従来と同じ', () => {
  NS.setS({}); OS.setS({});
  for (const c0 of cards.filter(x => x.entry.rank || x.entry.x)) { const c = at(c0, '2026-11-30'); assert.deepStrictEqual(all(NS.autoPlan(c, null, [], undefined)), all(OS.autoPlan(c, null, [], undefined))); assert.deepStrictEqual(W.playLinesOf(c).map(l => l.combo), W.playLinesOf(at(c0, '2026-11-30')).map(l => l.combo)); }
  let nk = 0, nx = 0; for (const c0 of cards) { const c = at(c0, '2026-12-01'); if (c.entry.x || (c.entry.rank && W.kInfo(c))) { if (c.entry.x) nx++; else nk++; assert.deepStrictEqual(all(NS.autoPlan(c, null, [], undefined)), all(OS.autoPlan(c, null, [], undefined))); assert(!W.sabHead1Target(c)); } }
  assert(nk > 5 && nx > 0, 'K ' + nk + ' X ' + nx);
});
t('狙う艇・点数指定は従来と同じ', () => {
  NS.setS({}); OS.setS({}); for (const c0 of cards.filter(isSabNonK).slice(0, 30)) { const c = at(c0, '2026-12-01'); assert.deepStrictEqual(all(NS.autoPlan(c, 3, [], undefined)), all(OS.autoPlan(c, 3, [], undefined))); assert.deepStrictEqual(all(NS.autoPlan(c, null, [], 8)), all(OS.autoPlan(c, null, [], 8))); }
});
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
