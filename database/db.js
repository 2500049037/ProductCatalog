const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "products.db"));

db.exec(`
    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        productName TEXT NOT NULL,
        category TEXT NOT NULL,
        brand TEXT NOT NULL,
        price REAL NOT NULL,
        stockQuantity INTEGER NOT NULL,
        description TEXT
    )
`);

module.exports = db;