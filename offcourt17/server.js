const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

// Servir archivos estáticos (HTML, styles/, js/, data/)
app.use(express.static(__dirname));

const PRODUCTS_PATH = path.join(__dirname, "data", "products.json");
const FREE_SHIPPING = 150;
const SHIPPING = 8;
const PROMO = { code: "OFFCOURT10", rate: 0.10 };

const payments = new Map();

function loadProducts() {
  const raw = fs.readFileSync(PRODUCTS_PATH, "utf-8");
  return JSON.parse(raw).products;
}

function calculateOrder(items = [], promoCode = "") {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: "El carrito está vacío." };
  }

  const catalog = loadProducts();
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  let subtotal = 0;
  const normalizedItems = [];

  for (const item of items) {
    const qty = Number(item.qty ?? item.quantity ?? 1);
    const product = catalogMap.get(String(item.id));

    if (!product || !Number.isInteger(qty) || qty <= 0) {
      return { error: `Producto inválido en el carrito: ${item.id || "desconocido"}` };
    }

    const lineTotal = Number((product.price * qty).toFixed(2));
    subtotal = Number((subtotal + lineTotal).toFixed(2));

    normalizedItems.push({
      id: product.id,
      name: product.name,
      brand: product.brand,
      qty,
      unitPrice: product.price,
      subtotal: lineTotal
    });
  }

  const promoApplied = String(promoCode || "").trim().toUpperCase() === PROMO.code;
  const discount = promoApplied ? Number((subtotal * PROMO.rate).toFixed(2)) : 0;
  const afterDiscount = Number((subtotal - discount).toFixed(2));
  const shipping = afterDiscount >= FREE_SHIPPING ? 0 : SHIPPING;
  const total = Number((afterDiscount + shipping).toFixed(2));

  return {
    items: normalizedItems,
    subtotal,
    promoApplied,
    discount,
    shipping,
    total
  };
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "offcourt-api" });
});

app.get("/api/products", (req, res) => {
  try {
    const products = loadProducts();
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: "No se pudo leer el catálogo." });
  }
});

app.post("/api/payments/create", (req, res) => {
  const { items, promoCode, customer = {}, method = "card" } = req.body;

  const calc = calculateOrder(items, promoCode);
  if (calc.error) {
    return res.status(400).json({ error: calc.error });
  }

  const paymentId = "pay_" + crypto.randomBytes(6).toString("hex");
  const orderNumber = "OC-" + Math.floor(100000 + Math.random() * 900000);

  const record = {
    paymentId,
    orderNumber,
    status: "pending",
    method,
    currency: "USD",
    customer: {
      name: customer.name || "Cliente Offcourt",
      email: customer.email || "cliente@offcourt.store"
    },
    ...calc,
    createdAt: new Date().toISOString()
  };

  payments.set(paymentId, record);

  return res.status(201).json({
    paymentId: record.paymentId,
    orderNumber: record.orderNumber,
    status: record.status,
    currency: record.currency,
    subtotal: record.subtotal,
    discount: record.discount,
    shipping: record.shipping,
    amount: record.total
  });
});

app.post("/api/payments/:id/confirm", (req, res) => {
  const record = payments.get(req.params.id);
  if (!record) {
    return res.status(404).json({ error: "Pago no encontrado." });
  }

  record.status = "paid";
  record.paidAt = new Date().toISOString();
  payments.set(record.paymentId, record);

  return res.json({
    paymentId: record.paymentId,
    orderNumber: record.orderNumber,
    status: record.status,
    amount: record.total,
    currency: record.currency,
    paidAt: record.paidAt
  });
});

app.get("/api/payments/:id", (req, res) => {
  const record = payments.get(req.params.id);
  if (!record) {
    return res.status(404).json({ error: "Pago no encontrado." });
  }
  return res.json(record);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Offcourt corriendo en http://localhost:${PORT}`);
});
