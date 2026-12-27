/* Original local-first English Ranch beta model. */
(function(root){
'use strict';
const R='rice',G='gold';
const RES={
 cornSeed:{name:'玉米种子',cost:2,art:12},tomatoSeed:{name:'番茄种子',cost:2,art:13},appleSeed:{name:'苹果种子',cost:3,art:'appleSeed'},
 water:{name:'一壶水',cost:1,art:14},chickenFeed:{name:'鸡饲料',cost:2,art:15},cowFeed:{name:'牛饲料',cost:3,art:'cowFeed'},
 fry:{name:'鱼苗',cost:3,art:10},fishFeed:{name:'鱼饲料',cost:2,art:15},
 corn:{name:'玉米',sale:1,art:3},tomato:{name:'番茄',sale:1,art:5},egg:{name:'鸡蛋',sale:1,art:8},fish:{name:'成鱼',sale:6,art:11},apple:{name:'苹果',sale:1,art:'apple'},milk:{name:'牛奶',sale:4,art:'milk'}
};
const EXPANSION={hen:{name:'购买母鸡',cost:10,art:7},plot:{name:'开垦农田',cost:10,art:0},pond:{name:'开垦鱼塘',cost:20,art:9},barn:{name:'扩建牛栏',cost:25,art:'barn'},cow:{name:'购买奶牛',cost:20,art:'cow'}};
const crops={
 corn:{seed:'cornSeed',label:'玉米',en:'Corn',art:[1,3],days:2,yield:2},
 tomato:{seed:'tomatoSeed',label:'番茄',en:'Tomato',art:[1,4,5],days:3,yield:3},
 apple:{seed:'appleSeed',label:'苹果',en:'Apple',art:[1,'appleYoung','appleTree','appleRipe'],days:4,yield:5}
};
const DECOR={
 flowers:{name:'花卉花坛',en:'Flower bed',cost:5,art:'flowers',desc:'粉色和黄色小花，为牧场增添色彩'},
 bench:{name:'木质长椅',en:'Bench',cost:6,art:'bench',desc:'适合摆在花园里休息'},
 lantern:{name:'暖光路灯',en:'Lantern',cost:8,art:'lantern',desc:'夜晚自动亮起温暖灯光'},
 stones:{name:'石板小径',en:'Stone path',cost:8,art:'stones',desc:'整齐的灰色石板路'},
 arch:{name:'花藤拱门',en:'Garden arch',cost:12,art:'arch',desc:'绿叶和花朵组成的迎宾拱门'},
 windmill:{name:'小风车',en:'Windmill',cost:16,art:'windmill',desc:'叶片会随着风转动'}
};
const CATALOG={
 corn:{name:'玉米',en:'Corn',type:'crop',art:3},tomato:{name:'番茄',en:'Tomato',type:'crop',art:5},apple:{name:'苹果',en:'Apple',type:'crop',art:'appleRipe'},
 hen:{name:'母鸡',en:'Hen',type:'animal',art:7},fish:{name:'鱼',en:'Fish',type:'animal',art:11},cow:{name:'奶牛',en:'Cow',type:'animal',art:'cow'}
};
const cropTarget=p=>!p.crop?0:p.crop==='corn'&&p.legacyCorn?2:crops[p.crop].days-1;
const cropYield=p=>p.crop==='corn'&&p.legacyCorn?3:crops[p.crop].yield;
const cropReady=p=>!!p.crop&&p.growth>=cropTarget(p);
const cropArt=p=>p.crop==='corn'&&p.legacyCorn?[1,2,3][Math.min(p.growth,2)]:crops[p.crop].art[Math.min(p.growth,cropTarget(p))];
const needsWater=(p,day)=>!!p.crop&&!cropReady(p)&&p.watered!==day;
const cowCapacity=s=>s.barns.length*2;
const discover=(s,key)=>{if(CATALOG[key])s.catalog[key]=true};

const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const blankInventory=()=>Object.fromEntries(Object.keys(RES).map(k=>[k,0]));
const makePlot=id=>({id,crop:null,growth:0,watered:null});
const makeHen=id=>({id,fed:null,eggs:0});
const makePond=id=>({id,stocked:false,growth:0,fed:null});
const makeCow=id=>({id,fed:null,growth:0,milk:0});
const newState=(day=dateKey())=>({schema:1,rulesVersion:2,lastDay:day,rice:0,gold:0,items:blankInventory(),plots:[makePlot(1),makePlot(2)],hens:[makeHen(3)],ponds:[],barns:[],cows:[],catalog:{hen:true},decorOwned:{},decorSlots:Array(6).fill(null),nextId:4,book:'3-2',cursor:{'3-2':0,'4-1':0},daily:{date:day,done:[]},totalWords:0,wrongWords:{},music:{enabled:true,volume:35},notification:{enabled:false,time:'19:00'}});
const ok=(text,kind='ok')=>({ok:true,text,kind}),no=text=>({ok:false,text});
const int=n=>Math.max(0,Math.floor(Number(n)||0));
function init(saved,day=dateKey()){
 let s=saved&&saved.schema===1?saved:newState(day);
 s.items=Object.assign(blankInventory(),s.items||{});s.cursor=Object.assign({'3-2':0,'4-1':0},s.cursor||{});s.notification=Object.assign({enabled:false,time:'19:00'},s.notification||{});
 // Preserve the payout/timing of corn planted before 1.2 until that crop is harvested.
 if(s.rulesVersion!==2){for(const p of s.plots||[]){if(p.crop==='corn')p.legacyCorn=true;}s.rulesVersion=2;}
 s.barns=Array.isArray(s.barns)?s.barns:[];s.cows=Array.isArray(s.cows)?s.cows:[];
 s.catalog=Object.assign({},s.catalog||{});s.decorOwned=Object.assign({},s.decorOwned||{});
 s.decorSlots=Array.isArray(s.decorSlots)&&s.decorSlots.length===6?s.decorSlots:Array(6).fill(null);
 // 1.1 did not keep discovery history: reconstruct only from evidence still in the current save.
 for(const p of s.plots)if(p.crop)discover(s,p.crop);
 for(const k of Object.keys(crops))if(s.items[k]>0)discover(s,k);
 if(s.hens.length||s.items.egg>0)discover(s,'hen');if(s.ponds.some(p=>p.stocked)||s.items.fish>0)discover(s,'fish');if(s.cows.length||s.items.milk>0)discover(s,'cow');
 s.wrongWords=Object.assign({},s.wrongWords||{});s.music=Object.assign({enabled:true,volume:35},s.music||{});
 if(!s.daily||!Array.isArray(s.daily.done))s.daily={date:s.lastDay,done:[]};
 advance(s,day);return s;
}
function advance(s,day){
 if(day<=s.lastDay)return false;
 const old=s.lastDay;
 for(const p of s.plots)if(p.crop&&!cropReady(p)&&p.watered===old)p.growth++;
 for(const h of s.hens)if(h.fed===old)h.eggs=int(h.eggs)+1;
 for(const c of s.cows)if(c.fed===old){c.growth++;if(c.growth>=2){c.growth=0;c.milk=int(c.milk)+1;}}
 for(const p of s.ponds)if(p.stocked&&p.growth<3&&p.fed===old)p.growth++;
 s.lastDay=day;s.daily={date:day,done:[]};return true;
}
function buy(s,key,n=1){
 if(!RES[key]?.cost)return no('没有这种资源');n=int(n);if(n<1)return no('请选择有效数量');let cost=RES[key].cost*n;
 if(s[R]<cost)return no('米粒不够啦，去学习英语吧！');
 s[R]-=cost;s.items[key]+=n;return ok('兑换成功：'+RES[key].name+' × '+n);
}
function sell(s,key,n=1){
 const r=RES[key];if(!r?.sale)return no('这种物品不能出售');n=int(n);
 if(n<1||s.items[key]<n)return no('仓库里没有足够的商品');
 s.items[key]-=n;s[G]+=n*r.sale;return ok('出售成功，获得 '+n*r.sale+' 金币','gold');
}
function expand(s,key){
 const e=EXPANSION[key];if(!e)return no('没有这个项目');if(key==='cow'&&s.cows.length>=cowCapacity(s))return no('牛栏位置不足，先扩建牛栏吧！');if(s[G]<e.cost)return no('金币不够，继续收获和出售吧！');
 s[G]-=e.cost;const id=s.nextId++;
 if(key==='plot')s.plots.push(makePlot(id));else if(key==='hen'){s.hens.push(makeHen(id));discover(s,'hen');}else if(key==='pond')s.ponds.push(makePond(id));else if(key==='barn')s.barns.push({id});else if(key==='cow'){s.cows.push(makeCow(id));discover(s,'cow');}
 return ok(e.name+'成功！');
}
function plant(s,id,crop){
 const p=s.plots.find(x=>x.id===id),v=crops[crop];if(!p||p.crop||!v)return no('这块农田不能播种');
 if(!s.items[v.seed])return no('没有 '+RES[v.seed].name+'，请先到市场兑换');
 s.items[v.seed]--;p.crop=crop;p.growth=0;p.watered=null;delete p.legacyCorn;discover(s,crop);return ok('播种成功！别忘记浇水');
}
function water(s,id){
 const p=s.plots.find(x=>x.id===id);if(!p||!p.crop||cropReady(p))return no('这块农田暂时不需要浇水');
 if(p.watered===s.lastDay)return no('今天已经浇过水啦');
 if(!s.items.water)return no('水壶用完啦，去市场兑换吧');
 s.items.water--;p.watered=s.lastDay;return ok('浇水成功，明天会继续长大！','water');
}
function harvest(s,id){
 const p=s.plots.find(x=>x.id===id);if(!p||!p.crop||!cropReady(p))return no('果实还没有成熟');
 const key=p.crop,n=cropYield(p);s.items[key]+=n;discover(s,key);p.crop=null;p.growth=0;p.watered=null;delete p.legacyCorn;return ok('丰收啦！获得 '+n+' 个'+RES[key].name,'harvest');
}
function feedHen(s,id){
 const h=s.hens.find(x=>x.id===id);if(!h)return no('没有这只母鸡');if(h.fed===s.lastDay)return no('小母鸡今天已经吃饱啦');
 if(!s.items.chickenFeed)return no('鸡饲料不足，请到市场兑换');
 s.items.chickenFeed--;h.fed=s.lastDay;return ok('母鸡吃饱了，明天会产蛋！','feed');
}
function collectEgg(s,id){
 const h=s.hens.find(x=>x.id===id);if(!h||!h.eggs)return no('还没有鸡蛋');const n=h.eggs;s.items.egg+=n;h.eggs=0;return ok('收获 '+n+' 颗鸡蛋！','harvest');
}
function stock(s,id){
 const p=s.ponds.find(x=>x.id===id);if(!p||p.stocked)return no('鱼塘已经有鱼了');if(!s.items.fry)return no('没有鱼苗，请到市场兑换');
 s.items.fry--;p.stocked=true;p.growth=0;p.fed=null;discover(s,'fish');return ok('鱼苗入塘啦！记得喂食');
}
function feedFish(s,id){
 const p=s.ponds.find(x=>x.id===id);if(!p||!p.stocked||p.growth>=3)return no('暂时不需要喂食');if(p.fed===s.lastDay)return no('鱼儿今天已经吃饱啦');
 if(!s.items.fishFeed)return no('鱼饲料不足，请到市场兑换');
 s.items.fishFeed--;p.fed=s.lastDay;return ok('鱼儿长大需要耐心，明天会继续成长！','feed');
}
function catchFish(s,id){
 const p=s.ponds.find(x=>x.id===id);if(!p||!p.stocked||p.growth<3)return no('鱼儿还没有长大');
 s.items.fish++;p.stocked=false;p.growth=0;p.fed=null;return ok('收获 1 条成鱼！','harvest');
}
function feedCow(s,id){
 const c=s.cows.find(x=>x.id===id);if(!c)return no('没有这头奶牛');if(c.fed===s.lastDay)return no('奶牛今天已经吃饱啦');
 if(!s.items.cowFeed)return no('牛饲料不足，请到市场兑换');s.items.cowFeed--;c.fed=s.lastDay;
 return ok(c.growth===1?'奶牛吃饱了，明天会产奶！':'喂养成功，再照料一天就会产奶','feed');
}
function collectMilk(s,id){
 const c=s.cows.find(x=>x.id===id);if(!c||!c.milk)return no('还没有牛奶');
 const n=c.milk;s.items.milk+=n;c.milk=0;return ok('收获 '+n+' 瓶牛奶！','harvest');
}
function buyDecor(s,key){
 const d=DECOR[key];if(!d)return no('没有这个装饰');if(s.decorOwned[key])return no('已永久拥有这个装饰');
 if(s[G]<d.cost)return no('金币不够啦！');s[G]-=d.cost;s.decorOwned[key]=true;const slot=s.decorSlots.indexOf(null);if(slot>=0)s.decorSlots[slot]=key;
 return ok('已解锁'+d.name+'，可以免费布置','gold');
}
function placeDecor(s,key,slot){
 if(!Number.isInteger(slot)||slot<0||slot>=s.decorSlots.length)return no('无效摆放位置');
 if(key===null){s.decorSlots[slot]=null;return ok('装饰已收起，可随时免费摆回');}
 if(!DECOR[key]||!s.decorOwned[key])return no('请先购买此装饰');
 // One permanent copy per type. Moving or replacing never charges again.
 const old=s.decorSlots.indexOf(key);if(old===slot)return no('已经摆在这里');
 if(old>=0)s.decorSlots[old]=s.decorSlots[slot];s.decorSlots[slot]=key;return ok('已布置'+DECOR[key].name);
}
const canonical=w=>w.toLowerCase().replace(/[^a-z]/g,'');
function currentWord(s,books){
 if(s.daily.done.length>=10)return null;const book=s.book,list=books[book];if(!list?.length)return null;
 const start=int(s.cursor[book]);let offset=0;
 while(offset<list.length){const idx=(start+offset)%list.length,w=list[idx];if(!s.daily.done.some(x=>x.key===canonical(w.en)))return {book,index:idx,skip:offset,word:w};offset++;}
 return null;
}
function hash(str){let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0}
function blanks(word,seed){
 const letters=[...word].map((c,i)=>/[a-z]/i.test(c)?i:-1).filter(i=>i>=0);
 const n=letters.length<=1?1:Math.min(letters.length-1,letters.length>=6?3:2);
 return letters.map(i=>({i,h:hash(seed+'-'+i)})).sort((a,b)=>a.h-b.h).slice(0,n).map(x=>x.i).sort((a,b)=>a-b);
}
function learn(s,books,answers){
 const ch=currentWord(s,books);if(!ch)return no('今天的10个单词已完成');
 const w=ch.word.en,pos=blanks(w,s.lastDay+'|'+ch.book+'|'+ch.index),expect=pos.map(i=>w[i].toLowerCase()).join('');
 if(String(answers).trim().toLowerCase()!==expect){recordWrong(s,ch);return no('再仔细听一听，继续加油！已收入错词本');}
 s.daily.done.push({key:canonical(w),book:ch.book,en:w});s.cursor[ch.book]=int(s.cursor[ch.book])+ch.skip+1;s[R]++;s.totalWords=int(s.totalWords)+1;
 return ok('拼写正确！获得 1 颗米粒','rice');
}
const wrongKey=ch=>ch.book+'|'+canonical(ch.word.en);
function recordWrong(s,ch){
 const key=wrongKey(ch),old=s.wrongWords[key];
 s.wrongWords[key]={book:ch.book,index:ch.index,en:ch.word.en,count:int(old?.count)+1,lastDay:s.lastDay};
}
function reviewList(s,books){
 return Object.entries(s.wrongWords).map(([key,r])=>{
  let list=books[r.book]||[],index=int(r.index);
  if(!list[index]||canonical(list[index].en)!==canonical(r.en))index=list.findIndex(w=>canonical(w.en)===canonical(r.en));
  return index<0?null:{key,book:r.book,index,word:list[index],count:r.count};
 }).filter(Boolean).sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
}
function review(s,books,key,answers){
 const ch=reviewList(s,books).find(x=>x.key===key);
 if(!ch)return no('这个错词已经复习完成');
 const positions=blanks(ch.word.en,'review|'+key),expect=positions.map(i=>ch.word.en[i].toLowerCase()).join('');
 if(String(answers).trim().toLowerCase()!==expect){recordWrong(s,ch);return no('再试一试，错词仍保留在错词本');}
 delete s.wrongWords[key];return ok('复习正确！这个单词已移出错词本','review');
}
function isNight(d=new Date()){const h=d.getHours();return h<8||h>=18;}
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v));
const validInt=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000000;
function makeBackup(s){return JSON.stringify({app:'com.englishranch.daily',format:1,exportedAt:new Date().toISOString(),state:s},null,2)}
function parseBackup(raw,books){
 let doc=JSON.parse(raw),s=doc.app==='com.englishranch.daily'&&doc.format===1?doc.state:doc.schema===1?doc:null;
 if(!s||s.schema!==1||!validDate(s.lastDay)||!validInt(s.rice)||!validInt(s.gold)||!validInt(s.totalWords)||!validInt(s.nextId)||!Object.prototype.hasOwnProperty.call(books,s.book))throw Error('不是有效的英语牧场存档');
 if(!s.items||Object.keys(RES).some(k=>s.items[k]!=null&&!validInt(s.items[k])))throw Error('仓库数据无效');
 if(!s.daily||!validDate(s.daily.date)||s.daily.date!==s.lastDay||!Array.isArray(s.daily.done)||s.daily.done.length>10||s.daily.done.some(r=>!r||typeof r.key!=='string'||typeof r.en!=='string'||!Object.prototype.hasOwnProperty.call(books,r.book))||new Set(s.daily.done.map(r=>r.key)).size!==s.daily.done.length)throw Error('学习记录无效');
 if(!s.cursor||Object.keys(books).some(k=>!validInt(s.cursor[k])))throw Error('学习进度无效');
 if(!Array.isArray(s.plots)||!Array.isArray(s.hens)||!Array.isArray(s.ponds)||!s.plots.length||!s.hens.length||s.plots.length+s.hens.length+s.ponds.length>10000)throw Error('牧场设施数据无效');
 const dayOrNull=v=>v===null||validDate(v);const idOK=x=>x&&validInt(x.id)&&x.id>0;
 if(s.plots.some(x=>!idOK(x)||!(x.crop===null||Object.prototype.hasOwnProperty.call(crops,x.crop))||!validInt(x.growth)||x.growth>(x.crop==='apple'?3:2)||!dayOrNull(x.watered)||(x.legacyCorn!==undefined&&typeof x.legacyCorn!=='boolean'))||s.hens.some(x=>!idOK(x)||!validInt(x.eggs)||!dayOrNull(x.fed))||s.ponds.some(x=>!idOK(x)||typeof x.stocked!=='boolean'||!validInt(x.growth)||x.growth>3||!dayOrNull(x.fed)))throw Error('动植物数据无效');
 const barns=s.barns===undefined?[]:s.barns,cows=s.cows===undefined?[]:s.cows;
 if(!Array.isArray(barns)||!Array.isArray(cows)||barns.length+cows.length+s.plots.length+s.hens.length+s.ponds.length>10000||barns.some(x=>!idOK(x))||cows.some(x=>!idOK(x)||!validInt(x.growth)||x.growth>1||!validInt(x.milk)||!dayOrNull(x.fed))||cows.length>barns.length*2)throw Error('奶牛与牛栏数据无效');
 const validFlags=(v,dict)=>v===undefined||(v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,x])=>Object.prototype.hasOwnProperty.call(dict,k)&&typeof x==='boolean'));
 if(!validFlags(s.catalog,CATALOG)||!validFlags(s.decorOwned,DECOR))throw Error('图鉴或装饰数据无效');
 if(s.decorSlots!==undefined&&(!Array.isArray(s.decorSlots)||s.decorSlots.length!==6||s.decorSlots.some(k=>k!==null&&(!DECOR[k]||!s.decorOwned?.[k]))||new Set(s.decorSlots.filter(Boolean)).size!==s.decorSlots.filter(Boolean).length))throw Error('装饰布置无效');
 if(s.rulesVersion!==undefined&&s.rulesVersion!==2)throw Error('存档规则版本不支持');
 const ids=[...s.plots,...s.hens,...s.ponds,...barns,...cows].map(x=>x.id);if(new Set(ids).size!==ids.length||s.nextId<=Math.max(...ids))throw Error('设施编号有冲突');
 if(s.wrongWords!=null&&(typeof s.wrongWords!=='object'||Array.isArray(s.wrongWords)||Object.entries(s.wrongWords).some(([key,x])=>!x||!Object.prototype.hasOwnProperty.call(books,x.book)||typeof x.en!=='string'||!validInt(x.index)||!validInt(x.count)||!validDate(x.lastDay)||key!==x.book+'|'+canonical(x.en))))throw Error('错词数据无效');
 if(s.music!=null&&(typeof s.music.enabled!=='boolean'||!validInt(s.music.volume)||s.music.volume>100))throw Error('音乐设置无效');
 if(s.notification!=null&&(typeof s.notification.enabled!=='boolean'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.notification.time)))throw Error('提醒设置无效');
 return s;
}
function todo(s){
 return {water:s.plots.filter(p=>needsWater(p,s.lastDay)).length,
 chicken:s.hens.filter(h=>h.fed!==s.lastDay).length,
 fish:s.ponds.filter(p=>p.stocked&&p.growth<3&&p.fed!==s.lastDay).length,
 cow:s.cows.filter(c=>c.fed!==s.lastDay).length,
 harvest:s.plots.filter(cropReady).length+s.hens.filter(h=>h.eggs>0).length+s.ponds.filter(p=>p.stocked&&p.growth>=3).length+s.cows.filter(c=>c.milk>0).length};
}
const api={RES,EXPANSION,crops,DECOR,CATALOG,cropTarget,cropReady,cropYield,cropArt,needsWater,cowCapacity,feedCow,collectMilk,buyDecor,placeDecor,dateKey,newState,init,advance,buy,sell,expand,plant,water,harvest,feedHen,collectEgg,stock,feedFish,catchFish,currentWord,blanks,learn,reviewList,review,isNight,makeBackup,parseBackup,todo};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Ranch=api;
})(typeof window!=='undefined'?window:globalThis);
