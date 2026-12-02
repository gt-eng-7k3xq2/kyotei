'use strict';
// J/L統合通知(2026-12-02、CEO決定A)を、本物のwild_scan.jsで通す試験(送信は差し替え・一時フォルダのみ)。元: wild_notify_scan.test.js。実際のntfyには送らない(送信関数を差し替える)。一時フォルダだけに書く。
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), { spawnSync } = require('child_process');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wildnotify-'));
const WILD = path.join(tmp, 'wild'), RAW = path.join(tmp, 'raw'); fs.mkdirSync(RAW, { recursive: true });
process.env.GARON_WILD_DIR = WILD; process.env.GARON_WILD_RAW_ROOT = RAW;
process.env.GARON_WILD_ENTRY_ALERT = '0';   // 2026-10-08: 展示の進入の通知(公式サイトへ取りに行く)は、この試験では切る。別の試験(wild_entry_alert.test.js)で確かめる
const W = require('../scripts/lib/wild_live');
const { todayDateStrJST } = require('../scripts/lib/jst_time');
const samples = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'scripts', 'wild', 'samples', 'sample_cards.json'), 'utf8'));
const date = todayDateStrJST();

// 送信関数の差し替え(記録だけ)。FAILが立っているあいだは失敗させる
const stub = path.join(tmp, 'stub.js'), sentLog = path.join(tmp, 'sent.jsonl'), failFlag = path.join(tmp, 'FAIL');
fs.writeFileSync(stub, `const n=require(${JSON.stringify(path.join(__dirname, '..', 'scripts', 'lib', 'notify.js'))});const fs=require('fs');
n.sendNtfyNotification=async(topic,o)=>{ if(fs.existsSync(${JSON.stringify(failFlag)})) throw new Error('offline'); fs.appendFileSync(${JSON.stringify(sentLog)},JSON.stringify({topic:!!topic,title:o.title,body:o.body,priority:o.priority,click:o.click||null})+'\\n'); return true; };`);
function jstHHMM(offsetMin) { const d = new Date(Date.now() + 9 * 3600e3 + offsetMin * 60e3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }
function putCard(sm, tier, deadline) {
  const card = JSON.parse(JSON.stringify(sm.card)); card.entry = Object.assign({}, card.entry, { tier, rank: tier === 'strong' ? 'S' : tier === 'a' ? 'A' : null });
  W.writeJsonAtomic(W.cardFile(date, sm.venue, sm.race), { ok: true, rawTs: 9e15, venue: sm.venue, race: sm.race, deadline, card });
}
function scan() { return spawnSync(process.execPath, ['--require', stub, path.join(__dirname, '..', 'scripts', 'wild_scan.js')], { env: process.env, encoding: 'utf8' }); }
const sent = () => (fs.existsSync(sentLog) ? fs.readFileSync(sentLog, 'utf8').split('\n').filter(Boolean).map(JSON.parse) : []);



// 同じ12点のJとL(J/L)・買い目が違うJとL・Jだけ、の3種類のカード
const lines12 = (tag) => Array.from({ length: 12 }, (_, i) => ({ combo: tag === 'same' || i < 6 ? `1-${(i % 5) + 2}-${((i + 2) % 5) + 3 > 6 ? 6 : ((i + 2) % 5) + 3}` : `2-1-${(i % 4) + 3}`, odds: 60 + i, pct: 1.4, r: 1.2 }));
const mk = (kind, p12) => ({ isJ: true, isL: true, version: 'x', p12, gosei: 5.2, axis: { lane: 1, pts: 8 }, lines: kind, comment: { text: 'c', lines: ['c'] } });
function put(sm, J, L, deadline) { const card = JSON.parse(JSON.stringify(sm.card)); card.entry = Object.assign({}, card.entry, { tier: 'none', rank: null, x: false }); card.aiPick = Object.assign({}, card.aiPick, { J, L }); card.raceDate = date; W.writeJsonAtomic(W.cardFile(date, sm.venue, sm.race), { ok: true, rawTs: 9e15, venue: sm.venue, race: sm.race, deadline, card }); }
const [a, b, c] = samples, same = lines12('same'), other = lines12('diff').map((l, i) => i === 11 ? Object.assign({}, l, { combo: '6-5-4' }) : l);
put(a, mk(same, 0.162), mk(same, 0.162), jstHHMM(9));      // JとLが同じ12点 → 【WILD J/L】1本
put(b, mk(same, 0.162), mk(other, 0.162), jstHHMM(9));     // 買い目が違う → JとLを別々に送る
put(c, mk(same, 0.148), null, jstHHMM(9));                 // Jだけ(0.144以上・0.155未満) → 【WILD J】
let pass = 0, fail = 0; const t = (name, fn) => { try { fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + ': ' + e.message.split(String.fromCharCode(10))[0]); } };
const title = (sm) => sent().filter(x => x.title.includes(sm.venue + sm.race + 'R')).map(x => x.title);
t('同じ12点のJとL: 通知は1本【WILD J/L】(🔥は強のとき)。Lの通知は別には出ない', () => {
  const r = scan(); assert.equal(r.status, 0, r.stderr);
  const ts = title(a); assert.deepStrictEqual(ts, ['🔥【WILD J/L】' + a.venue + a.race + 'R 締切' + ts[0].split('締切')[1]], JSON.stringify(ts));
});
t('買い目が違うJとL: 従来どおり別々の2本(LとJ)', () => { const ts = title(b).join('|'); assert.ok(ts.includes('【WILD L】') && ts.includes('【WILD J】') && !ts.includes('J/L'), ts); assert.equal(title(b).length, 2); });
t('Jだけ: 従来どおり【WILD J】1本(🔥なし)', () => { const ts = title(c); assert.equal(ts.length, 1); assert.ok(ts[0].startsWith('【WILD J】'), ts[0]); });
t('記録: J/Lは J_ と L_ の両方に残る(成績はJ・Lどちらにも数えられる)。二重には送らない', () => {
  const nf = JSON.parse(fs.readFileSync(W.notifiedFile(date), 'utf8')), k = a.venue + '_' + a.race;
  assert.ok(nf['J_' + k] && nf['L_' + k] && nf['L_' + k].mergedWithJ === true && nf['L_' + k].lLines.length === 12);
  const before = sent().length; scan(); assert.strictEqual(sent().length, before, '二重送信');
});
t('すでにLとして送ったあとにJ/Lになっても、二重には送らずJの記録だけ残す', () => {
  const k = c.venue + '_' + c.race; fs.unlinkSync(W.notifiedFile(date)); const nf0 = {}; nf0['L_' + a.venue + '_' + a.race] = { at: 'x', l: true }; W.writeJsonAtomic(W.notifiedFile(date), nf0);
  const n0 = sent().filter(x => x.title.includes(a.venue + a.race + 'R')).length; scan();
  assert.strictEqual(sent().filter(x => x.title.includes(a.venue + a.race + 'R')).length, n0, 'Lで送った分とJ/Lが二重');
  const nf = JSON.parse(fs.readFileSync(W.notifiedFile(date), 'utf8')); assert.ok(nf['J_' + a.venue + '_' + a.race] && nf['J_' + a.venue + '_' + a.race].mergedWithL === true);
});
console.log(`\n合格 ${pass} / 失敗 ${fail}`); process.exit(fail ? 1 : 0);
