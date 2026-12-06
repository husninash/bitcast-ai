# BITCAST AI

Website riset akademik untuk prediksi harga penutupan harian kripto (BTC, XRP, HYPE) dengan machine learning. **Bukan saran investasi.**

## Fitur (v0.1 MVP)
- Pilih aset (BTC / XRP / HYPE, bisa tambah aset Binance lain) dan horizon 1D / 3D / 7D
- Model: Naive, Moving Average 7, Ridge, kNN, Random Forest, Ensemble; dilatih di browser
- Validasi walk-forward 120 hari (retrain tiap 10 hari), metrik MAE, RMSE, MAPE, Theil's U, akurasi arah
- Interval prediksi 80% / 95%, kontribusi fitur, watchlist, korelasi antar aset

## Data
Data harian live dari Binance (`data-api.binance.vision`) dan Hyperliquid (`api.hyperliquid.xyz`). Jika API tidak terjangkau, halaman memakai snapshot bawaan (6 Des 2026) yang tertanam di `index.html` (salinan juga di `snapshot.json`).

## Menambah aset
Edit array `ASSETS` di bagian atas script dalam `index.html`, atau pakai form "Tambah aset" di halaman.

## Deploy
Situs statis tanpa build step. Cloudflare Pages: framework preset `None`, build command kosong, output directory `/`.
