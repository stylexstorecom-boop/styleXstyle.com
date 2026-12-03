
/* =====================================
   STYLE X STORE - CHECKOUT SYSTEM
   SUPABASE + PROFILE ORDER HISTORY
===================================== */


// GET SUPABASE CLIENT
function getCheckoutSupabaseClient() {

    if (
        typeof supabaseClient !== "undefined" &&
        supabaseClient
    ) {
        return supabaseClient;
    }

    return window.supabaseClient || null;
}


// GET CHECKOUT CART
function getCheckoutCart() {

    const cart = getStoreData(STORAGE_KEYS.cart, []);

    return Array.isArray(cart) ? cart : [];
}


// GET LOCAL ORDERS
function getLocalOrders() {

    const orders = getStoreData(STORAGE_KEYS.orders, []);

    return Array.isArray(orders) ? orders : [];
}


// SAVE LOCAL ORDERS
function saveLocalOrders(orders) {

    return saveStoreData(STORAGE_KEYS.orders, orders);
}


// CALCULATE SUBTOTAL
function getCheckoutSubtotal() {

    return getCheckoutCart().reduce((total, item) => {

        return total +
            Number(item.price || 0) *
            Number(item.quantity || 1);

    }, 0);
}


// CALCULATE DELIVERY CHARGES
function getDeliveryCharges() {

    return getCheckoutCart().length
        ? Number(STORE_CONFIG.deliveryCharges || 0)
        : 0;
}


// CALCULATE GRAND TOTAL
function getCheckoutTotal() {

    return getCheckoutSubtotal() + getDeliveryCharges();
}


// DISPLAY CHECKOUT SUMMARY
function displayCheckoutSummary(containerId) {

    const container = document.getElementById(containerId);

    if (!container) return;

    const cart = getCheckoutCart();

    if (!cart.length) {

        container.innerHTML = `
            <p>Your cart is empty.</p>
            <a href="index.html">Continue Shopping</a>
        `;

        return;
    }

    container.innerHTML = `
        <h3>Order Summary</h3>

        <p>Subtotal:
            ${formatPrice(getCheckoutSubtotal())}
        </p>

        <p>Delivery:
            ${formatPrice(getDeliveryCharges())}
        </p>

        <hr>

        <h3>Total:
            ${formatPrice(getCheckoutTotal())}
        </h3>
    `;
}


// NORMALIZE ORDER FOR WEBSITE
function normalizeCheckoutOrder(order) {

    if (!order) return null;

    // Supabase database order format
    if (order.customer_name !== undefined) {

        return {
            id: String(order.id),
            orderId: String(order.id),

            customer: {
                name: order.customer_name || "",
                email: order.customer_email || "",
                phone: order.customer_phone || "",
                address: order.delivery_address || "",
                city: order.city || ""
            },

            customerEmail: order.customer_email || "",
            email: order.customer_email || "",

            items: Array.isArray(order.items)
                ? order.items
                : [],

            subtotal: Number(order.subtotal || 0),
            deliveryCharges: Number(order.delivery_charges || 0),
            total: Number(order.total || 0),

            paymentMethod: order.payment_method || "COD",
            paymentStatus: order.payment_status || "Pending",
            orderStatus: order.order_status || "Pending",

            transactionId: order.transaction_id || "",

            createdAt: order.created_at || "",
            orderDate: order.created_at || "",
            date: order.created_at || ""
        };
    }

    // Existing local order format
    return {
        ...order,

        id: String(order.id || order.orderId || ""),

        orderId: String(order.orderId || order.id || ""),

        customerEmail: String(
            order.customerEmail ||
            order.email ||
            (order.customer && order.customer.email) ||
            ""
        ).toLowerCase(),

        items: Array.isArray(order.items) ? order.items : []
    };
}


// CONVERT ORDER TO SUPABASE FORMAT
function convertOrderForSupabase(order) {

    const customer = order.customer || {};

    return {

        id: String(order.id),

        customer_name: customer.name || "",

        customer_email:
            order.customerEmail ||
            customer.email ||
            "",

        customer_phone: customer.phone || "",

        delivery_address: customer.address || "",

        city: customer.city || "",

        items: order.items || [],

        subtotal: Number(order.subtotal || 0),

        delivery_charges: Number(order.deliveryCharges || 0),

        total: Number(order.total || 0),

        payment_method: order.paymentMethod || "COD",

        payment_status: order.paymentStatus || "Pending",

        order_status: order.orderStatus || "Pending",

        created_at: order.createdAt || new Date().toISOString()
    };
}


// PLACE CUSTOMER ORDER
async function placeOrder(customerData) {

    customerData = customerData || {};

    const cart = getCheckoutCart();

    if (!cart.length) {
        alert("Your cart is empty.");
        return false;
    }


    // REQUIRED FIELDS
    const requiredFields = [
        "name",
        "phone",
        "address",
        "city",
        "paymentMethod"
    ];

    for (const field of requiredFields) {

        if (
            !customerData[field] ||
            !String(customerData[field]).trim()
        ) {

            alert("Please fill all required fields.");
            return false;
        }
    }


    // GET LOGGED-IN CUSTOMER
    const loggedInUser = getStoreData(
        STORAGE_KEYS.loggedIn,
        null
    );

    const customerEmail = String(
        customerData.email ||
        (loggedInUser && loggedInUser.email) ||
        ""
    ).trim().toLowerCase();


    if (!customerEmail) {

        alert("Please login before placing your order.");

        window.location.href = "login.html";

        return false;
    }


    // VALIDATE CART ITEMS
    for (const item of cart) {

        if (
            !item.id ||
            !Number.isFinite(Number(item.price)) ||
            Number(item.price) < 0 ||
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1
        ) {

            alert("Your cart contains an invalid product.");
            return false;
        }
    }


    const paymentMethod = String(customerData.paymentMethod);

    const orderId = generateStoreID("ORDER");

    const now = new Date().toISOString();

    const subtotal = getCheckoutSubtotal();

    const deliveryCharges = getDeliveryCharges();


    // CREATE ORDER
    const order = {

        id: String(orderId),

        orderId: String(orderId),

        customer: {

            name: String(customerData.name).trim(),

            email: customerEmail,

            phone: String(customerData.phone).trim(),

            address: String(customerData.address).trim(),

            city: String(customerData.city).trim(),

            notes: String(customerData.notes || "").trim()
        },

        customerEmail: customerEmail,

        email: customerEmail,

        items: cart.map(item => ({

            id: String(item.id),

            name: String(item.name || "Product"),

            price: Number(item.price || 0),

            quantity: Number(item.quantity || 1),

            size: String(item.size || ""),

            color: String(item.color || ""),

            image: String(item.image || "")

        })),

        subtotal: subtotal,

        deliveryCharges: deliveryCharges,

        total: subtotal + deliveryCharges,

        paymentMethod: paymentMethod,

        paymentStatus:
            paymentMethod === "COD"
                ? "Pending"
                : "Awaiting Verification",

        orderStatus:
            paymentMethod === "COD"
                ? "Confirmed"
                : "Pending Payment",

        transactionId: "",

        createdAt: now,

        orderDate: now,

        date: now
    };


    // SAVE TO SUPABASE FIRST
    const client = getCheckoutSupabaseClient();

    if (client) {

        const databaseOrder = convertOrderForSupabase(order);

        const { data, error } = await client
            .from("orders")
            .insert([databaseOrder]);

        if (error) {

            console.error("Supabase order save error:", error.message);

            alert(
                "Order could not be saved online.\n\n" +
                error.message +
                "\n\nYour cart has not been cleared. Please try again."
            );

            return false;
        }

        // Use the saved database record
        if (data) {
            Object.assign(order, normalizeCheckoutOrder(data));

            // Preserve notes in local order record
            order.customer.notes = String(customerData.notes || "").trim();
        }

    } else {

        // Local fallback when Supabase is unavailable
        console.warn("Supabase unavailable. Saving order locally only.");

    }


    // SAVE ORDER LOCALLY FOR PROFILE HISTORY
    const orders = getLocalOrders();

    orders.unshift(order);

    const localSaved = saveLocalOrders(orders);

    if (!localSaved) {

        console.error("Order saved remotely but local history could not be updated.");

        alert(
            "Order was saved online, but local order history could not be updated. " +
            "Please check your account order history."
        );
    }


    // CLEAR CART ONLY AFTER ORDER SAVE
    const cartSaved = saveStoreData(STORAGE_KEYS.cart, []);

    if (cartSaved) {

        if (typeof updateCartCount === "function") {
            updateCartCount();
        }

    } else {

        console.warn("Order saved, but cart could not be cleared.");
    }


    alert(
        "Your order has been placed!\nOrder ID: " + order.id
    );


    // OPEN ORDER DETAILS
    window.location.href =
        "order-details.html?id=" +
        encodeURIComponent(order.id);

    return order;
}


// SUBMIT JAZZCASH TRANSACTION ID
async function submitTransactionId(orderId, transactionId) {

    transactionId = String(transactionId || "").trim();

    if (!transactionId) {
        alert("Please enter your transaction ID.");
        return false;
    }

    const orders = getLocalOrders();

    const order = orders.find(item =>
        String(item.id || item.orderId) === String(orderId)
    );

    if (!order) {
        alert("Order not found in local order history.");
        return false;
    }

    if (order.paymentMethod !== "JazzCash") {
        alert("This order does not use JazzCash.");
        return false;
    }

    if (order.paymentStatus === "Paid") {
        alert("Payment is already verified.");
        return false;
    }


    const client = getCheckoutSupabaseClient();

    if (client) {

        const { error } = await client
            .from("orders")
            .update({
                transaction_id: transactionId,
                payment_status: "Under Review",
                order_status: "Payment Verification Pending"
            })
            .eq("id", String(orderId));

        if (error) {

            console.error("Transaction update error:", error.message);

            alert(
                "Transaction could not be submitted online: " +
                error.message
            );

            return false;
        }
    }


    // UPDATE LOCAL ORDER
    order.transactionId = transactionId;

    order.paymentStatus = "Under Review";

    order.orderStatus = "Payment Verification Pending";


    if (!saveLocalOrders(orders)) {

        alert("Transaction could not be saved locally.");

        return false;
    }


    alert(
        "Transaction ID submitted. Admin verification is pending."
    );

    return true;
}


// GET ORDER BY ID (LOCAL)
function getOrderById(orderId) {

    const orders = getLocalOrders();

    return orders.find(order =>
        String(order.id || order.orderId) === String(orderId)
    ) || null;
}


// GET CUSTOMER ORDERS (LOCAL)
function getCustomerOrders(customerEmail) {

    const orders = getLocalOrders();

    const email = String(customerEmail || "")
        .trim()
        .toLowerCase();

    if (!email) return [];

    return orders.filter(order => {

        const orderEmail = String(
            order.customerEmail ||
            order.email ||
            (order.customer && order.customer.email) ||
            ""
        ).trim().toLowerCase();

        return orderEmail === email;
    });
}


// SYNC ORDERS FROM SUPABASE
async function syncOrdersFromSupabase() {

    const client = getCheckoutSupabaseClient();

    if (!client) {
        return getLocalOrders();
    }

    const { data, error } = await client
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Orders sync error:", error.message);

        return getLocalOrders();
    }


    const onlineOrders = (data || []).map(normalizeCheckoutOrder);

    const localOrders = getLocalOrders();

    // Keep local orders that are not present online
    const onlineIds = new Set(
        onlineOrders.map(order => String(order.id))
    );

    const localOnlyOrders = localOrders.filter(order =>
        !onlineIds.has(String(order.id || order.orderId))
    );

    const combinedOrders = [
        ...onlineOrders,
        ...localOnlyOrders
    ];

    saveLocalOrders(combinedOrders);

    return combinedOrders;
}


// GET CUSTOMER ORDERS FROM SUPABASE
async function getCustomerOrdersOnline(customerEmail) {

    const email = String(customerEmail || "")
        .trim()
        .toLowerCase();

    if (!email) return [];

    const client = getCheckoutSupabaseClient();

    if (!client) {
        return getCustomerOrders(email);
    }

    const { data, error } = await client
        .from("orders")
        .select("*")
        .eq("customer_email", email)
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Customer orders loading error:", error.message);

        return getCustomerOrders(email);
    }

    return (data || []).map(normalizeCheckoutOrder);
}


// CHECK PAYMENT VERIFICATION
function isPaymentVerified(orderId) {

    const order = getOrderById(orderId);

    return !!(
        order &&
        order.paymentStatus === "Paid"
    );
}


// CHECKOUT READY
console.log(
    "STYLE X STORE checkout system loaded with Supabase order support."
);
