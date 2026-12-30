/* Original local-first English Ranch beta model. */
(function(root){
'use strict';
const R='rice',G='gold';
const RES={
 cornSeed:{name:'玉米种子',cost:2,art:12},tomatoSeed:{name:'番茄种子',cost:2,art:13},appleSeed:{name:'苹果种子',cost:3,art:'appleSeed'},
 water:{name:'一壶水',cost:1,art:14},chickenFeed:{name:'鸡饲料',cost:2,art:'chickenFeed'},cowFeed:{name:'牛饲料',cost:3,art:'cowFeed'},
 dogFood:{name:'龙粮',goldCost:1,art:'dogFood'},fry:{name:'鱼苗',cost:3,art:10},fishFeed:{name:'鱼饲料',cost:2,art:'fishFeed'},
 corn:{name:'玉米',sale:1,art:3},tomato:{name:'番茄',sale:1,art:5},egg:{name:'鸡蛋',sale:1,art:8},fish:{name:'成鱼',sale:6,art:11},apple:{name:'苹果',sale:1,art:'apple'},milk:{name:'牛奶',sale:4,art:'milk'}
};
const EXPANSION={hen:{name:'购买母鸡',cost:10,art:7},plot:{name:'开垦农田',cost:10,art:0},pond:{name:'开垦鱼塘',cost:20,art:9},barn:{name:'扩建牛栏',cost:25,art:'barn'},cow:{name:'购买奶牛',cost:20,art:'cow'}};
const crops={
 corn:{seed:'cornSeed',label:'玉米',en:'Corn',art:[1,3],days:2,yield:2},
 tomato:{seed:'tomatoSeed',label:'番茄',en:'Tomato',art:[1,4,5],days:3,yield:3},
 apple:{seed:'appleSeed',label:'苹果',en:'Apple',art:['appleSeed','appleYoung','appleTree','appleRipe'],days:4,yield:5}
};
const DECOR={
 flowers:{name:'花卉花坛',en:'Flower bed',cost:5,art:'flowers',desc:'粉色和黄色小花，为牧场增添色彩'},
 bench:{name:'木质长椅',en:'Bench',cost:6,art:'bench',desc:'可在安全草地上自定义摆放'},
 lantern:{name:'暖光路灯',en:'Lantern',cost:8,art:'lantern',desc:'可在道路两侧选位，夜晚自动亮灯'},
 arch:{name:'花藤拱门',en:'Garden arch',cost:12,art:'arch',desc:'替换牧场南端原入口'},
 windmill:{name:'小风车',en:'Windmill',cost:16,art:'windmill',desc:'扩展牧场边缘草地，风车叶片动态转动'}
};
const DECOR_LIMITS={flowers:1,bench:2,lantern:6,arch:1,windmill:1};
const decorKey=id=>typeof id==='string'?id.split('#')[0]:'';
const decorCount=(s,k)=>Number(s.decorOwned?.[k]||0);
const decorInstance=(k,n)=>n===1?k:k+'#'+n;
const decorInstances=(s,k)=>Array.from({length:decorCount(s,k)},(_,i)=>decorInstance(k,i+1));
const ownsDecor=(s,id)=>!!DECOR[decorKey(id)]&&decorInstances(s,decorKey(id)).includes(id);
const CATALOG={
 corn:{name:'玉米',en:'Corn',type:'crop',art:3},tomato:{name:'番茄',en:'Tomato',type:'crop',art:5},apple:{name:'苹果',en:'Apple',type:'crop',art:'appleRipe'},
 hen:{name:'母鸡',en:'Hen',type:'animal',art:7},fish:{name:'鱼',en:'Fish',type:'animal',art:11},cow:{name:'奶牛',en:'Cow',type:'animal',art:'cow'}
};
const cropTarget=p=>!p.crop?0:p.crop==='corn'&&p.legacyCorn?2:crops[p.crop].days-1;
const cropYield=p=>p.crop==='corn'&&p.legacyCorn?3:crops[p.crop].yield;
const cropReady=p=>!!p.crop&&p.growth>=cropTarget(p);
const cropArt=p=>p.crop==='corn'&&p.legacyCorn?[1,2,3][Math.min(p.growth,2)]:crops[p.crop].art[Math.min(p.growth,cropTarget(p))];
const needsWater=(p,day)=>!!p.crop&&!cropReady(p)&&p.watered!==day;
const LIMITS={hen:5,pond:1,fish:5,barn:1,cow:3};
const cowCapacity=s=>s.barns.length?LIMITS.cow:0;
const fishList=s=>s.ponds.flatMap(p=>p.fish||[]);
const capacityReason=(s,key)=>key==='hen'&&s.hens.length>=LIMITS.hen?'鸡栏已满（5只）':key==='pond'&&s.ponds.length?'鱼塘已建成（仅1个）':key==='barn'&&s.barns.length?'牛栏已建成（仅1个）':key==='cow'&&!s.barns.length?'请先扩建牛栏':key==='cow'&&s.cows.length>=LIMITS.cow?'牛栏已满（3头）':null;
const decorType=id=>{const k=decorKey(id);return k==='arch'?'gate':k==='windmill'?'mill':k==='lantern'?'lamp':'lawn';};
function farmGeometry(s,previewKey=null){
 const nextPlotY=151+Math.floor(s.plots.length/2)*69,pondY=237;
 const baseHeight=Math.max(402,nextPlotY+120,pondY+76+75);
 const dairyBottom=baseHeight+(s.barns.length?106:0);
 const wind=!!s.decorPositions?.windmill||decorKey(previewKey)==='windmill';
 return {baseHeight,dairyBottom,height:dairyBottom+(wind?74:0)};
}
function decorSpots(s,previewKey=null){
 const {baseHeight,dairyBottom,height}=farmGeometry(s,previewKey);
 const spots=[{id:'gate',name:'牧场入口',type:'gate',x:160,y:height-16},
 {id:'lawn-left-a',name:'田边草地 · 左',type:'lawn',x:65,y:baseHeight-43},
 {id:'lawn-left-b',name:'田边草地 · 右',type:'lawn',x:111,y:baseHeight-43},
 {id:'lawn-right-a',name:'塘边草地 · 左',type:'lawn',x:209,y:baseHeight-43},
 {id:'lawn-right-b',name:'塘边草地 · 右',type:'lawn',x:257,y:baseHeight-43},
 {id:'mill-left',name:'牧场西南角',type:'mill',x:73,y:dairyBottom+36},
 {id:'mill-right',name:'牧场东南角',type:'mill',x:250,y:dairyBottom+36}];
 for(const [i,y] of [142,208,278].entries())for(const [side,x] of [['left',149],['right',172]])spots.push({id:'lamp-'+side+'-'+i,name:'道路'+(side==='left'?'左侧':'右侧')+' · '+(i+1),type:'lamp',x,y});
 return spots;
}
const validDecorSpots=(s,key)=>decorSpots(s,key).filter(v=>v.type===decorType(key));
const defaultDecorSpot=(s,key)=>validDecorSpots(s,key).find(v=>!Object.entries(s.decorPositions).some(([k,id])=>k!==key&&id===v.id))?.id||null;

const discover=(s,key)=>{if(CATALOG[key])s.catalog[key]=true};

const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const blankInventory=()=>Object.fromEntries(Object.keys(RES).map(k=>[k,0]));
const makePlot=id=>({id,crop:null,growth:0,watered:null});
const makeHen=id=>({id,fed:null,eggs:0});
const makePond=id=>({id,fish:[]});
const makeFish=id=>({id,growth:0,fed:null});
const makeCow=id=>({id,fed:null,growth:0,milk:0});
const newState=(day=dateKey())=>{const state={schema:1,rulesVersion:5,lastDay:day,rice:0,gold:0,items:blankInventory(),plots:[makePlot(1),makePlot(2)],hens:[makeHen(3)],ponds:[],barns:[],cows:[],catalog:{hen:true},decorOwned:{},decorPositions:{},merchant:{visits:{}},dog:newDog(),nextId:4,book:'3-2',cursor:{'3-2':0,'4-1':0},daily:{date:day,done:[]},totalWords:0,wrongWords:{},music:{enabled:true,volume:35},notification:{enabled:false,time:'19:00'}};syncMerchant(state);return state;};
const ok=(text,kind='ok')=>({ok:true,text,kind}),no=text=>({ok:false,text});
const int=n=>Math.max(0,Math.floor(Number(n)||0));
function init(saved,day=dateKey()){
 let s=saved&&saved.schema===1?saved:newState(day);
 s.items=Object.assign(blankInventory(),s.items||{});s.cursor=Object.assign({'3-2':0,'4-1':0},s.cursor||{});s.notification=Object.assign({enabled:false,time:'19:00'},s.notification||{});
 // Preserve corn planted before 1.2. Only migrate old saves once.
 if(s.rulesVersion===undefined){for(const p of s.plots||[])if(p.crop==='corn')p.legacyCorn=true;}
 s.barns=Array.isArray(s.barns)?s.barns:[];s.cows=Array.isArray(s.cows)?s.cows:[];
 s.catalog=Object.assign({},s.catalog||{});s.decorOwned=Object.assign({},s.decorOwned||{});
 if(![3,4,5].includes(s.rulesVersion)){
  // Consolidate old facilities and fully credit surplus purchases/products/feed.
  if(s.ponds.length){const old=s.ponds,all=[];
   for(const p of old){if(Array.isArray(p.fish))all.push(...p.fish);else if(p.stocked)all.push({id:s.nextId++,growth:p.growth,fed:p.fed});}
   s.gold+=(old.length-1)*EXPANSION.pond.cost;
   for(const f of all.slice(LIMITS.fish)){if(f.growth>=3)s.items.fish++;else{s.items.fry++;s.items.fishFeed+=f.growth+(f.fed===s.lastDay?1:0);}}
   s.ponds=[{id:old[0].id,fish:all.slice(0,LIMITS.fish)}];
  }
  s.gold+=Math.max(0,s.barns.length-1)*EXPANSION.barn.cost;s.barns=s.barns.slice(0,1);
  for(const h of s.hens.slice(LIMITS.hen)){s.gold+=EXPANSION.hen.cost;s.items.egg+=h.eggs+(h.fed===s.lastDay?1:0);}
  s.hens=s.hens.slice(0,LIMITS.hen);
  for(const c of s.cows.slice(cowCapacity(s))){s.gold+=EXPANSION.cow.cost;s.items.milk+=c.milk;s.items.cowFeed+=c.growth+(c.fed===s.lastDay?1:0);}
  s.cows=s.cows.slice(0,cowCapacity(s));
  if(s.decorOwned.stones)s.gold+=8;delete s.decorOwned.stones;
  const oldSlots=Array.isArray(s.decorSlots)?s.decorSlots:[];s.decorPositions={};
  for(const key of oldSlots)if(DECOR[key]&&s.decorOwned[key])s.decorPositions[key]=defaultDecorSpot(s,key);
  delete s.decorSlots;s.rulesVersion=3;
 }
 s.decorPositions=Object.assign({},s.decorPositions||{});
 if(![4,5].includes(s.rulesVersion)){
  // Convert permanent Boolean ownership into counts, retaining original placement.
  s.decorOwned=Object.fromEntries(Object.keys(DECOR).filter(k=>s.decorOwned[k]).map(k=>[k,1]));
  s.rulesVersion=4;
 }
 s.merchant=s.merchant&&typeof s.merchant.visits==='object'?s.merchant:{visits:{}};
 // 1.1 did not keep discovery history: reconstruct only from evidence still in the current save.
 for(const p of s.plots)if(p.crop)discover(s,p.crop);
 for(const k of Object.keys(crops))if(s.items[k]>0)discover(s,k);
 if(s.hens.length||s.items.egg>0)discover(s,'hen');if(fishList(s).length||s.items.fish>0)discover(s,'fish');if(s.cows.length||s.items.milk>0)discover(s,'cow');
 s.wrongWords=Object.assign({},s.wrongWords||{});s.music=Object.assign({enabled:true,volume:35},s.music||{});
 if(!s.daily||!Array.isArray(s.daily.done))s.daily={date:s.lastDay,done:[]};
 const hasDog=s.rulesVersion===5&&s.dog;if(!hasDog)delete s.dog;
 advance(s,day);if(!hasDog)s.dog=newDog();s.rulesVersion=5;syncMerchant(s);return s;
}
function advance(s,day){
 if(day<=s.lastDay)return false;
 const old=s.lastDay;
 for(const p of s.plots)if(p.crop&&!cropReady(p)&&p.watered===old)p.growth++;
 for(const h of s.hens)if(h.fed===old)h.eggs=int(h.eggs)+1;
 for(const c of s.cows)if(c.fed===old){c.growth++;if(c.growth>=2){c.growth=0;c.milk=int(c.milk)+1;}}
 for(const f of fishList(s))if(f.growth<3&&f.fed===old)f.growth++;
 if(s.dog)settleDog(s,old,day);s.lastDay=day;s.daily={date:day,done:[]};syncMerchant(s);return true;
}
function buy(s,key,n=1){
 const r=RES[key];if(!r||(!r.cost&&!r.goldCost))return no('没有这种资源');n=int(n);if(n<1)return no('请选择有效数量');
 const wallet=r.goldCost?G:R,cost=(r.goldCost||r.cost)*n;
 if(s[wallet]<cost)return no(wallet===G?'金币不够啦！':'米粒不够啦，去学习英语吧！');
 s[wallet]-=cost;s.items[key]+=n;return ok('购买成功：'+r.name+' × '+n);
}
function sell(s,key,n=1){
 const r=RES[key];if(!r?.sale)return no('这种物品不能出售');n=int(n);
 if(n<1||s.items[key]<n)return no('仓库里没有足够的商品');
 s.items[key]-=n;s[G]+=n*r.sale;return ok('出售成功，获得 '+n*r.sale+' 金币','gold');
}
function expand(s,key){
 const e=EXPANSION[key];if(!e)return no('没有这个项目');const blocked=capacityReason(s,key);if(blocked)return no(blocked);if(s[G]<e.cost)return no('金币不够，继续收获和出售吧！');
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
 const p=s.ponds.find(x=>x.id===id);if(!p)return no('请先开垦鱼塘');if(p.fish.length>=LIMITS.fish)return no('鱼塘已满（5条）');if(!s.items.fry)return no('没有鱼苗，请到市场兑换');
 s.items.fry--;p.fish.push(makeFish(s.nextId++));discover(s,'fish');return ok('鱼苗入塘啦！记得喂食');
}
function feedFish(s,id){
 const f=fishList(s).find(x=>x.id===id);if(!f||f.growth>=3)return no('暂时不需要喂食');if(f.fed===s.lastDay)return no('鱼儿今天已经吃饱啦');
 if(!s.items.fishFeed)return no('鱼饲料不足，请到市场兑换');
 s.items.fishFeed--;f.fed=s.lastDay;return ok('鱼儿吃饱啦，明天继续成长！','feed');
}
function feedPond(s,id){
 const p=s.ponds.find(x=>x.id===id),need=p?.fish.filter(f=>f.growth<3&&f.fed!==s.lastDay)||[];
 if(!need.length)return no('没有待喂食的鱼');if(s.items.fishFeed<need.length)return no('鱼饲料不足，需要 '+need.length+' 袋');
 for(const f of need)feedFish(s,f.id);return ok('已喂养 '+need.length+' 条鱼','feed');
}
function catchFish(s,id){
 const p=s.ponds.find(x=>x.fish.some(f=>f.id===id)),f=p?.fish.find(f=>f.id===id);if(!f||f.growth<3)return no('鱼儿还没有长大');
 s.items.fish++;p.fish=p.fish.filter(x=>x.id!==id);return ok('收获 1 条成鱼！','harvest');
}
function catchPond(s,id){const p=s.ponds.find(x=>x.id===id),ready=p?.fish.filter(f=>f.growth>=3)||[];
 if(!ready.length)return no('没有成熟的鱼');for(const f of ready)catchFish(s,f.id);return ok('收获 '+ready.length+' 条成鱼！','harvest');}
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
 const d=DECOR[key];if(!d)return no('没有这个装饰');const n=decorCount(s,key);
 if(n>=DECOR_LIMITS[key])return no('已达到 '+d.name+' 购买上限（'+DECOR_LIMITS[key]+' 件）');
 if(s[G]<d.cost)return no('金币不够啦！');
 s[G]-=d.cost;s.decorOwned[key]=n+1;const id=decorInstance(key,n+1);s.decorPositions[id]=defaultDecorSpot(s,id);
 return ok('已购买'+d.name+'（'+(n+1)+'/'+DECOR_LIMITS[key]+'）','gold');
}
function placeDecor(s,id,slot){
 const key=decorKey(id);if(!ownsDecor(s,id))return no('请先购买此装饰');
 if(slot===null){s.decorPositions[id]=null;return ok('装饰已收起，可随时免费摆回');}
 if(!validDecorSpots(s,id).some(v=>v.id===slot))return no('这里不能摆放该装饰，请选择合适位置');
 if(Object.entries(s.decorPositions).some(([k,v])=>k!==id&&v===slot))return no('这里已经有其他装饰');
 if(s.decorPositions[id]===slot)return no('已经摆在这里');
 s.decorPositions[id]=slot;return ok('已布置'+DECOR[key].name);
}
// Loyal dragon: perpetual companion, a three-calendar-day food bag; rewards settle only
// for days on which food was actually available. Never create resources in the animation.
const DOG_COMMANDS={'sit':{action:'sit',label:'坐下'},'stay':{action:'stay',label:'别动'},'come back home':{action:'home',label:'回龙屋'},'go have fun':{action:'roam',label:'自由玩耍'}};
const DOG_LEVELS=[0,3,12,24];
const newDog=()=>({name:'',foodDays:3,affinity:3,petDay:null,voiceDay:null,command:'roam',lastReward:0,rewardDay:null,totalFound:0});
const dogName=s=>s.dog.name||'小龙';
const dogLevel=s=>s.dog.affinity>=24?3:s.dog.affinity>=12?2:s.dog.affinity>=3?1:0;
const dogSleeping=hour=>hour>=21||hour<8;
const dogMode=(s,hour)=>dogSleeping(hour)?'sleep':!s.dog.foodDays?'hungry':s.dog.command;
const dogIncrease=(s,n)=>{s.dog.affinity=Math.min(24,s.dog.affinity+n);};
function renameDog(s,name){
 const v=String(name).trim();if(!v||[...v].length>12||/[<>\x00-\x1f\x7f]/.test(v))return no('请输入1–12个字符的名字');
 s.dog.name=v;return ok('新朋友 '+v+' 来到牧场！');
}
function feedDog(s){
 if(s.dog.foodDays>0)return no('还有 '+s.dog.foodDays+' 天龙粮，不需要提前拆新袋');
 if(!s.items.dogFood)return no('龙粮不足，去市场购买吧');
 s.items.dogFood--;s.dog.foodDays=3;dogIncrease(s,1);return ok(dogName(s)+'吃饱啦！一袋能吃3天','feed');
}
function petDog(s,hour){
 if(dogSleeping(hour))return no('小龙睡着了，明早再来陪它玩吧');
 if(!s.dog.foodDays)return no(dogName(s)+'饿了，先喂它再一起玩吧');
 if(s.dog.petDay===s.lastDay)return ok(dogName(s)+'摇了摇尾巴！今天的抚摸好感已增加');
 s.dog.petDay=s.lastDay;dogIncrease(s,1);return ok('抚摸成功，好感度 +1！');
}
function normalizeDogSpeech(v){return String(v||'').toLowerCase().replace(/[^a-z\s]/g,' ').trim().replace(/\s+/g,' ');}
function matchDogCommand(v){const q=normalizeDogSpeech(v);return Object.prototype.hasOwnProperty.call(DOG_COMMANDS,q)?q:null;}
function commandDog(s,phrase,hour,voice=false){
 const q=matchDogCommand(phrase);if(!q)return no('没有听懂这个指令，再试一次吧');
 if(dogSleeping(hour))return no('小龙已经睡觉了，08:00后再玩吧');
 const cmd=DOG_COMMANDS[q];if(!s.dog.foodDays&&cmd.action!=='home')return no(dogName(s)+'饿了，不想玩。先喂食吧');
 s.dog.command=cmd.action;let gained=false;
 if(voice&&s.dog.foodDays&&s.dog.voiceDay!==s.lastDay){s.dog.voiceDay=s.lastDay;dogIncrease(s,1);gained=true;}
 return ok(dogName(s)+'：'+cmd.label+(gained?' · 英语互动好感 +1！':'！'));
}
function settleDog(s,old,day){
 const d=s.dog;
 // UTC dates encode the local calendar days; daylight-saving changes do not alter count.
 const elapsed=Math.max(0,Math.round((Date.parse(day+'T00:00:00Z')-Date.parse(old+'T00:00:00Z'))/86400000));
 if(!elapsed)return;
 const fed=Math.min(elapsed,d.foodDays),reward=fed*dogLevel(s);
 d.foodDays-=fed;d.affinity=Math.max(0,d.affinity-2*(elapsed-fed));
 s.rice+=reward;d.totalFound+=reward;d.lastReward=reward;d.rewardDay=day;d.command='roam';
}
// A weekend visit is anchored to Saturday. Dates are local calendar dates, not elapsed hours.
const dateFromKey=day=>{const [y,m,d]=day.split('-').map(Number);return new Date(y,m-1,d,12);};
const shiftDate=(day,n)=>{const d=dateFromKey(day);d.setDate(d.getDate()+n);return dateKey(d);};
const dayOfWeek=day=>dateFromKey(day).getDay();
const weekendKey=day=>dayOfWeek(day)===6?day:dayOfWeek(day)===0?shiftDate(day,-1):null;
const nextWeekend=day=>shiftDate(day,(6-dayOfWeek(day)+7)%7||7);
const cropCycleCost=k=>RES[crops[k].seed].cost+(crops[k].days-1)*RES.water.cost;
const MERCHANT_RICE_COST=35;
const LEGACY_RECIPES=[[4,5,3],[6,2,4],[8,2,3],[2,8,2],[0,8,3],[10,5,0],[4,2,5],[0,5,5]];
const RECIPES=[[1,2,4],[3,2,3],[5,2,2],[7,2,1],[1,5,2],[3,5,1],[5,5,0],[9,2,0]];
const ORDER_KEYS=['corn','tomato','apple'];
const recipeCost=r=>r.reduce((v,n,i)=>v+n*cropCycleCost(ORDER_KEYS[i]),0);
// Legacy pending orders can be reduced without requiring any NEW crop or changing
// the crop used in the existing English answer. Zero-corn orders have even cost;
// in that case use 34 rather than add corn just to reach 35.
function reducedRecipe(week,old){
 let choices=[],best=0,first=old.findIndex(n=>n>0);
 for(let a=0;a<=old[0];a++)for(let b=0;b<=old[1];b++)for(let c=0;c<=old[2];c++){
  const r=[a,b,c],cost=recipeCost(r);if(cost>MERCHANT_RICE_COST||r[first]===0)continue;
  if(cost>best){best=cost;choices=[];}if(cost===best)choices.push(r);
 }
 return choices[hash(week+'|reduced')%choices.length];
}
// New orders use exactly 35 rice in complete harvest batches; legacy recipes
// remain available solely to validate backups and reduce unfinished old orders.
function buildOrder(week,mode='new'){
 const previous=LEGACY_RECIPES[hash(week+'|recipe')%LEGACY_RECIPES.length];
 const recipe=mode==='legacy'?previous:mode==='reduced'?reducedRecipe(week,previous):RECIPES[hash(week+'|recipe')%RECIPES.length];
 const items=Object.fromEntries(ORDER_KEYS.map((k,i)=>[k,recipe[i]*crops[k].yield]).filter(([k,n])=>n>0));
 const base=Object.entries(items).reduce((v,[k,n])=>v+n*RES[k].sale,0);
 const low=Math.ceil(base*1.2),high=Math.floor(base*1.3);
 const payout=low+hash(week+'|price')%(high-low+1);
 return {week,items,riceCost:recipeCost(recipe),base,payout,deliveryStart:shiftDate(week,7),deliveryEnd:shiftDate(week,8),accepted:false,delivered:false,quiz:{index:0,errors:0,failed:false,rewarded:false}};
}
function syncMerchant(s){
 if(!s.merchant||!s.merchant.visits)s.merchant={visits:{}};
 const week=weekendKey(s.lastDay);
 // Reduce only actionable old orders, leaving completed/expired history intact.
 for(const [key,o] of Object.entries(s.merchant.visits)){
  if(o.riceCost===50&&!o.delivered&&(key===week||o.accepted&&s.lastDay<=o.deliveryEnd)){
   const smaller=buildOrder(key,'reduced');
   Object.assign(o,{items:smaller.items,riceCost:smaller.riceCost,base:smaller.base,payout:smaller.payout});
  }
 }
 if(week&&!s.merchant.visits[week])s.merchant.visits[week]=buildOrder(week);
 return week?s.merchant.visits[week]:null;
}
const currentMerchant=s=>{const week=weekendKey(s.lastDay);return week?s.merchant?.visits?.[week]||null:null;};
const outstandingOrders=s=>Object.values(s.merchant?.visits||{}).filter(o=>o.accepted&&!o.delivered&&s.lastDay<=o.deliveryEnd).sort((a,b)=>a.week.localeCompare(b.week));
const orderDeliverable=(s,o)=>!!o&&o.accepted&&!o.delivered&&s.lastDay>=o.deliveryStart&&s.lastDay<=o.deliveryEnd;
const orderReady=(s,o)=>Object.entries(o.items).every(([k,n])=>s.items[k]>=n);
const orderBonus=o=>((o.payout-o.base)*100/o.base).toFixed(1);
const itemEnglish=(key,n)=>n+' '+(key==='corn'?(n===1?'ear':'ears')+' of corn':key==='tomato'?(n===1?'tomato':'tomatoes'):(n===1?'apple':'apples'));
function merchantQuestions(o){
 const need=Object.entries(o.items).map(([k,n])=>itemEnglish(k,n)),first=Object.entries(o.items)[0],product=first[0]==='corn'?'corn':first[0]==='tomato'?'tomatoes':'apples';
 const list=need.length===1?need[0]:need.slice(0,-1).join(', ')+' and '+need[need.length-1];
 return [
 {question:'Hello! Next week, I need '+list+'. Can you help me?',hint:'你好！下周我需要这些作物。你能帮我吗？',before:'Yes, I can ',word:'help',after:' you.',meaning:'是的，我可以帮您。'},
 {question:'What can you bring me?',hint:'你可以带什么给我？',before:'I can bring you ',word:product,after:'.',meaning:'我可以给您带'+crops[first[0]].label+'。'},
 {question:'When can you bring the crops?',hint:'你什么时候可以把作物带来？',before:'Next ',word:'weekend',after:'.',meaning:'下个周末。'}
 ];
}
const merchantQuizDone=o=>o.quiz.index>=3||o.quiz.failed;
function merchantBlanks(o){const q=merchantQuestions(o)[o.quiz.index];if(!q)return [];return blanks(q.word,o.week+'|merchant|'+o.quiz.index);}
function answerMerchant(s,week,answer,expectedIndex){
 const o=currentMerchant(s);if(!o||o.week!==week)return no('商人已离开，请等下周末');
 if(merchantQuizDone(o))return no('本周对话已经结束');
 if(expectedIndex!==undefined&&expectedIndex!==o.quiz.index)return no('题目已更新，请重新查看');
 const q=merchantQuestions(o)[o.quiz.index],letters=merchantBlanks(o),expected=letters.map(i=>q.word[i]).join('');
 const raw=String(answer).toLowerCase().trim();if(!/^[a-z]+$/.test(raw)||raw.length!==letters.length)return no('请填好全部缺失字母');
 if(raw!==expected){o.quiz.errors++;if(o.quiz.errors>=3){o.quiz.failed=true;return no('三次机会已用完，正确单词是 '+q.word+'。仍可接受订单。');}
  return no('再试一次！本题还剩 '+(3-o.quiz.errors)+' 次机会');
 }
 o.quiz.index++;o.quiz.errors=0;
 if(o.quiz.index===3){if(!o.quiz.rewarded){o.quiz.rewarded=true;s.rice+=20;}return ok('英语对话完成！获得20颗米粒','rice');}
 return ok('回答正确！继续对话');
}
function acceptOrder(s,week){
 const o=currentMerchant(s);if(!o||o.week!==week)return no('只能在商人来访的周末接单');
 if(o.accepted)return no('已接订单');if(!merchantQuizDone(o))return no('请先完成本周英语对话');
 o.accepted=true;return ok('订单已接受，下周末来交货！');
}
function deliverOrder(s,week){
 const o=s.merchant?.visits?.[week];if(!orderDeliverable(s,o))return no('订单未到交货周末或已经结束');
 if(!orderReady(s,o))return no('农作物还没有备齐，暂不能打包出售');
 for(const [k,n] of Object.entries(o.items))s.items[k]-=n;
 s.gold+=o.payout;o.delivered=true;return ok('商人收购成功！获得 '+o.payout+' 金币','gold');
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
 if(s.plots.some(x=>!idOK(x)||!(x.crop===null||Object.prototype.hasOwnProperty.call(crops,x.crop))||!validInt(x.growth)||x.growth>(x.crop==='apple'?3:2)||!dayOrNull(x.watered)||(x.legacyCorn!==undefined&&typeof x.legacyCorn!=='boolean'))||s.hens.some(x=>!idOK(x)||!validInt(x.eggs)||!dayOrNull(x.fed))||s.ponds.some(x=>!idOK(x)||(s.rulesVersion>=3?(!Array.isArray(x.fish)||x.fish.length>LIMITS.fish||x.fish.some(f=>!idOK(f)||!validInt(f.growth)||f.growth>3||!dayOrNull(f.fed))):(typeof x.stocked!=='boolean'||!validInt(x.growth)||x.growth>3||!dayOrNull(x.fed)))))throw Error('动植物数据无效');
 const barns=s.barns===undefined?[]:s.barns,cows=s.cows===undefined?[]:s.cows;
 if(!Array.isArray(barns)||!Array.isArray(cows)||barns.length+cows.length+s.plots.length+s.hens.length+s.ponds.length>10000||barns.some(x=>!idOK(x))||cows.some(x=>!idOK(x)||!validInt(x.growth)||x.growth>1||!validInt(x.milk)||!dayOrNull(x.fed))||(s.rulesVersion>=3?(s.ponds.length>1||s.hens.length>LIMITS.hen||barns.length>1||cows.length>(barns.length?LIMITS.cow:0)):cows.length>barns.length*2))throw Error('奶牛与牛栏数据无效');
 const validFlags=(v,dict)=>v===undefined||(v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,x])=>Object.prototype.hasOwnProperty.call(dict,k)&&typeof x==='boolean'));
 if(!validFlags(s.catalog,CATALOG))throw Error('图鉴数据无效');
 if([4,5].includes(s.rulesVersion)){
  if(!s.decorOwned||typeof s.decorOwned!=='object'||Array.isArray(s.decorOwned)||Object.entries(s.decorOwned).some(([k,v])=>!Object.prototype.hasOwnProperty.call(DECOR_LIMITS,k)||!Number.isInteger(v)||v<1||v>DECOR_LIMITS[k]))throw Error('装饰数量无效');
  const pos=s.decorPositions;if(!pos||typeof pos!=='object'||Array.isArray(pos)||Object.entries(pos).some(([id,v])=>!ownsDecor(s,id)||(v!==null&&!validDecorSpots(s,id).some(x=>x.id===v)))||new Set(Object.values(pos).filter(Boolean)).size!==Object.values(pos).filter(Boolean).length)throw Error('装饰摆放位置无效');
  if(!s.merchant||!s.merchant.visits||typeof s.merchant.visits!=='object'||Array.isArray(s.merchant.visits))throw Error('商人存档无效');
  for(const [week,o] of Object.entries(s.merchant.visits)){
   if(!validDate(week)||weekendKey(week)!==week||week>s.lastDay||!o||o.week!==week)throw Error('商人日期无效');
   const expected=['new','legacy','reduced'].map(mode=>buildOrder(week,mode)).find(e=>JSON.stringify(o.items)===JSON.stringify(e.items)&&o.base===e.base&&o.payout===e.payout&&o.riceCost===e.riceCost&&o.deliveryStart===e.deliveryStart&&o.deliveryEnd===e.deliveryEnd),q=o.quiz;
   if(!expected||typeof o.accepted!=='boolean'||typeof o.delivered!=='boolean'||!q||!Number.isInteger(q.index)||q.index<0||q.index>3||!Number.isInteger(q.errors)||q.errors<0||q.errors>3||typeof q.failed!=='boolean'||typeof q.rewarded!=='boolean'||q.failed!==(q.errors===3)||q.rewarded!==(q.index===3)||q.failed&&q.rewarded||o.accepted&&!merchantQuizDone(o)||o.delivered&&(!o.accepted||s.lastDay<o.deliveryStart))throw Error('商人订单数据无效');
  }
 }else{
  if(!validFlags(s.decorOwned,s.rulesVersion===3?DECOR:{...DECOR,stones:true}))throw Error('装饰数据无效');
  if(s.decorSlots!==undefined&&(!Array.isArray(s.decorSlots)||s.decorSlots.length!==6||s.decorSlots.some(k=>k!==null&&(!(DECOR[k]||k==='stones')||!s.decorOwned?.[k]))||new Set(s.decorSlots.filter(Boolean)).size!==s.decorSlots.filter(Boolean).length))throw Error('装饰布置无效');
  if(s.rulesVersion===3){const pos=s.decorPositions;if(!pos||typeof pos!=='object'||Array.isArray(pos)||Object.entries(pos).some(([k,v])=>!DECOR[k]||!s.decorOwned?.[k]||(v!==null&&!validDecorSpots(s,k).some(x=>x.id===v)))||new Set(Object.values(pos).filter(Boolean)).size!==Object.values(pos).filter(Boolean).length)throw Error('装饰摆放位置无效');}
 }
 if(s.rulesVersion===5){const d=s.dog;const dateOK=v=>v===null||(validDate(v)&&v<=s.lastDay);if(!d||typeof d.name!=='string'||[...d.name].length>12||/[<>\x00-\x1f\x7f]/.test(d.name)||!Number.isInteger(d.foodDays)||d.foodDays<0||d.foodDays>3||!Number.isInteger(d.affinity)||d.affinity<0||d.affinity>24||!dateOK(d.petDay)||!dateOK(d.voiceDay)||!dateOK(d.rewardDay)||!['roam','sit','stay','home'].includes(d.command)||!validInt(d.lastReward)||d.lastReward>9||!validInt(d.totalFound)||d.totalFound<d.lastReward)throw Error('小龙存档数据无效');}
 if(s.rulesVersion!==undefined&&![2,3,4,5].includes(s.rulesVersion))throw Error('存档规则版本不支持');
 const ids=[...s.plots,...s.hens,...s.ponds,...barns,...cows,...(s.rulesVersion>=3?fishList(s):[])].map(x=>x.id);if(new Set(ids).size!==ids.length||s.nextId<=Math.max(...ids))throw Error('设施编号有冲突');
 if(s.wrongWords!=null&&(typeof s.wrongWords!=='object'||Array.isArray(s.wrongWords)||Object.entries(s.wrongWords).some(([key,x])=>!x||!Object.prototype.hasOwnProperty.call(books,x.book)||typeof x.en!=='string'||!validInt(x.index)||!validInt(x.count)||!validDate(x.lastDay)||key!==x.book+'|'+canonical(x.en))))throw Error('错词数据无效');
 if(s.music!=null&&(typeof s.music.enabled!=='boolean'||!validInt(s.music.volume)||s.music.volume>100))throw Error('音乐设置无效');
 if(s.notification!=null&&(typeof s.notification.enabled!=='boolean'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.notification.time)))throw Error('提醒设置无效');
 return s;
}
function todo(s){
 return {dog:s.dog&&!s.dog.foodDays?1:0,water:s.plots.filter(p=>needsWater(p,s.lastDay)).length,
 chicken:s.hens.filter(h=>h.fed!==s.lastDay).length,
 fish:fishList(s).filter(p=>p.growth<3&&p.fed!==s.lastDay).length,
 cow:s.cows.filter(c=>c.fed!==s.lastDay).length,
 harvest:s.plots.filter(cropReady).length+s.hens.filter(h=>h.eggs>0).length+fishList(s).filter(p=>p.growth>=3).length+s.cows.filter(c=>c.milk>0).length};
}
const api={MERCHANT_RICE_COST,DOG_COMMANDS,DOG_LEVELS,newDog,dogName,dogLevel,dogSleeping,dogMode,renameDog,feedDog,petDog,matchDogCommand,commandDog,DECOR_LIMITS,decorKey,decorCount,decorInstance,decorInstances,ownsDecor,weekendKey,nextWeekend,shiftDate,syncMerchant,currentMerchant,outstandingOrders,orderDeliverable,orderReady,orderBonus,merchantQuestions,merchantBlanks,merchantQuizDone,answerMerchant,acceptOrder,deliverOrder,buildOrder,itemEnglish,LIMITS,capacityReason,fishList,feedPond,catchPond,farmGeometry,decorSpots,validDecorSpots,defaultDecorSpot,decorType,RES,EXPANSION,crops,DECOR,CATALOG,cropTarget,cropReady,cropYield,cropArt,needsWater,cowCapacity,feedCow,collectMilk,buyDecor,placeDecor,dateKey,newState,init,advance,buy,sell,expand,plant,water,harvest,feedHen,collectEgg,stock,feedFish,catchFish,currentWord,blanks,learn,reviewList,review,isNight,makeBackup,parseBackup,todo};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Ranch=api;
})(typeof window!=='undefined'?window:globalThis);
