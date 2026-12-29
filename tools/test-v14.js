const A=require('node:assert/strict'),M=require('../app/src/main/assets/game.js'),D=require('../app/src/main/assets/developer.js'),W=require('../app/src/main/assets/farm-world.js'),fs=require('node:fs'),vm=require('node:vm');
const B=vm.runInNewContext(fs.readFileSync(__dirname+'/../app/src/main/assets/words.js','utf8')+'\nBOOKS');
const ok=x=>A.equal(x.ok,true,x.text),no=x=>A.equal(x.ok,false,x.text),clone=x=>JSON.parse(JSON.stringify(x));
const s=M.newState('2026-12-29');A.equal(s.rulesVersion,5);A.equal(s.dog.foodDays,3);A.equal(M.dogLevel(s),1);A.equal(M.dogName(s),'小狗');ok(M.renameDog(s,'米粒'));no(M.renameDog(s,'  '));no(M.renameDog(s,'<script>'));A.equal(M.dogName(s),'米粒');
no(M.buy(s,'dogFood'));s.gold=5;ok(M.buy(s,'dogFood',2));A.equal(s.gold,3);A.equal(s.rice,0);A.equal(s.items.dogFood,2);no(M.feedDog(s));no(M.sell(s,'dogFood'));
A.equal(M.dogMode(s,7),'sleep');A.equal(M.dogMode(s,8),'roam');A.equal(M.dogMode(s,20),'roam');A.equal(M.dogMode(s,21),'sleep');
no(M.petDog(s,21));const aff=s.dog.affinity;ok(M.petDog(s,12));ok(M.petDog(s,12));A.equal(s.dog.affinity,aff+1);
const p=['sit','stay','come back home','go have fun'];for(const [i,phrase] of p.entries()){ok(M.commandDog(s,phrase,12,true));A.equal(s.dog.command,['sit','stay','home','roam'][i]);}A.equal(s.dog.affinity,aff+2);
A.equal(M.matchDogCommand(' SIT! '),'sit');A.equal(M.matchDogCommand('Come back home.'),'come back home');A.equal(M.matchDogCommand('go home'),null);no(M.commandDog(s,'sit down',12,true));no(M.commandDog(s,'sit',21,true));A.equal(s.dog.affinity,aff+2);
M.advance(s,'2026-12-30');A.equal(s.dog.foodDays,2);A.equal(s.rice,1);A.equal(s.dog.lastReward,1);A.equal(s.dog.totalFound,1);A.equal(M.advance(s,'2026-12-30'),false);A.equal(s.rice,1);
ok(M.commandDog(s,'sit',12,false));A.equal(s.dog.affinity,aff+2);ok(M.commandDog(s,'stay',12,true));A.equal(s.dog.affinity,aff+3);
M.advance(s,'2027-01-01');A.equal(s.dog.foodDays,0);A.equal(s.rice,3);A.equal(s.dog.totalFound,3);A.equal(M.todo(s).dog,1);
no(M.petDog(s,12));no(M.commandDog(s,'go have fun',12,true));ok(M.commandDog(s,'come back home',12,true));A.equal(s.dog.affinity,aff+3);A.equal(M.dogMode(s,12),'hungry');
M.advance(s,'2027-01-03');A.equal(s.rice,3);A.equal(s.dog.affinity,2);A.equal(M.dogLevel(s),0);
ok(M.feedDog(s));A.equal(s.dog.foodDays,3);A.equal(s.items.dogFood,1);A.equal(s.dog.affinity,3);A.equal(M.dogLevel(s),1);
for(const [score,level] of [[0,0],[2,0],[3,1],[11,1],[12,2],[23,2],[24,3]]){s.dog.affinity=score;A.equal(M.dogLevel(s),level);}
s.dog.affinity=24;M.advance(s,'2027-01-07');A.equal(s.rice,12);A.equal(s.dog.lastReward,9);A.equal(s.dog.affinity,22);A.equal(s.dog.foodDays,0);
A.deepEqual(M.parseBackup(M.makeBackup(s),B),s);for(const change of [d=>d.foodDays=4,d=>d.affinity=25,d=>d.command='bad',d=>d.lastReward=999,d=>d.name='<>',d=>d.petDay='2030-01-01']){let x=clone(s);change(x.dog);A.throws(()=>M.parseBackup(JSON.stringify(x),B));}
const old=M.newState('2026-12-25');old.rulesVersion=4;delete old.dog;delete old.items.dogFood;old.gold=123;old.rice=55;old.decorOwned={lantern:2};old.decorPositions={lantern:'lamp-left-0','lantern#2':'lamp-right-0'};M.advance(old,'2026-12-26');const order=M.currentMerchant(old);
while(!M.merchantQuizDone(order)){let q=M.merchantQuestions(order)[order.quiz.index];ok(M.answerMerchant(old,order.week,M.merchantBlanks(order).map(i=>q.word[i]).join(''),order.quiz.index));}ok(M.acceptOrder(old,order.week));const prior=clone(old);
const up=M.init(M.parseBackup(JSON.stringify(old),B),'2026-12-29');A.equal(up.rulesVersion,5);A.equal(up.dog.foodDays,3);A.equal(up.dog.totalFound,0);A.equal(up.gold,prior.gold);A.equal(up.rice,prior.rice);A.deepEqual(up.decorOwned,prior.decorOwned);A.deepEqual(up.merchant,prior.merchant);A.deepEqual(M.init(up,'2026-12-29'),up);
const original=M.newState('2026-12-29'),snapshot=JSON.stringify(original),dev=D.create(original);D.setFlag(dev,'free',true);ok(D.act(dev,M.buy,['dogFood',3]));A.equal(dev.state.gold,0);A.equal(dev.state.items.dogFood,3);D.dogTestFood(dev,0);ok(D.act(dev,M.feedDog,[]));D.dogTestLevel(dev,3);D.setDogHour(dev,21);no(D.dogTestVoice(dev,'sit'));D.setDogHour(dev,20);ok(D.dogTestVoice(dev,'sit'));A.equal(dev.state.dog.command,'sit');D.nextDay(dev);A.equal(dev.state.rice,3);A.equal(JSON.stringify(original),snapshot);
let track={},lay=W.layout(dev.state);D.setDogHour(dev,12);let pos=W.dogPosition(dev.state,0,lay,12,track);for(let t=.05;t<8;t+=.05)pos=W.dogPosition(dev.state,t,lay,12,track);
ok(M.commandDog(dev.state,'stay',12));let q=W.dogPosition(dev.state,8,lay,12,track),r=W.dogPosition(dev.state,10,lay,12,track);A.equal(q.x,r.x);A.equal(q.y,r.y);
for(let t=10;t<150;t+=.05)r=W.dogPosition(dev.state,t,lay,21,track);A.equal(r.mode,'sleep');A.ok(Math.abs(r.x-24)<1&&Math.abs(r.y-142)<1);
for(const key of ['dog','dogFood','dogHouse','dogSit'])A.ok(fs.statSync(__dirname+'/../app/src/main/assets/illustrations/'+key+'.jpg').size>1000);
console.log('PASS: starter dog, naming, one-gold three-day feeding, hunger & affection, daily reward cap, four commands, sleep boundary, old backup migration, safe path and isolated developer tests.');
