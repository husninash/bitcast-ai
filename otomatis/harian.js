// Pencatat harian BITCAST AI. Jalankan: node harian.js [folder_situs]
// 1) tambah candle yang sudah tutup ke snapshot.json  2) jalankan index.html di Chrome dan catat prediksinya
// 3) tulis ulang prediksi.json dan bitcast-ai.html. Prediksi yang sudah tercatat tidak pernah diubah.
// Opsi: --isi-ulang=7,8,...  hitung ulang prediksi tanggal lampau Des 2026 (ditandai "ulang")
const fs=require('fs'),path=require('path'),{execSync,execFileSync}=require('child_process'),os=require('os');
const args=process.argv.slice(2),dir=path.resolve(args.find(a=>!a.startsWith('--'))||path.join(__dirname,'..'));
const F=n=>path.join(dir,n),DAY=864e5,today=Math.floor(Date.now()/DAY),iso=d=>new Date(d*DAY).toISOString().slice(0,10);
const ARSIP='https://s3-ap-northeast-1.amazonaws.com/data.binance.vision/data/spot/daily/klines';
const curl=(a)=>execFileSync('curl',['-sS','-f','-m','25','--retry','2',...a],{maxBuffer:1<<28,stdio:['ignore','pipe','ignore']});
const sig=x=>+(+x).toPrecision(7);
const row=c=>{let t=+c[0];if(t>1e14)t/=1000;return [Math.round(t/DAY),sig(c[1]),sig(c[2]),sig(c[3]),sig(c[4]),Math.round(+c[7])]};
function candle(sym,from){ // candle tertutup from..kemarin; API dulu, lalu arsip resmi Binance
 const pair=sym+'USDT';
 if(sym==='HYPE')try{const j=JSON.parse(curl(['https://api.hyperliquid.xyz/info','-H','Content-Type: application/json','-d',JSON.stringify({type:'candleSnapshot',req:{coin:sym,interval:'1d',startTime:from*DAY,endTime:Date.now()}})]));const r=j.map(c=>[Math.round(c.t/DAY),+c.o,+c.h,+c.l,+c.c,Math.round(+c.v*+c.c)]).filter(r=>r[0]<today);if(r.length)return [r,'Hyperliquid']}catch(e){}
 try{const j=JSON.parse(curl([`https://data-api.binance.vision/api/v3/klines?symbol=${pair}&interval=1d&startTime=${from*DAY}&limit=1000`]));const r=j.map(row).filter(r=>r[0]<today);if(r.length)return [r,'Binance API']}catch(e){}
 const out=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bc-'));
 for(let d=from;d<today;d++){const z=path.join(tmp,`${d}.zip`);try{curl(['-o',z,`${ARSIP}/${pair}/1d/${pair}-1d-${iso(d)}.zip`]);const l=execFileSync('unzip',['-p',z]).toString().trim().split('\n').pop().split(',');out.push(row(l))}catch(e){console.log(`  ${sym} ${iso(d)}: belum ada di arsip`);break}}
 return [out,'arsip Binance'];
}
function ekstra(snap){ // funding, on-chain, Fear & Greed; dilewati jika situsnya tidak bisa dijangkau
 const x=snap._ext,since=today-400,put=(arr,rows)=>{const m=new Map(arr);rows.forEach(([d,v])=>d<today&&isFinite(v)&&m.set(d,v));return [...m].sort((a,b)=>a[0]-b[0])};
 const daily=a=>{const m={};a.forEach(([d,v])=>{(m[d]??=[]).push(v)});return Object.entries(m).map(([d,v])=>[+d,sig(v.reduce((s,y)=>s+y,0)/v.length)])};
 const coba=(n,f)=>{try{f();return `${n}: ok`}catch(e){return `${n}: tidak terjangkau`}},day=ms=>Math.floor(ms/DAY);
 return [
  coba('fear&greed',()=>{x.fng=put(x.fng,JSON.parse(curl(['https://api.alternative.me/fng/?limit=400'])).data.map(r=>[day(+r.timestamp*1000),+r.value]))}),
  ...['BTC','XRP'].map(s=>coba('funding '+s,()=>{x.fund[s]=put(x.fund[s],daily(JSON.parse(curl([`https://fapi.binance.com/fapi/v1/fundingRate?symbol=${s}USDT&limit=1000`])).map(r=>[day(r.fundingTime),+r.fundingRate])))})),
  coba('funding HYPE',()=>{x.fund.HYPE=put(x.fund.HYPE,daily(JSON.parse(curl(['https://api.hyperliquid.xyz/info','-H','Content-Type: application/json','-d',JSON.stringify({type:'fundingHistory',coin:'HYPE',startTime:(today-20)*DAY})])).map(r=>[day(r.time),r.fundingRate*8])))}),
  ...[['BTC','btc','AdrActCnt,TxCnt,HashRate'],['XRP','xrp','AdrActCnt,TxCnt']].map(([s,id,ms])=>coba('on-chain '+s,()=>{const o=x.chain[s];JSON.parse(curl([`https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=${id}&metrics=${ms}&frequency=1d&page_size=1000&start_time=${iso(since)}`])).data.forEach(r=>{const i=day(Date.parse(r.time))-o.start;if(i>=0&&i<=o.v.length&&i+o.start<today)o.v[i]=ms.split(',').map(k=>r[k]==null?null:+r[k])})}))];
}
(async()=>{
 const snap=JSON.parse(fs.readFileSync(F('snapshot.json'))),cut=Math.floor(Date.parse(snap._meta.fetched)/DAY);
 for(const s of ['BTC','XRP','HYPE']){
  snap[s]=snap[s].filter(r=>r[0]<cut);const from=snap[s].at(-1)[0]+1; // buang candle yang belum tutup saat diambil
  if(from<today){const [r,src]=candle(s,from);let e=from;for(const c of r){if(c[0]!==e)throw new Error(`${s}: ada hari hilang di ${iso(e)}`);e++}snap[s].push(...r);snap._meta.src[s]=`${s==='HYPE'?'Hyperliquid + Binance HYPEUSDT':'Binance '+s+'USDT'}`;console.log(`${s}: +${r.length} candle (${src})`)}
  console.log(`${s}: penutupan terakhir ${iso(snap[s].at(-1)[0])} = ${snap[s].at(-1)[4]}`);
 }
 const ends=new Set(['BTC','XRP','HYPE'].map(s=>snap[s].at(-1)[0]));if(ends.size>1)throw new Error('tanggal akhir ketiga koin tidak sama, coba lagi nanti');
 console.log(ekstra(snap).join(', '));
 try{const k=JSON.parse(curl(['https://data-api.binance.vision/api/v3/klines?symbol=USDTIDR&interval=1d&limit=3'])).map(row).filter(r=>r[0]<today).at(-1);if(k?.[4]>1000){snap._meta.idr={rate:k[4],day:k[0]}}}catch(e){console.log('kurs rupiah: tidak terjangkau, memakai kurs terakhir')}
 console.log('kurs USDT/IDR:',snap._meta.idr?`${snap._meta.idr.rate} (${iso(snap._meta.idr.day)})`:'belum ada');
 snap._meta.fetched=new Date().toISOString().slice(0,16)+'Z';
 const log=fs.existsSync(F('prediksi.json'))?JSON.parse(fs.readFileSync(F('prediksi.json'))):[];
 const html=fs.readFileSync(F('index.html'),'utf8'),S=JSON.stringify(snap);
 const root=execSync('npm root -g').toString().trim(),{chromium}=require(require.resolve('playwright',{paths:[root,__dirname,process.cwd()]}));
 const br=await chromium.launch(fs.existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{});
 const jalankan=async(ts,s)=>{const c=await br.newContext(),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED/.test(m.text())&&errs.push(m.text()));
  if(ts)await p.clock.setFixedTime(new Date(ts));
  await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!=='bitcast.test')return r.abort();return u.pathname==='/'?r.fulfill({contentType:'text/html',body:html}):u.pathname==='/snapshot.json'?r.fulfill({contentType:'application/json',body:s}):r.fulfill({contentType:'application/json',body:'[]'})});
  await p.goto('http://bitcast.test/');await p.waitForFunction('window.bitcastReady',null,{timeout:300000});const f=await p.evaluate('bitcastForecasts()');await c.close();if(errs.length)throw new Error(errs.join('; '));if(f.length!==9)throw new Error('prediksi tidak lengkap: '+f.length);return f};
 const tambah=(f,src,made)=>f.forEach(x=>{if(!log.some(y=>y.sym===x.sym&&y.h===x.h&&y.target===x.target))log.push({...x,src,made})});
 const isi=(args.find(a=>a.startsWith('--isi-ulang='))||'').split('=')[1];
 if(isi){const q=isi.split(',').map(Number),kerja=async()=>{for(let d;(d=q.shift());){const dd=String(d).padStart(2,'0');tambah(await jalankan(`2026-12-${dd}T03:00:00Z`,S),'ulang',iso(today))}};await Promise.all([kerja(),kerja(),kerja(),kerja()])}
 const f=await jalankan(null,S),last=f[0].base_day;
 if(last===today-1)tambah(f,'catat',new Date().toISOString().slice(0,16)+'Z');else console.log(`PERINGATAN: penutupan ${iso(today-1)} belum tersedia, prediksi hari ini belum dicatat`);
 await br.close();
 log.sort((a,b)=>a.target-b.target||a.sym.localeCompare(b.sym)||a.h-b.h);
 const L='[\n'+log.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n';
 fs.writeFileSync(F('prediksi.json'),L);fs.writeFileSync(F('snapshot.json'),S);
 fs.writeFileSync(F('bitcast-ai.html'),html.replace('<script>\n{',()=>`<script>window.BITCAST_SNAPSHOT=${S};window.BITCAST_LOG=${L.trim()}${fs.existsSync(F('colab.json'))?';window.BITCAST_COLAB='+fs.readFileSync(F('colab.json'),'utf8').trim():''}</script>\n<script>\n{`));
 // ringkasan
 const act=s=>new Map(snap[s].map(r=>[r[0],r[4]]));
 for(const s of ['BTC','XRP','HYPE']){const A=act(s),P=log.filter(x=>x.sym===s&&x.h===1),D=P.filter(x=>A.has(x.target)),y=D.at(-1),n=P.at(-1);
  console.log(`${s} 1 hari: arah benar ${D.filter(x=>(x.pred>x.base)===(A.get(x.target)>x.base)).length}/${D.length}, masuk 80% ${D.filter(x=>A.get(x.target)>=x.lo80&&A.get(x.target)<=x.hi80).length}/${D.length}; terakhir ${iso(y.target)} prediksi ${y.pred} nyata ${A.get(y.target)}; berikutnya ${iso(n.target)} prediksi ${n.pred} [${n.lo80} - ${n.hi80}]`)}
})().catch(e=>{console.error('GAGAL:',e.message);process.exit(1)});
