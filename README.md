# BITCAST AI

Website riset akademik untuk prediksi harga penutupan harian kripto (BTC, XRP, HYPE) dengan machine learning. **Bukan saran investasi.**

## Fitur (v0.1 MVP)
- Pilih aset (BTC / XRP / HYPE, bisa tambah aset Binance lain) dan horizon 1D / 3D / 7D
- Model: Naive, Moving Average 7, Ridge, kNN, Random Forest, Ensemble; dilatih di browser
- Validasi walk-forward 365 hari untuk BTC/XRP, 180 hari untuk HYPE (retrain tiap 30 hari), metrik MAE, RMSE, MAPE, Theil's U, akurasi arah
- Fitur siklus halving 4 tahunan BTC (fase siklus, hari sejak halving, Mayer multiple, jarak dari ATH) + ablation dengan/tanpa fitur siklus
- Proyeksi jangka panjang 30, 90, 180, 365 hari: Ridge langsung, analog siklus halving, laju tren power-law (BTC), dengan pita error dari backtest mingguan 3 tahun
- Fitur funding rate (Binance Futures, Hyperliquid), on-chain (Coin Metrics: alamat aktif, transaksi, hash rate), sentimen (Fear & Greed alternative.me) + ablation per kelompok fitur
- Skenario 10 tahun (bear/base/bull) dari koridor tren power-law + uji out-of-sample dari 2016 (BTC, XRP; HYPE tidak ditampilkan karena riwayat terlalu pendek)
- Interval prediksi 80% / 95%, kontribusi fitur, watchlist, korelasi antar aset

## Data
Riwayat penuh sejak awal: BTC sejak Juli 2010 dan XRP sejak Agustus 2014 dari Coin Metrics Community API (`community-api.coinmetrics.io`), digabung dengan candle terbaru Binance (`data-api.binance.vision`). HYPE dari Hyperliquid (`api.hyperliquid.xyz`). Jika API tidak terjangkau, halaman memakai data tersimpan di `snapshot.json`. Candle yang belum tutup saat data diambil tidak pernah dipakai sebagai harga penutupan.

## Harga terkini
Selama halaman terbuka, harga terkini diambil ulang tiap 5 detik (Binance untuk BTC/XRP, Hyperliquid untuk HYPE). Harga ini hanya untuk tampilan. Model tetap memakai harga penutupan, dan dilatih ulang sendiri saat hari UTC berganti (07.00 WIB).

## Prediksi vs Nyata
`prediksi.json` menyimpan prediksi ensemble harian (1, 3, 7 hari) beserta rentang 80%/95%. Halaman mencocokkannya dengan harga penutupan. Entri `"src":"ulang"` dihitung belakangan dengan data sampai hari sebelumnya; entri `"catat"` dicatat sebelum hasilnya diketahui dan tidak diubah.

Perbarui harian: `node otomatis/harian.js .` (butuh Node 18+, `curl`, `unzip`, dan Playwright/Chrome).

## Pendapat AI Agent
Tim agent dari [TradingAgents-crypto](https://github.com/0x0funky/tradingagents-crypto) (Apache 2.0, lihat `agent-LICENSE.txt`), ditulis ulang ke JavaScript di `agent.js` dan memakai Gemini. Empat analis, debat bull vs bear, manajer riset, trader, debat risiko, lalu hakim risiko. Perbedaan dari repo asli: datanya dari BITCAST, tidak ada data Reddit/Twitter, dan ingatannya berupa hasil nyata tebakan sebelumnya. Satu koin butuh 13 panggilan Gemini.

- **Otomatis:** `.github/workflows/agent-harian.yml` menjalankan `otomatis/agent-harian.js` setelah pencatatan harian dan menyimpan hasilnya ke `agent.json`. API key dibaca dari repository secret `GEMINI_API_KEY`. Jangan menulis API key di file mana pun.
- **Manual:** pengunjung bisa memakai API key sendiri di halaman. Kunci dan hasilnya hanya tersimpan di browser itu.

## Rupiah
Harga tampil dalam rupiah secara default dan bisa diganti ke dolar lewat tombol Rp / $. Model dan `prediksi.json` tetap dalam dolar. Kurs: USDT/IDR Binance (live, atau kurs tersimpan di `snapshot.json`), satu kurs yang sama untuk semua tanggal.

## Menambah aset
Edit array `ASSETS` di bagian atas script dalam `index.html`, atau pakai form "Tambah aset" di halaman.

## Deploy
Situs statis tanpa build step. Cloudflare Pages: framework preset `None`, build command kosong, output directory `/`.
