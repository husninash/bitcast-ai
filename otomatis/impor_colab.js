// Masukkan hasil Colab ke website: node impor_colab.js bitcast_predictions.json [folder_situs]
// Menulis colab.json (ringkas). Prediksi dari unggahan sebelumnya tetap disimpan di "catatan".
const fs=require('fs'),path=require('path'),[src,d]=process.argv.slice(2),dir=path.resolve(d||path.join(__dirname,'..')),out=path.join(dir,'colab.json');
const j=JSON.parse(fs.readFileSync(src)),snap=JSON.parse(fs.readFileSync(path.join(dir,'snapshot.json'))),r5=x=>x==null?null:+(+x).toPrecision(5);
const lama=fs.existsSync(out)?JSON.parse(fs.readFileSync(out)):{catatan:[]},o={generated:j.meta.generated,models:j.meta.models,assets:{},catatan:lama.catatan};
for(const [s,a] of Object.entries(j.assets)){
 const act=new Map(snap[s].map(r=>[r[0],r[4]]));o.assets[s]={last_day:a.last_day,last_close:a.last_close,n:a.test.n,hz:{}};
 for(const [h,H] of Object.entries(a.horizons)){
  for(const p of H.pred){const c=act.get(p.day);if(c&&Math.abs(p.act/c-1)>.01)throw new Error(`${s}: harga Colab hari ${p.day} (${p.act}) berbeda dari data website (${c})`)}
  o.assets[s].hz[h]={q80:r5(H.interval.ens_all.q80),fc:Object.fromEntries(Object.entries(H.forecast).map(([k,v])=>[k,r5(v)])),met:Object.fromEntries(Object.entries(H.metrics).map(([k,m])=>[k,{u:r5(m.u),acc:r5(m.acc),p:r5(m.dm_p)}])),
   pred:H.pred.slice(-60).map(p=>[p.day,p.base,p.act,Object.fromEntries(Object.entries(p.ret).map(([k,v])=>[k,r5(v)]))])};
  if(!o.catatan.some(c=>c.sym===s&&c.h===+h&&c.target===a.last_day+ +h))o.catatan.push({sym:s,h:+h,target:a.last_day+ +h,base:a.last_close,dibuat:j.meta.generated,fc:o.assets[s].hz[h].fc});
 }}
fs.writeFileSync(out,JSON.stringify(o));console.log('colab.json',(fs.statSync(out).size/1024).toFixed(0)+' KB, catatan:',o.catatan.length);
