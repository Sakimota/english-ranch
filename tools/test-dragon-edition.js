const A=require('node:assert/strict'),M=require('../app/src/main/assets/game.js'),W=require('../app/src/main/assets/farm-world.js'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const grad=read('app/build.gradle'),manifest=read('app/src/main/AndroidManifest.xml'),workflow=read('.github/workflows/build-apk.yml');
A.match(grad,/applicationId 'com\.englishranch\.daily\.dragon'/);
A.match(grad,/namespace 'com\.englishranch\.daily'/);
A.match(grad,/versionName '1\.4\.2-dragon'/);
A.match(manifest,/android:label="英语牧场·龙龙版"/);
A.match(manifest,/android:name="com\.englishranch\.daily\.MainActivity"/);
A.match(workflow,/- dragon/);A.match(workflow,/name: english-ranch-dragon-apk/);
for(const f of ['index.html','game.js','ui.js','developer.js']){
 A.ok(!/小狗|狗粮|狗屋|🐶/.test(read('app/src/main/assets/'+f)),'Visible legacy companion wording removed: '+f);
}
const s=M.newState('2027-01-02');
A.equal(M.dogName(s),'小龙');A.equal(s.dog.foodDays,3);A.equal(M.dogLevel(s),1);
A.deepEqual(Object.keys(M.DOG_COMMANDS),['sit','stay','come back home','go have fun']);
A.equal(M.DOG_COMMANDS['come back home'].label,'回龙屋');
A.equal(W.DOG_WALK_FRAMES.length,3);
for(const mode of ['roam','sit','stay','home','hungry','sleep'])for(const flip of [true,false]){
 let rects=[];const c={fillStyle:'',fillRect(x,y,w,h){rects.push({x,y,w,h,color:this.fillStyle})}};
 W.dogSprite(c,40,25,mode,1,flip);
 A.ok(rects.length>0);A.equal(Math.max(...rects.map(r=>r.y+r.h)),25);
 A.ok(rects.every(r=>r.y+r.h<=25&&r.x>=24&&r.x+r.w<=56));
 A.ok(rects.some(r=>r.color==='#55966f'));A.ok(rects.some(r=>r.color==='#edb95b'));
}
const l=W.layout(s);
A.equal(l.doghouse.type,'doghouse');A.ok(l.doghouse.y+l.doghouse.h<l.plots[0].y);
const ctx=new Proxy({measureText:x=>({width:String(x).length*5})},{get:(t,p)=>p in t?t[p]:(()=>{}),set:(t,p,v)=>(t[p]=v,true)});
let f=W.draw(ctx,s,1,{width:320,height:l.height},{zoom:1,x:160,y:l.height/2},[],false,null,12,{x:119,y:117,i:4,mode:'roam',t:1,flip:false,travel:0});
A.equal(W.hitAt(f,119,111).type,'merchant');A.equal(W.hitAt(f,25,133).type,'doghouse');
A.ok(f.hits.some(h=>h.type==='dog'&&h.w>=32&&h.h>=24));
for(const p of ['illustrations/dog.jpg','illustrations/dogSit.jpg','illustrations/dogFood.jpg','illustrations/dogHouse.jpg','icons12/dragon-mark.png'])A.ok(fs.statSync(path.join(root,'app/src/main/assets',p)).size>100);
console.log('PASS: isolated dragon APK ID, label, specific assets, translated UI, unchanged four commands and balanced pet mechanics, grounded original poses, merchant foreground and usable dragon house.');
