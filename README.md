# Website Prediksi Penjualan

Aplikasi prediksi penjualan dengan frontend Vite React dan backend Python Flask. Perhitungan prediksi dilakukan di Python menggunakan metode Multiple Linear Regression.

## Menjalankan Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Backend berjalan di `http://127.0.0.1:5000`.

## Menjalankan Frontend

```bash
npm install
npm run dev
```

Frontend berjalan di URL yang ditampilkan Vite, biasanya `http://localhost:5173`.

## Variabel Prediksi

- `biaya_iklan`
- `harga_produk`
- `jumlah_promosi`
- `kunjungan_toko`
- `total_stok` untuk melihat apakah stok cukup terhadap hasil prediksi

Target yang diprediksi adalah jumlah unit penjualan.
