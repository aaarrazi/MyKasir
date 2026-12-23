// server.js
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise'); // Menggunakan versi promise agar bisa async/await
const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// --- KONFIGURASI KONEKSI DATABASE (LARAGON DEFAULT) ---
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'kasir_db'
});

// Test koneksi database saat server berjalan & pastikan kolom gambar bertipe LONGTEXT
db.getConnection()
    .then(async (connection) => {
        console.log('✅ Berhasil terhubung ke database kasir_db!');
        try {
            await connection.query('ALTER TABLE items MODIFY gambar LONGTEXT');
            await connection.query('ALTER TABLE qris MODIFY url LONGTEXT');
        } catch (e) {
            // Abaikan jika tabel belum dibuat
        }
        connection.release();
    })
    .catch((err) => console.error('❌ Gagal terhubung ke database:', err));


// --- API ENDPOINTS UNTUK TOKO ---
app.get('/api/shops', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM shops');
        res.json(rows);
    } catch (err) { res.status(500).json(err); }
});

app.post('/api/shops', async (req, res) => {
    try {
        const [result] = await db.query('INSERT INTO shops (name) VALUES (?)', [req.body.name]);
        res.json({ id: result.insertId, name: req.body.name });
    } catch (err) { res.status(500).json(err); }
});

// --- API ENDPOINTS UNTUK BARANG ---
app.get('/api/items/:shopId', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM items WHERE shopId = ?', [req.params.shopId]);
        res.json(rows);
    } catch (err) { res.status(500).json(err); }
});

app.post('/api/items', async (req, res) => {
    try {
        const { shopId, nama, harga, gambar, satuan } = req.body;
        const [result] = await db.query(
            'INSERT INTO items (shopId, nama, harga, gambar, satuan) VALUES (?, ?, ?, ?, ?)',
            [shopId, nama, harga, gambar, satuan]
        );
        res.json({ id: result.insertId, ...req.body });
    } catch (err) { res.status(500).json(err); }
});

app.put('/api/items/:id', async (req, res) => {
    try {
        const { nama, harga, gambar, satuan } = req.body;
        await db.query(
            'UPDATE items SET nama = ?, harga = ?, gambar = ?, satuan = ? WHERE id = ?',
            [nama, harga, gambar, satuan, req.params.id]
        );
        res.json({ id: req.params.id, ...req.body });
    } catch (err) { res.status(500).json(err); }
});

app.delete('/api/items/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM items WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json(err); }
});

// --- API ENDPOINTS UNTUK PESANAN (ORDERS) ---
app.get('/api/orders/:shopId', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM orders WHERE shopId = ?', [req.params.shopId]);
        res.json(rows);
    } catch (err) { res.status(500).json(err); }
});

app.post('/api/orders', async (req, res) => {
    try {
        const { shopId, tanggal, items, total, metode, kembali } = req.body;
        const [result] = await db.query(
            'INSERT INTO orders (shopId, tanggal, items, total, metode, kembali) VALUES (?, ?, ?, ?, ?, ?)',
            [shopId, tanggal, JSON.stringify(items), total, metode, kembali] // items di-stringify menjadi JSON
        );
        res.json({ id: result.insertId, ...req.body });
    } catch (err) { res.status(500).json(err); }
});

// --- API ENDPOINTS UNTUK QRIS ---
app.get('/api/qris/:shopId', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT url FROM qris WHERE shopId = ?', [req.params.shopId]);
        res.json({ url: rows.length > 0 ? rows[0].url : null });
    } catch (err) { res.status(500).json(err); }
});

app.post('/api/qris', async (req, res) => {
    try {
        // REPLACE: Jika shopId sudah ada, di-update. Jika belum, di-insert.
        await db.query('REPLACE INTO qris (shopId, url) VALUES (?, ?)', [req.body.shopId, req.body.url]);
        res.json({ success: true });
    } catch (err) { res.status(500).json(err); }
});

app.delete('/api/qris/:shopId', async (req, res) => {
    try {
        await db.query('DELETE FROM qris WHERE shopId = ?', [req.params.shopId]);
        res.json({ success: true });
    } catch (err) { res.status(500).json(err); }
});

// --- JALANKAN SERVER ---
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Backend Server berjalan di http://localhost:${PORT}`);
});