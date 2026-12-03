
/* =====================================
   STYLE X STORE - CUSTOMER PROFILE
===================================== */

// GET CUSTOMER PROFILE
function getCustomerProfile() {

    const user = getCurrentUser();

    if (!user) {
        return null;
    }

    const users = getStoreData(STORAGE_KEYS.users, []);

    return users.find(
        item => item.id === user.id
    ) || null;
}


// DISPLAY CUSTOMER PROFILE
function displayCustomerProfile() {

    const user = getCustomerProfile();

    if (!user) {
        alert("Please login to view your profile.");
        window.location.href = "login.html";
        return false;
    }

    const nameElement = document.getElementById("profileName");
    const emailElement = document.getElementById("profileEmail");
    const phoneElement = document.getElementById("profilePhone");
    const addressElement = document.getElementById("profileAddress");

    if (nameElement) {
        nameElement.textContent = user.name || "";
    }

    if (emailElement) {
        emailElement.textContent = user.email || "";
    }

    if (phoneElement) {
        phoneElement.textContent = user.phone || "Not added";
    }

    if (addressElement) {
        addressElement.textContent = user.address || "Not added";
    }
}


// UPDATE CUSTOMER PROFILE
function updateCustomerProfile(updatedData) {

    const currentUser = getCurrentUser();

    if (!currentUser) {
        alert("Please login first.");
        return false;
    }

    const users = getStoreData(STORAGE_KEYS.users, []);

    const index = users.findIndex(
        user => user.id === currentUser.id
    );

    if (index === -1) {
        alert("Customer account not found.");
        return false;
    }

    const allowedFields = ["name", "phone", "address"];

    allowedFields.forEach(field => {
        if (updatedData[field] !== undefined) {
            users[index][field] = String(updatedData[field]).trim();
        }
    });

    if (!saveStoreData(STORAGE_KEYS.users, users)) {
        alert("Profile could not be updated.");
        return false;
    }

    // Update logged-in customer data
    const loginData = getLoggedInUser();

    loginData.name = users[index].name;

    saveStoreData(STORAGE_KEYS.loggedIn, loginData);

    alert("Profile updated successfully!");

    displayCustomerProfile();

    return true;
}


// GET CUSTOMER ORDER HISTORY
function getMyOrders() {

    const user = getCurrentUser();

    if (!user) {
        return [];
    }

    const orders = getStoreData(STORAGE_KEYS.orders, []);

    return orders.filter(order =>
        order.customer &&
        (
            order.customer.email &&
            order.customer.email.toLowerCase() ===
            user.email.toLowerCase()
        )
    );
}


// DISPLAY MY ORDERS
function displayMyOrders(containerId) {

    const container = document.getElementById(containerId);

    if (!container) return;

    if (!isUserLoggedIn()) {
        container.innerHTML = `
            <p>Please login to see your orders.</p>
            <a href="login.html">Login</a>
        `;
        return;
    }

    const orders = getMyOrders();

    if (!orders.length) {
        container.innerHTML = `
            <div class="empty-message">
                You have not placed any orders yet.
                <br><br>
                <a href="index.html" class="gold-btn">
                    START SHOPPING
                </a>
            </div>
        `;
        return;
    }

    container.innerHTML = orders.map(order => {

        return `
            <div class="common-card">

                <h3>Order #${escapeProductText(order.id)}</h3>

                <p>Date:
                    ${new Date(order.createdAt).toLocaleDateString()}
                </p>

                <p>Total:
                    ${formatPrice(order.total)}
                </p>

                <p>Payment:
                    ${escapeProductText(order.paymentStatus)}
                </p>

                <p>Order Status:
                    ${escapeProductText(order.orderStatus)}
                </p>

                <a
                    href="order-details.html?id=${encodeURIComponent(order.id)}"
                    class="gold-btn"
                >
                    VIEW ORDER
                </a>

            </div>
        `;

    }).join("");
}


// DISPLAY ORDER DETAILS
function displayOrderDetails(containerId, orderId) {

    const container = document.getElementById(containerId);

    if (!container) return;

    const order = getOrderById(orderId);

    const user = getCurrentUser();

    if (!order || !user ||
        !order.customer ||
        order.customer.email.toLowerCase() !== user.email.toLowerCase()) {

        container.innerHTML = `
            <p>Order not found or access denied.</p>
        `;

        return;
    }

    const itemsHTML = order.items.map(item => `
        <div class="common-card">

            <h4>${escapeProductText(item.name)}</h4>

            <p>Quantity: ${Number(item.quantity)}</p>

            <p>Price: ${formatPrice(item.price)}</p>

            <p>Size: ${escapeProductText(item.size || "N/A")}</p>

            <p>Color: ${escapeProductText(item.color || "N/A")}</p>

        </div>
    `).join("");

    container.innerHTML = `
        <div class="common-card">

            <h2>Order Details</h2>

            <p>Order ID: ${escapeProductText(order.id)}</p>

            <p>Customer: ${escapeProductText(order.customer.name)}</p>

            <p>Phone: ${escapeProductText(order.customer.phone)}</p>

            <p>Address: ${escapeProductText(order.customer.address)}</p>

            <p>Payment Method: ${escapeProductText(order.paymentMethod)}</p>

            <p>Payment Status: ${escapeProductText(order.paymentStatus)}</p>

            <p>Order Status: ${escapeProductText(order.orderStatus)}</p>

            <h3>Products</h3>

            ${itemsHTML}

            <hr>

            <h3>Total: ${formatPrice(order.total)}</h3>

        </div>
    `;
}


// PROFILE PAGE INITIALIZATION
document.addEventListener("DOMContentLoaded", function () {

    if (document.getElementById("profileName")) {
        displayCustomerProfile();
    }

    if (document.getElementById("myOrdersList")) {
        displayMyOrders("myOrdersList");
    }

});


// PROFILE SYSTEM READY
console.log("STYLE X STORE profile system loaded.");
