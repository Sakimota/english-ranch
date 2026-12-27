const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assets=path.join(__dirname,'../app/src/main/assets');
const books=vm.runInNewContext(fs.readFileSync(path.join(assets,'words.js'),'utf8')+'\nBOOKS');
const files=[...new Set(Object.values(books).flat().map(w=>w.audio))];
const missing=files.filter(f=>{try{return !fs.statSync(path.join(assets,'audio',f)).size}catch{return true}});
if(missing.length){console.error('缺少 '+missing.length+' 个英语语音文件：'+missing.join(', '));console.error('本升级包不含语音包。请保留原1.1 GitHub仓库 app/src/main/assets/audio/ 目录，恢复缺失文件后重新编译。');process.exit(1)}
console.log('PASS: all '+files.length+' word pronunciation files present.');
