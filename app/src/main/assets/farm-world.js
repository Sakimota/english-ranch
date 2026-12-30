/* English Ranch: original dynamic low-resolution pixel world.
 * Rendering is separate from the existing date-based economy; animation never creates resources. */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('./game.js'):root.Ranch;
const W=320, clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), rnd=(a,b,s=0)=>{let n=Math.imul(a+531,374761393)^Math.imul(b+593,668265263)^Math.imul(s+7,1597334677);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const palette={grass:'#9eb76c',grass2:'#a7bf75',grass3:'#91ab65',grass4:'#a3bc72',rim:'#668b51',ink:'#534c3b',soil:'#ab7552',soil2:'#825337',path:'#e5c592',pathEdge:'#c99f77',water:'#66aebe'};
function R(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();c.moveTo(Math.round(pts[0][0]),Math.round(pts[0][1]));for(let i=1;i<pts.length;i++)c.lineTo(Math.round(pts[i][0]),Math.round(pts[i][1]));c.closePath();c.fill()}
function px(c,x,y,rows,colors,scale=1,flip=false){const w=rows.reduce((n,r)=>Math.max(n,r.length),0);for(let yy=0;yy<rows.length;yy++){const r=rows[yy];for(let xx=0;xx<r.length;xx++){const col=colors[r[xx]];if(col)R(c,x+(flip?w-1-xx:xx)*scale,y+yy*scale,scale,scale,col)}}}
function shadow(c,x,y,w,h){R(c,x+3,y,w-6,h,'#6f965b');R(c,x+1,y+1,w-2,h-2,'#6f965b');}
function label(c,text,x,y,clr='#65523d',bg='#fff4d5'){c.font='bold 8px monospace';let width=Math.max(14,Math.ceil(c.measureText(text).width)+6);R(c,x-width/2+1,y+1,width,10,'#687d4e');R(c,x-width/2,y,width,9,bg);R(c,x-width/2+1,y-1,width-2,1,'#f9e9bd');c.fillStyle=clr;c.textAlign='center';c.textBaseline='top';c.fillText(text,Math.round(x),Math.round(y));}
function grassTuft(c,x,y,shade='#729d58'){R(c,x,y,1,3,shade);R(c,x-2,y-1,1,2,shade);R(c,x+2,y-2,1,3,shade);R(c,x-1,y+2,3,1,shade)}
function flower(c,x,y,k=0){const a=['#fff0ba','#f8c3bb','#fff5db','#b3b4e6'][k%4];R(c,x,y,1,4,'#648e4c');R(c,x-1,y+1,2,1,'#759c54');R(c,x-2,y-2,5,2,a);R(c,x-1,y-3,3,4,a);R(c,x,y-1,1,1,'#cc9b4d')}
function rock(c,x,y){R(c,x+1,y+4,9,3,'#809562');R(c,x,y+1,9,5,'#7d8973');R(c,x+2,y,6,4,'#b8bba1');R(c,x+1,y+1,4,1,'#d2d0b3');R(c,x+6,y+3,2,2,'#969a85')}
function tree(c,x,y,kind=0,t=0){ // y is trunk base
 shadow(c,x-12,y-1,25,6);R(c,x-3,y-12,6,14,'#7f543e');R(c,x-1,y-12,3,13,'#a7764d');
 let d=Math.round(Math.sin(t*1.25+x)*.6),a=kind?'#688e53':'#4f7f51',b=kind?'#8dad57':'#6d9a58',z=kind?'#a8bd65':'#93b56c';
 poly(c,[[x-19+d,y-13],[x-23+d,y-24],[x-18+d,y-34],[x-11+d,y-38],[x-9+d,y-44],[x+7+d,y-45],[x+13+d,y-39],[x+21+d,y-35],[x+24+d,y-25],[x+20+d,y-14],[x+10+d,y-10],[x-9+d,y-9]],a);
 R(c,x-19+d,y-29,36,10,b);R(c,x-15+d,y-35,28,10,b);R(c,x-8+d,y-41,15,8,b);R(c,x-15+d,y-32,13,12,z);R(c,x-6+d,y-39,11,7,z);R(c,x+4+d,y-30,12,9,'#83a85d');R(c,x-13+d,y-15,9,3,'#62944f');R(c,x+7+d,y-15,11,3,'#608f4d');
 if(kind){for(let i=0;i<4;i++){let fx=x-13+[0,10,21,28][i],fy=y-26+[3,-5,1,7][i];R(c,fx,fy,3,3,'#d9a25c');R(c,fx,fy,1,1,'#f0d48c')}}
}
function bush(c,x,y,kind=0){shadow(c,x-8,y+5,19,4);R(c,x-9,y-1,19,8,'#618c50');R(c,x-6,y-5,13,10,'#7ca35a');R(c,x-4,y-7,8,6,'#a9bd65');R(c,x-7,y-2,6,2,'#94b35c');if(kind){R(c,x-5,y,2,2,'#e7a090');R(c,x+5,y+1,2,2,'#e7a090')}}
function woodPost(c,x,y){R(c,x+1,y+3,4,3,'#7b985f');R(c,x,y-7,4,12,'#8e6747');R(c,x,y-7,3,9,'#d0a26c');R(c,x,y-8,4,2,'#e5c68a');R(c,x+1,y-5,1,3,'#f1d59e')}
function fenceH(c,x,y,w,gap0=-1,gap1=-1){for(let xx=x;xx<x+w;xx+=12){let end=Math.min(xx+12,x+w);if(xx>=gap0&&xx<gap1)continue;R(c,xx,y-3,end-xx,2,'#9c794f');R(c,xx,y-4,end-xx,1,'#d6ad76');R(c,xx,y+2,end-xx,2,'#a48154');woodPost(c,xx,y)}woodPost(c,x+w,y)}
function fenceV(c,x,y,h){for(let yy=y;yy<y+h;yy+=12){R(c,x+1,yy,2,12,'#a38050');R(c,x,yy,1,12,'#d8b384');woodPost(c,x-1,yy)}woodPost(c,x-1,y+h)}
function pathH(c,x,y,w,h=18){R(c,x,y,w,h,'#c7a576');R(c,x,y+2,w,h-4,'#e1c496');R(c,x,y+3,w,h-6,'#ebd3a3');for(let xx=x+4;xx<x+w-3;xx+=13){let py=y+4+Math.floor(rnd(xx,y)*Math.max(3,h-8));R(c,xx,py,2,1,'#d0b082');if(rnd(xx,y,2)>.65)R(c,xx+2,py+3,3,1,'#e3c193')}}
function pathV(c,x,y,w,h){R(c,x,y,w,h,'#c7a576');R(c,x+2,y,w-4,h,'#e2c698');R(c,x+3,y,w-6,h,'#eed5a3');for(let yy=y+3;yy<y+h;yy+=12){let xx=x+4+Math.floor(rnd(x,yy)*Math.max(2,w-9));R(c,xx,yy,2,1,'#d3b182');if(rnd(x,yy,2)>.6)R(c,xx+2,yy+4,2,1,'#dfbd8c')}}
function roof(c,x,y,w,h,main='#b86951',light='#d58a63',dark='#88513d'){
 poly(c,[[x-5,y+h],[x-1,y+h-5],[x+w/2,y],[x+w+1,y+h-5],[x+w+5,y+h]],dark);
 poly(c,[[x-2,y+h-2],[x+w/2,y+3],[x+w+2,y+h-2]],main);
 for(let i=0;i<4;i++){let yy=y+8+i*7;if(yy>=y+h-2)break;let half=(yy-y)*w/(2*h);R(c,x+w/2-half+3,yy,2*half-6,1,dark);for(let j=0;j<4;j++){const xx=x+w/2-half+5+j*12;if(xx<x+w/2+half-3)R(c,xx,yy-4,1,3,light)}}
 R(c,x-4,y+h-1,w+8,3,dark);R(c,x-2,y+h-2,w+4,1,light)
}
function windowP(c,x,y,w=12,h=14){R(c,x-1,y-1,w+2,h+2,'#7e593e');R(c,x,y,w,h,'#c9c08d');R(c,x+2,y+2,w-4,h-4,'#789da3');R(c,x+2,y+2,w-5,4,'#abcee0');R(c,x+w/2,y+1,2,h-2,'#ecd6a6');R(c,x+1,y+h/2,w-2,2,'#ecd6a6');R(c,x-2,y+h,w+4,2,'#b28c61')}
function house(c,x,y,t){shadow(c,x-3,y+58,85,8);R(c,x,y+24,76,37,'#966340');R(c,x+2,y+25,72,35,'#e1ba80');R(c,x+5,y+28,66,30,'#eacb91');for(let yy=y+33;yy<y+58;yy+=6)R(c,x+5,yy,66,1,'#ca9e6d');R(c,x+2,y+53,72,7,'#c69967');R(c,x+55,y+2,10,20,'#875b47');R(c,x+57,y+3,6,16,'#b9886b');R(c,x+53,y+1,14,3,'#744c40');
 roof(c,x,y-5,76,34);windowP(c,x+10,y+34,14,13);windowP(c,x+51,y+34,14,13);
 R(c,x+30,y+40,19,21,'#784e36');R(c,x+32,y+42,15,19,'#a47348');R(c,x+34,y+43,11,17,'#b68752');R(c,x+43,y+51,2,2,'#eccd78');R(c,x+25,y+60,29,6,'#9c8c6d');R(c,x+28,y+60,23,2,'#d4bd96');
 R(c,x+8,y+57,17,4,'#956445');flower(c,x+12,y+56,0);flower(c,x+18,y+56,1);flower(c,x+21,y+56,0);R(c,x+51,y+57,17,4,'#956445');flower(c,x+55,y+56,1);flower(c,x+62,y+56,0);
 for(let i=0;i<3;i++){let phase=(t*.34+i/3)%1;let a=1-phase;c.save();c.globalAlpha=a*.6;let sx=x+59+phase*9,sy=y-3-phase*19;R(c,sx-3,sy,7+phase*4,3,'#f5efcf');R(c,sx-1,sy-2,5+phase*4,2,'#fff8e3');c.restore()}
}
function coop(c,x,y){shadow(c,x+1,y+43,61,7);R(c,x,y+10,58,38,'#725a38');R(c,x+2,y+13,54,33,'#d2a363');for(let yy=y+18;yy<y+45;yy+=5)R(c,x+4,yy,50,1,'#ac8052');R(c,x+4,y+28,14,16,'#8a603f');R(c,x+5,y+30,11,13,'#c59356');windowP(c,x+37,y+24,11,12);R(c,x+22,y+29,14,15,'#5b4c35');R(c,x+23,y+32,12,12,'#84643d');roof(c,x,y-3,58,24,'#ac7751','#d39c64','#79573e');R(c,x+23,y+44,13,5,'#73583b');R(c,x+22,y+48,16,3,'#ca9c59');R(c,x+20,y+51,19,3,'#a77b4e')}
function well(c,x,y){shadow(c,x-15,y+4,31,6);R(c,x-13,y-7,26,14,'#7c826d');R(c,x-11,y-5,22,10,'#bbb59a');R(c,x-9,y-1,18,2,'#928e79');R(c,x-8,y+4,20,2,'#92907b');R(c,x-10,y-9,20,6,'#567b78');R(c,x-7,y-8,14,4,'#84b9ba');R(c,x-15,y-23,3,20,'#906845');R(c,x+12,y-23,3,20,'#906845');roof(c,x-17,y-32,34,13,'#9b8060','#c5a77c','#775a43');R(c,x-2,y-17,2,11,'#b59b6b')}
function crate(c,x,y){R(c,x+1,y+1,13,10,'#7d9959');R(c,x,y,12,10,'#8c6846');R(c,x+1,y+1,10,8,'#bc9761');R(c,x+2,y+3,8,1,'#9d754d');R(c,x+2,y+6,8,1,'#9d754d');R(c,x+2,y+1,1,8,'#ddbf83');R(c,x+9,y+1,1,8,'#8d673f')}
function bench(c,x,y){R(c,x,y+7,18,4,'#78955a');R(c,x+2,y+1,14,4,'#9a754b');R(c,x+2,y-1,14,2,'#dabb7b');R(c,x+1,y+4,16,3,'#b99a62');R(c,x+3,y+7,2,4,'#81613c');R(c,x+13,y+7,2,4,'#81613c')}
function sign(c,x,y,kind='+'){R(c,x-1,y-3,3,14,'#926b47');R(c,x-8,y-9,17,12,'#75583c');R(c,x-7,y-8,15,10,'#d4b680');R(c,x-6,y-7,13,1,'#e8cc92');c.font='bold 8px monospace';c.textBaseline='middle';c.textAlign='center';c.fillStyle='#76573d';c.fillText(kind,x+.5,y-3)}
const chickRows=[
 '........rr......','.......rrrr.....','.......rcr......','......oooo......','.....owwwo......','.....owwwok.....','.....owwwooo....','....owwwwwwo....','...owwwwwwwwo...','..owwwwwwwwwwo..','..owwsswwwwswo..','...owsssssssso..','....ooooooo.....','.......g.g......','......gg.gg.....'];
const chickColors={r:'#bd6651',c:'#da9678',o:'#826c51',w:'#fff1d6',s:'#e4d5b5',g:'#b88744',k:'#c78c38'};
function hen(c,x,y,t,flip,feed=false){const bob=Math.sin(t*5+x)>0?1:0;shadow(c,x-8,y+1,19,4);px(c,x-8,y-14-bob,chickRows,chickColors,1,flip);if(feed&&Math.sin(t*3+x)>.65){R(c,x+(flip?-10:10),y-2,2,1,'#cba46a');R(c,x+(flip?-12:12),y,1,1,'#cba46a')}}
// Original jade-and-gold Chinese dragon. Legacy dog identifiers are kept for save/schema compatibility.
function dogHouse(c,x,y){
 // Small Chinese-style pavilion with jade upturned eaves, wooden posts and red lantern.
 R(c,x+1,y+17,23,2,'#8d7856');R(c,x+2,y+5,21,12,'#826443');
 R(c,x+4,y+6,17,10,'#dfba82');R(c,x+4,y+7,3,10,'#a85f43');R(c,x+19,y+7,3,10,'#a85f43');
 R(c,x+8,y+8,10,9,'#705541');R(c,x+10,y+9,6,8,'#4b4935');
 poly(c,[[x-3,y+2],[x+1,y+3],[x+5,y-1],[x+10,y-4],[x+12,y-5],[x+15,y-3],[x+20,y+1],[x+24,y+3],[x+28,y+1],[x+26,y+7],[x-1,y+7]],'#395b4f');
 poly(c,[[x-1,y+3],[x+4,y+4],[x+8,y],[x+12,y-3],[x+16,y],[x+21,y+4],[x+26,y+3],[x+25,y+5],[x,y+5]],'#6e9b69');
 R(c,x+1,y+5,24,1,'#d5b66c');R(c,x+10,y-5,5,2,'#ebc773');
 R(c,x+25,y+7,2,4,'#9d6244');R(c,x+24,y+10,4,4,'#cf7852');R(c,x+25,y+10,2,1,'#e9bf78');
 R(c,x+25,y+14,2,2,'#d6b16a');R(c,x+7,y+17,12,2,'#c7ae7b');
}
const DOG_COLORS={"o":"#39554a","g":"#55966f","j":"#77b88a","l":"#a4cf92","s":"#397860","b":"#f2d48b","c":"#fff0bc","h":"#c78b48","y":"#edb95b","r":"#bd6b49","m":"#d88e59","n":"#2e3d38","w":"#fff9e9","p":"#d89778"};
const DOG_WALK_FRAMES=[[".......................o........","...............o.oy...oyo..oy...","...............yyoy....oyoyyo...",".................yyo....oyo.....","...o..............oyooooooo.....","...oyoo..........oorggggggoo....","..ooyyyo.........rrrjjjjjjgoo...","..oyyyyoo.......orrgjjjwnnjgg...","..ooyooo........omrgjjgnnngggocc","...ososo.......ormrgjggnnngggoc.","...osjso...o...ormrgggppgooooco.","...ossjo...mo..ormrgggggocccchbo","...ossjso.ooo..morrrgggobccccbbo","....sssjsoooooooorrrgggobbbbbobo",".....ssogjjjjljjjoorrgoobbooocoo","......soggljjjjjljjoorooooooboc.","......ogggjjjjjjgbbbobbbggo.o.cc","......oggbbbbbbbbbbbbbbbbgo....c",".......ogbbbbbbbbbbbbbbbbgo....c","........ogggggbbbbbbbbggoo......",".......ooooooooooooooogoogo.....","......oosoo....og....osogo......","......oooo.....ooo...ooooo......","......bbb......bbb....bbbb......"],[".......................o........","...............o.oy...oyo..oy...","...............yyoy....oyoyyo...","..o..............yyo....oyo.....","..oyoo............oyooooooo.....",".ooyyyo..........oorggggggoo....",".oyyyyoo.........rrrjjjjjjgoo...",".osyooo.........orrgjjjwnnjgg...","..ososso........omrgjjgnnngggocc","..ossjso.......ormrgjggnnngggoc.","...osjso...o...ormrgggppgooooco.","...ossjo...mo..ormrgggggocccchbo","...ossjso.ooo..morrrgggobccccbbo","....sssjsoooooooorrrgggobbbbbobo",".....ssogjjjjljjjoorrgoobbooocoo","......soggljjjjjljjoorooooooboc.","......ogggjjjjjjgbbbobbbggo.o.cc","......oggbbbbbbbbbbbbbbbbgo....c",".......ogbbbbbbbbbbbbbbbbgo....c","........ogggggbbbbbbbbggooo.....",".........ooooooooooooogoogo.....",".........oso.ogo....osoo.ogo....",".........ooo.ooo....ooo..ooo....",".........bbb.bbb....bbb..bbb...."],[".......................o........","...............o.oy...oyo..oy...","...............yyoy....oyoyyo...",".................yyo....oyo.....",".o................oyooooooo.....",".oyoo............oorggggggoo....","ooyyyo...........rrrjjjjjjgoo...","oyyyyoo.........orrgjjjwnnjgg...",".syooss.........omrgjjgnnngggocc",".ooosjso.......ormrgjggnnngggoc.","...osjso...o...ormrgggppgooooco.","...ossjo...mo..ormrgggggocccchbo","...ossjso.ooo..morrrgggobccccbbo","....sssjsoooooooorrrgggobbbbbobo",".....ssogjjjjljjjoorrgoobbooocoo","......soggljjjjjljjoorooooooboc.","......ogggjjjjjjgbbbobbbggo.o.cc","......oggbbbbbbbbbbbbbbbbgo....c",".......ogbbbbbbbbbbbbbbbbgo....c","........ogggggbbbbbbbbggooo.....",".........ooooooooooooogoogoo....","..........oooogoo.ooso.oooggoo..","...........ooooo..oooo....oooo..","............bbb...bbb......bbb.."]];
const DOG_SIT=[".......................o........","...............o.oy...oyo..oy...","...............yyoy....oyoyyo...","..o..............yyo....oyo.....","..oyoo............oyooooooo.....",".ooyyyo..........oorggggggoo....",".oyyyyoo.........rrrjjjjjjgoo...",".osyooo.........orrgjjjwnnjgg...","..ososso........omrgjjgnnngggocc","..ossjso.......ormrgjggnnngggoc.","...osjso.......ormrgggppgooooco.","...ossjo.......ormrgggggocccchbo","...ossjso..oooooorrrgggobccccbbo","....sssjsoooggggorrrgggobbbbbobo",".....sssjsoggjjggoorrgoobbooocoo","......sssogggjjggjjoorooooooboc.","......ooogggggggggbbobbbgo..o.cc","........oggggggbbbbbbbbbggo....c",".......ogggbbbbbbbbbbbbbggo....c",".......ogggbbbbbbbbbbbbbbo......","......ogggbbbbbbbbbbbbbbbo......",".......ooggggbbbbbbbbbgooo......",".........oogooooggggggoooo......","..........oobbbooooooobbbo......"];
const DRAGON_SLEEP=["................................","................................","................................","................................","................................","................................","................................","................................","..................y.........y...","................yyyy.....yyyy...","................y.yy.....yy.....","..................yyyoooyyoo....","................o.oyggggyygoo...",".........ooooooogoogggggggggo...","........ooggggggogggggggggggoo..",".......oogggggggoggggggngngggoo.",".......ogggggggoggggggggnggggoo.","......ogggbbbbbogggggggggbbhhbo.",".....ogggbbbbboogggggggggbbbbbo.",".....ogbbbbggggooggggggggbbbbbo.","....ogbbbgbbbbbboggggggggggoooo.","....oggbggbbbbbbgoooooooogooo...","......oogggggggggggggggo.bbbb...","........oooooooooooooooo.bbbb..."];
function dogSprite(c,x,y,mode,walkFrame=1,flip=false){
 const frame=mode==='roam'?Math.max(0,Math.min(2,Math.floor(walkFrame))):1;
 const rows=mode==='sleep'?DRAGON_SLEEP:['sit','home','hungry'].includes(mode)?DOG_SIT:DOG_WALK_FRAMES[frame];
 // Every pose rests exactly at ground contact; no detached shadow.
 px(c,x-16,y-24,rows,DOG_COLORS,1,flip);
}
const DOG_HOME={x:24,y:142},DOG_SPEED=12.5,DOG_STEP=3;
function dogPosition(s,t,lay,hour,track){
 const mode=M.dogMode(s,hour),atHome=['home','hungry','sleep'].includes(mode);
 const roadY=117,route=[[24,roadY],[60,roadY],[96,roadY],[138,roadY],[160,roadY],[160,lay.height-43],[160,roadY],[138,roadY],[96,roadY],[60,roadY]];
 if(!track){
  if(atHome)return {...DOG_HOME,mode,flip:false,walkFrame:1,walking:false};
  if(mode!=='roam')return {x:46,y:roadY,mode,flip:false,walkFrame:1,walking:false};
  // Static previews use the same speed as the stateful game, independent of segment length.
  const lengths=route.map((a,i)=>{let b=route[(i+1)%route.length];return Math.hypot(b[0]-a[0],b[1]-a[1]);});
  let distance=Math.max(0,t)*DOG_SPEED,length=lengths.reduce((a,b)=>a+b,0),d=distance%length,i=0;
  while(d>=lengths[i]&&i<lengths.length-1){d-=lengths[i];i++;}
  const a=route[i],b=route[(i+1)%route.length],f=d/lengths[i];return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,mode,flip:b[0]<a[0],walkFrame:Math.floor(distance/DOG_STEP)%3,walking:true};
 }
 if(track.x===undefined){Object.assign(track,atHome?DOG_HOME:{x:46,y:roadY},{i:1,mode,t,flip:false,travel:0});}
 let dt=Math.max(0,Math.min(.15,t-track.t));track.t=t;
 track.y=Math.min(track.y,lay.height-18);
 if(mode!==track.mode&&mode==='roam'){track.i=track.x>=145?6:track.x>100?8:0;}
 track.mode=mode;
 let target,walking=false;
 if(atHome){
  if(Math.abs(track.x-DOG_HOME.x)<1)target=[DOG_HOME.x,DOG_HOME.y];
  else if(track.y>roadY+1)target=[track.x,roadY];
  else target=[DOG_HOME.x,roadY];
 }else if(mode==='roam'){
  if(track.y>roadY+1&&track.x<100)target=[track.x,roadY];else target=route[track.i%route.length];
 }
 if(target){const dx=target[0]-track.x,dy=target[1]-track.y,dist=Math.hypot(dx,dy),step=Math.min(dist,dt*DOG_SPEED);if(Math.abs(dx)>.1)track.flip=dx<0;
  if(dist>.01&&step>0){track.x+=step*dx/dist;track.y+=step*dy/dist;track.travel=(track.travel||0)+step;walking=true;}
  if(dist<=step+.01&&mode==='roam'&&target===route[track.i%route.length])track.i=(track.i+1)%route.length;
 }
 const home=Math.hypot(track.x-DOG_HOME.x,track.y-DOG_HOME.y)<1;
 return {x:track.x,y:track.y,mode:atHome&&!home?'roam':mode,flip:track.flip,returning:atHome&&!home,walkFrame:walking?Math.floor((track.travel||0)/DOG_STEP)%3:1,walking};
}
function egg(c,x,y){R(c,x-3,y+2,8,3,'#b19863');R(c,x-2,y-2,6,5,'#7e6549');R(c,x-1,y-4,4,7,'#f6e5bb');R(c,x-1,y-3,2,3,'#fff5de')}
function seedling(c,x,y,t){let sw=Math.round(Math.sin(t*2+x)*.5);R(c,x,y-6,1,7,'#477f46');R(c,x-4+sw,y-5,4,2,'#669c50');R(c,x-3+sw,y-7,3,2,'#96b85b');R(c,x+1+sw,y-7,4,3,'#568d47');R(c,x+1,y-8,2,2,'#a8c36b')}
function corn(c,x,y,ripe,t){let a=Math.round(Math.sin(t*1.7+x)*.6);R(c,x,y-14,2,14,'#557e43');R(c,x-4+a,y-10,5,3,'#659b4a');R(c,x-6+a,y-11,4,2,'#90af57');R(c,x+1+a,y-9,5,3,'#527f3f');R(c,x+5+a,y-11,3,2,'#7fa34e');R(c,x+a,y-17,2,4,'#a0b454');R(c,x-2+a,y-17,2,2,'#b7bd72');if(ripe){R(c,x-2+a,y-12,4,7,'#af8637');R(c,x-1+a,y-12,3,6,'#e4bc56');R(c,x+a,y-11,1,4,'#f6d779');R(c,x+1+a,y-5,3,3,'#5d984c')}}
function tomato(c,x,y,ripe,t){let a=Math.round(Math.sin(t*1.8+x)*.6);R(c,x,y-12,1,13,'#5e8247');R(c,x-4+a,y-11,8,3,'#548847');R(c,x-6+a,y-8,12,5,'#578948');R(c,x-4+a,y-12,5,3,'#8fb15a');R(c,x+2+a,y-9,4,3,'#87a75a');if(ripe){for(const [dx,dy] of [[-4,-5],[3,-6],[-1,-9]]){R(c,x+dx+a,y+dy,4,4,'#a94d40');R(c,x+dx+a,y+dy,3,3,'#dc795c');R(c,x+dx+1+a,y+dy,1,1,'#f4ad79')}}}

function appleFruit(c,x,y,k=1){R(c,x-1*k,y-5*k,1*k,3*k,'#684d34');R(c,x,y-5*k,3*k,2*k,'#75a34c');R(c,x-3*k,y-2*k,7*k,5*k,'#ad4c42');R(c,x-2*k,y-3*k,5*k,7*k,'#c65347');R(c,x-1*k,y-2*k,3*k,4*k,'#e67f58');R(c,x-2*k,y-2*k,1*k,2*k,'#ffd19a');}
function appleTree(c,x,y,g,t){
 if(g===0){seedling(c,x,y,t);return;}
 const size=g===1?5:g===2?9:12,sw=Math.round(Math.sin(t*1.2+x)*.5);
 shadow(c,x-size,y+1,size*2,3);R(c,x-1,y-size-4,3,size+5,'#8c6140');R(c,x-3,y-size,7,2,'#a17a51');
 const cy=y-size-5;R(c,x-size+sw,cy-size/2,size*2,size,'#527b43');R(c,x-size+2+sw,cy-size/2-3,size*2-4,size+3,'#6f984d');R(c,x-size+4+sw,cy-size/2-4,size*2-8,size-2,'#93b65d');R(c,x-size+3+sw,cy-1,4,4,'#a9bf67');
 if(g>=3){for(const [dx,dy] of [[-6,-2],[4,-4],[-1,4],[7,2]])appleFruit(c,x+dx+sw,cy+dy,.65);}
}
function milkBottle(c,x,y,k=1){R(c,x-3*k,y-9*k,6*k,3*k,'#668e9d');R(c,x-2*k,y-6*k,4*k,2*k,'#a9c8ce');R(c,x-4*k,y-4*k,8*k,11*k,'#6b8d93');R(c,x-3*k,y-3*k,6*k,9*k,'#f9f2d6');R(c,x-3*k,y+1*k,6*k,3*k,'#85b6c7');R(c,x-2*k,y-3*k,k,8*k,'#fff9e7');}
function cow(c,x,y,t,flip,fed=false){
 const b=Math.sin(t*4+x)>0?1:0;shadow(c,x-15,y+2,30,5);
 const rows=['.....hh...........hh........','....hhhooooooooooohhh.......','...ooowwwwwwwwwwooowwo......','..owwwwwwwwwwwwwwoowwwo.....','.owwwwbbbwwwwwwwwwoowwoo....','.owwwbbbbbwwwwbbwwowwwooo...','.owwwbbbbwwwwwbbbwoosswwoo..','.owwwwwwwwwwwwbbbwoosswwoo..','.owwwwwwwwwwwwwwwwoossppo...','..owwwbbwwwwwwwwwooooppo....','...owwbbwwwwwwwwwoooooo.....','....ooooooooooooooo.........','....oo....oo...oo.oo........','....oo....oo...oo.oo........','....bb....bb...bb.bb........'];
 const color={h:'#cba878',o:'#635849',w:'#fff1d5',b:'#5e5b52',s:'#e3cda7',p:'#e5a6a0'};
 px(c,x-14,y-14-b,rows,color,1,flip);R(c,x+(flip?-9:8),y-10-b,2,2,'#373b34');
 if(fed&&Math.sin(t*3+x)>.6){R(c,x+(flip?-17:17),y-1,3,2,'#c9b46e');}
}
function barn(c,x,y){shadow(c,x-2,y+42,78,8);R(c,x,y+8,72,39,'#8b583c');R(c,x+2,y+10,68,35,'#d19a70');for(let xx=x+6;xx<x+68;xx+=8)R(c,xx,y+15,1,29,'#bd815b');
 roof(c,x,y-4,72,27,'#a55549','#c8795c','#6f453c');R(c,x+26,y+25,20,21,'#624f3d');R(c,x+28,y+26,16,19,'#956b4a');R(c,x+35,y+26,2,19,'#684e3a');windowP(c,x+7,y+25,13,12);windowP(c,x+52,y+25,13,12);R(c,x+27,y+45,18,3,'#b79b69');}
function decor(c,key,x,y,t){
 if(key==='flowers'){R(c,x-19,y-12,38,21,'#97744f');R(c,x-17,y-10,34,17,'#c79b66');R(c,x-14,y-8,28,13,'#728f53');for(let i=0;i<7;i++)flower(c,x-12+(i*11)%25,y-5+(i%2)*8+(Math.sin(t*2+i)>.8?1:0),i);}
 else if(key==='bench'){bench(c,x-9,y-4);flower(c,x-13,y+3,1);flower(c,x+13,y+5,2);}
 else if(key==='lantern'){R(c,x-2,y-17,4,19,'#70563d');R(c,x-3,y+2,6,3,'#9b8056');R(c,x-6,y-24,12,9,'#70543a');R(c,x-4,y-22,8,6,'#eacb86');R(c,x-2,y-21,4,5,'#fff0ad');R(c,x-7,y-25,14,2,'#5f503c');}
 else if(key==='stones'){for(let i=0;i<5;i++){const xx=x-18+i*9,yy=y-4+(i%2)*3;R(c,xx,yy,8,9,'#7e8a78');R(c,xx+1,yy+1,6,6,'#c5c9b1');R(c,xx+2,yy+1,3,2,'#e5e1bf')}}
 else if(key==='arch'){R(c,x-16,y-21,4,29,'#8b6947');R(c,x+12,y-21,4,29,'#8b6947');R(c,x-14,y-26,28,5,'#a68659');for(let i=0;i<7;i++){const xx=x-14+i*4;R(c,xx,y-27-(i%2),5,6,'#71954e');if(i%2===0)flower(c,xx+1,y-25,i)}for(let i=0;i<3;i++){R(c,x-16,y-19+i*7,6,5,'#71954e');R(c,x+10,y-19+i*7,6,5,'#71954e')}}
 else if(key==='windmill'){
  R(c,x-10,y-20,20,27,'#c59568');R(c,x-8,y-18,16,23,'#e3ba84');R(c,x-3,y-1,6,8,'#926446');roof(c,x-10,y-29,20,10,'#b56550','#dc9278','#865342');
  const cy=y-20;for(let i=0;i<4;i++){let a=t*.75+i*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;poly(c,[[x,cy],[x+dx*20+nx*2,cy+dy*20+ny*2],[x+dx*20+nx*7,cy+dy*20+ny*7],[x+dx*4+nx*3,cy+dy*4+ny*3]],'#f3e0b6');}R(c,x-2,cy-2,4,4,'#88604c');
 }
}
function icon(c,key){
 // 64×64 logical pixels, all thumbnails are original raster pixel drawings.
 c.save();c.translate(32,39);c.scale(1.6,1.6);
 if(key==='appleSeed'){R(c,-10,-16,20,25,'#b88855');R(c,-8,-14,16,21,'#eed4a0');appleFruit(c,0,-3,1.2);}
 else if(key==='apple')for(const [x,y]of [[-5,3],[7,3],[0,-6]])appleFruit(c,x,y,1.3);
 else if(key.startsWith('apple'))appleTree(c,0,10,key==='appleYoung'?1:key==='appleTree'?2:3,0);
 else if(key==='milk')milkBottle(c,0,-2,1.65);
 else if(key==='cowFeed'){R(c,-11,-13,22,24,'#9c784b');R(c,-9,-12,18,21,'#ddba7e');R(c,-5,-16,10,4,'#c0a160');for(let i=0;i<5;i++)R(c,-6+i*3,-3+(i%2)*2,2,6,'#9d8b51');}
 else if(key==='cow')cow(c,0,7,0,false);
 else if(key==='barn'){c.scale(.5,.5);barn(c,-36,-28);}
 else decor(c,key,0,4,0.2);
 c.restore();
}

function sparkle(c,x,y,t){let a=Math.sin(t*4+x)*.5+.5;if(a<.35)return;R(c,x,y-2,1,5,'#fff2b7');R(c,x-2,y,5,1,'#fff2b7');R(c,x,y,1,1,'#e6bd69')}
function bubble(c,x,y,kind,t){const bob=kind==='ready'?Math.round(Math.sin(t*3)*2):Math.round(Math.sin(t*2.2+x)*1);
 x=Math.round(x);y=Math.round(y+bob);R(c,x-7,y-8,15,13,'#78965a');R(c,x-6,y-9,13,14,'#fff7da');R(c,x-8,y-7,17,10,'#fff7da');R(c,x-7,y-8,15,12,'#fff7da');R(c,x-2,y+5,4,2,'#fff7da');
 if(kind==='water'){px(c,x-3,y-7,['...b...','..bbb..','.bbbbb.','.bbbbb.','bbbbbbb','bbbbbbb','.bbbbb.','..bbb..'],{b:'#5f9fbf'});R(c,x-2,y-3,1,2,'#c7eaf1');}
 else if(kind==='feed'){R(c,x-4,y-2,9,5,'#bd9653');R(c,x-3,y-3,7,3,'#e4ba65');R(c,x-2,y-6,3,3,'#d1a759');R(c,x+2,y-4,2,2,'#f0d28c');R(c,x-3,y+1,7,1,'#a27d47');}
 else if(kind==='milk'){milkBottle(c,x,y-1,.65);}
 else if(kind==='egg'){px(c,x-3,y-6,['..ooo..','.owwwo.','owwwwwo','owwwwwo','owwwswo','.ooooo.'],{o:'#b39864',w:'#fff0cf',s:'#e8d1a8'});}
 else if(kind==='ready'){R(c,x-1,y-7,3,9,'#dcad4d');R(c,x-4,y-4,9,3,'#edc563');R(c,x,y-3,1,1,'#fff5c7');}
 else if(kind==='plus'){R(c,x-1,y-6,3,9,'#73945a');R(c,x-4,y-3,9,3,'#73945a')}
 else if(kind==='done'){R(c,x-4,y-2,3,2,'#628951');R(c,x-2,y,2,2,'#628951');R(c,x,y-1,2,2,'#628951');R(c,x+2,y-3,2,2,'#628951');}
}
function plot(c,r,p,t,day){let {x,y,w,h}=r;const wet=p.watered===day;shadow(c,x+1,y+3,w,h);R(c,x,y,w,h,'#785634');R(c,x+1,y+1,w-2,h-2,'#c09865');R(c,x+3,y+3,w-6,h-6,wet?'#866047':'#b17b51');R(c,x+3,y+3,w-6,2,wet?'#b58a5f':'#c5935f');
 for(let row=0;row<3;row++){let yy=y+8+row*12;R(c,x+5,yy,w-10,6,wet?'#76513c':'#94623e');R(c,x+5,yy,w-10,2,wet?'#b18458':'#c48e58');for(let i=0;i<6;i++){let xx=x+7+i*7;R(c,xx,yy+4,2,1,wet?'#aa8057':'#c39565')}}
 if(p.crop){
  const ready=M.cropReady(p);
  if(p.crop==='apple'){appleTree(c,x+17,y+25,p.growth,t);appleTree(c,x+41,y+39,p.growth,t+.3);}
  else for(let row=0;row<3;row++)for(let col=0;col<3;col++){let xx=x+12+col*17,yy=y+13+row*12;if(p.growth===0)seedling(c,xx,yy,t);else if(p.crop==='corn')corn(c,xx,yy,ready,t);else tomato(c,xx,yy,ready,t);}
  if(ready)sparkle(c,x+w-8,y+6,t);
 }
 const status=!p.crop?'plus':M.cropReady(p)?'ready':wet?'done':'water';bubble(c,x+w/2,y-4,status,t);
}
function pond(c,r,p,t,day){const {x,y,w,h}=r;
 poly(c,[[x+12,y],[x+w-12,y],[x+w,y+14],[x+w,y+h-16],[x+w-13,y+h],[x+12,y+h],[x,y+h-14],[x,y+13]],'#6b935b');
 poly(c,[[x+13,y+4],[x+w-13,y+4],[x+w-5,y+15],[x+w-5,y+h-15],[x+w-15,y+h-4],[x+15,y+h-4],[x+5,y+h-15],[x+5,y+15]],'#b7c28a');
 poly(c,[[x+16,y+7],[x+w-16,y+7],[x+w-9,y+17],[x+w-9,y+h-17],[x+w-17,y+h-7],[x+17,y+h-7],[x+9,y+h-17],[x+9,y+17]],'#508fa2');
 poly(c,[[x+18,y+10],[x+w-19,y+10],[x+w-12,y+19],[x+w-12,y+h-19],[x+w-19,y+h-10],[x+19,y+h-10],[x+12,y+h-19],[x+12,y+19]],'#77baca');
 for(let i=0;i<8;i++){let xx=x+18+(i*23+Math.floor(t*3))%(w-34),yy=y+18+(i*13)%(h-32);R(c,xx,yy,8,1,'#a4d4d4');R(c,xx+2,yy+2,5,1,'#8cc6c9')}
 R(c,x+16,y+h-17,13,6,'#7d9e52');R(c,x+19,y+h-18,8,7,'#a4bb6d');R(c,x+19,y+h-17,6,2,'#bdcd84');flower(c,x+23,y+h-19,1);
 R(c,x+w-24,y+17,13,6,'#7d9e52');R(c,x+w-22,y+16,9,7,'#a4bb6d');R(c,x+w-19,y+17,5,2,'#c0d18a');rock(c,x+4,y+5);rock(c,x+w-13,y+h-12);
 const fishes=p.fish||[];for(let i=0;i<fishes.length;i++){const f=fishes[i],ripe=f.growth>=3,fw=ripe?14:f.growth+7;
  const fx=x+26+(i%3)*29+Math.sin(t*.8+f.id)*6,fy=y+26+Math.floor(i/3)*23+Math.cos(t*.91+f.id)*5,flip=Math.cos(t*.8+f.id)<0;
  R(c,fx-fw/2-2,fy-2,fw+4,5,'#5a9da9');const x0=fx-fw/2;R(c,x0+2,fy-4,fw-4,9,'#a7764e');R(c,x0,fy-2,fw,5,'#a7764e');R(c,x0+1,fy-2,fw-2,5,'#efa765');R(c,x0+3,fy-3,fw-6,6,'#efa765');R(c,x0+2,fy-1,fw-3,2,'#f5c383');R(c,x0+(flip?1:fw-3),fy-1,1,1,'#5b4b3d');const tail=x0+(flip?fw:-3);R(c,tail,fy-3,3,6,'#bf8354');R(c,tail+(flip?2:0),fy-4,1,8,'#d69c62');if(ripe)sparkle(c,fx+5,fy-7,t);
 }
 const status=!fishes.length?'plus':fishes.some(f=>f.growth>=3)?'ready':fishes.some(f=>f.fed!==day)?'feed':'done';
 bubble(c,x+w/2,y+4,status,t);
 label(c,fishes.length+'/5',x+w/2,y+h-12);
}
function layout(s,placement=null){
 const geometry=M.farmGeometry(s,placement),{baseHeight,height}=geometry;
 const yard={x:180,y:96,w:126,h:104};
 const plots=s.plots.map((p,i)=>({type:'plot',id:p.id,index:i,x:18+i%2*65,y:151+Math.floor(i/2)*69,w:59,h:48}));
 const ponds=s.ponds.map((p,i)=>({type:'pond',id:p.id,index:i,x:187,y:237,w:111,h:76}));
 const nextPlot={x:18+s.plots.length%2*65,y:151+Math.floor(s.plots.length/2)*69,w:59,h:48,type:'expandPlot'};
 const nextPond=ponds.length?null:{x:187,y:237,w:111,h:76,type:'expandPond'};
 const barns=s.barns.map(b=>({type:'barn',id:b.id,index:0,x:24,y:baseHeight+10,w:90,h:63,zone:{x:187,y:baseHeight+8,w:116,h:74}}));
 const nextBarn=barns.length?null:{type:'expandBarn',x:117,y:baseHeight-91,w:26,h:42};
 const decorSpots=M.decorSpots(s,placement),decorItems=Object.entries(s.decorPositions||{}).filter(([instance,id])=>id&&M.DECOR[M.decorKey(instance)]).map(([instance,id])=>({...decorSpots.find(v=>v.id===id),key:M.decorKey(instance),instance})).filter(v=>v.id);
 return{width:W,height,baseHeight,doghouse:{type:'doghouse',x:10,y:123,w:28,h:22},yard,henCount:s.hens.length,plots,ponds,nextPlot,nextPond,nextBarn,barns,decorSpots,decorItems,house:{type:'house',x:25,y:24,w:86,h:70},coop:{type:'coop',x:213,y:30,w:62,h:60}};
}
function henPos(h,i,lay,t){
 const zone=Math.floor(i/8),j=i%8,cols=lay.henCount<=2?Math.max(1,lay.henCount):4;
 const cellW=(lay.yard.w-22)/cols,rows=lay.henCount<=4?1:2;
 const cx=lay.yard.x+11+(j%cols+.5)*cellW,cy=lay.yard.y+24+(Math.floor(j/cols)%rows)*(rows===1?0:35)+zone*64+(rows===1?15:0);
 const ax=Math.max(8,cellW*.40),ay=rows===1?26:11,phase=t*(.53+(h.id%5)*.035)+h.id*2;
 return{x:cx+Math.sin(phase)*ax,y:cy+Math.sin(t*.43+h.id*1.4)*ay,flip:Math.cos(phase)<0};
}
function cowPos(c,i,l,t){const b=l.barns[0];if(!b)return null;const z=b.zone;
 const phase=t*.42+c.id*1.7;return {x:z.x+20+i*37+Math.sin(phase)*3,y:z.y+33+Math.cos(t*.4+c.id)*10,flip:Math.cos(phase)<0};}
function draw(ctx,s,t,view,camera,effects=[],night=(new Date().getHours()<8||new Date().getHours()>=18),placement=null,dogHour=new Date().getHours(),dogTrack=null){
 const l=layout(s,placement),vw=view.width,vh=view.height;const z=camera.zoom;let ox=Math.round(vw/2-camera.x*z),oy=Math.round(vh/2-camera.y*z);
 if(l.width*z<=vw)ox=Math.round((vw-l.width*z)/2);else ox=clamp(ox,Math.round(vw-l.width*z),0);
 if(l.height*z<=vh)oy=Math.round((vh-l.height*z)/2);else oy=clamp(oy,Math.round(vh-l.height*z),0);
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;R(ctx,0,0,vw,vh,'#779b68');ctx.setTransform(z,0,0,z,ox,oy);
 const ymin=Math.max(0,Math.floor(-oy/z)-85),ymax=Math.min(l.height,Math.ceil((vh-oy)/z)+85),visible=(y,h=50)=>y+h>=ymin&&y<=ymax;
 R(ctx,0,0,W,l.height,palette.grass);
 for(let y=Math.floor(ymin/12)*12;y<ymax;y+=12){for(let x=0;x<W;x+=12){const r=rnd(x,y,0);if(r>.63)R(ctx,x,y,12,12,r>.89?palette.grass3:palette.grass2);let n=rnd(x,y,1);if(n>.76)grassTuft(ctx,x+2+Math.floor(rnd(x,y,2)*8),y+3+Math.floor(rnd(x,y,3)*7),r>.5?'#7ca35c':'#8ba961');if(n<.045&&x>5)flower(ctx,x+4,y+4,Math.floor(rnd(x,y,4)*4));}}
 // continuous ground, paths, perimeter fencing and tree line
 R(ctx,0,0,6,l.height,'#759a5c');R(ctx,W-6,0,6,l.height,'#759a5c');R(ctx,0,0,W,5,'#7c9d62');
 pathV(ctx,146,0,29,l.height);pathH(ctx,7,103,305,20);pathH(ctx,114,258,58,14);
 for(let i=0;i<1;i++){let y=l.yard.y+l.yard.h+63+i*91;if(visible(y,17))pathH(ctx,174,y,18,13)}
 for(let i=0;i<Math.ceil(s.plots.length/2)+1;i++){let y=151+i*69+39;if(visible(y,18))pathH(ctx,127,y,21,12)}
 // upper orchard/hedges, floral scatter on the main homestead
 if(visible(0,125)){tree(ctx,10,48,0,t);tree(ctx,132,55,1,t);tree(ctx,197,31,0,t);tree(ctx,307,51,1,t);bush(ctx,12,81,1);bush(ctx,121,72,1);
 house(ctx,29,26,t);coop(ctx,215,34);crate(ctx,118,87);crate(ctx,126,89);well(ctx,185,84);bench(ctx,94,101);flower(ctx,21,96,0);flower(ctx,25,97,1);flower(ctx,298,94,1);sign(ctx,137,81,'ABC');}
 // original dynamic hen yard, with ambient feeder and straw
 const y=l.yard.y,bot=y+l.yard.h;
 R(ctx,l.yard.x+1,y+1,l.yard.w-2,l.yard.h-2,'#aab973');for(let yy=Math.max(y+4,Math.floor(ymin/12)*12);yy<Math.min(bot-4,ymax);yy+=12){for(let xx=184;xx<304;xx+=16){if(rnd(xx,yy,3)>.58)R(ctx,xx,yy,3,1,'#c7bb8b');if(rnd(xx,yy,4)>.86)grassTuft(ctx,xx+5,yy+3,'#879e60')}}
 if(visible(y,10))fenceH(ctx,180,y,126,203,232);if(visible(bot,10))fenceH(ctx,180,bot,126,240,257);
 for(let yy=Math.max(y,Math.floor(ymin/12)*12);yy<Math.min(bot+1,ymax);yy+=12){if(yy>y+19&&yy<y+39){woodPost(ctx,305,yy);continue;}woodPost(ctx,179,yy);woodPost(ctx,305,yy);if(yy<bot-3){R(ctx,181,yy+1,1,10,'#b38d5c');R(ctx,307,yy+1,1,10,'#b38d5c');}}
 if(visible(y+10,28)){R(ctx,274,y+13,23,11,'#8c6b44');R(ctx,275,y+14,21,7,'#cfb576');R(ctx,277,y+15,17,3,'#e8c97f');for(let i=0;i<6;i++)R(ctx,278+i*3,y+17-(i%2),1,1,'#bd975b');R(ctx,275,y+21,21,2,'#9d7947');}
 const hits=[l.house,l.coop];
 if(s.dog&&visible(123,28)){dogHouse(ctx,12,124);hits.push(l.doghouse);}


 // farming section, two plots per row, open land becomes plots as acquired
 for(let i=0;i<l.plots.length;i++){const p=l.plots[i];if(visible(p.y-18,p.h+30)){plot(ctx,p,s.plots[i],t,s.lastDay);hits.push(p)}}
 if(visible(l.nextPlot.y,80)){const r=l.nextPlot;for(let i=0;i<5;i++){let fx=r.x+7+i*10,fy=r.y+35+(i%2)*5;flower(ctx,fx,fy,i)}sign(ctx,r.x+r.w/2,r.y+24,'+');bubble(ctx,r.x+r.w/2,r.y+1,'plus',t);hits.push(r);}
 // hens roam around the yard, are rendered by y coordinate and individually tappable
 const hens=s.hens.map((h,i)=>({h,i,...henPos(h,i,l,t)})).sort((a,b)=>a.y-b.y);
 for(const a of hens){if(!visible(a.y-25,40))continue;const fed=a.h.fed===s.lastDay;hen(ctx,a.x,a.y,t,a.flip,fed);if(a.h.eggs){egg(ctx,a.x+12,a.y+1);bubble(ctx,a.x,a.y-21,'egg',t)}else if(!fed){bubble(ctx,a.x,a.y-21,'feed',t)}hits.push({type:'hen',id:a.h.id,index:a.i,x:a.x-15,y:a.y-30,w:30,h:41})}
 // flowing pond and swimming fish; locked site is meadow until the user pays to excavate
 for(let i=0;i<l.ponds.length;i++){let r=l.ponds[i];if(visible(r.y-12,r.h+24)){pond(ctx,r,s.ponds[i],t,s.lastDay);hits.push(r)}}
 const np=l.nextPond;if(np&&visible(np.y-10,np.h+20)){const xx=np.x,yy=np.y;R(ctx,xx+3,yy+10,np.w-6,np.h-17,'#a5b96d');for(let i=0;i<11;i++)grassTuft(ctx,xx+7+(i*19)%(np.w-14),yy+12+(i*13)%(np.h-24),'#7ea05a');bush(ctx,xx+8,yy+np.h-15,1);bush(ctx,xx+np.w-8,yy+np.h-9,0);flower(ctx,xx+19,yy+22,1);flower(ctx,xx+np.w-18,yy+20,2);sign(ctx,xx+np.w/2,yy+35,'20');bubble(ctx,xx+np.w/2,yy+14,'plus',t);hits.push(np);}
 // Unbuilt ground stays alive: garden flowers, orchard, and little picnic area.
 const meadowY=l.nextPlot.y+64;
 if(meadowY+38<l.baseHeight-32&&visible(meadowY,65)){
  for(let i=0;i<11;i++)flower(ctx,24+(i*17)%101,meadowY+8+(i*13)%30,i);
  // Draw overlapping scenery from back to front (bottom/ground contact y). The bench
  // is behind this foreground tree, not pasted over its canopy.
  const props=[{y:meadowY+20,draw:()=>bench(ctx,106,meadowY+9)},
   {y:meadowY+36,draw:()=>tree(ctx,49,meadowY+36,1,t)},
   {y:meadowY+49,draw:()=>tree(ctx,98,meadowY+49,1,t)},
   {y:meadowY+49,draw:()=>bush(ctx,67,meadowY+41,1)}];
  props.sort((a,b)=>a.y-b.y).forEach(v=>v.draw());
 }
 if(s.ponds.length===0&&visible(324,40)){
  for(let i=0;i<8;i++)flower(ctx,205+i*12,326+(i%2)*8,i);
  bush(ctx,290,337,1);
 }
 // Mark the entrance to the future dairy annex without reserving a large empty field.
 if(l.nextBarn&&visible(l.nextBarn.y,45)){const r=l.nextBarn,x=r.x+r.w/2,y=r.y+24;
  sign(ctx,x,y,'25');label(ctx,'BARN',x,y+10);bubble(ctx,x,y-17,'plus',t);hits.push(r);
 }
 // Dairy annex and dedicated decoration garden, connected to the original path.
 for(const b of l.barns){if(!visible(b.y-12,100))continue;pathH(ctx,112,b.y+42,101,12);barn(ctx,b.x+5,b.y+6);hits.push(b);
  const z=b.zone;R(ctx,z.x+1,z.y+1,z.w-2,z.h-2,'#aebc76');fenceH(ctx,z.x,z.y,z.w,z.x+16,z.x+32);fenceH(ctx,z.x,z.y+z.h,z.w,z.x+16,z.x+32);fenceV(ctx,z.x,z.y,z.h);fenceV(ctx,z.x+z.w,z.y,z.h);
  R(ctx,z.x+z.w-27,z.y+12,18,7,'#b59558');R(ctx,z.x+z.w-25,z.y+13,14,3,'#e4c475');
 }
 const cows=(s.cows||[]).map((c,i)=>({c,i,pt:cowPos(c,i,l,t)})).filter(x=>x.pt).sort((a,b)=>a.pt.y-b.pt.y);
 for(const a of cows){const {x,y,flip}=a.pt;if(!visible(y-30,50))continue;const fed=a.c.fed===s.lastDay;cow(ctx,x,y,t,flip,fed);if(a.c.milk)bubble(ctx,x,y-23,'milk',t);else if(!fed)bubble(ctx,x,y-23,'feed',t);hits.push({type:'cow',id:a.c.id,index:a.i,x:x-17,y:y-31,w:34,h:38});}
 // The dragon follows only the safe walkway network. Warm dragon pavilion near the farmhouse.
 const dp=s.dog?dogPosition(s,t,l,dogHour,dogTrack):null;
 if(dp&&visible(dp.y-26,35)){
  dogSprite(ctx,dp.x,dp.y,dp.mode,dp.walkFrame,dp.flip);if(dp.mode==='sleep'){label(ctx,'Zz',dp.x,dp.y-29,'#6d7898','#f2edda');}
  else if(dp.mode==='hungry'){bubble(ctx,dp.x,dp.y-29,'feed',t);}
  hits.push({type:'dog',x:dp.x-17,y:dp.y-25,w:34,h:29});
 }
 // The merchant stands in front of the dragon (merchant ground y=123 vs path y=117).
 // Draw and register the merchant after the dragon, so the visible foreground also wins taps.
 if(M.weekendKey(s.lastDay)&&visible(94,34)){
  const x=119,y=119;shadow(ctx,x-8,y+2,18,4);
  // straw-hatted visiting merchant, a produce basket and subtle idle movement
  const bob=Math.sin(t*2.5)>.7?1:0;
  R(ctx,x-6,y-20-bob,13,3,'#9a794a');R(ctx,x-4,y-25-bob,9,6,'#d6b66f');R(ctx,x-9,y-20-bob,18,2,'#b89152');
  R(ctx,x-4,y-17-bob,9,7,'#efc59a');R(ctx,x+1,y-15-bob,1,1,'#705241');R(ctx,x-5,y-10-bob,11,10,'#7f9562');R(ctx,x-2,y-10-bob,5,9,'#b78c53');
  R(ctx,x-4,y,3,4,'#76593d');R(ctx,x+2,y,3,4,'#76593d');R(ctx,x+6,y-8,9,8,'#a77b4a');R(ctx,x+7,y-10,7,3,'#648c49');R(ctx,x+9,y-10,3,3,'#cc644a');
  bubble(ctx,x,y-27,'ready',t);hits.push({type:'merchant',x:x-12,y:y-34,w:29,h:40});
 }
 // Integrated decor on original continuous grass; no colored platforms.
 for(const item of l.decorItems.filter(v=>v.key!=='arch').sort((a,b)=>a.y-b.y)){
  if(!visible(item.y-42,55))continue;decor(ctx,item.key,item.x,item.y,t);
  const w=item.key==='windmill'?44:item.key==='flowers'?40:item.key==='bench'?26:16;
  hits.push({type:'decor',key:item.key,instance:item.instance,id:item.id,x:item.x-w/2,y:item.y-(item.key==='windmill'?40:26),w,h:item.key==='windmill'?48:35});
 }
 // A narrow walking trail and animated birds in the garden.
 for(let i=0;i<2;i++){let bx=36+i*75+Math.sin(t*.52+i*2)*10,by=l.height-42+Math.sin(t*.44+i)*6;
  if(visible(by,8)){let d=Math.cos(t*.52+i*2)>0?1:-1;R(ctx,bx-3,by-2,7,4,'#806d50');R(ctx,bx-2,by-3,5,3,'#c6af82');R(ctx,bx+d*3,by-4,3,3,'#9e8967');R(ctx,bx+d*5,by-3,2,1,'#bc9163');R(ctx,bx,by+2,1,2,'#826a47');}}
 // irregular wooded borders and small details outside usable plots
 for(let yy=Math.max(128,Math.floor(ymin/84)*84);yy<ymax+45;yy+=84){if(yy<l.height-22){tree(ctx,-8,yy+18,yy%2,t);tree(ctx,328,yy+30,0,t);}}
 if(visible(l.height-49,60)){fenceH(ctx,12,l.height-10,296,142,179);tree(ctx,23,l.height-17,1,t);tree(ctx,296,l.height-18,0,t);bush(ctx,119,l.height-23,1);bush(ctx,204,l.height-24,1);rock(ctx,131,l.height-29);flower(ctx,177,l.height-14,0);const gate=l.decorItems.find(v=>v.key==='arch');if(gate){decor(ctx,'arch',gate.x,gate.y,t);hits.push({type:'decor',key:'arch',instance:'arch',id:'gate',x:gate.x-20,y:gate.y-30,w:40,h:40});}else sign(ctx,162,l.height-21,'HOME')}
 // a pair of fluttering butterflies, small pixel-wing animation
 for(let i=0;i<(night?0:4);i++){let by=128+i*75+Math.sin(t*.7+i)*16,bx=115+Math.sin(t*.95+i*1.7)*14;if(!visible(by,6))continue;R(ctx,bx,by,1,3,'#7f6c45');let wing=Math.sin(t*11+i)>0?4:2;R(ctx,bx-wing,by-1,wing,2,'#f4d399');R(ctx,bx+1,by-1,wing,2,'#fff2ba');}
 // Local-time night lighting: a blue veil with warm windows and animated fireflies.
 if(night){
  ctx.save();ctx.setTransform(1,0,0,1,0,0);R(ctx,0,0,vw,vh,'rgba(17,36,78,.44)');
  ctx.setTransform(z,0,0,z,ox,oy);
  if(visible(0,125)){
   // Warm windows in farmhouse and chicken coop; restrained glow stays in the scene.
   for(const [xx,yy,ww,hh] of [[39,60,14,13],[80,60,14,13],[252,58,11,12]]){
    R(ctx,xx-5,yy-5,ww+10,hh+10,'rgba(255,201,99,.12)');R(ctx,xx,yy,ww,hh,'#f2cc80');R(ctx,xx+2,yy+2,ww-4,hh-4,'#ffe4a0');
    R(ctx,xx+Math.floor(ww/2),yy,1,hh,'#ad855b');R(ctx,xx,yy+Math.floor(hh/2),ww,1,'#ad855b');
   }
  }
  for(const b of l.barns){if(!visible(b.y,60))continue;for(const xx of [b.x+12,b.x+57]){const yy=b.y+31;R(ctx,xx-3,yy-3,19,18,'rgba(255,195,89,.14)');R(ctx,xx,yy,13,12,'#f6d18a');R(ctx,xx+6,yy,1,12,'#b68e58');R(ctx,xx,yy+6,13,1,'#b68e58');}}
  for(const item of l.decorItems){if(item.key!=='lantern'||!visible(item.y-30,50))continue;const x=item.x,y=item.y-21;R(ctx,x-13,y-9,26,27,'rgba(255,213,120,.10)');R(ctx,x-8,y-5,16,18,'rgba(255,216,122,.18)');R(ctx,x-4,y,8,6,'#fff0ad');}
  for(let i=0;i<18;i++){const xx=14+rnd(i,27)*292+Math.sin(t*.65+i)*5,yy=12+rnd(i,41)*(l.height-25)+Math.sin(t*.6+i*1.8)*6;if(!visible(yy,5))continue;ctx.globalAlpha=.25+.55*(.5+.5*Math.sin(t*1.4+i));R(ctx,xx-2,yy-2,5,5,'rgba(255,236,150,.35)');R(ctx,xx,yy,1,2,'#fff3a5');}
  ctx.restore();
 }
 for(const e of effects){let r=l.plots.find(q=>q.id===e.id)||l.ponds.find(q=>q.id===e.id);let h=s.hens.findIndex(q=>q.id===e.id);let ci=(s.cows||[]).findIndex(q=>q.id===e.id);let pt=r?{x:r.x+r.w/2,y:r.y+r.h/2}:h>=0?henPos(s.hens[h],h,l,t):ci>=0?cowPos(s.cows[ci],ci,l,t):null;if(!pt)continue;let age=t-e.start;if(age<0||age>1.1)continue;ctx.save();ctx.globalAlpha=1-age/1.1;for(let i=0;i<8;i++){let xx=pt.x+Math.sin(i*2.4)*age*24,yy=pt.y-6-age*22+Math.cos(i*2.4)*age*12;R(ctx,xx,yy,2,3,e.kind==='water'?'#b8e4f0':e.kind==='feed'?'#f3cf7c':'#fff0ad');}ctx.restore();}
 // Placement overlay appears only while selecting a supported surface. Invalid taps never move objects.
 if(placement){const spots=l.decorSpots.filter(v=>v.type===M.decorType(placement));
  for(const p of spots){if(!visible(p.y-10,25))continue;const occupied=l.decorItems.some(d=>d.id===p.id&&d.instance!==placement);
   R(ctx,p.x-9,p.y-8,18,16,occupied?'#a36b51':'#456d46');R(ctx,p.x-7,p.y-6,14,12,occupied?'#dea184':'#eff6c2');
   R(ctx,p.x-5,p.y-1,10,2,occupied?'#a36b51':'#426e40');if(!occupied)R(ctx,p.x-1,p.y-5,2,10,'#426e40');
   hits.push({type:'decorSpot',id:p.id,x:p.x-12,y:p.y-11,w:24,h:23,occupied});
  }
 }
 ctx.setTransform(1,0,0,1,0,0);return{layout:l,hits,transform:{x:ox,y:oy,z}};
}
function hitAt(frame,x,y){const p=frame.transform,xx=(x-p.x)/p.z,yy=(y-p.y)/p.z;for(let i=frame.hits.length-1;i>=0;i--){let r=frame.hits[i];const top=(r.type==='plot'||r.type==='expandPlot')?r.y-15:r.type==='pond'?r.y-7:r.y;if(xx>=r.x&&xx<=r.x+r.w&&yy>=top&&yy<=r.y+r.h)return r;}return null}
function mount(canvas,onSelect,nightMode=()=>M.isNight(),dogHour=()=>new Date().getHours()){
 const context=canvas.getContext('2d',{alpha:false});let state=null,active=false,raf=0,lastDraw=0,frame=null,effects=[],lastWorld=null,view={width:320,height:420},camera={x:160,y:201,zoom:1},pointer=null,lastT=0,placement=null,dogTrack={},following=false,savedCamera=null;
 function fit(){if(!state)return;const l=layout(state,placement);camera={x:l.width/2,y:l.height/2,zoom:Math.min(view.width/l.width,view.height/l.height)};}
 function resize(){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;const next={width:320,height:Math.max(200,Math.round(320*rect.height/rect.width))};if(next.width!==view.width||next.height!==view.height||canvas.width!==next.width||canvas.height!==next.height){view=next;canvas.width=view.width;canvas.height=view.height;fit()}}
 function restrict(){if(!state)return;let l=layout(state,placement),hw=view.width/(2*camera.zoom),hh=view.height/(2*camera.zoom);camera.x=hw*2>=l.width?l.width/2:clamp(camera.x,hw,l.width-hw);camera.y=hh*2>=l.height?l.height/2:clamp(camera.y,hh,l.height-hh)}
 function renderAt(time){if(!state||!active||!context)return;lastT=time/1000;if(following&&state.dog){
  const dp=dogTrack.x===undefined?dogPosition(state,lastT,layout(state,placement),dogHour()):dogTrack;
  camera.zoom=1.35;camera.x=dp.x;camera.y=dp.y-12;restrict();
 }effects=effects.filter(e=>lastT-e.start<1.1);frame=draw(context,state,lastT,view,camera,effects,nightMode(),placement,dogHour(),dogTrack)}
 function loop(time){raf=0;if(!active)return;if(time-lastDraw>=40){lastDraw=time;resize();renderAt(time)}raf=requestAnimationFrame(loop)}
 function setActive(v){active=!!v;if(active){resize();if(!raf)raf=requestAnimationFrame(loop)}else if(raf){cancelAnimationFrame(raf);raf=0;pointer=null;}}
 function setState(s){if(state!==s)dogTrack={};state=s;const size=layout(s,placement).height;if(lastWorld!==size){lastWorld=size;fit();restrict()}if(active){resize();renderAt(performance.now());}}
 function zoom(factor){if(!state)return;const l=layout(state,placement);const min=Math.min(view.width/l.width,view.height/l.height);camera.zoom=clamp(camera.zoom*factor,min,2.2);restrict();renderAt(performance.now());}
 function point(e){let r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*view.width/r.width,y:(e.clientY-r.top)*view.height/r.height,cx:e.clientX,cy:e.clientY}}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;const p=point(e);pointer={id:e.pointerId,start:p,last:p,drag:false};try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
 canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;let p=point(e);if(Math.hypot(p.cx-pointer.start.cx,p.cy-pointer.start.cy)>7)pointer.drag=true;if(pointer.drag){camera.x-=(p.x-pointer.last.x)/camera.zoom;camera.y-=(p.y-pointer.last.y)/camera.zoom;restrict();renderAt(performance.now());}pointer.last=p});
 canvas.addEventListener('pointerup',e=>{if(!pointer||pointer.id!==e.pointerId)return;const p=point(e),drag=pointer.drag;pointer=null;if(!drag&&frame){const target=hitAt(frame,p.x,p.y);if(target)onSelect(target);else if(placement)onSelect({type:'invalidDecor'})}});
 canvas.addEventListener('pointercancel',()=>{pointer=null});
 canvas.addEventListener('keydown',e=>{let acted=true;if(e.key==='ArrowUp')camera.y-=25/camera.zoom;else if(e.key==='ArrowDown')camera.y+=25/camera.zoom;else if(e.key==='ArrowLeft')camera.x-=25/camera.zoom;else if(e.key==='ArrowRight')camera.x+=25/camera.zoom;else if(e.key==='+')zoom(1.2);else if(e.key==='-')zoom(1/1.2);else acted=false;if(acted){e.preventDefault();restrict();renderAt(performance.now())}});
 function focusArea(type,id){if(!state)return;const l=layout(state,placement);let target=type==='barn'?(l.barns.find(b=>b.id===id)||l.barns[0]||l.nextBarn):type==='decor'?l.decorSpots.find(v=>v.id===id):null;if(!target)return;camera.zoom=Math.min(1.1,view.width/l.width);camera.x=l.width/2;camera.y=target.y+(target.h||0)/2;restrict();renderAt(performance.now());}
 function setPlacement(key){placement=key||null;if(state){lastWorld=layout(state,placement).height;fit();restrict();renderAt(performance.now());}}
 function followDog(value){
  if(value&&!following){savedCamera={...camera};following=true;resize();renderAt(performance.now());}
  else if(!value&&following){following=false;resize();if(savedCamera)camera=savedCamera;savedCamera=null;restrict();renderAt(performance.now());}
 }
 return {setState,setActive,zoom,focusArea,setPlacement,followDog,overview(){fit();renderAt(performance.now())},flash(id,kind){if(id!=null)effects.push({id,kind,start:performance.now()/1000})},getFrame:()=>frame};
}
const api={DOG_SPEED,DOG_WALK_FRAMES,dogSprite,dogPosition,layout,draw,hitAt,henPos,cowPos,icon,mount};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RanchWorld=api;
})(typeof window!=='undefined'?window:globalThis);
