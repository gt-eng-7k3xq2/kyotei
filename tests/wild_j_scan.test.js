'use strict';
// J(軸型L、2026-12-02)の通知を、本物のwild_scan.jsで通す試験(送信は差し替え・一時フォルダのみ)。元: wild_notify_scan.test.js。実際のntfyには送らない(送信関数を差し替える)。一時フォルダだけに書く。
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


const mkJ = (p12, pts) => ({ version: 'GARON-J-V1', isJ: true, p12, gosei: 5.2, axis: { lane: 1, pts, winP: 0.3, marketWinP: 0.2, pop: 2, fixedPts: 8 }, lines: Array.from({ length: 12 }, (_, i) => ({ combo: i < pts ? `1-${(i % 5) + 2}-${((i + 2) % 5) + 3 > 6 ? 6 : ((i + 2) % 5) + 3}` : `2-1-${(i % 4) + 3}`, odds: 60 + i, pct: 1.4, r: 1.2 })), comment: { text: '頭は❶山田中心。2・3着は人気薄を拾う。', lines: ['頭は❶山田中心。2・3着は人気薄を拾う。', 'x'] } });
function putJ(sm, j, deadline) { const card = JSON.parse(JSON.stringify(sm.card)); card.entry = Object.assign({}, card.entry, { tier: 'none', rank: null, x: false }); card.aiPick = Object.assign({}, card.aiPick, { J: j }); card.raceDate = date; W.writeJsonAtomic(W.cardFile(date, sm.venue, sm.race), { ok: true, rawTs: 9e15, venue: sm.venue, race: sm.race, deadline, card }); }
const [a, b, c, d] = samples;
putJ(a, mkJ(0.162, 9), jstHHMM(9));    // 強(0.155以上) → 🔥つきで送る
putJ(b, mkJ(0.146, 8), jstHHMM(9));    // 0.144以上・0.155未満 → 🔥なしで送る
putJ(c, mkJ(0.143, 8), jstHHMM(9));    // 0.144未満 → 送らない
putJ(d, mkJ(0.162, 9), jstHHMM(2));    // 締切3分前を切った → 送らない
let pass = 0, fail = 0; const t = (name, fn) => { try { fn(); pass++; console.log('PASS  ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + ': ' + e.message.split(String.fromCharCode(10))[0]); } };
t('Jの通知: 強は🔥つき・弱は🔥なし・0.144未満と締切3分前を切ったものは送らない・音あり(優先度4)・本文に軸と合成と確率計', () => {
  const r = scan(); assert.equal(r.status, 0, r.stderr);
  const s = sent().filter(x => x.title.includes('WILD J')); assert.equal(s.length, 2, JSON.stringify(sent().map(x => x.title)));
  const strong = s.find(x => x.title.includes(a.venue + a.race + 'R')), weak = s.find(x => x.title.includes(b.venue + b.race + 'R'));
  assert.ok(strong && strong.title.startsWith('🔥【WILD J】') && strong.priority === 4, strong && strong.title);
  assert.ok(weak && weak.title.startsWith('【WILD J】') && !weak.title.includes('🔥') && weak.priority === 4, weak && weak.title);
  assert.ok(strong.body.includes('1号艇を軸に') && strong.body.includes('合成5.2倍') && strong.body.includes('16.2%'), strong.body);
  assert.ok(sent().every(x => !x.title.includes('WILD L') && !x.title.includes('WILD K')), 'L/Kが混ざった');
});
t('通知の記録: キーはJ_会場_R・jStrong・軸・12点が残る。もう一度走らせても二重に送らない', () => {
  const nf = JSON.parse(fs.readFileSync(W.notifiedFile(date), 'utf8')), ks = Object.keys(nf).filter(k => k.startsWith('J_')).sort();
  assert.deepStrictEqual(ks, ['J_' + a.venue + '_' + a.race, 'J_' + b.venue + '_' + b.race].sort());
  assert.strictEqual(nf['J_' + a.venue + '_' + a.race].jStrong, true); assert.strictEqual(nf['J_' + b.venue + '_' + b.race].jStrong, false);
  assert.strictEqual(nf['J_' + a.venue + '_' + a.race].jLines.length, 12); assert.strictEqual(nf['J_' + a.venue + '_' + a.race].jAxis, 1);
  const before = sent().length; scan(); assert.strictEqual(sent().length, before, '二重送信');
});
t('索引(index)にj・jStrong・jP12・jLinesが載る', () => {
  const ix = JSON.parse(fs.readFileSync(path.join(WILD, 'index_' + date + '.json'), 'utf8')).races, ra = ix.find(x => x.venue === a.venue && String(x.race) === String(a.race));
  assert.ok(ra && ra.j === true && ra.jStrong === true && ra.jP12 === 0.162 && ra.jLines.length === 12, JSON.stringify(ra && { j: ra.j, s: ra.jStrong }));
  const rc = ix.find(x => x.venue === c.venue && String(x.race) === String(c.race)); assert.ok(rc && rc.j === false);
});
t('送信に失敗したら記録せず、次の回で再試行して送れる', () => {
  fs.unlinkSync(W.notifiedFile(date)); fs.writeFileSync(failFlag, '1'); const n0 = sent().length; scan();
  assert.strictEqual(sent().length, n0); const nf = fs.existsSync(W.notifiedFile(date)) ? JSON.parse(fs.readFileSync(W.notifiedFile(date), 'utf8')) : {}; assert.ok(!Object.keys(nf).some(k => k.startsWith('J_')), '失敗したのに記録した');
  fs.unlinkSync(failFlag); scan(); assert.ok(sent().length >= n0 + 2, '再試行で送れていない');
});
console.log(`\n合格 ${pass} / 失敗 ${fail}`); process.exit(fail ? 1 : 0);
