
/* =====================================
   STYLE X STORE - SUPABASE PRODUCTS
   MULTIPLE PRODUCT IMAGES SUPPORTED
===================================== */


/* ---------- SUPABASE CLIENT ---------- */

function getProductsSupabaseClient() {

    if (
        typeof supabaseClient !== "undefined" &&
        supabaseClient
    ) {
        return supabaseClient;
    }

    if (window.supabaseClient) {
        return window.supabaseClient;
    }

    return null;
}


/* ---------- LOCAL PRODUCTS ---------- */

function getLocalProducts() {

    try {

        const products = JSON.parse(
            localStorage.getItem("styleProducts") || "[]"
        );

        return Array.isArray(products)
            ? products.map(normalizeProduct)
            : [];

    } catch (error) {

        console.error("Local products loading error:", error);
        return [];

    }
}


/* ---------- SAVE LOCAL PRODUCTS ---------- */

function saveLocalProducts(products) {

    try {

        localStorage.setItem(
            "styleProducts",
            JSON.stringify(products || [])
        );

        return true;

    } catch (error) {

        console.error("Local products saving error:", error);
        return false;

    }
}


/* ---------- NORMALIZE PRODUCT ---------- */

function normalizeProduct(product) {

    if (!product || typeof product !== "object") {
        return {};
    }

    let images = product.images || [];

    // Handle images saved as JSON text
    if (typeof images === "string") {

        try {
            images = JSON.parse(images);
        } catch (error) {
            images = [images];
        }

    }

    if (!Array.isArray(images)) {
        images = [];
    }

    images = images.filter(function(image) {
        return typeof image === "string" && image.trim();
    });

    const mainImage =
        product.image ||
        product.imageUrl ||
        images[0] ||
        "";

    if (mainImage && !images.includes(mainImage)) {
        images.unshift(mainImage);
    }

    return {

        ...product,

        id: String(product.id || ""),

        name: product.name || product.title || "New Product",

        description: product.description || "",

        price: Number(product.price || 0),

        category: product.category || "",

        image: mainImage,

        images: images,

        stock: Number(product.stock || 0)

    };
}


/* ---------- GET PRODUCT BY ID ---------- */

function getProductById(productId) {

    return getLocalProducts().find(function(product) {

        return String(product.id) === String(productId);

    }) || null;
}


/* ---------- ESCAPE PRODUCT TEXT ---------- */

function escapeProductText(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        function(character) {

            const entities = {

                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"

            };

            return entities[character];

        }
    );
}


/* ---------- GET PRODUCTS FROM SUPABASE ---------- */

async function getSupabaseProducts() {

    const client = getProductsSupabaseClient();

    if (!client) {

        console.warn("Supabase is not connected.");

        return getLocalProducts();
    }

    try {

        const { data, error } = await client
            .from("products")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {

            console.error(
                "Products loading error:",
                error.message
            );

            return getLocalProducts();
        }

        const products = (data || []).map(normalizeProduct);

        saveLocalProducts(products);

        return products;

    } catch (error) {

        console.error("Products request failed:", error);

        return getLocalProducts();

    }
}


/* ---------- ADD PRODUCT TO SUPABASE ---------- */

async function addProductToSupabase(product) {

    const client = getProductsSupabaseClient();

    if (!client) {

        alert("Supabase connection is not ready.");

        return false;
    }

    if (!product || typeof product !== "object") {

        alert("Invalid product information.");

        return false;
    }

    try {

        const normalized = normalizeProduct(product);

        const newProduct = {

            id: String(product.id || "SX" + Date.now()),

            name: normalized.name,

            description: normalized.description,

            price: normalized.price,

            category: normalized.category,

            image: normalized.image,

            images: normalized.images,

            stock: normalized.stock

        };

        const { data, error } = await client
            .from("products")
            .insert([newProduct])
            .select()
            .single();

        if (error) {

            console.error(
                "Product save error:",
                error.message
            );

            alert("Product save failed: " + error.message);

            return false;
        }

        const products = getLocalProducts().filter(function(item) {

            return String(item.id) !== String(data.id);

        });

        products.unshift(normalizeProduct(data));

        saveLocalProducts(products);

        alert("Product successfully saved online!");

        return true;

    } catch (error) {

        console.error("Product saving failed:", error);

        alert("Product could not be saved. Please try again.");

        return false;

    }
}


/* ---------- GET STORAGE IMAGE PATH ---------- */

function getProductImageStoragePath(imageUrl) {

    if (
        !imageUrl ||
        typeof imageUrl !== "string"
    ) {
        return null;
    }

    try {

        const url = new URL(imageUrl);

        const marker =
            "/storage/v1/object/public/product-images/";

        const position = url.pathname.indexOf(marker);

        if (position === -1) {
            return null;
        }

        return decodeURIComponent(
            url.pathname.substring(
                position + marker.length
            )
        );

    } catch (error) {

        return null;

    }
}


/* ---------- DELETE PRODUCT FROM SUPABASE ---------- */

async function deleteProductFromSupabase(productId) {

    const client = getProductsSupabaseClient();

    if (!client) {

        alert("Supabase connection is not ready.");

        return false;
    }

    try {

        // Get product images before deleting the record

        const { data: product, error: fetchError } = await client
            .from("products")
            .select("id,image,images")
            .eq("id", String(productId))
            .maybeSingle();

        if (fetchError) {

            console.error(
                "Product fetch error:",
                fetchError.message
            );

            alert("Product could not be loaded: " + fetchError.message);

            return false;
        }

        // Delete product from database

        const { error } = await client
            .from("products")
            .delete()
            .eq("id", String(productId));

        if (error) {

            console.error(
                "Product delete error:",
                error.message
            );

            alert("Delete failed: " + error.message);

            return false;
        }

        // Collect all image URLs

        let productImages = product?.images || [];

        if (typeof productImages === "string") {

            try {
                productImages = JSON.parse(productImages);
            } catch (error) {
                productImages = [productImages];
            }

        }

        if (!Array.isArray(productImages)) {
            productImages = [];
        }

        const imageUrls = [
            product?.image,
            ...productImages
        ].filter(function(url) {
            return typeof url === "string" && url.trim();
        });

        // Extract unique Storage paths

        const imagePaths = [
            ...new Set(
                imageUrls
                    .map(getProductImageStoragePath)
                    .filter(Boolean)
            )
        ];

        // Remove images from Storage

        if (imagePaths.length > 0) {

            const { error: storageError } = await client
                .storage
                .from("product-images")
                .remove(imagePaths);

            if (storageError) {

                console.warn(
                    "Product deleted, but image cleanup failed:",
                    storageError.message
                );

            }

        }

        // Update local products

        const remainingProducts = getLocalProducts().filter(
            function(item) {
                return String(item.id) !== String(productId);
            }
        );

        saveLocalProducts(remainingProducts);

        return true;

    } catch (error) {

        console.error("Product deletion failed:", error);

        alert("Product deletion failed. Please try again.");

        return false;

    }
}


/* ---------- SYNC PRODUCTS FROM SUPABASE ---------- */

async function syncProductsFromSupabase() {

    const client = getProductsSupabaseClient();

    if (!client) {

        console.warn("Supabase is not connected.");

        return getLocalProducts();
    }

    const products = await getSupabaseProducts();

    saveLocalProducts(products);

    return products;
}
