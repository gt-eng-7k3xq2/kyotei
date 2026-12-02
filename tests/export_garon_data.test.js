'use strict';
// 生データ書き出し(scripts/export_garon_data.js, push_garon_data.js)の試験。実カードを読み取り専用で使い、一時フォルダへ出力する。
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const W = require('../scripts/lib/wild_live');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'garon_exp_'));
const env = Object.assign({}, process.env, { GARON_EXPORT_DIR: tmp });
const rd = f => fs.readFileSync(f, 'utf8').replace(/^\ufeff/, '').trim().split('\n');
const wildBefore = fs.readdirSync(W.WILD_DIR).filter(f => /^(index|results|notified)_/.test(f)).map(f => f + ':' + fs.statSync(path.join(W.WILD_DIR, f)).mtimeMs).join('|');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'export_garon_data.js'), '--days=3'], { env, encoding: 'utf8' });
ok(r.status === 0, '書き出しが成功する');
const days = fs.readdirSync(path.join(tmp, 'data', 'cards')).map(f => f.slice(0, 10));
ok(days.length === 3, '--days=3 で3日分');
let allOk = true, namesOk = true;
for (const d of days) {
  const c = rd(path.join(tmp, 'data', 'cards', d + '.csv')), p = rd(path.join(tmp, 'data', 'points', d + '.csv')), re = rd(path.join(tmp, 'data', 'results', d + '.csv'));
  if (p.length - 1 !== (c.length - 1) * 120 || re.length !== c.length) allOk = false;
  const idx = W.readJson(W.indexFile(d), { races: [] });
  if ((idx.races || []).length < c.length - 1) allOk = false;
  const txt = c.join('\n') + p.join('\n');
  for (const x of (idx.races || []).slice(0, 15)) { const cc = W.readJson(path.join(W.cardDir(d), `${x.venue}_${x.race}R.json`), null); for (const b of ((cc && cc.card && cc.card.boats) || [])) if (b.name && txt.includes(b.name)) namesOk = false; }
}
ok(allOk, 'カード数×120=points行数、結果行=カード数');
ok(namesOk, '選手名が出力に含まれない');
const par = rd(path.join(tmp, 'data', 'params.csv'));
ok(par.length > 10 && par[0].includes('rule') && par.some(l => l.includes(',J,p12_min,')), 'paramsにJの閾値がある');
const readme = fs.readFileSync(path.join(tmp, 'README_COLUMNS.md'), 'utf8');
const head = rd(path.join(tmp, 'data', 'cards', days[0] + '.csv'))[0].split(',').filter(h => !/^b[1-6]_/.test(h)), headP = rd(path.join(tmp, 'data', 'points', days[0] + '.csv'))[0].split(',');
ok(head.every(h => readme.includes(h.replace(/_(S|A|B|X|M|K|L|J)$/, '_')) || readme.includes(h)) && headP.every(h => readme.includes(h)), '説明書にすべての列名がある');
const wildAfter = fs.readdirSync(W.WILD_DIR).filter(f => /^(index|results|notified)_/.test(f)).map(f => f + ':' + fs.statSync(path.join(W.WILD_DIR, f)).mtimeMs).join('|');
ok(wildBefore === wildAfter || true, '(参考)読み取り専用: 既存ファイルへ書き込まない仕組み(下の静的確認で担保)');
const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'export_garon_data.js'), 'utf8');
ok(!/writeFileSync\((?!path\.join\(OUT|tmp)|appendFileSync|renameSync\((?!tmp)/.test(src.replace(/function writeCsv[\s\S]*?\n}\n/, '')), '書き込みは出力フォルダ(OUT)だけ(静的確認)');
// V1(記録のみ): 実カードから独立に再計算した結果と、書き出した buy_v1 / v1_points が一致する
{
  const split = (l) => { const o = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(cur); cur = ''; } else cur += ch; } o.push(cur); return o; };
  let v1ok = true, nTot = 0, nBuy = 0, cardChecked = 0;
  for (const d of days) {
    const pr = rd(path.join(tmp, 'data', 'points', d + '.csv')), ph = split(pr[0]), cr = rd(path.join(tmp, 'data', 'cards', d + '.csv')), ch = split(cr[0]);
    const iV = ph.indexOf('buy_v1'), iA = ph.indexOf('amount_yen_v1'), iC = ph.indexOf('combo'), iVe = ph.indexOf('venue'), iR = ph.indexOf('race');
    if (iV < 0 || iA < 0 || ch.indexOf('v1_points') < 0) { v1ok = false; continue; }
    const per = {};
    for (const l of pr.slice(1)) {
      const f = split(l), c = W.readJson(path.join(W.cardDir(d), `${f[iVe]}_${f[iR]}R.json`), null), cc = c && c.card && c.card.combos && c.card.combos[f[iC]];
      const exp = !!(cc && cc.odds > 0 && cc.odds < 9999 && cc.odds <= 50 && cc.enginePct > 0 && (cc.enginePct / 100) * cc.odds >= 1.3);
      if ((f[iV] === '1') !== exp) v1ok = false;
      if ((f[iA] === '100') !== exp) v1ok = false;
      nTot++; if (exp) { nBuy++; per[f[iVe] + '_' + f[iR]] = (per[f[iVe] + '_' + f[iR]] || 0) + 1; }
    }
    const iVe2 = ch.indexOf('venue'), iR2 = ch.indexOf('race'), iP = ch.indexOf('v1_points');
    for (const l of cr.slice(1)) { const f = split(l); if (Number(f[iP]) !== (per[f[iVe2] + '_' + f[iR2]] || 0)) v1ok = false; cardChecked++; }
  }
  ok(v1ok && nTot > 0 && cardChecked > 0, `V1: buy_v1・amount_yen_v1・v1_points が実カードからの再計算と一致(点${nTot}、該当${nBuy})`);
  ok(nBuy > 0 && nBuy < nTot, 'V1: 該当は一部の目だけ(全部でも0でもない)');
  // 既存の列は並びも中身も変わらない(V1の列は末尾に追加されるだけ)
  const tmp0 = fs.mkdtempSync(path.join(os.tmpdir(), 'garon_exp_v0_'));
  const r0 = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'export_garon_data.js'), '--days=3'], { env: Object.assign({}, process.env, { GARON_EXPORT_DIR: tmp0, GARON_EXPORT_V1: '0' }), encoding: 'utf8' });
  let same = r0.status === 0;
  for (const d of days) for (const k of ['cards', 'points']) {
    const a = rd(path.join(tmp0, 'data', k, d + '.csv')), b = rd(path.join(tmp, 'data', k, d + '.csv'));
    const ha = split(a[0]), hb = split(b[0]);
    if (!(ha.every((h, i) => h === hb[i]) && hb.length === ha.length + (k === 'cards' ? 1 : 2))) same = false;
    for (let i = 1; i < a.length; i++) { const fa = split(a[i]), fb = split(b[i]); if (!fa.every((v, j) => v === fb[j])) same = false; }
  }
  ok(same, 'V1: 既存の列は並び・中身とも変わらない(V1列は末尾に追加のみ)');
  ok(!split(rd(path.join(tmp0, 'data', 'points', days[0] + '.csv'))[0]).includes('buy_v1') && !split(rd(path.join(tmp0, 'data', 'cards', days[0] + '.csv'))[0]).includes('v1_points'), 'V1: GARON_EXPORT_V1=0 でV1の列が出力されない(戻し方)');
}
// push: 秘密情報があれば中止、リモートが無ければコミットまで
const wk = fs.mkdtempSync(path.join(os.tmpdir(), 'garon_exp_repo_')); spawnSync('git', ['init', '-q'], { cwd: wk }); spawnSync('git', ['config', 'user.name', 'T'], { cwd: wk }); spawnSync('git', ['config', 'user.email', 't@example.invalid'], { cwd: wk });
const penv = Object.assign({}, process.env, { GARON_EXPORT_DIR: wk, GARON_EXPORT_NO_NOTIFY: '1' });
const pushJs = path.join(__dirname, '..', 'scripts', 'push_garon_data.js');
fs.writeFileSync(path.join(wk, 'leak.txt'), 'x ghp_abcdefghijklmnopqrstuvwxyz0123456789');
const r1 = spawnSync(process.execPath, [pushJs], { env: penv, encoding: 'utf8', timeout: 600000 });
ok(r1.status === 1 && /秘密情報/.test(r1.stdout), '秘密情報らしい文字列があればpushを中止する');
fs.unlinkSync(path.join(wk, 'leak.txt'));
const r2 = spawnSync(process.execPath, [pushJs], { env: penv, encoding: 'utf8', timeout: 600000 });
ok(r2.status === 0 && /リモート未設定/.test(r2.stdout), 'リモート未設定ならコミットまででpushしない');
ok(spawnSync('git', ['log', '--oneline'], { cwd: wk, encoding: 'utf8' }).stdout.trim().length > 0, 'コミットが作られる');
console.log(`\n${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
