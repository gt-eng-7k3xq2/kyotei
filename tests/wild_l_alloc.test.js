'use strict';
// L(2026-12-01): 稼働状況の『平買い/配分』の集計(wild_alloc_perf)が、Lをほかの目安と同じく自分の12点で数えることの試験。一時フォルダだけに書く。
const fs=require('fs'),os=require('os'),path=require('path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'allocL-'));process.env.GARON_WILD_DIR=tmp;
const W=require(path.join(__dirname,'..','scripts','lib','wild_live.js'));const A=require('../scripts/lib/wild_alloc_perf.js');
const d='2026-12-01';const CK=W.COMBOS;const combos={};CK.forEach((c,i)=>{combos[c]={odds:20+i*3,enginePct:Math.max(0.1,2.5-i*0.02)}});
const lines=CK.filter(c=>combos[c].odds>=50&&combos[c].odds<300).slice(0,12).map(c=>({combo:c,odds:combos[c].odds,enginePct:combos[c].enginePct,pct:combos[c].enginePct,r:1.2}));
const card={raceDate:d,combos,entry:{},aiPick:{L:{isL:true,p12:0.2,gosei:5,lines},lines:lines.map(l=>({combo:l.combo,odds:l.odds,enginePct:l.enginePct}))}};
fs.mkdirSync(W.cardDir(d),{recursive:true});W.writeJsonAtomic(W.cardFile(d,'桐生',5),{ok:true,venue:'桐生',race:5,deadline:'13:00',card});
W.writeJsonAtomic(W.indexFile(d),{date:d,generatedAt:'x',races:[]});
const win=lines[3].combo;W.writeJsonAtomic(W.resultsFile(d),{'桐生_5':{kind:'confirmed',chakuju:win,payout:String(Math.round(lines[3].odds*100))}});
const r=A.computeAllocPerf({from:d,cache:false,wildDir:tmp,nowMs:Date.parse('2026-12-05T00:00:00+09:00')});
const L=r.tiers.L,all=r.tiers['全カード'];console.log('L',L.n,L.hit,'平買い投資',L.flat.inv,'払戻',L.flat.pay,'配分投資',L.alloc.inv,'/ 全カード',all.n,'K',r.tiers.K.n,'参入対象',r.tiers['参入対象'].n);
const ok=L.n===1&&L.hit===1&&L.flat.inv===1200&&L.flat.pay===Math.round(lines[3].odds*100)&&r.tiers.K.n===0&&r.tiers['参入対象'].n===0;console.log(ok?'PASS  平買い/配分の集計: Lは自分の12点で数える(1,200円・的中の払戻・K/参入対象には混ざらない)':'FAIL  L集計');fs.rmSync(tmp,{recursive:true,force:true});process.exit(ok?0:1);
