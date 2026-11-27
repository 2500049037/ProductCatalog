const express = require("express");
const path = require("path");
const db = require("./database/db");

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ==========================
// VALIDATION
// ==========================

function validateProduct(data) {
    const {
        productName,
        category,
        brand,
        price,
        stockQuantity,
        description
    } = data;

    if (!productName?.trim()) {
        return "Product name is required.";
    }

    if (!category?.trim()) {
        return "Category is required.";
    }

    if (!brand?.trim()) {
        return "Brand is required.";
    }

    if (price === "" || price === null || price === undefined ||
        !Number.isFinite(Number(price)) || Number(price) < 0) {
        return "Price must be a valid non-negative number.";
    }

    if (
        stockQuantity === "" ||
        stockQuantity === null ||
        stockQuantity === undefined ||
        !Number.isInteger(Number(stockQuantity)) ||
        Number(stockQuantity) < 0
    ) {
        return "Stock quantity must be a non-negative whole number.";
    }

    return null;
}

// ==========================
// GET ALL PRODUCTS
// ==========================

app.get("/api/products", (req, res) => {
    const products = db.prepare(
        "SELECT * FROM products ORDER BY id DESC"
    ).all();

    res.json(products);
});

// ==========================
// ADD PRODUCT
// ==========================

app.post("/api/products", (req, res) => {
    const error = validateProduct(req.body);

    if (error) {
        return res.status(400).json({ message: error });
    }

    const {
        productName,
        category,
        brand,
        price,
        stockQuantity,
        description
    } = req.body;

    const stmt = db.prepare(`
        INSERT INTO products
        (productName, category, brand, price, stockQuantity, description)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
        productName.trim(),
        category.trim(),
        brand.trim(),
        Number(price),
        Number(stockQuantity),
        description?.trim() || ""
    );

    res.status(201).json({
        message: "Product added successfully!"
    });
});

// ==========================
// UPDATE PRODUCT
// ==========================

app.put("/api/products/:id", (req, res) => {
    const error = validateProduct(req.body);

    if (error) {
        return res.status(400).json({ message: error });
    }

    const {
        productName,
        category,
        brand,
        price,
        stockQuantity,
        description
    } = req.body;

    const stmt = db.prepare(`
        UPDATE products
        SET productName = ?,
            category = ?,
            brand = ?,
            price = ?,
            stockQuantity = ?,
            description = ?
        WHERE id = ?
    `);

    const result = stmt.run(
        productName.trim(),
        category.trim(),
        brand.trim(),
        Number(price),
        Number(stockQuantity),
        description?.trim() || "",
        req.params.id
    );

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Product not found."
        });
    }

    res.json({
        message: "Product updated successfully!"
    });
});

// ==========================
// DELETE PRODUCT
// ==========================

app.delete("/api/products/:id", (req, res) => {
    const stmt = db.prepare(
        "DELETE FROM products WHERE id = ?"
    );

    const result = stmt.run(req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Product not found."
        });
    }

    res.json({
        message: "Product deleted successfully!"
    });
});

// ==========================
// START SERVER
// ==========================

app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});