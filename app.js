
/* =========================================
   PREMIUM STORE - FRONTEND APPLICATION
========================================= */

/* CONFIGURATION */

const API_URL = "https://script.google.com/macros/s/AKfycbx9y4uL-91R1-BdI7lgY_Kr7uMVxL6O_kQNmFpe_FX3vpGtYGTCOF2lmuyqAl7jmf-Kag/exec";
const MERCHANT_WHATSAPP = "918920199743";

let products = [];
let cart = [];
let currentWhatsAppURL = "";


/* HELPER FUNCTIONS */

const $ = id => document.getElementById(id);

function money(value) {
  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function salePrice(product) {
  return Math.round(
    product.price * (100 - product.discount)
  ) / 100;
}


/* LOAD PRODUCTS USING JSONP */

function loadProducts() {

  const callbackName =
    "storeProducts_" + Date.now();

  const script = document.createElement("script");

  const timeout = setTimeout(() => {
    delete window[callbackName];
    script.remove();

    $("productsGrid").textContent =
      "Unable to load products. Please refresh.";
  }, 15000);

  window[callbackName] = function(result) {

    clearTimeout(timeout);
    delete window[callbackName];
    script.remove();

    if (!result.success) {
      $("productsGrid").textContent =
        "Product loading failed.";
      return;
    }

    products = result.products;
    populateCategories();
    renderProducts();
  };

  script.onerror = function() {
    clearTimeout(timeout);
    delete window[callbackName];
    script.remove();

    $("productsGrid").textContent =
      "Connection error. Please refresh.";
  };

  script.src =
    `${API_URL}?action=products&callback=${callbackName}`;

  document.body.appendChild(script);
}


/* CATEGORY FILTER */

function populateCategories() {

  const categories = [
    ...new Set(products.map(p => p.category))
  ];

  $("categoryFilter").innerHTML =
    '<option value="all">All Categories</option>' +
    categories.map(category =>
      `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
    ).join("");
}


/* RENDER PRODUCTS */

function renderProducts() {

  const search =
    $("searchInput").value.toLowerCase();

  const category =
    $("categoryFilter").value;

  const sort =
    $("sortFilter").value;

  let filtered = products.filter(product =>

    product.name.toLowerCase().includes(search) &&
    (category === "all" || product.category === category)

  );

  if (sort === "low") {
    filtered.sort((a, b) =>
      salePrice(a) - salePrice(b)
    );
  }

  if (sort === "high") {
    filtered.sort((a, b) =>
      salePrice(b) - salePrice(a)
    );
  }

  $("productCount").textContent =
    `${filtered.length} Products`;

  $("productsGrid").innerHTML =
    filtered.map(product => `

      <article class="product-card">

        <div class="product-image">

          ${product.discount > 0
            ? `<span class="discount-badge">${product.discount}% OFF</span>`
            : ""
          }

          <img
             src="${escapeHTML(product.image)}"
             alt="${escapeHTML(product.name)}"
             loading="lazy"
             class="zoom-product-image"
             data-zoom-image="${escapeHTML(product.image)}"
             data-zoom-name="${escapeHTML(product.name)}"
           >

        </div>

        <div class="product-info">

          <small>${escapeHTML(product.category)}</small>

          <h3>${escapeHTML(product.name)}</h3>

          <p class="price">
            ₹${money(salePrice(product))}

            ${product.discount > 0
              ? `<span class="old-price">₹${money(product.price)}</span>`
              : ""
            }
          </p>

          <button
            class="add-button"
            data-product-id="${escapeHTML(product.id)}"
          >
            Add to Bag
          </button>

        </div>

      </article>

    `).join("") || "<p>No products found.</p>";
}


/* PRODUCT BUTTON EVENT */

$("productsGrid").addEventListener("click", event => {

  const button = event.target.closest("[data-product-id]");

  if (!button) return;

  addToCart(button.dataset.productId);

});


/* CART FUNCTIONS */

function addToCart(id) {

  const product =
    products.find(p => p.id === id);

  if (!product) return;

  const existing =
    cart.find(item => item.id === id);

  if (existing) {

    if (existing.qty >= product.stock) {
      alert("Available stock limit reached.");
      return;
    }

    existing.qty++;

  } else {

    cart.push({
      id,
      qty: 1
    });

  }

  renderCart();

  $("cartPanel").classList.add("open");
}


function changeQty(id, amount) {

  const item = cart.find(p => p.id === id);
  const product = products.find(p => p.id === id);

  if (!item || !product) return;

  const nextQty = item.qty + amount;

  if (nextQty <= 0) {

    cart = cart.filter(p => p.id !== id);

  } else if (nextQty > product.stock) {

    alert("Available stock limit reached.");

  } else {

    item.qty = nextQty;

  }

  renderCart();
}


function cartTotal() {

  return cart.reduce((total, item) => {

    const product =
      products.find(p => p.id === item.id);

    return total +
      (product ? salePrice(product) * item.qty : 0);

  }, 0);

}


function renderCart() {

  $("cartCount").textContent =
    cart.reduce((sum, item) => sum + item.qty, 0);

  $("cartTotal").textContent =
    money(cartTotal());

  $("cartItems").innerHTML = cart.map(item => {

    const product =
      products.find(p => p.id === item.id);

    if (!product) return "";

    return `

      <div class="cart-row">

        <div>
          <strong>${escapeHTML(product.name)}</strong>
          <p>₹${money(salePrice(product))} × ${item.qty}</p>
        </div>

        <div>
          <button data-cart-id="${escapeHTML(item.id)}"
                  data-change="-1">−</button>

          ${item.qty}

          <button data-cart-id="${escapeHTML(item.id)}"
                  data-change="1">+</button>
        </div>

      </div>

    `;

  }).join("");

}


$("cartItems").addEventListener("click", event => {

  const button = event.target.closest("[data-cart-id]");

  if (!button) return;

  changeQty(
    button.dataset.cartId,
    Number(button.dataset.change)
  );

});


/* OPEN / CLOSE CART */

$("cartButton").onclick = () => {
  $("cartPanel").classList.add("open");
};

$("closeCart").onclick = () => {
  $("cartPanel").classList.remove("open");
};


/* FILTER EVENTS */

$("searchInput").addEventListener("input", renderProducts);

$("categoryFilter").addEventListener("change", renderProducts);

$("sortFilter").addEventListener("change", renderProducts);


/* CHECKOUT */

$("checkoutButton").onclick = () => {

  if (!cart.length) {
    alert("Your cart is empty.");
    return;
  }

  $("checkoutModal").classList.add("show");

};


$("closeCheckout").onclick = () => {
  $("checkoutModal").classList.remove("show");
};


/* PREPARE ORDER */

$("checkoutForm").addEventListener("submit", event => {

  event.preventDefault();

  if (!cart.length) {
    alert("Your cart is empty.");
    return;
  }

  const formData = new FormData(event.target);

  const customer = {

    name: String(formData.get("name")).trim(),
    mobile: String(formData.get("mobile")).trim(),
    email: String(formData.get("email")).trim(),
    address: String(formData.get("address")).trim()

  };

  if (!/^[+0-9()\-\s]{10,18}$/.test(customer.mobile)) {
    $("checkoutError").textContent =
      "Please enter a valid mobile number.";
    return;
  }

  const payload = {

    action: "order",

    customer,

    items: cart.map(item => ({
      id: item.id,
      qty: item.qty
    }))

  };

  $("placeOrder").disabled = true;
  $("placeOrder").textContent = "Submitting Order...";

  $("checkoutError").textContent = "";

  $("orderPayload").value =
    JSON.stringify(payload);

  $("orderTransport").action = API_URL;

  $("orderTransport").submit();

});




/* RECEIVE APPS SCRIPT RESPONSE */

window.addEventListener("message", event => {

  console.log("NEW ORDER LISTENER:", event.data);

  if (!event.data ||
      event.data.type !== "STORE_ORDER_RESULT") return;

  const result = event.data.data;

  if (!result || typeof result.success !== "boolean") {
    console.error("Invalid order response:", result);
    return;
  }

  $("placeOrder").disabled = false;
  $("placeOrder").textContent = "Place Order";

  if (!result.success) {
    $("checkoutError").textContent =
      result.error || "Order submission failed.";
    return;
  }

  showOrderSuccess(result);

});




/* SUCCESS + WHATSAPP */

function showOrderSuccess(order) {

  const message = [

    "Hello! I want to place an order.",

    "",

    `Order ID: ${order.orderId}`,

    `Customer: ${order.customer.name}`,

    `Mobile: ${order.customer.mobile}`,

    `Email: ${order.customer.email}`,

    `Address: ${order.customer.address}`,

    "",

    "Products:",

    ...order.items.map(item =>
      `${item.name} x ${item.quantity} = Rs. ${item.total}`
    ),

    "",

    `Original Total: Rs. ${order.originalTotal}`,

    `Discount: Rs. ${order.discountTotal}`,

    `Final Total: Rs. ${order.finalTotal}`,

    "",

    "Please verify this Order ID with your original order record.",

    "Thank you!"

  ].join("\n");

  currentWhatsAppURL =
    "https://wa.me/" +
    MERCHANT_WHATSAPP +
    "?text=" +
    encodeURIComponent(message);

  $("whatsappLink").href = currentWhatsAppURL;

  $("successOrderId").textContent =
    order.orderId;

  $("emailStatus").textContent =
    order.emailSent
      ? "Order request confirmation email sent."
      : "Your order was recorded. Email could not be sent; please contact the merchant.";

  cart = [];

  renderCart();

  $("checkoutModal").classList.remove("show");
  $("cartPanel").classList.remove("open");

  $("checkoutForm").reset();

  $("successModal").classList.add("show");

}


$("successClose").onclick = () => {

  $("successModal").classList.remove("show");

};


/* START APPLICATION */

loadProducts();


/* =========================================
   PRODUCT IMAGE ZOOM
========================================= */

// Create zoom popup
const zoomModal = document.createElement("div");

zoomModal.id = "imageZoomModal";
zoomModal.className = "image-zoom-modal";

zoomModal.innerHTML = `
  <button class="zoom-close" aria-label="Close image">&times;</button>

  <button class="zoom-prev" aria-label="Previous image">&#10094;</button>

  <div class="zoom-content">
    <img id="zoomedProductImage" src="" alt="">
    <h3 id="zoomedProductName"></h3>
  </div>

  <button class="zoom-next" aria-label="Next image">&#10095;</button>
`;

document.body.appendChild(zoomModal);

let currentZoomIndex = 0;

// Get currently visible product images
function getZoomImages() {
  return [...document.querySelectorAll(
    ".zoom-product-image"
  )];
}

// Open zoom
function openProductZoom(index) {

  const images = getZoomImages();

  if (!images.length) return;

  currentZoomIndex =
    (index + images.length) % images.length;

  const image = images[currentZoomIndex];

  $("zoomedProductImage").src =
    image.dataset.zoomImage;

  $("zoomedProductImage").alt =
    image.dataset.zoomName;

  $("zoomedProductName").textContent =
    image.dataset.zoomName;

  zoomModal.classList.add("active");

  document.body.style.overflow = "hidden";
}

// Close zoom
function closeProductZoom() {

  zoomModal.classList.remove("active");

  document.body.style.overflow = "";

}

// Product image click
$("productsGrid").addEventListener("click", event => {

  const image = event.target.closest(".zoom-product-image");

  if (!image) return;

  const images = getZoomImages();

  const index = images.indexOf(image);

  openProductZoom(index);

});

// Close button
zoomModal.querySelector(".zoom-close")
  .addEventListener("click", closeProductZoom);

// Previous image
zoomModal.querySelector(".zoom-prev")
  .addEventListener("click", () => {
    openProductZoom(currentZoomIndex - 1);
  });

// Next image
zoomModal.querySelector(".zoom-next")
  .addEventListener("click", () => {
    openProductZoom(currentZoomIndex + 1);
  });

// Close when clicking outside image
zoomModal.addEventListener("click", event => {

  if (event.target === zoomModal) {
    closeProductZoom();
  }

});

// Keyboard controls
document.addEventListener("keydown", event => {

  if (!zoomModal.classList.contains("active")) return;

  if (event.key === "Escape") {
    closeProductZoom();
  }

  if (event.key === "ArrowRight") {
    openProductZoom(currentZoomIndex + 1);
  }

  if (event.key === "ArrowLeft") {
    openProductZoom(currentZoomIndex - 1);
  }

});

