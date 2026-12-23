CREATE TABLE shops (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL
);

CREATE TABLE items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shopId INT NOT NULL,
    nama VARCHAR(255) NOT NULL,
    harga INT NOT NULL,
    gambar LONGTEXT,
    satuan VARCHAR(50)
);

CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shopId INT NOT NULL,
    tanggal VARCHAR(255),
    items JSON, -- Menyimpan array keranjang langsung
    total INT,
    metode VARCHAR(50),
    kembali INT
);

CREATE TABLE qris (
    shopId INT PRIMARY KEY,
    url LONGTEXT NOT NULL
);