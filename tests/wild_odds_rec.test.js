'use strict';
// 締切直前オッズ・確定オッズの記録(scripts/lib/wild_odds_rec.js、2026-12-02、記録の追加のみ)の試験。一時フォルダだけに書く。node tests/wild_odds_rec.test.js
const fs = require('fs'), path = require('path'), os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oddsrec-')), wild = path.join(tmp, 'wild'), snap = path.join(tmp, 'snap');
process.env.GARON_WILD_DIR = wild; process.env.GARON_ODDS_SNAP_DIR = snap;
const W = require('../scripts/lib/wild_live'), OR = require('../scripts/lib/wild_odds_rec');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m); } else { fail++; console.log('FAIL ' + m); } };
const D = '2026-12-01', dl = Date.parse('2026-12-01T12:00:00+09:00'), iso = (min) => new Date(dl + min * 60000).toISOString();
fs.mkdirSync(path.join(wild, 'cards', D), { recursive: true }); fs.mkdirSync(snap, { recursive: true });
const lines = ['1-2-3', '1-3-2', '2-1-3'].map(c => ({ combo: c, odds: 10, enginePct: 3 }));
const mk = (v, r) => { fs.writeFileSync(path.join(wild, 'cards', D, `${v}_${r}R.json`), JSON.stringify({ venue: v, race: r, card: { aiPick: { lines, lines13: lines }, entry: {} } })); };
mk('桐生', 1); mk('戸田', 2); mk('津', 3);
fs.writeFileSync(path.join(wild, `index_${D}.json`), JSON.stringify({ date: D, races: [{ venue: '桐生', race: 1, deadline: '12:00' }, { venue: '戸田', race: 2, deadline: '12:00' }, { venue: '津', race: 3, deadline: '12:00' }] }));
const COMBOS = []; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) for (let z = 1; z <= 6; z++) if (x !== y && y !== z && x !== z) COMBOS.push(`${x}-${y}-${z}`);
const odds = (m) => COMBOS.map(c => m[c] || 5);
const S = (venue, race, slot, min, o) => JSON.stringify({ date: D, venue, race, deadline: '12:00', slot, takenAt: iso(min), n: 120, odds: odds(o) });
fs.writeFileSync(path.join(snap, `${D}.jsonl`), [
  S('桐生', 1, 'm8', -8, { '1-2-3': 20 }), S('桐生', 1, 'm3', -2.9, { '1-2-3': 24 }), S('桐生', 1, 'final', 12, { '1-2-3': 30 }),
  S('戸田', 2, 'm3', -40, { '1-2-3': 99 }), S('戸田', 2, 'final', 12, { '1-2-3': 30 }),      // 3分前のはずが40分前に取れた(順延など) → 直前としては使わない
  S('津', 3, 'm3', -2.5, { '1-2-3': 24 }), S('津', 3, 'final', 12, { '1-2-3': 77 }),         // 確定オッズが払戻と合わない → suspect
].join('\n') + '\n');
fs.writeFileSync(path.join(wild, `results_${D}.json`), JSON.stringify({ 桐生_1: { kind: 'confirmed', chakuju: '1-2-3', payout: '¥3,000' }, 津_3: { kind: 'confirmed', chakuju: '1-2-3', payout: '¥3,000' } }));
const snapBefore = fs.readFileSync(path.join(snap, `${D}.jsonl`), 'utf8');
const r1 = OR.buildForDate(D), rec = W.readJson(OR.recFile(D), {});
ok(rec['桐生_1'] && rec['桐生_1'].pre && rec['桐生_1'].pre.slot === 'm3' && rec['桐生_1'].pre.odds['1-2-3'] === 24, '直前=締切3分前(m3)のオッズが、カードの出目ぶん保存される');
ok(rec['桐生_1'].pre.minBefore > 2.8 && rec['桐生_1'].pre.minBefore < 3, '取得時刻と締切までの分数が残る');
ok(rec['桐生_1'].final && rec['桐生_1'].final.odds['1-2-3'] === 30 && !rec['桐生_1'].final.suspect, '確定オッズも、全点ぶん保存される(払戻と一致なら suspect なし)');
ok(Object.keys(rec['桐生_1'].pre.odds).sort().join() === '1-2-3,1-3-2,2-1-3', '保存する出目は、そのカードの買い目だけ');
ok(!rec['戸田_2'].pre, '締切の6分より前に取れたものは、直前オッズとして使わない');
ok(rec['津_3'].final.suspect === true, '確定オッズが払戻と合わないレースは suspect が付く');
ok(OR.prePay(D, '桐生', 1, '1-2-3', 100) === 2400, '直前オッズ基準の払戻=オッズ×金額(24倍×100円)');
ok(OR.prePay(D, '桐生', 1, '3-3-3', 0) === 0, '買っていない出目が来たときは0円(直前が取れていれば)');
ok(OR.prePay(D, '戸田', 2, '1-2-3', 100) === null, '直前オッズが無いレースは null(その基準の集計から外す)');
const r2 = OR.buildForDate(D);
ok(r2.added === 0, 'もう一度走らせても増えない(冪等)');
ok(fs.readFileSync(path.join(snap, `${D}.jsonl`), 'utf8') === snapBefore, '元の記録(odds_snapshots)は読むだけで、書き換えない');
const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'lib', 'wild_odds_rec.js'), 'utf8');
ok(!/fetch\(|https?:\/\/|spawn|exec\(/.test(src.replace(/\/\/.*$/gm, '')), '新しい通信・外部プロセスは無い(記録を読むだけ)');
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
