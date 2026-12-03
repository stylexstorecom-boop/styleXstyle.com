
/* ============================================
   STYLE X STORE
   CENTRAL WEBSITE CONFIGURATION
============================================ */


/* 1. WEBSITE INFORMATION */

const STORE_CONFIG = {
    name: "STYLE X STORE",
    currency: "PKR",
    currencySymbol: "Rs.",
    country: "Pakistan",

    taxRate: 0,
    deliveryCharges: 200,

    maxProductImageSize: 5 * 1024 * 1024,
    maxProductImages: 10,

    adminEmail: "admin@stylexstore.com",

    supabaseUrl: "https://waqrsohtybxubixpwfpq.supabase.co",

    // Apni COMPLETE Supabase Publishable Key yahan paste karo
    supabaseKey: "sb_publishable_rIBzjCE84ch3zWOUL1BITg_Z9j2eJyj"
};


/* 2. SUPABASE CONNECTION */

let supabaseClient = null;

function initializeSupabase() {

    if (!window.supabase || !window.supabase.createClient) {
        console.error("Supabase CDN is not loaded.");
        supabaseClient = null;
        window.supabaseClient = null;
        return false;
    }

    const key = STORE_CONFIG.supabaseKey;

    if (
        !STORE_CONFIG.supabaseUrl ||
        !key ||
        !key.startsWith("sb_publishable_") ||
        key.length <= "sb_publishable_".length
    ) {
        console.error("Complete Supabase Publishable Key is missing.");
        supabaseClient = null;
        window.supabaseClient = null;
        return false;
    }

    try {

        supabaseClient = window.supabase.createClient(
            STORE_CONFIG.supabaseUrl,
            key
        );

        window.supabaseClient = supabaseClient;

        console.log("Supabase client initialized successfully.");

        return true;

    } catch (error) {

        console.error("Supabase initialization error:", error);

        supabaseClient = null;
        window.supabaseClient = null;

        return false;
    }
}


/* 3. LOCAL STORAGE KEYS */

const STORAGE_KEYS = {
    products: "styleProducts",
    orders: "styleOrders",
    users: "styleUsers",
    cart: "styleCart",
    wishlist: "styleWishlist",
    loggedIn: "styleLoggedIn",
    reviews: "styleReviews",
    coupons: "styleCoupons",
    settings: "styleSettings",
    adminLoggedIn: "styleAdminLoggedIn"
};


/* 4. GET LOCAL STORAGE DATA */

function getStoreData(key, defaultValue = []) {

    try {
        const data = localStorage.getItem(key);

        if (data === null) {
            return defaultValue;
        }

        return JSON.parse(data);

    } catch (error) {
        console.error("Storage read error:", error);
        return defaultValue;
    }
}


/* 5. SAVE LOCAL STORAGE DATA */

function saveStoreData(key, data) {

    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;

    } catch (error) {
        console.error("Storage save error:", error);
        return false;
    }
}


/* 6. REMOVE LOCAL STORAGE DATA */

function removeStoreData(key) {

    try {
        localStorage.removeItem(key);
        return true;

    } catch (error) {
        console.error("Storage remove error:", error);
        return false;
    }
}


/* 7. DEFAULT STORE SETTINGS */

const DEFAULT_STORE_SETTINGS = {
    storeName: "STYLE X STORE",
    currency: "PKR",
    deliveryCharges: 200,
    freeDelivery: 3000,

    paymentMethods: {
        COD: true,
        JazzCash: false,
        Easypaisa: false,
        BankTransfer: false,
        Card: false,
        SadaPay: false,
        NayaPay: false
    },

    paymentDetails: {},

    defaultPayment: "COD",
    storeStatus: "open"
};


/* 8. GET STORE SETTINGS */

function getStoreSettings() {

    const savedSettings = getStoreData(
        STORAGE_KEYS.settings,
        {}
    );

    return {
        ...DEFAULT_STORE_SETTINGS,
        ...savedSettings,

        paymentMethods: {
            ...DEFAULT_STORE_SETTINGS.paymentMethods,
            ...(savedSettings.paymentMethods || {})
        },

        paymentDetails: {
            ...DEFAULT_STORE_SETTINGS.paymentDetails,
            ...(savedSettings.paymentDetails || {})
        }
    };
}


/* 9. SAVE STORE SETTINGS */

function saveStoreSettings(settings) {

    if (!settings || typeof settings !== "object") {
        return false;
    }

    const currentSettings = getStoreSettings();

    const updatedSettings = {
        ...currentSettings,
        ...settings,

        paymentMethods: {
            ...currentSettings.paymentMethods,
            ...(settings.paymentMethods || {})
        },

        paymentDetails: {
            ...currentSettings.paymentDetails,
            ...(settings.paymentDetails || {})
        }
    };

    return saveStoreData(
        STORAGE_KEYS.settings,
        updatedSettings
    );
}


/* 10. GET CONFIGURED DELIVERY CHARGES */

function getConfiguredDeliveryCharges() {

    const settings = getStoreSettings();

    const charges = Number(settings.deliveryCharges);

    return Number.isFinite(charges) && charges >= 0
        ? charges
        : STORE_CONFIG.deliveryCharges;
}


/* 11. GET FREE DELIVERY LIMIT */

function getFreeDeliveryLimit() {

    const settings = getStoreSettings();

    const limit = Number(settings.freeDelivery);

    return Number.isFinite(limit) && limit >= 0
        ? limit
        : 0;
}


/* 12. GET ENABLED PAYMENT METHODS */

function getEnabledPaymentMethods() {

    const settings = getStoreSettings();
    const methods = settings.paymentMethods || {};

    return Object.keys(methods).filter(function(method) {
        return methods[method] === true;
    });
}


/* 13. GET DEFAULT PAYMENT METHOD */

function getDefaultPaymentMethod() {

    const settings = getStoreSettings();
    const enabledMethods = getEnabledPaymentMethods();

    if (enabledMethods.includes(settings.defaultPayment)) {
        return settings.defaultPayment;
    }

    return enabledMethods[0] || "COD";
}


/* 14. GENERATE UNIQUE ID */

function generateStoreID(prefix = "SX") {

    return prefix + "-" +
        Date.now().toString(36) + "-" +
        Math.random().toString(36).substring(2, 8);
}


/* 15. FORMAT PRICE */

function formatPrice(amount) {

    const price = Number(amount) || 0;

    return STORE_CONFIG.currencySymbol + " " +
        price.toLocaleString("en-PK", {
            maximumFractionDigits: 2
        });
}


/* 16. ADMIN LOGIN CHECK */

function isAdminLoggedIn() {

    try {
        return sessionStorage.getItem(
            STORAGE_KEYS.adminLoggedIn
        ) === "true";

    } catch (error) {
        console.error("Admin session error:", error);
        return false;
    }
}


/* 17. CUSTOMER LOGIN CHECK */

function getLoggedInUser() {
    return getStoreData(STORAGE_KEYS.loggedIn, null);
}


/* 18. SUPABASE STATUS */

function isSupabaseConnected() {
    return supabaseClient !== null;
}


/* 19. TEST SUPABASE DATABASE CONNECTION */

async function testSupabaseConnection() {

    if (!supabaseClient) {
        console.error("Supabase client is not initialized.");
        return false;
    }

    try {

        const { error } = await supabaseClient
            .from("products")
            .select("id")
            .limit(1);

        if (error) {
            console.error(
                "Supabase database test failed:",
                error.message
            );
            return false;
        }

        console.log("Supabase database connection successful!");
        return true;

    } catch (error) {

        console.error("Supabase connection test error:", error);
        return false;
    }
}


/* 20. INITIALIZE SUPABASE */

initializeSupabase();


/* 21. CONFIGURATION STATUS */

console.log("STYLE X STORE configuration loaded.");

if (isSupabaseConnected()) {
    console.log("Supabase client is ready.");
} else {
    console.warn(
        "Supabase is not ready. Check CDN and Publishable Key."
    );
}
