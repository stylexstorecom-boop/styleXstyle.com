
/* =====================================
   STYLE X STORE - SHOPPING CART
   FINAL IMPROVED CART SYSTEM
===================================== */


// GET CART ITEMS
function getCartItems() {
    const cart = getStoreData(STORAGE_KEYS.cart, []);
    return Array.isArray(cart) ? cart : [];
}


// SAVE CART ITEMS
function saveCartItems(cart) {

    if (!Array.isArray(cart)) return false;

    const saved = saveStoreData(STORAGE_KEYS.cart, cart);

    if (saved) {
        updateCartCount();
    }

    return saved;
}


// SAFE HTML TEXT
function safeCartText(value) {

    if (typeof escapeProductText === "function") {
        return escapeProductText(value ?? "");
    }

    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// SAFE IMAGE URL
function getSafeCartImage(image) {

    if (!image || typeof image !== "string") {
        return "https://placehold.co/300x300?text=Product";
    }

    const value = image.trim();

    try {
        const url = new URL(value, window.location.href);

        if (!["http:", "https:"].includes(url.protocol)) {
            return "https://placehold.co/300x300?text=Product";
        }

        return safeCartText(value);

    } catch (error) {
        return "https://placehold.co/300x300?text=Product";
    }
}


// CHECK PRODUCT STOCK
function isCartStockAvailable(product, quantity) {

    if (
        !product ||
        product.stock === undefined ||
        product.stock === null ||
        product.stock === ""
    ) {
        return true;
    }

    const stock = Number(product.stock);

    if (!Number.isFinite(stock)) return true;

    return quantity <= stock;
}


// ADD PRODUCT TO CART
function addToCart(productId, quantity = 1, size = "", color = "") {

    const product = getProductById(productId);

    if (!product) {
        alert("Product not found.");
        return false;
    }

    quantity = Number(quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
        alert("Please enter a valid quantity.");
        return false;
    }

    size = String(size || "");
    color = String(color || "");

    if (!isCartStockAvailable(product, quantity)) {
        alert("Sorry! Not enough stock available.");
        return false;
    }

    const cart = getCartItems();

    const existingItem = cart.find(item =>
        String(item.id) === String(productId) &&
        String(item.size || "") === size &&
        String(item.color || "") === color
    );

    if (existingItem) {

        const newQuantity =
            Number(existingItem.quantity || 1) + quantity;

        if (!isCartStockAvailable(product, newQuantity)) {
            alert("Not enough stock available.");
            return false;
        }

        existingItem.quantity = newQuantity;

    } else {

        const images = Array.isArray(product.images)
            ? product.images
            : [];

        const selectedImage =
            product.image ||
            images[0] ||
            "";

        cart.push({
            id: String(product.id),
            name: product.name || product.title || "Product",
            price: Number(product.price || 0),
            image: selectedImage,
            images: images,
            quantity: quantity,
            size: size,
            color: color
        });
    }

    if (!saveCartItems(cart)) {
        alert("Unable to save cart.");
        return false;
    }

    alert("Product added to cart!");
    return true;
}


// REMOVE PRODUCT FROM CART
function removeFromCart(productId, size = "", color = "") {

    const cart = getCartItems();

    const updatedCart = cart.filter(item =>
        !(
            String(item.id) === String(productId) &&
            String(item.size || "") === String(size || "") &&
            String(item.color || "") === String(color || "")
        )
    );

    if (updatedCart.length === cart.length) {
        return false;
    }

    return saveCartItems(updatedCart);
}


// UPDATE PRODUCT QUANTITY
function updateCartQuantity(
    productId,
    quantity,
    size = "",
    color = ""
) {

    const cart = getCartItems();

    const item = cart.find(item =>
        String(item.id) === String(productId) &&
        String(item.size || "") === String(size || "") &&
        String(item.color || "") === String(color || "")
    );

    if (!item) return false;

    quantity = Number(quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
        return removeFromCart(productId, size, color);
    }

    const product = getProductById(productId);

    if (product && !isCartStockAvailable(product, quantity)) {
        alert("Not enough stock available.");
        return false;
    }

    item.quantity = quantity;

    return saveCartItems(cart);
}


// INCREASE QUANTITY
function increaseCartQuantity(productId, size = "", color = "") {

    const item = getCartItems().find(item =>
        String(item.id) === String(productId) &&
        String(item.size || "") === String(size || "") &&
        String(item.color || "") === String(color || "")
    );

    if (!item) return false;

    return updateCartQuantity(
        productId,
        Number(item.quantity || 1) + 1,
        size,
        color
    );
}


// DECREASE QUANTITY
function decreaseCartQuantity(productId, size = "", color = "") {

    const item = getCartItems().find(item =>
        String(item.id) === String(productId) &&
        String(item.size || "") === String(size || "") &&
        String(item.color || "") === String(color || "")
    );

    if (!item) return false;

    return updateCartQuantity(
        productId,
        Number(item.quantity || 1) - 1,
        size,
        color
    );
}


// CART TOTAL
function getCartTotal() {

    return getCartItems().reduce((total, item) => {

        return total +
            Number(item.price || 0) *
            Number(item.quantity || 1);

    }, 0);
}


// TOTAL CART QUANTITY
function getCartCount() {

    return getCartItems().reduce((total, item) => {

        return total + Number(item.quantity || 1);

    }, 0);
}


// UPDATE HEADER CART COUNT
function updateCartCount() {

    const count = getCartCount();

    document.querySelectorAll("#cartCount, .cart-count")
        .forEach(element => {
            element.textContent = count;
        });

    return count;
}


// CLEAR CART
function clearCart() {

    if (!confirm("Are you sure you want to clear your cart?")) {
        return false;
    }

    return saveCartItems([]);
}


// DISPLAY CART
function displayCart(containerId) {

    const container = document.getElementById(containerId);

    if (!container) return;

    const cart = getCartItems();

    if (!cart.length) {

        container.innerHTML = `
            <div class="empty-message">
                <h3>Your shopping cart is empty.</h3>
                <br>
                <a href="index.html" class="gold-btn">
                    Continue Shopping
                </a>
            </div>
        `;

        return;
    }

    container.innerHTML = cart.map(item => {

        const image = getSafeCartImage(
            item.image ||
            (Array.isArray(item.images) ? item.images[0] : "")
        );

        const name = safeCartText(item.name || "Product");
        const size = safeCartText(item.size || "N/A");
        const color = safeCartText(item.color || "N/A");

        // Encode values so special characters work in buttons
        const id = encodeURIComponent(String(item.id));
        const encodedSize = encodeURIComponent(String(item.size || ""));
        const encodedColor = encodeURIComponent(String(item.color || ""));

        const quantity = Math.max(1, Number(item.quantity || 1));
        const price = Number(item.price || 0);
        const itemTotal = price * quantity;

        return `
            <div class="cart-item">

                <img
                    src="${image}"
                    alt="${name}"
                    width="100"
                    loading="lazy"
                >

                <div class="cart-item-info">

                    <h3>${name}</h3>

                    <p>Price: ${formatPrice(price)}</p>
                    <p>Size: ${size}</p>
                    <p>Color: ${color}</p>
                    <p>Quantity: ${quantity}</p>

                    <p>
                        Subtotal: ${formatPrice(itemTotal)}
                    </p>

                    <div class="cart-quantity-controls">

                        <button
                            type="button"
                            data-cart-action="decrease"
                            data-cart-id="${id}"
                            data-cart-size="${encodedSize}"
                            data-cart-color="${encodedColor}"
                        >-</button>

                        <span>${quantity}</span>

                        <button
                            type="button"
                            data-cart-action="increase"
                            data-cart-id="${id}"
                            data-cart-size="${encodedSize}"
                            data-cart-color="${encodedColor}"
                        >+</button>

                    </div>

                    <button
                        type="button"
                        class="remove-cart-btn"
                        data-cart-action="remove"
                        data-cart-id="${id}"
                        data-cart-size="${encodedSize}"
                        data-cart-color="${encodedColor}"
                    >
                        Remove
                    </button>

                </div>

            </div>
        `;

    }).join("");


    // CART BUTTON EVENTS
    container.onclick = function(event) {

        const button = event.target.closest("[data-cart-action]");

        if (!button || !container.contains(button)) return;

        let productId;
        let size;
        let color;

        try {
            productId = decodeURIComponent(button.dataset.cartId || "");
            size = decodeURIComponent(button.dataset.cartSize || "");
            color = decodeURIComponent(button.dataset.cartColor || "");
        } catch (error) {
            console.error("Invalid cart button data:", error);
            return;
        }

        const action = button.dataset.cartAction;

        if (action === "increase") {
            increaseCartQuantity(productId, size, color);
        }

        if (action === "decrease") {
            decreaseCartQuantity(productId, size, color);
        }

        if (action === "remove") {
            removeFromCart(productId, size, color);
        }

        displayCart(containerId);
    };


    // CART TOTAL
    container.innerHTML += `
        <div class="cart-total">

            <h3>
                Cart Total: ${formatPrice(getCartTotal())}
            </h3>

            <a href="checkout.html" class="gold-btn">
                PROCEED TO CHECKOUT
            </a>

        </div>
    `;
}


// AUTO UPDATE CART COUNT
document.addEventListener("DOMContentLoaded", function() {
    updateCartCount();
});


// CART SYSTEM READY
console.log("STYLE X STORE cart system loaded.");
