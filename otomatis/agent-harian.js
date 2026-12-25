// Pendapat AI Agent harian. Jalankan: GEMINI_API_KEY=... node agent-harian.js [folder_situs]
// Membaca snapshot.json yang sudah diperbarui harian.js, lalu menambah satu pendapat per koin ke agent.json.
// Pendapat yang sudah tercatat tidak pernah diubah. Kunci hanya dibaca dari variabel lingkungan, tidak pernah ditulis ke file.
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'..')),F=n=>path.join(dir,n),A=require(path.join(dir,'agent.js'));
const DAY=864e5,hariIni=()=>Math.floor(Date.now()/DAY),iso=d=>new Date(d*DAY).toISOString().slice(0,10);
const KOIN={BTC:['Bitcoin','Bitcoin BTC'],XRP:['XRP','XRP Ripple'],HYPE:['Hyperliquid','Hyperliquid HYPE']};
const baca=(n,d)=>fs.existsSync(F(n))?JSON.parse(fs.readFileSync(F(n),'utf8')):d;
const kode={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"},teks=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi,(m,d,x,n)=>d?String.fromCodePoint(+d):x?String.fromCodePoint(parseInt(x,16)):kode[n]??m).replace(/\s+/g,' ').trim();
async function berita(q){
 const u=(process.env.BERITA_URL||'https://news.google.com/rss/search')+'?'+new URLSearchParams({q:`${q} crypto when:7d`,hl:'en-US',gl:'US',ceid:'US:en'});
 const r=await fetch(u,{headers:{'User-Agent':'Mozilla/5.0 (compatible; bitcast)'},signal:AbortSignal.timeout(25000)});if(!r.ok)throw new Error('HTTP '+r.status);
 return [...(await r.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([,x])=>{const t=x.match(/<title>([\s\S]*?)<\/title>/),d=x.match(/<pubDate>([\s\S]*?)<\/pubDate>/);return [Math.floor(Date.parse(d?.[1])/DAY),teks(t?.[1]||'').slice(0,200)]}).filter(x=>x[0]>0&&x[1]).sort((a,b)=>b[0]-a[0]).slice(0,15);
}
(async()=>{
 const kunci=(process.env.GEMINI_API_KEY||'').trim();
 if(!kunci){console.log('::warning::Secret GEMINI_API_KEY belum diisi, jadi pendapat agent hari ini tidak dibuat.');return}
 const snap=baca('snapshot.json'),x=snap._ext||{},log=baca('agent.json',[]),kabar=baca('berita.json',{}),potong=Math.floor(Date.parse(snap._meta.fetched)/DAY);let gagal=0;
 for(const [sym,[nama,q]] of Object.entries(KOIN)){
  const R=snap[sym].filter(r=>r[0]<potong),hari=R.at(-1)[0],ch=x.chain?.[sym];
  if(hari!==hariIni()-1){console.log(`::warning::${sym}: penutupan terakhir ${iso(hari)}, bukan kemarin. Dilewati supaya tidak menebak hal yang sudah terjadi.`);continue}
  if(log.some(e=>e.sym===sym&&e.day===hari)){console.log(`${sym}: ${iso(hari)} sudah tercatat`);continue}
  console.log(`${sym}: menganalisis data sampai ${iso(hari)}`);
  try{
   let b=[];try{b=await berita(q);if(b.length)kabar[sym]=b}catch(e){console.log(`  berita tidak terjangkau: ${e.message}`)}
   const h=await A.analisis({sym,nama,R,fng:x.fng,fund:x.fund?.[sym],chain:ch?ch.v.map((v,i)=>[ch.start+i,v]):[],berita:b,log},{kunci,jeda:process.env.AGENT_JEDA?+process.env.AGENT_JEDA:undefined,api:process.env.AGENT_API,maju:(i,L)=>console.log(`  ${i+1}/${L.length} ${L[i]}`)});
   if(hari!==hariIni()-1){console.log(`::warning::${sym}: hari berganti saat analisis berjalan, tidak dicatat`);continue}
   log.push(h);log.sort((a,b)=>a.day-b.day||a.sym.localeCompare(b.sym));
   fs.writeFileSync(F('agent.json'),'[\n'+log.map(e=>JSON.stringify(e)).join(',\n')+'\n]\n');
   console.log(`  ${h.putusan}, peluang naik ${JSON.stringify(h.p)}, ${h.berita} berita, ${h.model}`);
  }catch(e){gagal++;console.log(`::error::${sym}: ${e.message}`);if(e.kode==='kunci')break}
 }
 if(Object.keys(kabar).length)fs.writeFileSync(F('berita.json'),JSON.stringify(kabar));
 if(gagal)process.exitCode=1;
})().catch(e=>{console.error('GAGAL:',e.message);process.exit(1)});
