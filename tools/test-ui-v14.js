/* DOM and native bridge simulator: no Android microphone or browser required. */
const fs=require('node:fs'),vm=require('node:vm'),A=require('node:assert/strict'),path=require('node:path'),base=path.join(__dirname,'../app/src/main/assets/');
let document;
const ctx=new Proxy({measureText:x=>({width:String(x).length*5})},{get:(t,p)=>p in t?t[p]:(()=>{}),set:(t,p,v)=>(t[p]=v,true)});
class El{
 constructor(tag='div',id=''){this.tagName=tag;this.id=id;this.children=[];this.style={};this.dataset={};this.className='';this.hidden=false;this.value='';this._text='';this.events={};this.classList={add:(...x)=>{this.className+=' '+x.join(' ')},remove:()=>{},toggle:()=>{},contains:()=>false};}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
 set textContent(v){this._text=String(v);this.children=[];}
 append(...x){this.children.push(...x.map(a=>typeof a==='string'?Object.assign(new El(),{textContent:a}):a))}
 appendChild(x){this.append(x);return x}
 replaceChildren(...x){this.children=[];this._text='';this.append(...x)}
 addEventListener(k,fn){this.events[k]=fn}setAttribute(){}focus(){document.activeElement=this}getBoundingClientRect(){return {width:320,height:500,left:0,top:0}}getContext(){return ctx}
 click(){if(!this.disabled)this.onclick?.()}
}
const ids=Object.fromEntries([...fs.readFileSync(base+'index.html','utf8').matchAll(/id="([^"]+)"/g)].map(x=>[x[1],new El('div',x[1])]));ids.modal.hidden=true;
document={createElement:t=>new El(t),getElementById:id=>ids[id],querySelectorAll:()=>[],querySelector:()=>new El(),body:new El(),addEventListener(){},hidden:false};
const save={},bridge={verifyDeveloperPin:()=>0,syncCare(){},listenDog(id){bridge.request=id;bridge.arguments=arguments.length;bridge.mode='dog';},listenWord(id,vocab){bridge.request=id;bridge.mode='read';bridge.vocab=JSON.parse(vocab);},cancelDogSpeech(id){bridge.cancelled=id;}};
class Noon extends Date{constructor(...x){super(...(x.length?x:[2026,11,29,12]));}static now(){return Date.now();}}
const context={console,document,Date:Noon,performance,Audio:class{constructor(){this.paused=true}pause(){this.paused=true}play(){return Promise.resolve()}addEventListener(){}},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,requestAnimationFrame:()=>1,cancelAnimationFrame(){},scrollTo(){},localStorage:{getItem:k=>save[k]??null,setItem:(k,v)=>save[k]=v},FarmBridge:bridge};
context.window=context;vm.createContext(context);for(const f of ['words.js','game.js','developer.js','farm-world.js','ui.js'])vm.runInContext(fs.readFileSync(base+f,'utf8'),context,{filename:f});
const run=code=>vm.runInContext(code,context),flatten=x=>[x,...x.children.flatMap(flatten)];
function click(text){let el=flatten(ids.modalBody).find(e=>e.tagName==='button'&&e.textContent===text);A.ok(el,'Missing button '+text);A.ok(!el.disabled,'Disabled: '+text);el.click();}
A.match(ids.modalTitle.textContent,/欢迎小龙/);flatten(ids.modalBody).find(e=>e.tagName==='input').value='奶糖';click('确认名字');A.equal(run('state.dog.name'),'奶糖');A.equal(run('state.dog.foodDays'),3);
click('摸摸小龙 · 好感 +1');A.equal(run('state.dog.affinity'),4);
A.ok(!ids.modalBody.textContent.includes('手动指令'));click('前往牧场语音互动');A.match(ids.modalTitle.textContent,/语音互动/);click('🎙 开始离线语音指令');A.equal(bridge.arguments,1);const id=bridge.request;context.ranchDogSpeech(id,'loading','模型加载中','[]');A.match(ids.modalBody.textContent,/模型加载中/);A.equal(run('!!dogListening'),true);context.ranchDogSpeech(id,'listening','请说指令','[]');A.match(ids.modalBody.textContent,/请说指令/);
context.ranchDogSpeech(id,'result','ok','["sit"]');A.equal(run('state.dog.command'),'sit');A.equal(run('state.dog.affinity'),5);
click('🎙 开始离线语音指令');const stale=bridge.request;ids.closeModal.click();A.equal(bridge.cancelled,stale);context.ranchDogSpeech(stale,'result','ok','["stay"]');A.equal(run('state.dog.command'),'sit');
ids.dogBtn.click();A.match(ids.modalTitle.textContent,/我的伙伴/);A.ok(!ids.modalBody.textContent.includes('开始离线语音指令'));click('前往牧场语音互动');click('🎙 开始离线语音指令');context.ranchDogSpeech(bridge.request,'result','ok','["go have fun"]');A.equal(run('state.dog.command'),'roam');A.equal(run('state.dog.affinity'),5);
click('🎙 开始离线语音指令');context.ranchDogSpeech(bridge.request,'error','本地识别不可用','[]');A.match(ids.modalBody.textContent,/本地识别不可用/);
A.ok(!ids.modalBody.textContent.includes('家长选择系统语音服务'));click('🎙 开始离线语音指令');context.ranchDogSpeech(bridge.request,'result','ok','["come back home"]');A.equal(run('state.dog.command'),'home');A.equal(run('state.dog.affinity'),5);
const original=save.english_ranch_v1;for(let i=0;i<7;i++)ids.versionLabel.click();click('验证并进入测试');click('模拟缺粮');click('好感 Lv.3');click('模拟20:00');click('模拟下一天');A.equal(run('state.dog.affinity'),22);click('补足3天龙粮');click('好感 Lv.3');click('模拟下一天');A.equal(run('state.dog.totalFound'),3);
click('模拟21:00');click('打开小龙语音窗口');A.match(ids.modalBody.textContent,/睡觉中/);A.ok(flatten(ids.modalBody).find(e=>e.textContent==='🎙 开始离线语音指令').disabled);
ids.devBadge.click();click('退出测试 · 恢复正式存档');A.equal(save.english_ranch_v1,original);
// State/voice split; daily read stage does not award rice until spelling.
run("closeModal();showPage('learn');quizStage='read';renderQuiz()");
const word=run("M.currentWord(state,BOOKS).word.en"),rice=run("state.rice");
function qclick(text){const e=flatten(ids.quiz).find(e=>e.tagName==='button'&&e.textContent===text);A.ok(e&&!e.disabled,'missing quiz button '+text);e.click();}
qclick('🎙 开始跟读');A.equal(bridge.mode,'read');A.ok(bridge.vocab.length>190);
context.ranchDogSpeech(bridge.request,'result','ok',JSON.stringify(['unrelated']));A.equal(run('quizStage'),'read');A.equal(run('state.rice'),rice);A.match(ids.quiz.textContent,/听到：unrelated/);
qclick('🎙 开始跟读');const readStale=bridge.request;run("showPage('market')");context.ranchDogSpeech(readStale,'result','ok',JSON.stringify([word]));A.equal(run('state.rice'),rice);
run("showPage('learn');quizStage='read';renderQuiz()");
qclick('🎙 开始跟读');context.ranchDogSpeech(bridge.request,'result','ok',JSON.stringify([word.toLowerCase()]));A.equal(run('quizStage'),'spell');A.equal(run('state.rice'),rice);
const inputs=flatten(ids.quiz).filter(e=>e.tagName==='input'),answer=run("M.blanks(M.currentWord(state,BOOKS).word.en,quizKey).map(i=>M.currentWord(state,BOOKS).word.en[i]).join('')");
inputs.forEach((e,i)=>e.value=answer[i]);qclick('提交拼写');A.equal(run('state.rice'),rice+1);A.equal(run('quizStage'),'listen');
// Three failed reads unlock recovery, but do not themselves earn rice.
run("quizStage='read';renderQuiz()");for(let i=0;i<3;i++){qclick('🎙 开始跟读');context.ranchDogSpeech(bridge.request,'error','没听清','[]')}
qclick('识别有困难 · 继续拼写');A.equal(run('quizStage'),'spell');A.equal(run('state.rice'),rice+1);
console.log('PASS: dog status and voice split, scene commands, stale callbacks, sleep, read mode, wrong reading no reward, correct reading then spelling, recovery after three retries, isolation.');
