'use strict';
const M=Ranch,D=RanchDev, KEY='english_ranch_v1', $=id=>document.getElementById(id);
let stored;try{
 const raw=localStorage.getItem(KEY);stored=JSON.parse(raw||'null');
 if(raw&&stored?.schema===1&&stored.rulesVersion!==3&&!localStorage.getItem(KEY+'_before_v122'))localStorage.setItem(KEY+'_before_v122',raw);
}catch(_){}
let state=M.init(stored),guideTab='crop',learnMode='daily',reviewKey='',reviewStage='listen',reviewHeard=false,page='farm',tab='buy',quizStage='listen',quizKey='',heard=false,wordAudio=null,toastTimer=null,anim=null;
let dev=null,realState=null,placingDecor=null;
const testFlag=k=>!!dev?.flags[k];
const canGold=n=>testFlag('free')||state.gold>=n;
const nightNow=()=>D.isNight(dev);
const E=(t,c,txt)=>{const el=document.createElement(t);if(c)el.className=c;if(txt!==undefined)el.textContent=txt;return el};
const pos=i=>((i%4)*100/3)+'% '+(Math.floor(i/4)*100/3)+'%';
function sprite(i,cls=''){const el=E('div','art '+cls);if(['cow','appleRipe','milk','barn'].includes(i)){el.style.backgroundImage='url(illustrations/'+i+'.jpg)';el.style.backgroundSize='contain';el.style.backgroundPosition='center';el.classList.add('hand-art')}else if(typeof i==='string'){el.style.backgroundImage='url(icons12/'+i+'.png)';el.style.backgroundSize='contain';el.style.backgroundPosition='center';el.classList.add('pixel-art')}else el.style.backgroundPosition=pos(i);el.setAttribute('aria-hidden','true');return el;}
function hydrate(){document.querySelectorAll('[data-art]').forEach(el=>el.style.backgroundPosition=pos(Number(el.dataset.art)));}
function store(){
 if(dev)return; // Test state is memory-only. Never touch real saves or native care reminders.
 localStorage.setItem(KEY,JSON.stringify(state));
 if(window.FarmBridge){const t=M.todo(state);try{FarmBridge.syncCare(state.lastDay,t.water+t.chicken+t.fish+t.cow,t.harvest,state.hens.length+state.cows.length+state.plots.filter(p=>p.crop&&!M.cropReady(p)).length+M.fishList(state).filter(f=>f.growth<3).length);}catch(_){}}
}
function dateRefresh(){if(dev)return false;if(M.advance(state,M.dateKey())){quizStage='listen';quizKey='';heard=false;stopAudio();store();return true;}return false;}
function toast(text,bad=false){const el=$('toast');el.textContent=text;el.classList.toggle('error',bad);el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200);}
function walletBounce(kind){let el=document.querySelector(kind==='gold'?'.wallet.gold':'.wallet.rice');el.classList.remove('bounce');void el.offsetWidth;el.classList.add('bounce')}
function act(fn,args,actionId=null){dateRefresh();const r=dev?D.act(dev,fn,args):fn(state,...args);if(r.ok){anim=actionId;store();render();if(actionId!=null)world.flash(actionId,r.kind);if(r.kind==='gold'||r.kind==='rice')walletBounce(r.kind);toast(r.text);}else toast(r.text,true);return r;}
function showPage(id,marketTab){if(!['farm','learn','market','bag'].includes(id))return;dateRefresh();if(id!=='learn')stopAudio();if(id!=='farm'&&placingDecor){placingDecor=null;world.setPlacement(null);}page=id;if(marketTab)tab=marketTab;
 document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===id+'Page'));document.querySelectorAll('.bottom-nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===id);b.setAttribute('aria-current',b.dataset.page===id?'page':'false')});render();window.scrollTo(0,0);
}
function render(){dateRefresh();$('devBadge').hidden=!dev;$('placementBar').hidden=!placingDecor||page!=='farm';if(placingDecor)$('placementLabel').textContent='选择'+M.DECOR[placingDecor].name+'的绿色位置';document.body.classList.toggle('farm-mode',page==='farm');world.setActive(page==='farm'&&!document.hidden);$('dayLabel').textContent=state.lastDay.replace(/-/g,' · ');$('rice').textContent=state.rice;$('gold').textContent=state.gold;
 const t=M.todo(state);$('careDot').hidden=!(t.water+t.chicken+t.fish+t.cow+t.harvest);
 if(page==='farm')renderFarm();else if(page==='learn')renderQuiz();else if(page==='market')renderMarket();else renderBag();
}
function button(label,fn,cls='primary',disabled=false){const b=E('button',cls,label);b.type='button';b.disabled=disabled;b.onclick=fn;return b;}
const world=RanchWorld.mount($('farmCanvas'),openFarmObject,nightNow);
function renderFarm(){
 updateDayPhase();
 const t=M.todo(state),n=t.water+t.chicken+t.fish+t.cow+t.harvest;
 $('farmStats').textContent=state.plots.length+'田 · 鸡 '+state.hens.length+'/5'+(state.ponds.length?' · 鱼 '+M.fishList(state).length+'/5':'')+(state.barns.length?' · 牛 '+state.cows.length+'/3':'');
 $('careCount').textContent=n?String(n):'✓';$('careSummary').textContent=n?'今日照料':'照料完成';$('careBtn').classList.toggle('all-done',!n);
 $('farmLearnCount').textContent=state.daily.done.length+'/10';
 world.setState(state);
 anim=null;
}
function marketLink(body,key='buy',label='前往市场'){
 body.append(button(label,()=>{closeModal();showPage('market',key)},'outline wide'));
}
function farmAction(body,label,fn,id,resource=null,disabled=false){
 const lacks=resource&&!state.items[resource];
 body.append(button(label,()=>{const r=act(fn,[id],id);if(r.ok)closeModal()},'primary wide',!!disabled||!!lacks));
 if(lacks){body.append(E('p','sheet-note','所需资源不足：'+M.RES[resource].name));marketLink(body,'buy','去市场兑换');}
}
function detail(body,art,status,desc,progress){
 const row=E('div','world-detail');const info=E('div');info.append(E('b','',status),E('p','sheet-note',desc));row.append(sprite(art),info);body.append(row);
 if(progress!=null){const track=E('div','track');const fill=E('i');fill.style.width=progress+'%';track.append(fill);body.append(track);}
}
function openFarmObject(hit){
 if(placingDecor){if(hit.type!=='decorSpot'||hit.occupied){toast('请选择绿标空位，不能放入农田、鱼塘或道路中央',true);return;}
  const key=placingDecor;if(state.decorPositions[key]===hit.id){cancelPlacement();toast('已在这个位置');return;}
  const r=act(M.placeDecor,[key,hit.id]);if(r.ok){cancelPlacement();world.focusArea('decor',hit.id);}return;
 }
 dateRefresh();render();
 const id=hit.id;
 if(hit.type==='house'){closeModal();showPage('learn');return}
 if(hit.type==='expandPlot'||hit.type==='expandPond'||hit.type==='expandBarn'){
  const key=hit.type==='expandPlot'?'plot':hit.type==='expandPond'?'pond':'barn',e=M.EXPANSION[key],body=openModal(e.name);
  detail(body,e.art,e.cost+' 金币',key==='barn'?'牛栏位于牧场下方，扩建后沿中央小路继续往下即可到达。牛栏最多建1个，可养3头奶牛。':'扩建后，新设施会自动出现在你的牧场地图中。');
  body.append(E('p','sheet-note','目前拥有 '+state.gold+' 金币'));
  body.append(button(canGold(e.cost)?'确认扩建':'金币不足',()=>purchaseExpansion(key),'primary wide',!canGold(e.cost)));marketLink(body,'expand','查看所有扩建项目');return;
 }
 if(hit.type==='coop'){openCoop();return}
 if(hit.type==='decor'){openDecorItem(hit.key);return}
 if(hit.type==='fish'){openFish(id);return}
 if(hit.type==='barn'){openBarn(id);return}
 if(hit.type==='cow'){openCow(id);return}
 if(hit.type==='plot'){
  const p=state.plots.find(p=>p.id===id);if(!p)return;
  if(!p.crop){openSeeds(id);return;}
  const i=state.plots.indexOf(p),c=M.crops[p.crop],ready=M.cropReady(p),wet=p.watered===state.lastDay,body=openModal('农田 '+(i+1)+' · '+c.label);
  detail(body,M.cropArt(p),ready?'成熟啦！':'成长第 '+(p.growth+1)+' / '+(M.cropTarget(p)+1)+' 天',ready?'收获 '+M.cropYield(p)+' 个果实，农田可以重新播种。':wet?'今天已经浇水，明天就会继续成长。':'今天还需要浇一次水。',(p.growth+1)/(M.cropTarget(p)+1)*100);
  if(p.legacyCorn)body.append(E('p','sheet-note','升级前已经种下的玉米仍按旧规则收成；下一轮采用2天收2个的新规则。'));
  if(ready)farmAction(body,'收获 ×'+M.cropYield(p),M.harvest,id);else farmAction(body,wet?'✓ 已浇水':'浇水 ×1',M.water,id,wet?null:'water',wet);
  return;
 }
 if(hit.type==='hen'){
  const h=state.hens.find(h=>h.id===id);if(!h)return;const fed=h.fed===state.lastDay,body=openModal('小母鸡 '+(state.hens.indexOf(h)+1));
  detail(body,h.eggs?8:7,fed?'小鸡吃饱了':'小鸡饿啦',h.eggs?'有 '+h.eggs+' 颗鸡蛋等待收取。':fed?'明天会产下鸡蛋。':'每天喂一袋鸡饲料，第二天产蛋。');
  if(h.eggs)farmAction(body,'收蛋 ×'+h.eggs,M.collectEgg,id);
  farmAction(body,fed?'✓ 已喂食':'喂食 ×1',M.feedHen,id,fed?null:'chickenFeed',fed);
  return;
 }
 if(hit.type==='pond'){openPond(id);return;}
}
function openPond(id){
 const p=state.ponds.find(x=>x.id===id);if(!p)return;const body=openModal('鱼塘 · '+p.fish.length+'/5 条');
 const ready=p.fish.filter(f=>f.growth>=3).length,need=p.fish.filter(f=>f.growth<3&&f.fed!==state.lastDay).length;
 detail(body,9,'鱼塘容量 '+p.fish.length+'/5','每条鱼独立成长。当天每条未成熟鱼需1袋饲料；成熟后可收获。');
 const repeat=(fn,label,disabled)=>body.append(button(label,()=>{const r=act(fn,[id],id);if(r.ok)openPond(id)},'primary wide',disabled));
 repeat(M.stock,p.fish.length>=5?'鱼塘已满':'放入鱼苗 ×1',p.fish.length>=5||!state.items.fry);
 if(need)repeat(M.feedPond,'全部喂食 · '+need+' 袋',state.items.fishFeed<need);
 if(ready)repeat(M.catchPond,'全部收获 · '+ready+' 条',false);
 if(!state.items.fry&&p.fish.length<5)marketLink(body,'buy','兑换鱼苗');
 if(need&&state.items.fishFeed<need)marketLink(body,'buy','兑换鱼饲料');
 p.fish.forEach((f,i)=>worldListRow(body,'鱼 '+(i+1),f.growth>=3?'成熟 · 可以收获':'第 '+(f.growth+1)+'/4天 · '+(f.fed===state.lastDay?'已喂食':'待喂食'),{type:'fish',id:f.id}));
}
function openFish(id){
 const f=M.fishList(state).find(x=>x.id===id);if(!f)return;
 const pond=state.ponds.find(x=>x.fish.includes(f)),ready=f.growth>=3,fed=f.fed===state.lastDay,body=openModal('鱼 '+(pond.fish.indexOf(f)+1)+' · Fish');
 detail(body,ready?11:10,ready?'成熟啦！':'成长第 '+(f.growth+1)+'/4 天',ready?'收获1条成鱼，售价6金币。':fed?'今天已经喂食，明天继续成长。':'今天需喂食1袋鱼饲料。',(f.growth+1)/4*100);
 const rbtn=(fn,label,disabled)=>body.append(button(label,()=>{if(act(fn,[id],pond.id).ok)openPond(pond.id)},'primary wide',disabled));
 if(ready)rbtn(M.catchFish,'收获成鱼',false);else rbtn(M.feedFish,fed?'✓ 已喂食':'喂食 ×1 袋',fed||!state.items.fishFeed);
 if(!ready&&!fed&&!state.items.fishFeed)marketLink(body,'buy','兑换鱼饲料');
 body.append(button('返回鱼塘',()=>openPond(pond.id),'outline wide'));
}
function worldListRow(body,title,note,hit){
 const row=E('button','world-list-row');row.type='button';const desc=E('div');desc.append(E('b','',title),E('small','',note));row.append(desc,E('span','','›'));row.onclick=()=>openFarmObject(hit);body.append(row);
}
function openCoop(){
 const body=openModal('小鸡舍 · '+state.hens.length+'/5 只母鸡');
 state.hens.forEach((h,i)=>worldListRow(body,'母鸡 '+(i+1),(h.fed===state.lastDay?'已喂食':'待喂食')+(h.eggs?' · '+h.eggs+' 颗蛋可收':''),{type:'hen',id:h.id}));
 if(state.hens.length<5)marketLink(body,'expand','购买更多母鸡');else body.append(E('p','sheet-note','鸡栏容量已满（5只）。'));
}
function openCow(id){
 const c=state.cows.find(x=>x.id===id);if(!c)return;
 const i=state.cows.indexOf(c),fed=c.fed===state.lastDay,body=openModal('奶牛 '+(i+1)+' · Cow');
 detail(body,'cow',c.milk?'有 '+c.milk+' 瓶牛奶等待收取':fed?'奶牛吃饱了':'奶牛饿啦','每累计2个有效喂养日，次日结算1瓶牛奶。已结算 '+c.growth+'/2 天，漏喂暂停进度。',Math.min(100,(c.growth+(fed?1:0))/2*100));
 if(c.milk)farmAction(body,'收取牛奶 ×'+c.milk,M.collectMilk,id);
 farmAction(body,fed?'✓ 已喂食':'喂食 ×1 袋',M.feedCow,id,fed?null:'cowFeed',fed);
}
function openBarn(id){
 const index=state.barns.findIndex(x=>x.id===id);if(index<0)return;const cows=state.cows,body=openModal('牛栏 · '+cows.length+'/3');
 detail(body,'barn','一个牛栏可养3头奶牛','奶牛每日需1袋牛饲料，牛奶售价4金币/瓶。');
 cows.forEach(c=>worldListRow(body,'奶牛 '+(state.cows.indexOf(c)+1),(c.fed===state.lastDay?'已喂食':'待喂食')+(c.milk?' · 可收奶 '+c.milk+' 瓶':''),{type:'cow',id:c.id}));
 if(cows.length<3&&state.cows.length<M.cowCapacity(state))body.append(button('购买奶牛 · 20 金币',()=>{if(act(M.expand,['cow']).ok)openBarn(id)},'primary wide',!canGold(20)));
 marketLink(body,'expand','前往扩建市场');
}
function guideText(key){
 if(M.crops[key]){const c=M.crops[key];return c.days+' 天成熟 · 每次收获 '+c.yield+' 个 · 1 金币/个；种子 '+M.RES[c.seed].cost+' 米粒，生长期间每日浇水。'}
 if(key==='hen')return '鸡栏上限5只；购买10金币；每日1袋鸡饲料（2米粒），次日结算1枚蛋，鸡蛋1金币/枚。';
 if(key==='fish')return '鱼塘20金币，仅1个，最多5条鱼；鱼苗3米粒，饲料2米粒/袋，4天成熟，收获1条鱼，售价6金币。';
 return '牛栏25金币（仅1个，3头容量）；奶牛20金币，每日1袋牛饲料（3米粒），累计2个喂养日后次日结算1瓶牛奶，售价4金币。';
}
function openGuide(kind=guideTab){
 guideTab=kind;const body=openModal('牧场图鉴');
 const found=Object.keys(M.CATALOG).filter(k=>state.catalog[k]).length;
 body.append(E('p','sheet-note','已发现 '+found+' / '+Object.keys(M.CATALOG).length+' 种 · 首次种植、养鱼或购买动物会解锁图鉴。'));
 const track=E('div','track');const fill=E('i');fill.style.width=(found/Object.keys(M.CATALOG).length*100)+'%';track.append(fill);body.append(track);
 const tabs=E('div','learn-tabs');tabs.append(button('作物图鉴',()=>openGuide('crop'),kind==='crop'?'active':''),button('动物图鉴',()=>openGuide('animal'),kind==='animal'?'active':''));body.append(tabs);
 const grid=E('div','guide-grid');
 for(const [key,v] of Object.entries(M.CATALOG)){if(v.type!==kind)continue;const known=!!state.catalog[key],card=E('div','guide-card'+(known?'':' guide-locked'));const header=E('div','guide-header');const art=sprite(v.art);if(!known)art.classList.add('locked-art');const content=E('div');content.append(E('h3','',v.name),E('small','guide-en',v.en),E('span','guide-status',known?'✓ 已发现':'待发现'));header.append(art,content);card.append(header,E('p','',guideText(key)));grid.append(card);}
 body.append(grid,E('p','sheet-note','1.1 旧存档未记录历史发现，已有作物、动物和库存可直接解锁；曾经拥有但已清空的项目，在重新体验后解锁。'));
}
function cancelPlacement(){placingDecor=null;world.setPlacement(null);render();}
function beginPlacement(key){
 if(!M.DECOR[key]||!state.decorOwned[key])return;closeModal();showPage('farm');placingDecor=key;world.setPlacement(key);render();toast('点按绿色加号摆放，其他区域不可放置');
}
function openDecor(){
 if(placingDecor)cancelPlacement();const body=openModal('牧场装饰'),count=Object.values(state.decorOwned).filter(Boolean).length;
 body.append(E('p','sheet-note','已拥有 '+count+' / '+Object.keys(M.DECOR).length+' 种 · 不再扩建独立装饰花园。小物件可选择安全草地，路灯位于道路两侧，拱门替换入口。'));
 const grid=E('div','decor-select');
 for(const [key,d] of Object.entries(M.DECOR)){
  const owned=!!state.decorOwned[key],at=M.decorSpots(state).find(x=>x.id===state.decorPositions[key]),card=E('div','market-card');
  card.append(sprite(d.art),E('h3','',d.name),E('div','stock',owned?(at?'已摆放：'+at.name:'已收起'):'尚未购买'),button(owned?'布置 / 移动':'去购买',()=>owned?openDecorItem(key):(closeModal(),showPage('market','decor')),'primary wide'));grid.append(card);
 }
 body.append(grid);marketLink(body,'decor','前往装饰商店');
}
function openDecorItem(key){
 const d=M.DECOR[key];if(!d||!state.decorOwned[key])return;const current=state.decorPositions[key],body=openModal(d.name+' · 布置');
 detail(body,d.art,current?'已摆放':'已收起',d.desc);
 body.append(button('在牧场地图选择位置',()=>beginPlacement(key),'primary wide'));
 const list=M.validDecorSpots(state,key);
 for(const p of list){const occupied=Object.entries(state.decorPositions).some(([k,v])=>k!==key&&v===p.id);
  const b=button(p.name+(p.id===current?'（当前）':occupied?'（已占用）':''),()=>{if(act(M.placeDecor,[key,p.id]).ok)openDecorItem(key)},'outline wide',p.id===current||occupied);body.append(b);}
 if(current)body.append(button('收起装饰',()=>{if(act(M.placeDecor,[key,null]).ok)openDecor()},'outline wide'));
 body.append(button('返回装饰布置',openDecor,'outline wide'));
}
$('cancelPlacement').onclick=cancelPlacement;
function openCare(){
 dateRefresh();render();const body=openModal('牧场照料清单');
 const groups=[
 ['农田',state.plots.map((p,i)=>['农田 '+(i+1)+(p.crop?' · '+M.crops[p.crop].label:''),!p.crop?'待播种':M.cropReady(p)?'可收获':p.watered===state.lastDay?'已浇水':'待浇水',{type:'plot',id:p.id}])],
 ['母鸡',state.hens.map((h,i)=>['母鸡 '+(i+1),(h.fed===state.lastDay?'已喂食':'待喂食')+(h.eggs?' · 可收蛋 '+h.eggs:''),{type:'hen',id:h.id}])],
 ['奶牛',state.cows.map((c,i)=>['奶牛 '+(i+1),(c.fed===state.lastDay?'已喂食':'待喂食')+(c.milk?' · 可收奶 '+c.milk+' 瓶':''),{type:'cow',id:c.id}])],
 ['鱼塘',state.ponds.map(p=>['鱼塘 · '+p.fish.length+'/5 条',p.fish.length?p.fish.filter(f=>f.growth>=3).length+' 条可收获 · '+p.fish.filter(f=>f.growth<3&&f.fed!==state.lastDay).length+' 条待喂食':'等待鱼苗',{type:'pond',id:p.id}])]
 ];
 for(const [title,rows] of groups){if(!rows.length)continue;body.append(E('h3','world-list-title',title));for(const row of rows)worldListRow(body,...row);}
 body.append(button('提醒设置',openReminder,'outline wide'));
}
$('careBtn').onclick=openCare;$('reminderSettings').onclick=openReminder;$('farmGuide').onclick=()=>openGuide('crop');$('farmDecor').onclick=openDecor;$('farmExpand').onclick=()=>showPage('market','expand');
$('zoomIn').onclick=()=>world.zoom(1.25);$('zoomOut').onclick=()=>world.zoom(0.8);$('mapOverview').onclick=()=>world.overview();
$('farmCanvas').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCare()}});
let lastFocus=null;
function openModal(title){if($('modal').hidden)lastFocus=document.activeElement;$('modalTitle').textContent=title;$('modalBody').replaceChildren();$('modal').hidden=false;document.body.classList.add('modal-open');$('closeModal').focus();return $('modalBody');}
function closeModal(){if($('modal').hidden)return false;$('modal').hidden=true;document.body.classList.remove('modal-open');if(lastFocus&&lastFocus.focus)lastFocus.focus();return true;}
window.closeRanchPopup=closeModal;$('closeModal').onclick=closeModal;$('modal').onclick=e=>{if(e.target===$('modal'))closeModal()};document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function openSeeds(id){let body=openModal('选择种子');body.append(E('p','sheet-note','播种需要1个种子，播种当天记得浇水。'));let grid=E('div','seed-select');for(const key of Object.keys(M.crops)){let c=M.crops[key],res=M.RES[c.seed],n=state.items[c.seed];let el=E('div','market-card');el.append(sprite(res.art),E('h3','',res.name),E('div','stock',c.days+' 天 · 收 '+c.yield+' 个'),E('div','stock','拥有 '+n+' 个'),button(n?'播种':'种子不足',()=>{const r=act(M.plant,[id,key],id);if(r.ok)closeModal()},'primary wide',!n));grid.append(el)}body.append(grid,button('前往市场兑换种子',()=>{closeModal();showPage('market','buy')},'outline wide'));}
function openReminder(){let body=openModal('牧场提醒');if(dev)body.append(E('p','sheet-note','测试模式：仅测试此页面及设置，不触发手机真实通知。'));let row=E('div','sheet-row');row.append(E('b','','手机每日提醒'));let enabled=state.notification.enabled;let toggle=button(' ',()=>{enabled=!enabled;toggle.classList.toggle('on',enabled);toggle.setAttribute('aria-checked',String(enabled))},'switch'+(enabled?' on':''));toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','开启每日提醒');toggle.setAttribute('aria-checked',String(enabled));row.append(toggle);body.append(row);
 let timeRow=E('label','sheet-row');timeRow.append(E('span','','提醒时间'));let input=document.createElement('input');input.type='time';input.value=state.notification.time;timeRow.append(input);body.append(timeRow,E('p','sheet-note','牧场内一直会显示待浇水、待喂食和可收获项目。开启手机提醒后，系统将在所选时间附近提醒你未完成的照料；需授权安卓通知，具体时间可能受系统省电设置影响。'));
 body.append(button('保存设置',()=>{if(enabled&&!window.FarmBridge&&!dev){toast('此预览只支持应用内提醒；安装 APK 后可开启手机提醒',true);return;}state.notification={enabled,time:input.value||'19:00'};store();if(window.FarmBridge&&!dev)try{FarmBridge.configureReminder(enabled,state.notification.time)}catch(_){}closeModal();toast('提醒设置已保存')},'primary wide'));
}
function stopAudio(){if(wordAudio){let a=wordAudio;wordAudio=null;a.pause();a.removeAttribute('src');a.load();}ducked=false;adjustMusic();}
function playWord(w,callback=()=>{}){stopAudio();try{const a=new Audio('audio/'+w.audio);wordAudio=a;ducked=true;adjustMusic();a.addEventListener('ended',()=>{if(wordAudio===a){wordAudio=null;ducked=false;adjustMusic()}},{once:true});const failed=()=>{if(wordAudio===a){wordAudio=null;ducked=false;adjustMusic();toast('语音暂时无法播放，请重新打开应用',true)}};a.addEventListener('error',failed,{once:true});a.play().then(()=>{if(wordAudio===a)callback()}).catch(failed);}catch(_){ducked=false;adjustMusic();toast('语音暂时无法播放',true)}}
function renderQuiz(){
 const wrong=M.reviewList(state,BOOKS);
 $('wrongCount').textContent=wrong.length;
 $('dailyTab').classList.toggle('active',learnMode==='daily');$('reviewTab').classList.toggle('active',learnMode==='review');
 $('dailyBar').hidden=learnMode==='review';$('learnNote').textContent=learnMode==='daily'?'听一听、读一读、补上字母。答错了可以再试，每天最多奖励10颗米粒。':'复习错词不消耗资源，也不额外奖励米粒。重新拼对后会移出错词本。';
 if(learnMode==='review'){renderReview(wrong);return;}
 $('bookSelect').value=state.book;$('learnCount').textContent=state.daily.done.length+' / 10';$('learnProgress').style.width=state.daily.done.length*10+'%';
 let box=$('quiz');box.replaceChildren();const ch=M.currentWord(state,BOOKS);if(!ch){
   const card=E('div','quiz-card quiz-done');card.append(sprite(3),E('h2','','今天的英语挑战完成啦！'),E('p','','今天已经获得 10 颗米粒。明天继续努力，现在去照顾你的牧场吧！'),button('返回牧场',()=>showPage('farm'),'primary wide'));box.append(card);return;
 }
 const w=ch.word,k=state.lastDay+'|'+ch.book+'|'+ch.index;
 if(k!==quizKey){quizKey=k;quizStage='listen';heard=false;}
 const card=E('div','quiz-card');card.append(E('div','quiz-unit',w.unit));
 const steps=E('div','steps');steps.append(E('span',quizStage==='listen'?'active':'','① 听音跟读'),E('span',quizStage==='spell'?'active':'','② 拼写挑战'));card.append(steps);
 if(quizStage==='listen'){
   card.append(E('div','word-en',w.en),E('div','word-cn',w.cn));
   const next=button('我已跟读，开始拼写',()=>{quizStage='spell';stopAudio();renderQuiz()},'primary wide',!heard);
   const listen=button('🔊 听单词',()=>playWord(w,()=>{heard=true;next.disabled=false;listen.textContent='🔊 再听一遍'}),'listen-btn');
   card.append(listen,E('p','quiz-message','听一听，再大声读出来'),next);
 }else{
   card.append(E('div','word-cn',w.cn),button('🔊 再听一遍',()=>playWord(w),'listen-btn'));
   const positions=M.blanks(w.en,k),row=E('div','word-blanks'),inputs=[];
   [...w.en].forEach((c,i)=>{if(positions.includes(i)){let x=document.createElement('input');x.type='text';x.maxLength=1;x.autocomplete='off';x.autocapitalize='none';x.spellcheck=false;x.inputMode='text';x.setAttribute('aria-label','第 '+(inputs.length+1)+' 个缺失字母');inputs.push(x);row.append(x);}else row.append(E('span',c===' '?'space':'',c===' '?'':c));});
   inputs.forEach((x,i)=>{x.addEventListener('input',()=>{x.value=x.value.replace(/[^a-zA-Z]/g,'').slice(-1);if(x.value&&inputs[i+1])inputs[i+1].focus()});x.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!x.value&&inputs[i-1])inputs[i-1].focus();if(e.key==='Enter')submit()})});
   let msg=E('p','quiz-message','填上缺少的 '+positions.length+' 个字母');
   const submit=()=>{if(dateRefresh()){render();return;}if(inputs.some(x=>!x.value)){msg.textContent='请先填完所有空格';return;}let r=M.learn(state,BOOKS,inputs.map(x=>x.value).join(''));if(!r.ok){store();$('wrongCount').textContent=M.reviewList(state,BOOKS).length;msg.textContent=r.text;msg.style.color='var(--red)';toast(r.text,true);return;}stopAudio();store();heard=false;quizStage='listen';quizKey='';render();walletBounce('rice');toast(r.text)};
   card.append(row,msg,button('提交拼写',submit,'primary wide'),button('返回跟读',()=>{quizStage='listen';renderQuiz()},'outline wide'));
 }
 if(testFlag('learning'))card.append(button('测试：直接完成本词',()=>{if(!dev)return;const r=D.learnOne(dev,BOOKS);if(r.ok){resetQuiz();render();}toast(r.text,!r.ok)},'outline wide'));
 box.append(card);
}
$('bookSelect').onchange=e=>{state.book=e.target.value;quizKey='';heard=false;stopAudio();store();renderQuiz()};
function changeLearnMode(mode){learnMode=mode;reviewStage='listen';reviewHeard=false;reviewKey='';stopAudio();renderQuiz();}
$('dailyTab').onclick=()=>changeLearnMode('daily');$('reviewTab').onclick=()=>changeLearnMode('review');
function renderReview(list){
 const box=$('quiz');box.replaceChildren();
 if(!list.length){const card=E('div','quiz-card quiz-done');card.append(sprite(3),E('h2','','错词本清空啦！'),E('p','','答错的单词会自动加入这里。复习不会增加每日米粒奖励。'),button('返回每日挑战',()=>changeLearnMode('daily'),'primary wide'));box.append(card);return}
 const ch=list.find(x=>x.key===reviewKey)||list[0];
 if(reviewKey!==ch.key){reviewKey=ch.key;reviewStage='listen';reviewHeard=false;}
 const card=E('div','quiz-card');const w=ch.word;
 const select=E('select','review-select');select.setAttribute('aria-label','选择需要复习的错词');
 list.forEach(x=>{const opt=E('option','',x.word.cn+' · '+(x.book==='3-2'?'三下':'四上')+' · 错 '+x.count+' 次');opt.value=x.key;select.append(opt)});select.value=ch.key;
 select.onchange=()=>{reviewKey=select.value;reviewStage='listen';reviewHeard=false;stopAudio();renderQuiz()};
 card.append(E('div','quiz-unit','待复习 '+list.length+' 个 · '+w.unit),select);
 if(reviewStage==='listen'){
  card.append(E('div','word-en',w.en),E('div','word-cn',w.cn));
  const next=button('跟读完成，重新拼写',()=>{reviewStage='spell';stopAudio();renderQuiz()},'primary wide',!reviewHeard);
  card.append(button('🔊 听单词',()=>playWord(w,()=>{reviewHeard=true;next.disabled=false}),'listen-btn'),next);
 }else{
  card.append(E('div','word-cn',w.cn),button('🔊 再听一遍',()=>playWord(w),'listen-btn'));
  const positions=M.blanks(w.en,'review|'+ch.key),row=E('div','word-blanks'),inputs=[];
  [...w.en].forEach((c,i)=>{if(positions.includes(i)){const x=E('input');x.type='text';x.maxLength=1;x.autocomplete='off';x.autocapitalize='none';x.spellcheck=false;x.setAttribute('aria-label','第 '+(inputs.length+1)+' 个缺失字母');inputs.push(x);row.append(x)}else row.append(E('span',c===' '?'space':'',c===' '?'':c))});
  const msg=E('p','quiz-message','补上缺失的字母');
  const submit=()=>{if(inputs.some(x=>!x.value)){msg.textContent='请先填完所有空格';return}dateRefresh();const r=M.review(state,BOOKS,ch.key,inputs.map(x=>x.value).join(''));store();if(!r.ok){msg.textContent=r.text;msg.style.color='var(--red)';toast(r.text,true);return}stopAudio();reviewKey='';reviewStage='listen';reviewHeard=false;renderQuiz();toast(r.text)};
  inputs.forEach((x,i)=>{x.addEventListener('input',()=>{x.value=x.value.replace(/[^a-zA-Z]/g,'').slice(-1);if(x.value&&inputs[i+1])inputs[i+1].focus()});x.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!x.value&&inputs[i-1])inputs[i-1].focus();if(e.key==='Enter')submit()})});
  card.append(row,msg,button('提交复习',submit,'primary wide'),button('返回跟读',()=>{reviewStage='listen';renderQuiz()},'outline wide'));
 }
 box.append(card);
}
function updateDayPhase(){const night=nightNow();document.body.classList.toggle('ranch-night',night);$('dayPhase').textContent=dev&&dev.phase!=='auto'?(night?'🌙 测试夜晚':'☀️ 测试白天'):(night?'🌙 夜晚 · 18:00 – 08:00':'☀️ 白天 · 08:00 – 18:00');}
const bgm=new Audio('music/ranch-bgm.mp3');bgm.loop=true;bgm.preload='auto';
let audioUnlocked=false,appPaused=false,ducked=false;
function adjustMusic(){const enabled=state.music.enabled&&!document.hidden&&!appPaused;bgm.volume=Math.max(0,Math.min(1,state.music.volume/100*(ducked ? 0.10 : 1)*.5));if(!enabled){bgm.pause();return}if(audioUnlocked&&bgm.paused)bgm.play().catch(()=>{});}
function unlockMusic(){audioUnlocked=true;adjustMusic();}
document.addEventListener('pointerdown',unlockMusic,{passive:true});document.addEventListener('keydown',unlockMusic);
window.ranchAppPause=()=>{appPaused=true;stopAudio();adjustMusic()};window.ranchAppResume=()=>{appPaused=false;updateDayPhase();adjustMusic();if(dateRefresh())render()};
function openMusic(){const body=openModal('背景音乐');const info=E('p','sheet-note','轻柔慵懒的原创牧场音乐；单词朗读时自动降低音量，退到后台自动暂停。');
 const row=E('div','sheet-row');row.append(E('b','','播放音乐'));const toggle=button('',()=>{state.music.enabled=!state.music.enabled;toggle.classList.toggle('on',state.music.enabled);toggle.setAttribute('aria-checked',String(state.music.enabled));store();unlockMusic()},'switch'+(state.music.enabled?' on':''));toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','背景音乐');toggle.setAttribute('aria-checked',String(state.music.enabled));row.append(toggle);
 const volume=E('input');volume.type='range';volume.min='0';volume.max='100';volume.value=state.music.volume;volume.setAttribute('aria-label','音乐音量');const label=E('b','',volume.value+'%');volume.oninput=()=>{state.music.volume=Number(volume.value);label.textContent=volume.value+'%';adjustMusic();store()};const bar=E('label','sheet-row');bar.append(E('span','','音量'),volume,label);
 body.append(info,row,bar,button('完成',closeModal,'primary wide'));
}
$('musicSettings').onclick=openMusic;
function openData(){const body=openModal('备份与恢复');if(dev){body.append(E('p','sheet-note','测试数据与正式存档隔离。请先退出开发者测试后，再导入或导出正式存档。'),button('返回测试面板',openDevPanel,'primary wide'));return;}body.append(E('p','sheet-note','备份包含米粒、金币、词库进度、错词、动物、农田、图鉴、装饰、库存与设置。请把 JSON 保存到手机“下载”文件夹或云盘，不要只放在应用内部。导入将替换当前存档，请优先导出当前数据。'),button('导出存档 JSON',exportBackup,'primary wide'),button('导入存档 JSON',()=>{if(window.FarmBridge&&FarmBridge.importBackup)FarmBridge.importBackup();else $('backupPicker').click()},'outline wide'));}
$('dataSettings').onclick=openData;
function exportBackup(){if(dev){toast('请退出测试再导出正式存档',true);return;}dateRefresh();store();const raw=M.makeBackup(state);if(window.FarmBridge&&FarmBridge.exportBackup){FarmBridge.exportBackup(raw);return}const a=E('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='英语牧场存档-'+M.dateKey()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
window.ranchBackupResult=(ok,msg)=>toast(msg,!ok);
window.ranchImportBackup=raw=>{
 if(dev){toast('请退出测试再导入正式存档',true);return;}
 try{const candidate=M.parseBackup(raw,BOOKS);const body=openModal('确认恢复存档');body.append(E('p','sheet-note','存档日期：'+candidate.lastDay+'，米粒 '+candidate.rice+'，金币 '+candidate.gold+'，累计完成 '+candidate.totalWords+' 词。恢复会覆盖当前存档。'),button('确认恢复',()=>{
   if(dev){toast('测试模式下不能恢复正式备份',true);return;}
   try{localStorage.setItem(KEY+'_before_restore',JSON.stringify(state));const restored=M.init(candidate);localStorage.setItem(KEY,JSON.stringify(restored));state=restored;quizStage='listen';quizKey='';heard=false;reviewKey='';reviewStage='listen';reviewHeard=false;stopAudio();store();if(window.FarmBridge)FarmBridge.configureReminder(state.notification.enabled,state.notification.time);adjustMusic();closeModal();render();toast('存档恢复成功');}catch(e){toast('恢复失败：'+e.message,true)}
 },'primary wide'),button('取消',closeModal,'outline wide'))}catch(e){toast('导入失败：'+e.message,true)}
};
$('backupPicker').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>512*1024){toast('备份文件过大',true);return}try{window.ranchImportBackup(await f.text())}catch(_){toast('读取备份失败',true)}};
function renderMarket(){
 document.querySelectorAll('#marketTabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 const box=$('marketGrid');box.replaceChildren();box.className='market-grid';
 const make=(art,name,price,stock,actions)=>{let el=E('div','market-card');el.append(sprite(art),E('h3','',name),E('div','price',price));if(stock!==null)el.append(E('div','stock',stock));const a=E('div','actions');actions.forEach(b=>a.append(b));el.append(a);box.append(el)};
 if(tab==='expand'){
  for(const [key,v] of Object.entries(M.EXPANSION)){
   const reason=(key==='cow'&&!state.barns.length&&testFlag('free'))?null:M.capacityReason(state,key),full=!!reason;
   const desc=key==='hen'?'鸡栏 '+state.hens.length+'/5 只':key==='plot'?'现有 '+state.plots.length+' 块':key==='pond'?'仅1个 · '+state.ponds.length+'/1 · 可养5条鱼':key==='barn'?'仅1个 · '+state.barns.length+'/1 · 可养3头':'牛栏 '+state.cows.length+'/3 头';
   make(v.art,v.name,'🪙 '+v.cost+' 金币',desc,[button(full?(key==='cow'&&!state.barns.length?'先建牛栏':'已达上限'):key==='cow'||key==='hen'?'购买':'扩建',()=>purchaseExpansion(key),'primary',full),...(key==='barn'?[button('查看位置',()=>{closeModal();showPage('farm');world.focusArea('barn')},'outline')]:[])]);
  }return;
 }
 if(tab==='decor'){
  for(const [key,d] of Object.entries(M.DECOR)){const owned=!!state.decorOwned[key];
   make(d.art,d.name,owned?'✓ 永久拥有':'🪙 '+d.cost+' 金币',d.desc,[button(owned?'布置': '兑换',()=>{if(owned){openDecor();return}if(act(M.buyDecor,[key]).ok)openDecor()},owned?'outline':'primary',!owned&&!canGold(d.cost))]);
  }return;
 }
 for(const [key,v] of Object.entries(M.RES)){
  if(tab==='buy'&&v.cost)make(v.art,v.name,'🌾 '+v.cost+' 米粒','拥有 '+state.items[key],[button('兑换 1',()=>act(M.buy,[key,1]))]);
  if(tab==='sell'&&v.sale)make(v.art,v.name,'🪙 '+v.sale+' 金币 / 个','拥有 '+state.items[key],[button('卖 1',()=>act(M.sell,[key,1]),'primary',!state.items[key]),button('卖全部',()=>act(M.sell,[key,state.items[key]]),'outline',!state.items[key])]);
 }
}
function renderBag(){$('bagRice').textContent=state.rice;$('bagGold').textContent=state.gold;let res=$('bagItems'),goods=$('bagGoods');res.replaceChildren();goods.replaceChildren();for(const [k,v] of Object.entries(M.RES)){const item=E('div','bag-item '+(state.items[k]?'':'empty'));item.append(sprite(v.art),E('div','name',v.name),E('b','',state.items[k]));(v.cost?res:goods).append(item);}}
document.querySelectorAll('.bottom-nav button').forEach(b=>b.onclick=()=>showPage(b.dataset.page));document.querySelectorAll('#marketTabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderMarket()});$('farmLearn').onclick=()=>showPage('learn');$('bagMarket').onclick=()=>showPage('market');
document.addEventListener('visibilitychange',()=>{if(document.hidden){world.setActive(false);stopAudio();adjustMusic();store()}else{dateRefresh();render();updateDayPhase();adjustMusic()}});setInterval(()=>{updateDayPhase();if(dateRefresh())render()},1000);
function purchaseExpansion(key){
 const r=act(M.expand,[key]);if(!r.ok)return r;
 closeModal();
 if(key==='barn'){showPage('farm');world.focusArea('barn',state.barns[state.barns.length-1].id);}
 return r;
}
function resetQuiz(){quizStage='listen';quizKey='';heard=false;reviewKey='';reviewStage='listen';reviewHeard=false;stopAudio();}
function startDev(){
 if(placingDecor)cancelPlacement();dateRefresh();store();realState=state;dev=D.create(state);state=dev.state;
 resetQuiz();render();openDevPanel();toast('开发者测试：正式存档已隔离');
}
function endDev(){
 if(!dev)return;if(placingDecor)cancelPlacement();state=realState;realState=null;dev=null;resetQuiz();closeModal();dateRefresh();store();render();adjustMusic();toast('已退出测试，正式存档未被修改');
}
function resetDev(fresh=false){
 if(!dev)return;if(placingDecor)cancelPlacement();dev=D.create(fresh?M.newState(M.dateKey()):realState);state=dev.state;resetQuiz();render();adjustMusic();openDevPanel();toast(fresh?'已创建全新测试牧场':'测试数据已恢复为正式存档的副本');
}
function authError(code){return code===2?'错误次数过多，请等待60秒再试。':code===3?'无法保存。密码必须为6至12位数字。':'密码不正确。';}
function pinField(placeholder){
 const x=E('input','dev-pin');x.type='password';x.inputMode='numeric';x.autocomplete='off';x.maxLength=12;x.placeholder=placeholder;x.setAttribute('aria-label',placeholder);return x;
}
function openDevLogin(){
 if(dev){openDevPanel();return;}
 const body=openModal('开发者验证'),x=pinField('输入开发者密码'),msg=E('p','dev-error','');
 body.append(E('p','sheet-note','仅供开发测试，认证后进入独立测试存档。'),x,msg);
 const enter=()=>{if(!window.FarmBridge||typeof FarmBridge.verifyDeveloperPin!=='function'){msg.textContent='仅安装新版安卓 APK 后可验证。';return;}
  let result=1;try{result=FarmBridge.verifyDeveloperPin(x.value)}catch(_){msg.textContent='验证失败，请稍后重试。';return;}x.value='';
  if(result===0)startDev();else msg.textContent=authError(result);
 };x.addEventListener('keydown',e=>{if(e.key==='Enter')enter()});body.append(button('验证并进入测试',enter,'primary wide'));x.focus();
}
function openChangePin(){
 if(!dev)return;const body=openModal('更改开发者密码'),old=pinField('当前密码'),next=pinField('新密码（6–12位数字）'),again=pinField('确认新密码'),msg=E('p','dev-error','');
 body.append(E('p','sheet-note','密码仅在本机验证；请自行牢记。'),old,next,again,msg,button('保存新密码',()=>{
  if(!/^[0-9]{6,12}$/.test(next.value)||next.value!==again.value){msg.textContent='请输入6–12位数字，两次新密码必须相同。';return;}
  let code=3;try{code=FarmBridge.changeDeveloperPin(old.value,next.value)}catch(_){}
  old.value=next.value=again.value='';if(code===0){toast('密码已修改');openDevPanel();}else msg.textContent=authError(code);
 },'primary wide'),button('返回测试面板',openDevPanel,'outline wide'));
}
function devAction(fn,message){
 if(!dev)return;fn();resetQuiz();render();adjustMusic();openDevPanel();if(message)toast(message);
}
function openDevPanel(){
 if(!dev)return;const body=openModal('开发者测试面板');
 body.append(E('p','dev-warning','测试数据仅存于本次运行内存，不会保存到正式进度；退出或重启应用将自动还原正式存档。'));
 const switches=E('div','dev-switches');
 for(const [key,[name,desc]] of Object.entries(D.FLAGS)){
  const row=E('div','dev-switch-row'),info=E('div');info.append(E('b','',name),E('small','',desc));
  const toggle=button('',()=>{D.setFlag(dev,key,!dev.flags[key]);render();toggle.classList.toggle('on',dev.flags[key]);toggle.setAttribute('aria-checked',String(dev.flags[key]));},'switch'+(dev.flags[key]?' on':''));
  toggle.setAttribute('role','switch');toggle.setAttribute('aria-label',name);toggle.setAttribute('aria-checked',String(dev.flags[key]));row.append(info,toggle);switches.append(row);
 }
 body.append(switches);
 const pair=E('div','dev-grid');pair.append(button('全部开启',()=>devAction(()=>Object.keys(D.FLAGS).forEach(k=>D.setFlag(dev,k,true)),'全部测试开关已开启')),button('全部关闭',()=>devAction(()=>Object.keys(D.FLAGS).forEach(k=>D.setFlag(dev,k,false)),'开关已关闭，已发生的测试数据变化仍保留'),'outline'));body.append(pair,E('p','sheet-note','关闭开关只停止之后的加速/免费效果；已生成的测试资源仍保留，恢复副本可完全重置。'));
 body.append(E('h3','world-list-title','测试资源与解锁'));
 const quick=E('div','dev-grid');
 quick.append(button('+1000 米粒',()=>devAction(()=>state.rice+=1000), 'outline'),button('+1000 金币',()=>devAction(()=>state.gold+=1000),'outline'),button('作物全部成熟',()=>devAction(()=>D.cropsReady(state),'作物已成熟'),'outline'),button('动物全部产出',()=>devAction(()=>D.animalReady(state),'动物已产出'),'outline'),button('解锁全部图鉴',()=>devAction(()=>D.unlockCatalog(dev),'图鉴已解锁'),'outline'),button('解锁全部装饰',()=>devAction(()=>D.unlockDecor(dev),'装饰已解锁'),'outline'),button('完成今日10词',()=>devAction(()=>D.learnAll(dev,BOOKS),'今日学习测试已完成'),'outline'),button('模拟答错一词',()=>devAction(()=>{const r=D.wrongOne(dev,BOOKS);toast(r.text);},''),'outline'));
 body.append(quick,E('h3','world-list-title','模拟时间'),E('p','sheet-note','测试日期：'+state.lastDay+'（不会修改手机日期或正式存档）'));
 const time=E('div','dev-grid');time.append(button('模拟下一天',()=>devAction(()=>D.nextDay(dev),'已模拟跨日结算'),'outline'),button('恢复真实昼夜',()=>devAction(()=>D.setPhase(dev,'auto')),'outline'),button('强制白天',()=>devAction(()=>D.setPhase(dev,'day')),dev.phase==='day'?'primary':'outline'),button('强制夜晚',()=>devAction(()=>D.setPhase(dev,'night')),dev.phase==='night'?'primary':'outline'));body.append(time);
 body.append(E('h3','world-list-title','测试存档'),button('恢复正式存档的测试副本',()=>resetDev(false),'outline wide'),button('建立全新测试牧场',()=>resetDev(true),'outline wide'),button('修改开发者密码',openChangePin,'outline wide'),button('退出测试 · 恢复正式存档',endDev,'dev-exit wide'));
}
let versionTaps=0,lastVersionTap=0;
$('versionLabel').onclick=()=>{const now=Date.now();if(now-lastVersionTap>900)versionTaps=0;lastVersionTap=now;if(++versionTaps>=7){versionTaps=0;openDevLogin();}};
$('devBadge').onclick=openDevPanel;
hydrate();store();render();updateDayPhase();adjustMusic();
