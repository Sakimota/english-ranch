const A=require('node:assert/strict'),M=require('../app/src/main/assets/game.js'),W=require('../app/src/main/assets/farm-world.js'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const s=M.newState('2026-12-29'),lay=W.layout(s),track={};A.equal(W.DOG_SPEED,12.5);
let p=W.dogPosition(s,0,lay,12,track),traveled=0,frames=new Set();
for(let t=.05;t<=3;t+=.05){let q=W.dogPosition(s,t,lay,12,track);traveled+=Math.hypot(q.x-p.x,q.y-p.y);p=q;frames.add(q.walkFrame);}
A.ok(traveled<=3*12.5+.01);A.ok(traveled>30);A.equal(frames.size,3);A.equal(new Set(W.DOG_WALK_FRAMES.map(f=>f.join('\n'))).size,3);
for(let i=0;i<3;i++){
 let rects=[];const ctx={fillStyle:'',fillRect(x,y,w,h){rects.push({x,y,w,h,color:this.fillStyle});}};
 W.dogSprite(ctx,40,25,'roam',i,false);
 A.ok(rects.length>0);A.ok(rects.every(r=>r.y+r.h<=25),'all paws and pixels on or above ground line');
 A.ok(!rects.some(r=>r.color==='#6f965b'),'no puppy shadow');
 A.equal(Math.max(...rects.map(r=>r.y+r.h)),25);
}
A.equal(M.commandDog(s,'stay',12).ok,true);const a=W.dogPosition(s,3.1,lay,12,track),b=W.dogPosition(s,4,lay,12,track);A.equal(a.x,b.x);A.equal(a.y,b.y);A.equal(b.walkFrame,1);A.equal(b.walking,false);
A.equal(M.commandDog(s,'go have fun',12).ok,true);W.dogPosition(s,4.1,lay,12,track);
let q;for(let t=4.15;t<150;t+=.05)q=W.dogPosition(s,t,lay,21,track);
A.equal(q.mode,'sleep');A.ok(!q.walking);
const grad=fs.readFileSync(path.join(root,'app/build.gradle'),'utf8');for(const dep of ['vosk-android:0.3.75@aar','jna:5.18.1@aar'])A.ok(grad.includes(dep));
A.ok(!grad.includes("com.alphacephei:vosk-model-en:"));const workflow=fs.readFileSync(path.join(root,".github/workflows/build-apk.yml"),"utf8");A.ok(workflow.includes("tools/prepare-offline-model.py"));A.ok(workflow.indexOf("tools/prepare-offline-model.py")<workflow.indexOf("gradle testDebugUnitTest assembleDebug"));
const native=fs.readFileSync(path.join(root,'app/src/main/java/com/englishranch/daily/OfflineDogSpeech.java'),'utf8');A.ok(native.includes('AudioRecord.READ_NON_BLOCKING'));A.ok(native.includes('new Recognizer(model,(float)RATE,DogCommandPolicy.GRAMMAR)'));A.ok(native.includes('getNoBackupFilesDir()'));
const manifest=fs.readFileSync(path.join(root,'app/src/main/AndroidManifest.xml'),'utf8');A.ok(!manifest.includes('android.permission.INTERNET'));A.ok(!manifest.includes('android.speech.RecognitionService'));
console.log('PASS: half-speed grounded three-frame gait, stationary stay, safe sleep return, pinned embedded offline model and no system-service manifest.');
