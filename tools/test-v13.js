const A=require('node:assert/strict'),M=require('../app/src/main/assets/game.js'),D=require('../app/src/main/assets/developer.js'),W=require('../app/src/main/assets/farm-world.js'),fs=require('node:fs'),vm=require('node:vm');
const B=vm.runInNewContext(fs.readFileSync(__dirname+'/../app/src/main/assets/words.js','utf8')+'\nBOOKS');
const ok=r=>A.equal(r.ok,true,r.text),no=r=>A.equal(r.ok,false,r.text),clone=x=>JSON.parse(JSON.stringify(x));
const s=M.newState('2026-12-25');s.gold=200;
for(const [key,n] of Object.entries(M.DECOR_LIMITS)){
 for(let i=0;i<n;i++)ok(M.buyDecor(s,key));A.equal(M.decorCount(s,key),n);
 const cash=s.gold;no(M.buyDecor(s,key));A.equal(s.gold,cash);
}
A.equal(s.gold,200-5-12-48-12-16);
A.equal(new Set(Object.values(s.decorPositions)).size,11);
A.equal(W.layout(s).decorItems.length,11);
const a=s.decorPositions.lantern,b=s.decorPositions['lantern#6'];
no(M.placeDecor(s,'lantern#6',a));no(M.placeDecor(s,'lantern#6','pond'));
ok(M.placeDecor(s,'lantern',null));ok(M.placeDecor(s,'lantern#6',a));ok(M.placeDecor(s,'lantern',b));
A.equal(W.layout(s).decorItems.filter(x=>x.key==='lantern').length,6);
const old=M.newState('2026-12-25');old.rulesVersion=3;delete old.merchant;
old.decorOwned={flowers:true,lantern:true,bench:true};old.decorPositions={flowers:'lawn-left-a',lantern:'lamp-right-1',bench:null};old.rice=19;
const up=M.init(M.parseBackup(JSON.stringify(old),B),old.lastDay);
A.equal(up.rulesVersion,5);A.deepEqual(up.decorOwned,{flowers:1,bench:1,lantern:1});A.deepEqual(up.decorPositions,old.decorPositions);A.equal(up.rice,19);
const answer=(state,order)=>M.answerMerchant(state,order.week,M.merchantBlanks(order).map(i=>M.merchantQuestions(order)[order.quiz.index].word[i]).join(''),order.quiz.index);
for(let i=0;i<160;i++){const day=M.shiftDate('2026-12-26',7*i),o=M.buildOrder(day);let cost=0;
 for(const [k,n] of Object.entries(o.items)){A.equal(n%M.crops[k].yield,0);cost+=n/M.crops[k].yield*(M.RES[M.crops[k].seed].cost+M.crops[k].days-1);}
 A.equal(cost,50);A.equal(o.riceCost,50);A.ok(o.payout/o.base>=1.2&&o.payout/o.base<=1.3);A.equal(M.weekendKey(M.shiftDate(day,1)),day);A.deepEqual(o,M.buildOrder(day));}
A.equal(M.currentMerchant(s),null);M.advance(s,'2026-12-26');const o=M.currentMerchant(s);A.equal(o.week,'2026-12-26');no(M.acceptOrder(s,o.week));no(M.answerMerchant(s,o.week,'',0));A.equal(o.quiz.errors,0);
const wrong='z'.repeat(M.merchantBlanks(o).length);no(M.answerMerchant(s,o.week,wrong,0));no(M.answerMerchant(s,o.week,wrong,0));A.equal(o.quiz.errors,2);
A.deepEqual(M.parseBackup(M.makeBackup(s),B),s);
M.advance(s,'2026-12-27');A.equal(M.currentMerchant(s),o);ok(answer(s,o));A.equal(o.quiz.errors,0);ok(answer(s,o));ok(answer(s,o));A.equal(s.rice,20+s.dog.totalFound);A.equal(s.daily.done.length,0);
no(M.answerMerchant(s,o.week,'zz',3));A.equal(s.rice,20+s.dog.totalFound);ok(M.acceptOrder(s,o.week));no(M.acceptOrder(s,o.week));no(M.deliverOrder(s,o.week));
M.advance(s,'2026-12-28');A.equal(M.currentMerchant(s),null);A.equal(M.outstandingOrders(s)[0],o);no(M.deliverOrder(s,o.week));
M.advance(s,'2027-01-02');const other=M.currentMerchant(s);A.notEqual(other.week,o.week);A.equal(M.orderDeliverable(s,o),true);
const cash=s.gold;no(M.deliverOrder(s,o.week));A.equal(s.gold,cash);
for(const [k,n] of Object.entries(o.items))s.items[k]=n+1;
ok(M.deliverOrder(s,o.week));no(M.deliverOrder(s,o.week));A.equal(s.gold,cash+o.payout);for(const k of Object.keys(o.items))A.equal(s.items[k],1);
const wrong2='z'.repeat(M.merchantBlanks(other).length);for(let i=0;i<3;i++)no(M.answerMerchant(s,other.week,wrong2,0));A.ok(other.quiz.failed);A.equal(s.rice,20+s.dog.totalFound);ok(M.acceptOrder(s,other.week));M.advance(s,'2027-01-11');no(M.deliverOrder(s,other.week));A.equal(M.outstandingOrders(s).length,0);
A.deepEqual(M.parseBackup(M.makeBackup(s),B),s);const bad=clone(s);bad.merchant.visits[o.week].payout++;A.throws(()=>M.parseBackup(JSON.stringify(bad),B));
const original=M.newState('2026-12-25'),before=JSON.stringify(original),d=D.create(original);const v=D.merchantWeekend(d);A.equal(v.week,'2026-12-26');ok(D.merchantQuiz(d));A.equal(d.state.rice,20+d.state.dog.totalFound);ok(M.acceptOrder(d.state,v.week));ok(D.merchantFill(d));ok(D.merchantDelivery(d));ok(M.deliverOrder(d.state,v.week));A.equal(d.state.gold,v.payout);A.equal(JSON.stringify(original),before);
for(const key of ['chickenFeed','cowFeed','fishFeed','apple','appleSeed','appleYoung','appleTree','merchant','merchantBasket'])A.ok(fs.statSync(__dirname+'/../app/src/main/assets/illustrations/'+key+'.jpg').size>1000);
console.log('PASS: 11 decorations and independent placement, v3 migration, 160 exact-50-rice orders, 20–30% premiums, weekend/retry/reward persistence, atomic delivery and expiry, backup validation and isolated merchant QA.');
