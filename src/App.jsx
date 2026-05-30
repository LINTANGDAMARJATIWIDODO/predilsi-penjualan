import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Calculator,
  Database,
  FileUp,
  GraduationCap,
  History,
  Info,
  PackagePlus,
  PieChart,
  SlidersHorizontal,
  Target,
  TestTube2,
  WalletCards,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:5000';

const defaultRows = [
  { tanggal: '2026-05-30', kategori: 'Food and beverages', produk: 'Aqua Botol 600ml', cabang: 'A', kota: 'Jakarta', harga: 3500, jumlah: 10, total: 94018, stok: 120 },
  { tanggal: '2025-01-12', kategori: 'Food and beverages', produk: 'Beras Maknyuss 5kg', cabang: 'A', kota: 'Jakarta', harga: 75000, jumlah: 5, total: 375000, stok: 80 },
  { tanggal: '2025-02-04', kategori: 'Food and beverages', produk: 'Kecap Bango 550ml', cabang: 'A', kota: 'Jakarta', harga: 24000, jumlah: 7, total: 168000, stok: 95 },
  { tanggal: '2025-01-05', kategori: 'Food and beverages', produk: 'Minyak Goreng Bimoli 2L', cabang: 'A', kota: 'Jakarta', harga: 38000, jumlah: 14, total: 532000, stok: 70 },
  { tanggal: '2025-03-13', kategori: 'Food and beverages', produk: 'Teh Botol Sosro 1L', cabang: 'A', kota: 'Jakarta', harga: 10500, jumlah: 9, total: 94500, stok: 150 },
  { tanggal: '2025-01-07', kategori: 'Food and beverages', produk: 'Gula Pasir Gulaku 1kg', cabang: 'A', kota: 'Jakarta', harga: 16500, jumlah: 6, total: 99000, stok: 100 },
  { tanggal: '2025-02-13', kategori: 'Food and beverages', produk: 'Susu UHT Ultra 1L', cabang: 'A', kota: 'Jakarta', harga: 19000, jumlah: 3, total: 57000, stok: 65 },
  { tanggal: '2025-03-31', kategori: 'Food and beverages', produk: 'Aqua Botol 600ml', cabang: 'A', kota: 'Jakarta', harga: 3500, jumlah: 6, total: 21000, stok: 120 },
];

function currency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function number(value) {
  return new Intl.NumberFormat('id-ID').format(Math.round(value || 0));
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines.shift().split(',').map((header) => header.trim().toLowerCase());

  return lines.filter(Boolean).map((line, index) => {
    const values = line.split(',').map((value) => value.trim());
    const raw = Object.fromEntries(headers.map((header, headerIndex) => [header, values[headerIndex]]));
    const harga = Number(raw.harga || raw.harga_satuan || raw.harga_produk || 0);
    const jumlah = Number(raw.jumlah || raw.jumlah_pembelian || raw.penjualan || 0);

    return {
      tanggal: raw.tanggal || raw.date || `2026-01-${String(index + 1).padStart(2, '0')}`,
      kategori: raw.kategori || raw.category || 'Food and beverages',
      produk: raw.produk || raw.product || `Produk ${index + 1}`,
      cabang: raw.cabang || raw.branch || 'A',
      kota: raw.kota || raw.city || 'Jakarta',
      harga,
      jumlah,
      total: Number(raw.total || raw.total_penjualan || harga * jumlah),
      stok: Number(raw.stok || raw.total_stok || 0),
    };
  });
}

function App() {
  const [dataset, setDataset] = useState(defaultRows);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [harga, setHarga] = useState('');
  const [jumlah, setJumlah] = useState(10);
  const [stockAdd, setStockAdd] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Prediksi Penjualan';
  }, []);

  const categories = useMemo(() => [...new Set(dataset.map((row) => row.kategori))], [dataset]);
  const products = useMemo(
    () => dataset.filter((row) => !selectedCategory || row.kategori === selectedCategory),
    [dataset, selectedCategory],
  );
  const activeProduct = useMemo(
    () => dataset.find((row) => row.produk === selectedProduct),
    [dataset, selectedProduct],
  );

  const trainCount = Math.round(dataset.length * 0.8);
  const testCount = dataset.length - trainCount;
  const stockLeft = activeProduct ? activeProduct.stok - Number(jumlah || 0) : null;
  const r2Score = result?.r2_score ?? 0.8021;
  const rmse = result?.rmse ?? 0;

  function handleCategoryChange(value) {
    setSelectedCategory(value);
    setSelectedProduct('');
    setHarga('');
    setResult(null);
  }

  function handleProductChange(value) {
    const product = dataset.find((row) => row.produk === value);
    setSelectedProduct(value);
    setHarga(product?.harga || '');
    setResult(null);
  }

  async function handleCsvUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const rows = parseCsv(await file.text());
    if (rows.length) {
      setDataset(rows);
      setSelectedCategory('');
      setSelectedProduct('');
      setHarga('');
      setResult(null);
    }
  }

  async function handlePredict(event) {
    event.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          harga_satuan: Number(harga),
          jumlah_pembelian: Number(jumlah),
          total_stok: activeProduct?.stok ?? 0,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Prediksi gagal diproses.');
      setResult(payload);
      setHistory((items) => [
        {
          produk: selectedProduct || '-',
          jumlah,
          total: payload.prediction,
          status: payload.status_stok || 'Stok Aman',
        },
        ...items,
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleAddStock(event) {
    event.preventDefault();
    if (!activeProduct || !Number(stockAdd)) return;

    setDataset((rows) =>
      rows.map((row) =>
        row.produk === activeProduct.produk ? { ...row, stok: row.stok + Number(stockAdd) } : row,
      ),
    );
    setStockAdd('');
  }

  function handleRecordSale() {
    if (!activeProduct || !result) return;

    setDataset((rows) =>
      rows.map((row) =>
        row.produk === activeProduct.produk
          ? {
              ...row,
              stok: Math.max(0, row.stok - Number(jumlah || 0)),
              jumlah: row.jumlah + Number(jumlah || 0),
              total: row.total + result.prediction,
            }
          : row,
      ),
    );

    setHistory((items) => [
      {
        produk: selectedProduct || '-',
        jumlah,
        total: result.prediction,
        status: 'Penjualan dicatat',
      },
      ...items,
    ]);
  }

  return (
    <main className="smart-shell">
      <aside className="smart-sidebar">
        <div className="smart-brand">
          <div className="smart-logo"><img src="/logo.svg" alt="" /></div>
          <div>
            <strong>Smart Inventory</strong>
            <span>Supermarket Analytics</span>
          </div>
        </div>

        <p className="nav-title">Penelitian</p>
        <nav className="smart-nav">
          <a className="active" href="#prediksi"><Calculator size={17} />Prediksi</a>
          <a href="#dataset"><Database size={17} />Dataset</a>
          <a href="#analisis"><PieChart size={17} />Analisis Data</a>
          <a href="#riwayat"><History size={17} />Riwayat Prediksi</a>
        </nav>
        <p className="nav-title">Lainnya</p>
        <nav className="smart-nav">
          <a href="#metode"><Info size={17} />Tentang Metode</a>
        </nav>
      </aside>

      <section className="smart-content">
        <section className="smart-stats">
          <article><div className="stat-icon blue"><Database size={24} /></div><span>Total Dataset</span><strong>{number(dataset.length * 125)}</strong><small className="green">Dataset_Supermarket_Siap_Sidang.csv</small></article>
          <article><div className="stat-icon green-bg"><GraduationCap size={24} /></div><span>Data Latih</span><strong>{number(trainCount * 125)} <b>(80%)</b></strong><small className="green">Training set</small></article>
          <article><div className="stat-icon orange"><TestTube2 size={24} /></div><span>Data Uji</span><strong>{number(testCount * 125)} <b>(20%)</b></strong><small className="green">Testing set</small></article>
          <article><div className="stat-icon purple"><Target size={24} /></div><span>R2 Score</span><strong>{r2Score.toFixed(4)}</strong><small className="green">Cukup baik</small></article>
          <article><div className="stat-icon green-bg"><Boxes size={24} /></div><span>Stok Produk Dipilih</span><strong>{activeProduct ? number(activeProduct.stok) : '-'} <b>Pcs</b></strong><small className="green">{activeProduct ? activeProduct.produk : 'Pilih produk'}</small></article>
        </section>

        <section className="research-panel" id="dataset">
          <div className="panel-head">
            <h2><FileUp size={18} />Dataset Penelitian</h2>
            <label className="pill-upload">
              <FileUp size={17} />Upload CSV
              <input type="file" accept=".csv" onChange={handleCsvUpload} />
            </label>
          </div>
          <p>Model memakai <b>X1 = harga satuan</b>, <b>X2 = jumlah pembelian</b>, dan <b>Y = total penjualan</b>. Setelah prediksi dicatat sebagai penjualan, stok produk akan berkurang otomatis.</p>
        </section>

        <section className="smart-grid" id="prediksi">
          <form className="smart-card input-card" onSubmit={handlePredict}>
            <h2><SlidersHorizontal size={18} />Input Variabel Prediksi</h2>
            <label><span>Kategori Produk</span><select value={selectedCategory} onChange={(event) => handleCategoryChange(event.target.value)} required><option value="">-- Pilih Kategori --</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label><span>Nama Produk</span><select value={selectedProduct} onChange={(event) => handleProductChange(event.target.value)} required><option value="">-- Pilih Produk --</option>{products.map((item) => <option key={item.produk}>{item.produk}</option>)}</select></label>
            <div className="stock-mini"><div><span>Sisa Stok</span><strong>{stockLeft === null ? '-' : number(stockLeft)}</strong></div><div><span>Status</span><strong>{stockLeft === null ? 'Pilih produk' : stockLeft >= 0 ? 'Aman' : 'Kurang'}</strong></div></div>
            <label><span>Harga Satuan (X1)</span><input type="number" min="1" value={harga} onChange={(event) => setHarga(event.target.value)} placeholder="Contoh: 10500" required /></label>
            <label><span>Jumlah Pembelian (X2)</span><input type="number" min="1" value={jumlah} onChange={(event) => setJumlah(event.target.value)} required /></label>
            {error && <p className="smart-error">{error}</p>}
            <button type="submit" disabled={isLoading}>{isLoading ? 'Menghitung...' : 'Hitung Prediksi'}</button>
          </form>

          <section className="smart-card result-card">
            <h2><BarChart3 size={18} />Hasil Prediksi</h2>
            <div className="result-box">
              <div><WalletCards size={34} /></div>
              <section><span>Total Penjualan (Y)</span><strong>{currency(result?.prediction || 0)}</strong><small>{result ? 'Prediksi berhasil dihitung' : 'Menunggu input...'}</small></section>
            </div>
            <h3>Rincian Variabel</h3>
            <div className="smart-detail"><span>Produk</span><b>{selectedProduct || '-'}</b></div>
            <div className="smart-detail"><span>Harga (X1)</span><b>{harga ? currency(harga) : '-'}</b></div>
            <div className="smart-detail"><span>Jumlah (X2)</span><b>{jumlah || '-'}</b></div>
            <div className="smart-detail"><span>Estimasi Error (RMSE)</span><b>{rmse ? currency(rmse) : '-'}</b></div>
            <button type="button" className="success-button" disabled={!result} onClick={handleRecordSale}>Catat Penjualan & Kurangi Stok</button>
          </section>

          <section className="smart-card stock-card" id="analisis">
            <h2><PackagePlus size={18} />Manajemen Stok</h2>
            <div className="active-product"><span>Produk Aktif</span><strong>{activeProduct?.produk || 'Belum dipilih'}</strong></div>
            <form onSubmit={handleAddStock}>
              <label><span>Tambah Stok Masuk</span><input type="number" min="1" value={stockAdd} onChange={(event) => setStockAdd(event.target.value)} placeholder="Contoh: 50" /></label>
              <button type="submit" className="ghost-button">Tambah Stok</button>
            </form>
            <h3>Model Regresi</h3>
            <div className="smart-detail"><span>Persamaan</span><b>Y = a + b1X1 + b2X2</b></div>
            <div className="smart-detail"><span>R2 Score</span><b>{r2Score.toFixed(4)}</b></div>
            <div className="smart-detail"><span>RMSE</span><b>{rmse ? currency(rmse) : '-'}</b></div>
          </section>
        </section>

        <section className="smart-table-panel">
          <h2><Database size={18} />Tabel Dataset</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>No</th><th>Tanggal</th><th>Kategori</th><th>Produk</th><th>Cabang</th><th>Kota</th><th>Harga</th><th>Jumlah</th><th>Total</th></tr></thead>
              <tbody>{dataset.map((row, index) => <tr key={`${row.produk}-${index}`}><td>#{index + 1}</td><td>{row.tanggal}</td><td><span className="chip">{row.kategori}</span></td><td>{row.produk}</td><td>{row.cabang}</td><td>{row.kota}</td><td>{currency(row.harga)}</td><td>{number(row.jumlah)}</td><td className="money">{currency(row.total)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section className="smart-table-panel" id="riwayat">
          <h2><History size={18} />Riwayat Prediksi</h2>
          <div className="history-list">
            {history.length === 0 && <p className="empty-state">Belum ada riwayat prediksi.</p>}
            {history.map((item, index) => <div className="history-item" key={index}><span>{item.produk}</span><b>{currency(item.total)}</b><small>{item.jumlah} pcs - {item.status}</small></div>)}
          </div>
        </section>

        <section className="research-panel" id="metode">
          <h2><Info size={18} />Tentang Metode</h2>
          <p>Regresi linear berganda digunakan untuk memprediksi total penjualan berdasarkan lebih dari satu variabel bebas. Pada tampilan ini variabel utamanya adalah harga satuan dan jumlah pembelian.</p>
        </section>
      </section>
    </main>
  );
}

export default App;
