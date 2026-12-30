const A=require('node:assert/strict'),M=require('../app/src/main/assets/game.js'),W=require('../app/src/main/assets/farm-world.js'),fs=require('node:fs'),path=require('node:path');
const s=M.newState('2027-01-02'),l=W.layout(s),root=path.join(__dirname,'..');
A.ok(l.nextBarn.x+l.nextBarn.w<146,'barn expansion marker/hitbox must be off the road');
const ctx=new Proxy({measureText:x=>({width:String(x).length*5})},{get:(t,p)=>p in t?t[p]:(()=>{}),set:(t,p,v)=>(t[p]=v,true)});
const track={x:119,y:117,i:4,mode:'roam',t:1,flip:false,travel:0};
const frame=W.draw(ctx,s,1,{width:320,height:l.height},{zoom:1,x:160,y:l.height/2},[],false,null,12,track);
const dog=frame.hits.findIndex(x=>x.type==='dog'),merchant=frame.hits.findIndex(x=>x.type==='merchant');
A.ok(dog>=0&&merchant>dog,'foreground merchant is drawn/hit after puppy');
A.equal(W.hitAt(frame,119,111).type,'merchant');
A.equal(W.hitAt(frame,l.nextBarn.x+13,l.nextBarn.y+15).type,'expandBarn');
const ui=fs.readFileSync(path.join(root,'app/src/main/assets/ui.js'),'utf8');
A.match(ui,/FarmBridge.listenWord\(id,JSON.stringify\(readVocab\)\)/);A.match(ui,/world.followDog\(true\)/);A.ok(!ui.includes('手动指令（'));
const styles=fs.readFileSync(path.join(root,'app/src/main/assets/style.css'),'utf8');
A.match(styles,/merchant-letters span\{display:inline-block;width:auto;min-width:0/);
A.match(styles,/dog-voice-modal \.sheet\{height:var\(--voice-pane\)/);
console.log('PASS: off-road expansion sign with tappable hitbox, foreground merchant, live dog camera mode, natural merchant letter width, independent vocabulary speech bridge.');
// New orders exactly 35 rice; pending old orders never require an additional crop.
// Existing quiz state, earned rice, gold, inventory, completed/expired order history preserved.
const vm=require('node:vm'),B=vm.runInNewContext(fs.readFileSync(path.join(root,'app/src/main/assets/words.js'),'utf8')+'\nBOOKS');
let reduced34=0;
for(let i=0;i<160;i++){
 const week=M.shiftDate('2026-12-26',i*7),original=M.buildOrder(week,'legacy'),fresh=M.buildOrder(week);
 A.equal(original.riceCost,50);A.equal(fresh.riceCost,35);
 const v=M.newState(week);original.accepted=true;original.quiz={index:3,errors:0,failed:false,rewarded:true};v.merchant.visits[week]=original;v.rice=20;v.gold=13;v.items.corn=21;
 const oldItems={...original.items},snapshot=JSON.stringify(v.items),first=Object.keys(oldItems)[0];
 const restored=M.init(M.parseBackup(M.makeBackup(v),B),week),o=M.currentMerchant(restored);
 A.ok(o.riceCost===35||o.riceCost===34);if(o.riceCost===34)reduced34++;
 A.equal(Object.keys(o.items)[0],first);for(const [k,n] of Object.entries(o.items))A.ok(n<=oldItems[k]);
 A.equal(o.quiz.rewarded,true);A.equal(o.accepted,true);A.equal(restored.rice,20);A.equal(restored.gold,13);A.equal(JSON.stringify(restored.items),snapshot);
 A.ok(o.payout/o.base>=1.2&&o.payout/o.base<=1.3);
 A.deepEqual(M.parseBackup(M.makeBackup(restored),B),restored);
 A.deepEqual(M.init(JSON.parse(JSON.stringify(restored)),week),restored);
 const completed=M.newState(M.shiftDate(week,7));const historic=M.buildOrder(week,'legacy');historic.accepted=true;historic.delivered=true;historic.quiz={index:3,errors:0,failed:false,rewarded:true};completed.merchant.visits[week]=historic;
 const recovered=M.init(M.parseBackup(M.makeBackup(completed),B),completed.lastDay);A.equal(recovered.merchant.visits[week].riceCost,50);
}
A.ok(reduced34>0);console.log('PASS: 160 new 35-rice orders, old pending orders reduced to <=35 without introducing crops, historical delivery and backups preserved.');
