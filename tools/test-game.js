const assert=require('node:assert/strict'),M=require('../app/src/main/assets/game.js');
const fs=require('fs'),vm=require('vm');const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(__dirname+'/../app/src/main/assets/words.js','utf8')+'\nthis.books=BOOKS',ctx);const B=ctx.books;
const s=M.newState('2026-12-26');
const ch=M.currentWord(s,B);const original=M.makeBackup(s);
assert.equal(M.learn(s,B,'zzzzzz').ok,false);assert.equal(M.reviewList(s,B).length,1);assert.equal(s.rice,0);
const answer=M.blanks(ch.word.en,s.lastDay+'|'+ch.book+'|'+ch.index).map(i=>ch.word.en[i]).join('');
assert.equal(M.learn(s,B,answer).ok,true);assert.equal(s.rice,1);assert.equal(M.reviewList(s,B).length,1);
const entry=M.reviewList(s,B)[0];assert.equal(M.review(s,B,entry.key,'zzzzzz').ok,false);assert.equal(M.reviewList(s,B)[0].count,2);
const rev=M.blanks(entry.word.en,'review|'+entry.key).map(i=>entry.word.en[i]).join('');
assert.equal(M.review(s,B,entry.key,rev).ok,true);assert.equal(s.rice,1);assert.equal(s.totalWords,1);assert.equal(M.reviewList(s,B).length,0);
for(let i=0;i<9;i++){const a=M.currentWord(s,B);const p=M.blanks(a.word.en,s.lastDay+'|'+a.book+'|'+a.index);assert.equal(M.learn(s,B,p.map(i=>a.word.en[i]).join('')).ok,true)}
assert.equal(s.rice,10);assert.equal(s.daily.done.length,10);assert.equal(M.currentWord(s,B),null);s.book='4-1';assert.equal(M.currentWord(s,B),null);
assert.equal(M.buy(s,'chickenFeed').ok,true);assert.equal(M.feedHen(s,3).ok,true);assert.equal(s.rice,8);
assert.equal(M.advance(s,'2026-12-27'),true);assert.equal(s.hens[0].eggs,1);assert.equal(M.advance(s,'2026-12-28'),true);assert.equal(s.hens[0].eggs,1);
const round=M.parseBackup(M.makeBackup(s),B);assert.deepEqual(round,s);assert.throws(()=>M.parseBackup('{"schema":1}',B));
const old=JSON.parse(original).state;delete old.wrongWords;delete old.music;let migrated=M.init(M.parseBackup(JSON.stringify(old),B),'2026-12-26');assert.equal(migrated.rice,0);assert.equal(migrated.music.enabled,true);assert.deepEqual(migrated.wrongWords,{});
assert.equal(M.isNight(new Date(2026,11,26,7,59)),true);assert.equal(M.isNight(new Date(2026,11,26,8,0)),false);assert.equal(M.isNight(new Date(2026,11,26,17,59)),false);assert.equal(M.isNight(new Date(2026,11,26,18,0)),true);
console.log('PASS: learning, wrong-word persistence, reward limit, farm regression, backup roundtrip and day/night boundaries');
