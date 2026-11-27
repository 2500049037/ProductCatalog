let products = [];
let editingProductId = null;

// DOM elements - IDs matched to index.html
const productForm = document.getElementById("productForm");
const productTable = document.getElementById("productTable");
const modal = document.getElementById("modal");
const openModalBtn = document.getElementById("openModal");
const closeModalBtn = document.getElementById("closeModal");
const cancelBtn = document.getElementById("cancelBtn");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const emptyState = document.getElementById("emptyState");

// Load products
async function loadProducts() {
    try {
        const response = await fetch("/api/products");
        if (!response.ok) throw new Error("Could not load products.");

        products = await response.json();

        renderProducts();
        updateDashboard();
        updateCategoryFilter();
    } catch (error) {
        console.error(error);
        productTable.innerHTML = `
            <tr><td colspan="7">Could not load products. Check the server.</td></tr>
        `;
    }
}

// Render products
function renderProducts() {
    const searchText = searchInput.value.toLowerCase().trim();
    const selectedCategory = categoryFilter.value;

    const filteredProducts = products.filter(product => {
        const matchesSearch =
            String(product.productName || "").toLowerCase().includes(searchText) ||
            String(product.brand || "").toLowerCase().includes(searchText) ||
            String(product.category || "").toLowerCase().includes(searchText);

        const matchesCategory =
            !selectedCategory || product.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    emptyState.style.display = filteredProducts.length === 0 ? "block" : "none";

    if (filteredProducts.length === 0) {
        productTable.innerHTML = "";
        return;
    }

    productTable.innerHTML = filteredProducts.map(product => {
        let status = "";
        let statusClass = "";

        if (Number(product.stockQuantity) === 0) {
            status = "Out of Stock";
            statusClass = "out-stock";
        } else if (Number(product.stockQuantity) <= 5) {
            status = "Low Stock";
            statusClass = "low-stock";
        } else {
            status = "In Stock";
            statusClass = "in-stock";
        }

        return `
            <tr>
                <td>
                    <strong>${escapeHTML(product.productName)}</strong>
                    <div class="product-id">ID: ${product.id}</div>
                </td>
                <td>${escapeHTML(product.category)}</td>
                <td>${escapeHTML(product.brand)}</td>
                <td>₹${Number(product.price).toFixed(2)}</td>
                <td>${Number(product.stockQuantity)}</td>
                <td>
                    <span class="status ${statusClass}">${status}</span>
                </td>
                <td>
                    <button class="edit-btn" onclick="editProduct(${product.id})">Edit</button>
                    <button class="delete-btn" onclick="deleteProduct(${product.id})">Delete</button>
                </td>
            </tr>
        `;
    }).join("");
}

// Dashboard statistics
function updateDashboard() {
    const totalProducts = products.length;
    const categories = [...new Set(products.map(product => product.category))];

    const totalInventoryValue = products.reduce(
        (total, product) =>
            total + Number(product.price) * Number(product.stockQuantity),
        0
    );

    const lowStockProducts = products.filter(
        product => Number(product.stockQuantity) <= 5
    ).length;

    document.getElementById("totalProducts").textContent = totalProducts;
    document.getElementById("totalCategories").textContent = categories.length;
    document.getElementById("inventoryValue").textContent =
        "₹" + totalInventoryValue.toFixed(2);
    document.getElementById("lowStock").textContent = lowStockProducts;
}

// Category dropdown
function updateCategoryFilter() {
    const categories = [...new Set(products.map(product => product.category))];
    const currentCategory = categoryFilter.value;

    categoryFilter.innerHTML = '<option value="">All Categories</option>';

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryFilter.appendChild(option);
    });

    if (categories.includes(currentCategory)) {
        categoryFilter.value = currentCategory;
    }
}

// Open Add Product modal
openModalBtn.onclick = () => {
    editingProductId = null;
    productForm.reset();

    document.querySelector(".modal-header h2").textContent = "Add New Product";
    document.querySelector(".modal-header p").textContent = "Enter the product details below";
    document.querySelector(".modal-actions .primary-btn").textContent = "Add Product";

    modal.classList.add("show");
};

// Edit product
function editProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    editingProductId = id;

    productForm.elements.productName.value = product.productName;
    productForm.elements.category.value = product.category;
    productForm.elements.brand.value = product.brand;
    productForm.elements.price.value = product.price;
    productForm.elements.stockQuantity.value = product.stockQuantity;
    productForm.elements.description.value = product.description || "";

    document.querySelector(".modal-header h2").textContent = "Edit Product";
    document.querySelector(".modal-header p").textContent = "Update the product details below";
    document.querySelector(".modal-actions .primary-btn").textContent = "Save Changes";

    modal.classList.add("show");
}

// Add or update product
productForm.addEventListener("submit", async event => {
    event.preventDefault();

    const formData = new FormData(productForm);

    const product = {
        productName: String(formData.get("productName") || "").trim(),
        category: String(formData.get("category") || "").trim(),
        brand: String(formData.get("brand") || "").trim(),
        price: Number(formData.get("price")),
        stockQuantity: Number(formData.get("stockQuantity")),
        description: String(formData.get("description") || "").trim()
    };

    if (!product.productName || !product.category || !product.brand) {
        alert("Please fill in Product Name, Category, and Brand.");
        return;
    }

    if (!Number.isFinite(product.price) || product.price < 0) {
        alert("Price must be zero or greater.");
        return;
    }

    if (!Number.isInteger(product.stockQuantity) || product.stockQuantity < 0) {
        alert("Stock must be a whole number, zero or greater.");
        return;
    }

    try {
        const isEditing = editingProductId !== null;

        const response = await fetch(
            isEditing ? `/api/products/${editingProductId}` : "/api/products",
            {
                method: isEditing ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(product)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || "Could not save product.");
            return;
        }

        closeProductModal();
        await loadProducts();
        alert(isEditing ? "Product updated successfully!" : "Product added successfully!");
    } catch (error) {
        console.error(error);
        alert("Could not connect to the server.");
    }
});

// Delete product
async function deleteProduct(id) {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
        const response = await fetch(`/api/products/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || "Could not delete product.");
            return;
        }

        await loadProducts();
        alert("Product deleted successfully!");
    } catch (error) {
        console.error(error);
        alert("Could not connect to the server.");
    }
}

// Close modal
function closeProductModal() {
    modal.classList.remove("show");
    productForm.reset();
    editingProductId = null;

    document.querySelector(".modal-header h2").textContent = "Add New Product";
    document.querySelector(".modal-header p").textContent = "Enter the product details below";
    document.querySelector(".modal-actions .primary-btn").textContent = "Add Product";
}

closeModalBtn.onclick = closeProductModal;
cancelBtn.onclick = closeProductModal;

modal.onclick = event => {
    if (event.target === modal) closeProductModal();
};

// Search and filter
searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Start application
loadProducts();
