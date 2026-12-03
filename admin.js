
/* =====================================
   STYLE X STORE - ADMIN SYSTEM
===================================== */


/* ---------- ADMIN LOGIN ---------- */

function adminLogin(email, password) {

    if (
        email === STORE_CONFIG.adminEmail &&
        password === STORE_CONFIG.adminPassword
    ) {

        sessionStorage.setItem(
            STORAGE_KEYS.adminLoggedIn,
            "true"
        );

        window.location.href = "dashboard.html";
        return true;
    }

    alert("Invalid Admin Email or Password!");
    return false;
}


function adminLogout() {

    sessionStorage.removeItem(
        STORAGE_KEYS.adminLoggedIn
    );

    window.location.href = "admin.html";
}


function protectAdminPage() {

    if (
        sessionStorage.getItem(
            STORAGE_KEYS.adminLoggedIn
        ) !== "true"
    ) {
        window.location.href = "admin.html";
    }
}


/* ---------- LOCAL DATA ---------- */

function getAdminProducts() {
    return getStoreData(STORAGE_KEYS.products, []);
}


function getAdminOrders() {
    return getStoreData(STORAGE_KEYS.orders, []);
}


function getAdminCustomers() {
    return getStoreData(STORAGE_KEYS.users, []);
}


/* ---------- SUPABASE PRODUCTS ---------- */

async function loadAdminProducts() {

    const client = window.supabaseClient;

    if (!client) {
        console.warn("Supabase is not connected.");
        return getAdminProducts();
    }

    try {

        const { data, error } = await client
            .from("products")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Products loading error:", error.message);
            return getAdminProducts();
        }

        saveStoreData(STORAGE_KEYS.products, data || []);

        return data || [];

    } catch (error) {

        console.error("Products loading failed:", error);
        return getAdminProducts();
    }
}


/* ---------- DASHBOARD STATISTICS ---------- */

function getDashboardStats() {

    const products = getAdminProducts();
    const orders = getAdminOrders();
    const customers = getAdminCustomers();

    const totalSales = orders
        .filter(function(order) {
            return (
                order.paymentStatus === "Paid" ||
                order.payment_status === "Paid"
            );
        })
        .reduce(function(sum, order) {
            return sum + Number(order.total || 0);
        }, 0);

    const pendingOrders = orders.filter(function(order) {

        const status = order.orderStatus || order.order_status || "";

        return [
            "Pending",
            "Pending Payment",
            "Payment Verification Pending"
        ].includes(status);

    }).length;

    return {
        totalProducts: products.length,
        totalOrders: orders.length,
        totalCustomers: customers.length,
        totalSales: totalSales,
        pendingOrders: pendingOrders
    };
}


function displayDashboardStats() {

    const stats = getDashboardStats();

    const elements = {
        totalProducts: stats.totalProducts,
        totalOrders: stats.totalOrders,
        totalCustomers: stats.totalCustomers,
        totalSales: formatPrice(stats.totalSales),
        pendingOrders: stats.pendingOrders
    };

    Object.keys(elements).forEach(function(id) {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = elements[id];
        }

    });
}


/* ---------- SECURITY TEXT ---------- */

function escapeAdminText(value) {

    return String(value ?? "").replace(/[&<>"']/g, function(char) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}


/* ---------- ADMIN PRODUCTS ---------- */

function displayAdminProducts() {

    const container = document.getElementById("adminProductsList");

    if (!container) return;

    const products = getAdminProducts();

    if (!products.length) {
        container.innerHTML =
            "<tr><td colspan='5'>No products available.</td></tr>";
        return;
    }

    let html = "";

    products.forEach(function(product) {

        const productId = String(product.id || "");
        const safeId = productId
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "\\'");

        html +=
            "<tr>" +
                "<td>" + escapeAdminText(product.name) + "</td>" +
                "<td>" + formatPrice(product.price) + "</td>" +
                "<td>" + escapeAdminText(product.category || "") + "</td>" +
                "<td>" + Number(product.stock || 0) + "</td>" +
                "<td>" +
                    "<button type='button' onclick=\"adminDeleteProduct('" +
                    safeId +
                    "')\">Delete</button>" +
                "</td>" +
            "</tr>";

    });

    container.innerHTML = html;
}


/* ---------- DELETE PRODUCT ---------- */

async function adminDeleteProduct(productId) {

    if (!confirm("Are you sure you want to delete this product?")) {
        return;
    }

    const client = window.supabaseClient;

    if (!client) {
        alert("Supabase is not connected.");
        return;
    }

    try {

        const { error } = await client
            .from("products")
            .delete()
            .eq("id", String(productId));

        if (error) {
            alert("Delete failed: " + error.message);
            return;
        }

        const products = getAdminProducts().filter(function(product) {
            return String(product.id) !== String(productId);
        });

        saveStoreData(STORAGE_KEYS.products, products);

        await loadAdminProducts();

        displayAdminProducts();
        displayDashboardStats();

        alert("Product deleted successfully!");

    } catch (error) {

        console.error("Delete error:", error);
        alert("Something went wrong while deleting product.");

    }
}


/* ---------- ADMIN ORDERS ---------- */

function displayAdminOrders() {

    const container = document.getElementById("adminOrdersList");

    if (!container) return;

    const orders = getAdminOrders();

    if (!orders.length) {
        container.innerHTML =
            "<tr><td colspan='7'>No orders found.</td></tr>";
        return;
    }

    let html = "";

    orders.forEach(function(order) {

        const id = escapeAdminText(order.id);

        const customerName =
            order.customer?.name ||
            order.customer_name ||
            "Customer";

        const paymentMethod =
            order.paymentMethod ||
            order.payment_method ||
            "";

        const paymentStatus =
            order.paymentStatus ||
            order.payment_status ||
            "";

        const orderStatus =
            order.orderStatus ||
            order.order_status ||
            "";

        html +=
            "<tr>" +
                "<td>" + id + "</td>" +
                "<td>" + escapeAdminText(customerName) + "</td>" +
                "<td>" + formatPrice(order.total) + "</td>" +
                "<td>" + escapeAdminText(paymentMethod) + "</td>" +
                "<td>" + escapeAdminText(paymentStatus) + "</td>" +
                "<td>" + escapeAdminText(orderStatus) + "</td>" +
                "<td>" +
                    "<select onchange=\"updateAdminOrderStatus('" +
                    id +
                    "', this.value)\">" +
                    "<option value=''>Update Status</option>" +
                    "<option value='Confirmed'>Confirmed</option>" +
                    "<option value='Processing'>Processing</option>" +
                    "<option value='Ready to Ship'>Ready to Ship</option>" +
                    "<option value='Shipped'>Shipped</option>" +
                    "<option value='Delivered'>Delivered</option>" +
                    "<option value='Cancelled'>Cancelled</option>" +
                    "</select>" +
                "</td>" +
            "</tr>";

    });

    container.innerHTML = html;
}


/* ---------- UPDATE ORDER STATUS ---------- */

function updateAdminOrderStatus(orderId, newStatus) {

    if (!newStatus) return;

    const orders = getAdminOrders();

    const order = orders.find(function(item) {
        return String(item.id) === String(orderId);
    });

    if (!order) {
        alert("Order not found!");
        return;
    }

    order.orderStatus = newStatus;
    order.order_status = newStatus;

    saveStoreData(STORAGE_KEYS.orders, orders);

    displayAdminOrders();
    displayDashboardStats();

    alert("Order status updated locally.");
}


/* ---------- PAYMENT VERIFICATION ---------- */

function verifyAdminPayment(orderId) {

    const orders = getAdminOrders();

    const order = orders.find(function(item) {
        return String(item.id) === String(orderId);
    });

    if (!order) {
        alert("Order not found!");
        return;
    }

    if (!order.transactionId && !order.transaction_id) {
        alert("Customer has not submitted a transaction ID.");
        return;
    }

    if (!confirm("Have you manually confirmed this payment?")) {
        return;
    }

    order.paymentStatus = "Paid";
    order.payment_status = "Paid";
    order.orderStatus = "Confirmed";
    order.order_status = "Confirmed";

    saveStoreData(STORAGE_KEYS.orders, orders);

    displayAdminOrders();
    displayDashboardStats();

    alert("Payment marked as verified locally.");
}


function rejectAdminPayment(orderId) {

    const orders = getAdminOrders();

    const order = orders.find(function(item) {
        return String(item.id) === String(orderId);
    });

    if (!order) {
        alert("Order not found!");
        return;
    }

    if (!confirm("Reject this payment submission?")) {
        return;
    }

    order.paymentStatus = "Rejected";
    order.payment_status = "Rejected";
    order.orderStatus = "Payment Rejected";
    order.order_status = "Payment Rejected";

    saveStoreData(STORAGE_KEYS.orders, orders);

    displayAdminOrders();
    displayDashboardStats();

    alert("Payment rejected locally.");
}


/* ---------- ADMIN CUSTOMERS ---------- */

function displayAdminCustomers() {

    const container = document.getElementById("adminCustomersList");

    if (!container) return;

    const customers = getAdminCustomers();

    if (!customers.length) {
        container.innerHTML =
            "<tr><td colspan='3'>No customers registered yet.</td></tr>";
        return;
    }

    let html = "";

    customers.forEach(function(customer) {

        html +=
            "<tr>" +
                "<td>" + escapeAdminText(customer.name || "") + "</td>" +
                "<td>" + escapeAdminText(customer.email || "") + "</td>" +
                "<td>" + escapeAdminText(customer.phone || "Not provided") + "</td>" +
            "</tr>";

    });

    container.innerHTML = html;
}


/* ---------- INITIALIZATION ---------- */

document.addEventListener("DOMContentLoaded", async function() {

    const page = window.location.pathname.split("/").pop();

    const adminPages = [
        "dashboard.html",
        "products.html",
        "add-product.html",
        "orders.html",
        "customers.html",
        "payments.html",
        "reviews.html",
        "coupons.html",
        "settings.html"
    ];

    if (adminPages.includes(page)) {
        protectAdminPage();
    }

    await loadAdminProducts();

    displayDashboardStats();
    displayAdminProducts();
    displayAdminOrders();
    displayAdminCustomers();

});
