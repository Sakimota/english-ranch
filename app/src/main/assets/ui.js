'use strict';
const M=Ranch, KEY='english_ranch_v1', $=id=>document.getElementById(id);
let stored;try{stored=JSON.parse(localStorage.getItem(KEY)||'null')}catch(_){}
let state=M.init(stored),page='farm',tab='buy',quizStage='listen',quizKey='',heard=false,wordAudio=null,toastTimer=null,anim=null;
const E=(t,c,txt)=>{const el=document.createElement(t);if(c)el.className=c;if(txt!==undefined)el.textContent=txt;return el};
const pos=i=>((i%4)*100/3)+'% '+(Math.floor(i/4)*100/3)+'%';
function sprite(i,cls=''){const el=E('div','art '+cls);el.style.backgroundPosition=pos(i);el.setAttribute('aria-hidden','true');return el;}
function hydrate(){document.querySelectorAll('[data-art]').forEach(el=>el.style.backgroundPosition=pos(Number(el.dataset.art)));}
function store(){
 localStorage.setItem(KEY,JSON.stringify(state));
 if(window.FarmBridge){const t=M.todo(state);try{FarmBridge.syncCare(state.lastDay,t.water+t.chicken+t.fish,t.harvest,state.hens.length+state.plots.filter(p=>p.crop&&p.growth<2).length+state.ponds.filter(p=>p.stocked&&p.growth<3).length);}catch(_){}}
}
function dateRefresh(){if(M.advance(state,M.dateKey())){quizStage='listen';quizKey='';heard=false;stopAudio();store();return true;}return false;}
function toast(text,bad=false){const el=$('toast');el.textContent=text;el.classList.toggle('error',bad);el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200);}
function walletBounce(kind){let el=document.querySelector(kind==='gold'?'.wallet.gold':'.wallet.rice');el.classList.remove('bounce');void el.offsetWidth;el.classList.add('bounce')}
function act(fn,args,actionId=null){dateRefresh();const r=fn(state,...args);if(r.ok){anim=actionId;store();render();if(r.kind==='gold'||r.kind==='rice')walletBounce(r.kind);toast(r.text);}else toast(r.text,true);return r;}
function showPage(id,marketTab){if(!['farm','learn','market','bag'].includes(id))return;dateRefresh();if(id!=='learn')stopAudio();page=id;if(marketTab)tab=marketTab;
 document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===id+'Page'));document.querySelectorAll('.bottom-nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===id);b.setAttribute('aria-current',b.dataset.page===id?'page':'false')});render();window.scrollTo(0,0);
}
function render(){dateRefresh();$('dayLabel').textContent=state.lastDay.replace(/-/g,' · ');$('rice').textContent=state.rice;$('gold').textContent=state.gold;
 const t=M.todo(state);$('careDot').hidden=!(t.water+t.chicken+t.fish+t.harvest);
 if(page==='farm')renderFarm();else if(page==='learn')renderQuiz();else if(page==='market')renderMarket();else renderBag();
}
function button(label,fn,cls='primary',disabled=false){const b=E('button',cls,label);b.type='button';b.disabled=disabled;b.onclick=fn;return b;}
function card({art,title,desc,chip,chipClass='',pg,ready=false,buttons,id}){const el=E('article','farm-card');const ar=E('div','card-art-wrap');const image=sprite(art,(ready?'ready ':'')+(anim===id?'action-anim':''));ar.append(image,E('span','state-chip '+chipClass,chip));el.append(ar,E('div','farm-title',title),E('div','farm-desc',desc));
 if(pg!==undefined){const track=E('div','track');const fill=E('i');fill.style.width=pg+'%';track.append(fill);el.append(track);}
 const actions=E('div','card-actions');buttons.forEach(b=>actions.append(b));el.append(actions);return el;}
function addCard(grid,art,title,desc,btnLabel,action){const el=E('article','farm-card expand-card');const text=E('div');text.append(E('div','farm-title',title),E('div','farm-desc',desc));el.append(sprite(art),text,button(btnLabel,action,'outline'));grid.append(el);}
function renderFarm(){
 const t=M.todo(state),box=$('careBox');box.replaceChildren();const head=E('div','care-header');head.append(E('b','', '🌤️ 今日照料提醒'),button('提醒设置',openReminder,'small-link'));box.append(head);const list=E('div','care-list');
 if(t.water)list.append(E('span','care-tag','💧 '+t.water+' 块田待浇水'));if(t.chicken)list.append(E('span','care-tag','🐔 '+t.chicken+' 只鸡待喂食'));if(t.fish)list.append(E('span','care-tag','🐟 '+t.fish+' 个塘待喂食'));if(t.harvest)list.append(E('span','care-tag ready','✨ '+t.harvest+' 处可收获'));if(!list.children.length)list.append(E('span','care-tag clear','✓ 今天的照料都完成啦'));box.append(list);
 const plot=$('plotGrid');plot.replaceChildren();$('fieldCount').textContent=state.plots.length+' 块农田';
 state.plots.forEach((p,i)=>{const id=p.id,name='农田 '+(i+1);if(!p.crop){plot.append(card({art:0,title:name,desc:'空闲 · 选择种子',chip:'待播种',buttons:[button('＋ 播种',()=>openSeeds(id))],id}));return;}
 const c=M.crops[p.crop],ready=p.growth>=2,wet=p.watered===state.lastDay;
 plot.append(card({art:c.art[p.growth],title:c.label+' · 农田 '+(i+1),desc:ready?'成熟 · 可收获 3 个果实':'成长第 '+(p.growth+1)+' 天 · '+(wet?'今天已浇水':'今天需要浇水'),chip:ready?'可收获':wet?'已浇水':'待浇水',chipClass:ready||wet?'good':'attention',pg:ready?100:(p.growth+1)/3*100,ready,buttons:ready?[button('收获 ×3',()=>act(M.harvest,[id],id))]:[button(wet?'✓ 已浇水':'浇水 ×1',()=>act(M.water,[id],id),'primary',wet)],id}));});
 addCard(plot,0,'开垦更多农田','10 金币 / 块','去市场',()=>showPage('market','expand'));
 const hen=$('henGrid');hen.replaceChildren();$('henCount').textContent=state.hens.length+' 只母鸡';
 state.hens.forEach((h,i)=>{const fed=h.fed===state.lastDay;hen.append(card({art:h.eggs?8:7,title:'小母鸡 '+(i+1),desc:(fed?'已吃饱':'等待喂食')+' · '+(h.eggs?h.eggs+' 颗蛋可收':'明天产蛋'),chip:h.eggs?'可收蛋':fed?'已喂食':'待喂食',chipClass:fed||h.eggs?'good':'attention',buttons:[button(fed?'✓ 已喂食':'喂食',()=>act(M.feedHen,[h.id],h.id),'primary',fed),button('收蛋'+(h.eggs?' ×'+h.eggs:''),()=>act(M.collectEgg,[h.id],h.id),'secondary',!h.eggs)],ready:!!h.eggs,id:h.id}));});
 addCard(hen,7,'添一只小母鸡','10 金币 / 只','去市场',()=>showPage('market','expand'));
 const pond=$('pondGrid');pond.replaceChildren();$('pondCount').textContent=state.ponds.length?state.ponds.length+' 个鱼塘':'尚未开垦';
 state.ponds.forEach((p,i)=>{let fed=p.fed===state.lastDay,ready=p.stocked&&p.growth>=3;
 pond.append(card({art:!p.stocked?9:ready?11:10,title:'鱼塘 '+(i+1),desc:!p.stocked?'等待放入鱼苗':ready?'成鱼 · 可收获':'成长第 '+(p.growth+1)+' 天 · '+(fed?'今天已喂食':'今天需要喂食'),chip:!p.stocked?'空鱼塘':ready?'可收鱼':fed?'已喂食':'待喂食',chipClass:ready||fed?'good':p.stocked?'attention':'',pg:p.stocked?(p.growth+1)/4*100:undefined,ready,buttons:!p.stocked?[button('放入鱼苗',()=>act(M.stock,[p.id],p.id))]:ready?[button('收获成鱼',()=>act(M.catchFish,[p.id],p.id))]:[button(fed?'✓ 已喂食':'喂鱼 ×1',()=>act(M.feedFish,[p.id],p.id),'primary',fed)],id:p.id}));});
 addCard(pond,9,state.ponds.length?'开垦更多鱼塘':'解锁鱼塘','20 金币 · 鱼可以卖 6 金币','去市场',()=>showPage('market','expand'));
 anim=null;
}
let lastFocus=null;
function openModal(title){lastFocus=document.activeElement;$('modalTitle').textContent=title;$('modalBody').replaceChildren();$('modal').hidden=false;document.body.classList.add('modal-open');$('closeModal').focus();return $('modalBody');}
function closeModal(){if($('modal').hidden)return false;$('modal').hidden=true;document.body.classList.remove('modal-open');if(lastFocus&&lastFocus.focus)lastFocus.focus();return true;}
window.closeRanchPopup=closeModal;$('closeModal').onclick=closeModal;$('modal').onclick=e=>{if(e.target===$('modal'))closeModal()};document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function openSeeds(id){let body=openModal('选择种子');body.append(E('p','sheet-note','播种需要1个种子，播种当天记得浇水。'));let grid=E('div','seed-select');for(const key of ['corn','tomato']){let res=M.RES[M.crops[key].seed],n=state.items[M.crops[key].seed];let el=E('div','market-card');el.append(sprite(res.art),E('h3','',res.name),E('div','stock','拥有 '+n+' 个'),button(n?'播种':'种子不足',()=>{const r=act(M.plant,[id,key],id);if(r.ok)closeModal()},'primary wide',!n));grid.append(el)}body.append(grid,button('前往市场兑换种子',()=>{closeModal();showPage('market','buy')},'outline wide'));}
function openReminder(){let body=openModal('牧场提醒');let row=E('div','sheet-row');row.append(E('b','','手机每日提醒'));let enabled=state.notification.enabled;let toggle=button(' ',()=>{enabled=!enabled;toggle.classList.toggle('on',enabled);toggle.setAttribute('aria-checked',String(enabled))},'switch'+(enabled?' on':''));toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','开启每日提醒');toggle.setAttribute('aria-checked',String(enabled));row.append(toggle);body.append(row);
 let timeRow=E('label','sheet-row');timeRow.append(E('span','','提醒时间'));let input=document.createElement('input');input.type='time';input.value=state.notification.time;timeRow.append(input);body.append(timeRow,E('p','sheet-note','牧场内一直会显示待浇水、待喂食和可收获项目。开启手机提醒后，系统将在所选时间附近提醒你未完成的照料；需授权安卓通知，具体时间可能受系统省电设置影响。'));
 body.append(button('保存设置',()=>{if(enabled&&!window.FarmBridge){toast('此预览只支持应用内提醒；安装 APK 后可开启手机提醒',true);return;}state.notification={enabled,time:input.value||'19:00'};store();if(window.FarmBridge)try{FarmBridge.configureReminder(enabled,state.notification.time)}catch(_){}closeModal();toast('提醒设置已保存')},'primary wide'));
}
function stopAudio(){if(wordAudio){let a=wordAudio;wordAudio=null;a.pause();a.removeAttribute('src');a.load();}}
function playWord(w,callback=()=>{}){stopAudio();try{const a=new Audio('audio/'+w.audio);wordAudio=a;const failed=()=>{if(wordAudio===a){wordAudio=null;toast('语音暂时无法播放，请重新打开应用',true)}};a.addEventListener('error',failed,{once:true});a.play().then(()=>{if(wordAudio===a)callback()}).catch(failed);}catch(_){toast('语音暂时无法播放',true)}}
function renderQuiz(){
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
   const submit=()=>{if(dateRefresh()){render();return;}if(inputs.some(x=>!x.value)){msg.textContent='请先填完所有空格';return;}let r=M.learn(state,BOOKS,inputs.map(x=>x.value).join(''));if(!r.ok){msg.textContent=r.text;msg.style.color='var(--red)';toast(r.text,true);return;}stopAudio();store();heard=false;quizStage='listen';quizKey='';render();walletBounce('rice');toast(r.text)};
   card.append(row,msg,button('提交拼写',submit,'primary wide'),button('返回跟读',()=>{quizStage='listen';renderQuiz()},'outline wide'));
 }
 box.append(card);
}
$('bookSelect').onchange=e=>{state.book=e.target.value;quizKey='';heard=false;stopAudio();store();renderQuiz()};
function renderMarket(){
 document.querySelectorAll('#marketTabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 const box=$('marketGrid');box.replaceChildren();box.className='market-grid';
 const make=(art,name,price,stock,actions)=>{let el=E('div','market-card');el.append(sprite(art),E('h3','',name),E('div','price',price));if(stock!==null)el.append(E('div','stock',stock));const a=E('div','actions');actions.forEach(b=>a.append(b));el.append(a);box.append(el)};
 if(tab==='expand'){for(const [key,v] of Object.entries(M.EXPANSION))make(v.art,v.name,'🪙 '+v.cost+' 金币',key==='hen'?'现有 '+state.hens.length+' 只':key==='plot'?'现有 '+state.plots.length+' 块':'现有 '+state.ponds.length+' 个',[button('扩建',()=>act(M.expand,[key]))]);return;}
 for(const [key,v] of Object.entries(M.RES)){
  if(tab==='buy'&&v.cost)make(v.art,v.name,'🌾 '+v.cost+' 米粒','拥有 '+state.items[key],[button('兑换 1',()=>act(M.buy,[key,1]))]);
  if(tab==='sell'&&v.sale)make(v.art,v.name,'🪙 '+v.sale+' 金币 / 个','拥有 '+state.items[key],[button('卖 1',()=>act(M.sell,[key,1]),'primary',!state.items[key]),button('卖全部',()=>act(M.sell,[key,state.items[key]]),'outline',!state.items[key])]);
 }
}
function renderBag(){$('bagRice').textContent=state.rice;$('bagGold').textContent=state.gold;let res=$('bagItems'),goods=$('bagGoods');res.replaceChildren();goods.replaceChildren();for(const [k,v] of Object.entries(M.RES)){const item=E('div','bag-item '+(state.items[k]?'':'empty'));item.append(sprite(v.art),E('div','name',v.name),E('b','',state.items[k]));(v.cost?res:goods).append(item);}}
document.querySelectorAll('.bottom-nav button').forEach(b=>b.onclick=()=>showPage(b.dataset.page));document.querySelectorAll('#marketTabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderMarket()});$('farmLearn').onclick=()=>showPage('learn');$('bagMarket').onclick=()=>showPage('market');
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();store()}else if(dateRefresh())render()});setInterval(()=>{if(dateRefresh())render()},30000);
hydrate();store();render();
