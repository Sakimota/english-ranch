/* A deliberately disposable, isolated QA environment. Never persists a test save. */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('./game.js'):root.Ranch;
const FLAGS={free:['免成本购买','资源兑换、设施扩建、动物购买、装饰兑换不扣米粒/金币；未建牛栏时自动建造；严格遵守所有容量上限'],
 supplies:['无限育成物资','种子、水、鱼苗、饲料补足至至少99件'],
 crops:['作物立即成熟','当前及之后播种的作物不等待自然日'],
 animals:['动物立即产出','当前动物和以后新增或喂养的动物立即可收获；养鱼后立即成熟'],
 learning:['快速学习','学习页显示直接完成当前单词按钮，正常记入测试学习进度']};
const copy=s=>JSON.parse(JSON.stringify(s));
function create(real){return {state:copy(real),flags:Object.fromEntries(Object.keys(FLAGS).map(k=>[k,false])),phase:'auto'};}
function fillSupplies(s){for(const [k,v] of Object.entries(M.RES))if(v.cost)s.items[k]=Math.max(s.items[k]||0,99);}
function cropsReady(s){for(const p of s.plots)if(p.crop)p.growth=M.cropTarget(p);}
function animalReady(s){for(const h of s.hens)h.eggs=Math.max(1,h.eggs);for(const c of s.cows)c.milk=Math.max(1,c.milk);for(const f of M.fishList(s))f.growth=3;}
function setFlag(d,k,v){if(!Object.prototype.hasOwnProperty.call(FLAGS,k))return false;d.flags[k]=!!v;
 if(v){if(k==='supplies')fillSupplies(d.state);if(k==='crops')cropsReady(d.state);if(k==='animals')animalReady(d.state);}
 return true;
}
function act(d,fn,args){
 const s=d.state,key=args[0];let grant=null;
 if(d.flags.free){
  if(fn===M.buy&&M.RES[key]?.cost)grant={wallet:'rice',cost:M.RES[key].cost*(args[1]??1)};
  else if(fn===M.expand&&M.EXPANSION[key]){
   if(key==='cow' && !s.barns.length){const old=s.gold;s.gold=Math.max(old,M.EXPANSION.barn.cost);M.expand(s,'barn');s.gold=old;}
   grant={wallet:'gold',cost:M.EXPANSION[key].cost};
  }else if(fn===M.buyDecor&&M.DECOR[key])grant={wallet:'gold',cost:M.DECOR[key].cost};
 }
 let before;if(grant){before=s[grant.wallet];s[grant.wallet]=Math.max(before,grant.cost);}
 const r=fn(s,...args);
 if(grant)s[grant.wallet]=before;
 if(r.ok){
  if(d.flags.supplies)fillSupplies(s);
  if(d.flags.crops&&fn===M.plant){const p=s.plots.find(p=>p.id===key);p.growth=M.cropTarget(p);}
  if(d.flags.animals){
   if(fn===M.feedHen){const h=s.hens.find(h=>h.id===key);h.eggs=Math.max(1,h.eggs);}
   if(fn===M.feedCow){const c=s.cows.find(c=>c.id===key);c.milk=Math.max(1,c.milk);}
   if(fn===M.stock){const p=s.ponds.find(p=>p.id===key);p.fish[p.fish.length-1].growth=3;}
   if(fn===M.feedFish){const f=M.fishList(s).find(f=>f.id===key);f.growth=3;}
   if(fn===M.feedPond){const p=s.ponds.find(p=>p.id===key);for(const f of p.fish)if(f.fed===s.lastDay)f.growth=3;}
   if(fn===M.expand&&key==='hen'){const h=s.hens[s.hens.length-1];h.eggs=1;}
   if(fn===M.expand&&key==='cow'){const c=s.cows[s.cows.length-1];c.milk=1;}
  }
 }
 return r;
}
function nextDay(d){const s=d.state,parts=s.lastDay.split('-').map(Number),date=new Date(parts[0],parts[1]-1,parts[2]+1,12);M.advance(s,M.dateKey(date));return s.lastDay;}
function learnOne(d,books){const s=d.state,ch=M.currentWord(s,books);if(!ch)return {ok:false,text:'今日10词已完成'};
 return M.learn(s,books,M.blanks(ch.word.en,s.lastDay+'|'+ch.book+'|'+ch.index).map(i=>ch.word.en[i]).join(''));
}
function learnAll(d,books){let n=0;while(M.currentWord(d.state,books)&&n<10){if(!learnOne(d,books).ok)break;n++;}return n;}
function wrongOne(d,books){return M.currentWord(d.state,books)?M.learn(d.state,books,'!测试错词!'):{ok:false,text:'今日10词已完成，请模拟下一天后再试'};}
function unlockCatalog(d){for(const k of Object.keys(M.CATALOG))d.state.catalog[k]=true;}
function unlockDecor(d){const s=d.state;for(const k of Object.keys(M.DECOR)){s.decorOwned[k]=true;if(!s.decorPositions[k])s.decorPositions[k]=M.defaultDecorSpot(s,k);}}
function setPhase(d,mode){if(['auto','day','night'].includes(mode))d.phase=mode;}
function isNight(d,date=new Date()){return d?.phase==='night'?true:d?.phase==='day'?false:M.isNight(date);}
const api={FLAGS,create,setFlag,act,nextDay,learnOne,learnAll,wrongOne,unlockCatalog,unlockDecor,setPhase,isNight,cropsReady,animalReady};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RanchDev=api;
})(typeof window!=='undefined'?window:globalThis);
