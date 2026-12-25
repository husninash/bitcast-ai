/* Bagian "Pendapat AI Agent" di bawah Prediksi vs Nyata.
   Pendapat harian dibaca dari agent.json (dibuat otomatis di GitHub Actions). Pengunjung juga bisa menjalankan agent sendiri
   dengan API key Gemini miliknya: kunci dan hasilnya hanya tersimpan di browser itu, dan kunci hanya dikirim ke Google.
   Perlu window.BITCAST_DATA() dari index.html; index.html memanggil window.renderAgent() tiap kali menggambar ulang. */
(function(){
const A=window.BITCAST_AGENT,B=window.BITCAST_DATA,sec=document.getElementById('agent');if(!A||!B||!sec)return;
const KK='bitcast_gemini_key',KH='bitcast_agent',HARI=864e5,q=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const simpan={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let publik=[],kabar={},lokal=[],kunci=simpan.get(KK)||'',jalan=null;
try{const l=JSON.parse(simpan.get(KH)||'[]');if(Array.isArray(l))lokal=l.filter(e=>e&&e.p&&e.sym&&Number.isInteger(e.day))}catch(e){}
const css=document.createElement('style');css.textContent=`
.ag-atas{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;margin-bottom:8px}.ag-atas b{font-size:20px}
.ag-dua{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:16px;font-size:14px}.ag-dua h3{font-size:14px;margin:0 0 4px}.ag-dua p{margin:0;color:var(--mut);overflow-wrap:anywhere}
#agent .card p{overflow-wrap:anywhere}#agent form{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#agent form input{flex:1 1 240px}
#agent .btn.dua{background:none;color:var(--ink);border:1px solid var(--line)}#agent .btn:disabled{opacity:.55;cursor:default}#agent summary{cursor:pointer;font-weight:600}
@media(max-width:700px){.ag-dua{grid-template-columns:minmax(0,1fr);gap:10px}}`;document.head.append(css);
sec.innerHTML=`<h2 id="agTitle"></h2><p class="sub">Tim agent AI (Gemini) membaca indikator, sentimen, berita, dan data on-chain, lalu berdebat sebelum memutuskan. Ini pendapat pembanding, <b>belum terbukti akurat</b>, dan bukan saran investasi.</p>
<div id="agIsi"></div><div id="agTabel"></div>
<details class="card" style="margin-top:16px" id="agAlat"><summary>Jalankan sendiri dengan API key Gemini</summary>
<p class="sub" style="margin:10px 0 0">Kunci hanya disimpan di browser ini dan hanya dikirim ke Google. Kunci tidak masuk ke website atau GitHub. Jangan simpan kunci di komputer yang dipakai bersama. Di paket gratis, Google dapat memakai isi permintaan untuk mengembangkan produknya. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Buat API key</a></p>
<form id="agForm"><input id="agKey" type="password" autocomplete="off" spellcheck="false" aria-label="API key Gemini" placeholder="Tempel API key Gemini"><button class="btn" id="agSimpan">Simpan kunci</button></form>
<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px"><button class="btn" id="agJalan" type="button"></button><button class="btn dua" id="agBatal" type="button">Batalkan</button><button class="btn dua" id="agHapus" type="button">Hapus kunci</button></div>
<p class="status" id="agPesan" role="status" aria-live="polite" style="margin-bottom:0"></p></details>`;
const pesan=t=>q('agPesan').textContent=t;
// satu pendapat per koin per hari; yang dicatat otomatis didahulukan
function semua(){const m=new Map();[...lokal.map(e=>({...e,lokal:true})),...publik].forEach(e=>m.set(e.sym+e.day,e));return [...m.values()].sort((a,b)=>a.day-b.day)}
const naik=p=>p>50;
function render(){
 const D=B(),{sym,h}=D.state,L=semua().filter(e=>e.sym===sym),R=D.closedRows(sym),hari=R.at(-1)?.[0],x=L.at(-1),ada=L.some(e=>e.day===hari),t=new Map(R.map(r=>[r[0],r[4]]));
 q('agTitle').textContent=`Pendapat AI Agent: ${sym}, ${h} hari ke depan`;
 if(!x)q('agIsi').innerHTML=`<div class="card"><p style="margin:0">Belum ada pendapat agent untuk ${esc(sym)}.</p></div>`;
 else{const p=x.p[h],m=D.LOG.find(y=>y.sym===sym&&y.h===h&&y.base_day===x.day);
  q('agIsi').innerHTML=`<div class="card"><div class="ag-atas"><b class="${naik(p)?'up':'dn'}">${naik(p)?'▲ Condong naik':'▼ Condong turun'}</b><span>peluang naik <span class="num">${+p}%</span> pada ${D.dStr(x.day+h,true)}</span><span class="pill">Keputusan tim: ${{BUY:'beli',SELL:'jual',HOLD:'tahan'}[x.putusan]||'–'}</span>${m?`<span class="pill">Model BITCAST: ${m.pred>m.base?'naik':'turun'}</span>`:''}</div>
  <p style="margin:0">${esc(x.alasan)}</p><div class="ag-dua"><div><h3>Alasan naik</h3><p>${esc(x.bull)}</p></div><div><h3>Alasan turun</h3><p>${esc(x.bear)}</p></div><div><h3>Yang bisa membuatnya salah</h3><p>${esc(x.risiko)}</p></div></div>
  <p class="status" style="margin:12px 0 0">Berdasarkan penutupan ${D.dStr(x.day,true)}${x.day!==hari?' (belum ada pendapat untuk data terbaru)':''}. ${+x.berita?`${+x.berita} judul berita dibaca.`:'Tanpa berita.'} ${esc(x.model)}. ${x.lokal?'Dijalankan di browser ini, tidak terlihat pengunjung lain.':'Dicatat otomatis.'}</p></div>`}
 const T=L.map(e=>{const a=t.get(e.day+h),m=D.LOG.find(y=>y.sym===sym&&y.h===h&&y.base_day===e.day),n=a===undefined?null:a>e.base;return {e,a,m,n,ok:n===null?null:naik(e.p[h])===n,mok:n===null||!m?null:(m.pred>m.base)===n}}),S=T.filter(r=>r.ok!==null),SM=S.filter(r=>r.mok!==null);
 q('agTabel').innerHTML=T.length?`<p class="sub" style="margin:16px 0 8px">${S.length?`Arah benar: agent ${S.filter(r=>r.ok).length}/${S.length}${SM.length?`, model BITCAST ${SM.filter(r=>r.mok).length}/${SM.length} di tanggal yang sama`:''}. ${S.length<30?'Catatannya masih terlalu sedikit untuk menyimpulkan mana yang lebih baik.':''}`:'Hasil nyatanya belum ada. Skor mulai terisi setelah harga penutupan tanggal itu keluar.'}</p><div class="scroll" style="max-height:360px;overflow-y:auto"><table><thead><tr><th>Tanggal</th><th>AI Agent</th><th>Model BITCAST</th><th class="n">Nyata</th></tr></thead><tbody>${[...T].reverse().map(({e,a,m,ok,mok})=>{const c=(u,o)=>`<td class="${o===null?'':o?'up':'dn'}">${u?'naik':'turun'}${o===null?'':o?' · benar':' · salah'}</td>`;return `<tr><td>${D.dStr(e.day+h)}${e.lokal?' <span class="pill">browser ini</span>':''}</td>${c(naik(e.p[h]),ok)}${m?c(m.pred>m.base,mok):'<td>–</td>'}<td class="n">${a===undefined?'menunggu':D.pct(a/e.base-1)}</td></tr>`}).join('')}</tbody></table></div>`:'';
 const basi=hari!==Math.floor(Date.now()/HARI)-1;
 q('agForm').hidden=!!kunci;q('agForm').style.display=kunci?'none':'';q('agHapus').hidden=!kunci||!!jalan;q('agBatal').hidden=!jalan;q('agJalan').hidden=!kunci;
 q('agJalan').disabled=!!jalan||ada||basi;q('agJalan').textContent=jalan?`Menganalisis ${jalan.sym}…`:ada?`${sym} sudah dianalisis hari ini`:basi?'Menunggu data harga terbaru':`Analisis ${sym} sekarang`;
}
q('agForm').onsubmit=async e=>{e.preventDefault();const k=q('agKey').value.trim();if(!k)return pesan('Tempel API key dulu.');
 q('agSimpan').disabled=true;pesan('Memeriksa kunci…');
 try{await A.cekKunci(k);kunci=k;q('agKey').value='';pesan(simpan.set(KK,k)?'Kunci diterima dan disimpan di browser ini.':'Kunci diterima, tetapi browser ini tidak mengizinkan penyimpanan. Kunci hilang saat halaman ditutup.')}catch(x){pesan(x.message)}
 q('agSimpan').disabled=false;render()};
q('agHapus').onclick=()=>{kunci='';simpan.del(KK);pesan('Kunci dihapus dari browser ini.');render()};
q('agBatal').onclick=()=>jalan?.c.abort();
q('agJalan').onclick=async()=>{
 const D=B(),sym=D.state.sym,R=D.closedRows(sym),hari=R.at(-1)[0],a=D.assets.find(x=>x.sym===sym),c=new AbortController(),larik=m=>[...(m||[])].sort((x,y)=>x[0]-y[0]);
 jalan={sym,c};render();
 try{
  const h=await A.analisis({sym,nama:a?.name||sym,R,fng:larik(D.EXT.fng),fund:larik(D.EXT.fund[sym]),chain:larik(D.EXT.chain[sym]),berita:kabar[sym]||[],log:semua()},{kunci,sinyal:c.signal,jeda:window.BITCAST_AGENT_JEDA,api:window.BITCAST_AGENT_API,maju:(i,L)=>pesan(`Langkah ${i+1} dari ${L.length}: ${L[i]}. Perlu beberapa menit, biarkan halaman ini terbuka.`)});
  if(hari!==Math.floor(Date.now()/HARI)-1)throw new Error('Hari berganti saat analisis berjalan. Coba lagi dengan data terbaru.');
  lokal.push(h);simpan.set(KH,JSON.stringify(lokal.slice(-300)));pesan(`Analisis ${sym} selesai.`);
 }catch(x){pesan(x.message)}
 jalan=null;render()};
const muat=async(f,d)=>{try{const r=await fetch(f,{cache:'no-cache'});if(r.ok)return await r.json()}catch(e){}return d};
window.renderAgent=()=>{try{render()}catch(e){console.error(e)}};
Promise.all([muat('agent.json',[]),muat('berita.json',{})]).then(([a,b])=>{if(Array.isArray(a))publik=a;kabar=b||{};window.renderAgent()});
})();
