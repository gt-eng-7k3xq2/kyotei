const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const E=require(process.env.TEKICHU_STAGE?path.join(process.env.TEKICHU_STAGE,'tekichu_post.js'):'../scripts/wild/tekichu_post');
let n=0;const test=(name,fn)=>{fn();n++;console.log('PASS '+name);};
const c={result:'2-1-6',payout:960,recordedAt:'2026-11-25T02:36:00Z',deadlineAt:'2026-11-25T02:39:00+09:00',lines:[]};c.deadlineAt='2026-11-25T02:39:00Z';c.lines=['2-1-3','2-1-4','2-1-5','2-1-6'].map(combo=>({combo,amount:100}));
const r={raceDate:'2026-11-25',venue:'宮島',racenum:4,chakuju:'2-1-6',payout:960,tekichuContext:c};
const ids=x=>E.candidates(x).map(v=>v.id),withC=x=>({...r,tekichuContext:{...c,...x}});
test('all four thirds allow flow',()=>assert(ids(r).includes('flow')));
test('three thirds not full flow',()=>assert(!ids(withC({lines:c.lines.slice(1)})).includes('flow')));
test('duplicates cannot form flow',()=>assert(!ids(withC({lines:[c.lines[0],c.lines[0],c.lines[0],c.lines[3]]})).includes('flow')));
test('zero stakes not treated as covered',()=>assert(!ids(withC({lines:c.lines.map(x=>({...x,amount:0}))})).includes('flow')));
test('at deadline no bet claim',()=>assert.deepEqual(ids(withC({recordedAt:c.deadlineAt})),['base']));
test('missing time no bet claim',()=>assert.deepEqual(ids(withC({recordedAt:null})),['base']));
test('missing hit no bet claim',()=>assert.deepEqual(ids(withC({lines:c.lines.slice(0,3)})),['base']));
test('corrected payout invalidates context',()=>assert.deepEqual(ids({...r,payout:1200}),['base']));
test('other result invalidates context',()=>assert.deepEqual(ids({...r,chakuju:'1-2-6'}),['base']));
test('unknown odds no minimum',()=>assert(!ids(r).includes('minimum')));
const odds=Object.fromEntries(E.combos.map(k=>[k,20]));odds['1-2-3']=3;const snapshot={at:'2026-11-25T02:35:00Z',odds};
test('full snapshot permits minimum',()=>assert(ids(withC({snapshot})).includes('minimum')));
test('tied min still bought not excluded',()=>assert(!ids(withC({snapshot:{...snapshot,odds:{...odds,'2-1-3':3}}})).includes('minimum')));
test('old snapshot rejected',()=>assert(!ids(withC({snapshot:{...snapshot,at:'2026-11-25T02:00:00Z'}})).includes('minimum')));
test('future snapshot rejected',()=>assert(!ids(withC({snapshot:{...snapshot,at:c.deadlineAt}})).includes('minimum')));
test('incomplete snapshot rejected',()=>assert(!ids(withC({snapshot:{...snapshot,odds:{'1-2-3':3}}})).includes('minimum')));
test('zero odds rejected',()=>assert(!ids(withC({snapshot:{...snapshot,odds:{...odds,'6-5-4':0}}})).includes('minimum')));
test('ties not high side',()=>assert(!ids(withC({snapshot})).includes('higher')));
test('unique high side',()=>assert(ids(withC({snapshot:{...snapshot,odds:{...odds,'2-1-6':50}}})).includes('higher')));
test('same race stable',()=>assert.equal(E.word(r),E.word(r)));
test('variations across races',()=>assert(new Set(Array.from({length:24},(_,i)=>E.word({...r,racenum:i+1}))).size>=3));
test('layout (2026-11-27)',()=>assert.equal(E.post(r),`宮島4R⭕️ 2-1-6 / 9.6倍🎯\n\n${E.word(r)}`));
test('layout with money',()=>{const rr={...r,tekichuContext:{...r.tekichuContext,alloc:{allocInvest:5000,allocPayout:15750}}};assert.equal(E.post(rr),`宮島4R⭕️ 2-1-6 / 9.6倍🎯\n\n${E.word(rr)}\n\n投資5,000円 → 回収15,750円(回収率315%)`);assert(!E.post({...rr,moneyMode:'none'}).includes('投資'));});
test('no flat line',()=>assert(!E.post({...r,moneyMode:'flat',tekichuContext:{...r.tekichuContext,alloc:{allocInvest:5000,allocPayout:15750,flatInvest:1200,flatPayout:3000}}}).includes('平買い')));
test('fire boundary 25x',()=>{const f=p=>E.post({...r,payout:p,tekichuContext:null}).split('\n')[0];assert(!f(2490).includes('🔥'));assert(f(2500).endsWith('🎯🔥'));assert(f(3150).endsWith('🎯🔥'));assert(f(990).endsWith('🎯'));});
test('no money line without alloc',()=>assert(!E.post({...r}).includes('投資')));
test('money rate rounding',()=>{const m=(i,p)=>E.money({...r,tekichuContext:{...r.tekichuContext,alloc:{allocInvest:i,allocPayout:p}}});assert(m(5000,31430).endsWith('回収率629%)'));assert(m(5000,2500).endsWith('回収率50%)'));assert(m(5000,4975).endsWith('回収率99.5%)'));});
test('one digit only',()=>{assert(E.candidates({...r,tekichuContext:null,payout:990})[0].phrases.includes('本命サイド決着。'));assert(!E.candidates({...r,tekichuContext:null,payout:1000})[0].phrases.includes('本命サイド決着。'));});
test('no scenario reuse',()=>assert(!E.word({...r,tenkaiLine:'読み通り 狙い通り'}).includes('読み通り')));
test('invalid input no comment',()=>assert.equal(E.word({...r,payout:0}),''));
test('wrong facts no fact',()=>assert.equal(E.fact(withC({facts:{kimarite:'差し',order:[{pos:1,boat:3,name:'別人'}]}})),''));
console.log(n+' tests passed');
// 2026-11-28(CEO報告「配分が出ない」): 手で直した文面でも、金額の行を入れ替えられること。画面側の関数を取り出して試す。
{
 const fs=require('fs'),h=fs.readFileSync(require('path').join(__dirname,'../garon_wild.html'),'utf8');
 const m=h.match(/function tekichuSetMoneyLine[\s\S]*?\n/);
 test('画面に金額行の入れ替え関数がある',()=>assert(m));
 if(m){
  const GaronTekichuPost=E;let _tekichuMoney='alloc';
  const fn=new Function('GaronTekichuPost','st',m[0]+';return (t,e,mode)=>{st.m=mode;return tekichuSetMoneyLine(t,e);}');
  const st={},f=fn(E,st);
  Object.defineProperty(st,'m',{set(v){_tekichuMoney=v;}});
  // _tekichuMoney は関数内の自由変数のため、グローバルで渡す
  const run=(t,e,mode)=>{global._tekichuMoney=mode;return new Function('GaronTekichuPost',m[0].replace('_tekichuMoney','"'+mode+'"')+';return tekichuSetMoneyLine')(E)(t,e);};
  const e={...r,tekichuContext:{...r.tekichuContext,alloc:{allocInvest:5000,allocPayout:15750}}};
  const body='宮島4R⭕️ 2-1-6 / 9.6倍🎯\n\n手で直したコメント。';
  test('手で直した文面に金額行が足される',()=>assert.equal(run(body,e,'alloc'),body+'\n\n投資5,000円 → 回収15,750円(回収率315%)'));
  test('二重に足されない',()=>{const a=run(body,e,'alloc');assert.equal(run(a,e,'alloc'),a);});
  test('なしで金額行だけ消え、コメントは残る',()=>assert.equal(run(run(body,e,'alloc'),e,'none'),body));
  test('金額が取れないときは足さない',()=>assert.equal(run(body,{...r,tekichuContext:null},'alloc'),body));
 }
}
