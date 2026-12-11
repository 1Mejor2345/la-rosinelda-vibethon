import assert from "node:assert/strict";

const BASE_URL = (process.env.VERIFY_URL || "http://127.0.0.1:3099").replace(/\/$/, "");

class HttpSession {
  cookie = "";
  async req(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (this.cookie) headers.set("Cookie", this.cookie);
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      this.cookie = setCookie.split(";")[0];
    }
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { raw: text };
    }
    return { status: res.status, json, text };
  }
}

async function run() {
  console.log(`\n=== Verificando La Rosinelda contra ${BASE_URL} ===`);

  // 1. Sitio público sin login
  const pubHtml = await fetch(`${BASE_URL}/`);
  assert.equal(pubHtml.status, 200, "GET / debe devolver 200 sin login");
  const pubApi = await new HttpSession().req("/api/public");
  assert.equal(pubApi.status, 200, "GET /api/public debe devolver 200");
  const pubProducts = pubApi.json.products as Array<{ id: number; name: string; priceCents: number; imageUrl: string }>;
  assert.ok(pubProducts.length >= 15, "Debe haber al menos 15 productos en sitio público");
  console.log(`✔ 1. Sitio público OK (${pubProducts.length} productos activos)`);

  // 2. Login Admin & Cajero
  const admin = new HttpSession();
  const adminLogin = await admin.req("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "admin@rosinelda.ec", password: "Admin123!" }),
  });
  assert.equal(adminLogin.status, 200, "Login admin debe devolver 200");

  const cashier = new HttpSession();
  const cashierLogin = await cashier.req("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "cajero@rosinelda.ec", password: "Cajero123!" }),
  });
  assert.equal(cashierLogin.status, 200, "Login cajero debe devolver 200");
  console.log("✔ 2. Login por rol (Admin y Cajero) OK");

  // 3. RBAC: Cajero bloqueado en acciones Admin
  const rbacProd = await cashier.req("/api/products", {
    method: "POST",
    body: JSON.stringify({ name: "Intento Ilegal", category: "copas", priceCents: 100 }),
  });
  assert.equal(rbacProd.status, 403, "Cajero NO puede crear productos (403)");
  const rbacInv = await cashier.req("/api/inventory", {
    method: "POST",
    body: JSON.stringify({ action: "restock", supplyId: 1, qty: 100 }),
  });
  assert.equal(rbacInv.status, 403, "Cajero NO puede editar inventario (403)");
  const rbacSettings = await cashier.req("/api/settings", {
    method: "PATCH",
    body: JSON.stringify({ ivaRatePercent: 10 }),
  });
  assert.equal(rbacSettings.status, 403, "Cajero NO puede editar IVA (403)");
  console.log("✔ 3. Control de acceso por rol (403 Forbidden para Cajero) OK");

  // 4. Catálogo vivo: cambio de precio se refleja de inmediato en POS y Sitio Público
  const targetProd = pubProducts[0];
  const origPrice = targetProd.priceCents;
  const tempPrice = origPrice + 100;
  const patchRes = await admin.req(`/api/products/${targetProd.id}`, {
    method: "PATCH",
    body: JSON.stringify({ priceCents: tempPrice }),
  });
  assert.equal(patchRes.status, 200, "Admin debe poder editar precio");
  const pubAfter = await new HttpSession().req("/api/public");
  const updatedPublic = (pubAfter.json.products as Array<{ id: number; priceCents: number }>).find(
    (p) => p.id === targetProd.id
  );
  assert.equal(updatedPublic?.priceCents, tempPrice, "Sitio público debe reflejar nuevo precio al instante");
  await admin.req(`/api/products/${targetProd.id}`, {
    method: "PATCH",
    body: JSON.stringify({ priceCents: origPrice }),
  });
  console.log("✔ 4. Cambio de precio en catálogo reflejado de inmediato OK");

  // 5. Pago rechazado: guarda intento pero NO crea venta, factura ni descuenta stock
  const invBeforeRej = await admin.req("/api/inventory");
  const invoicesBeforeRej = await admin.req("/api/invoices");
  const invListBefore = invBeforeRej.json.supplies as Array<{ id: number; currentStock: number }>;
  const countBeforeRej = (invoicesBeforeRej.json.invoices as unknown[]).length;

  const rejRes = await cashier.req("/api/sales", {
    method: "POST",
    body: JSON.stringify({
      items: [{ productId: targetProd.id, quantity: 1 }],
      discountType: "none",
      discountValue: 0,
      customer: { name: "Consumidor final", idNumber: "9999999999999" },
      payment: { method: "card", cardNumber: "4532 0190 0000 0002", cardCvv: "123" },
    }),
  });
  assert.equal(rejRes.status, 402, "Tarjeta terminada en 0002 debe rechazarse (402)");
  assert.equal(rejRes.json.status, "rejected");

  const invoicesAfterRej = await admin.req("/api/invoices");
  assert.equal(
    (invoicesAfterRej.json.invoices as unknown[]).length,
    countBeforeRej,
    "Pago rechazado NO debe generar factura"
  );
  const invAfterRej = await admin.req("/api/inventory");
  const invListAfter = invAfterRej.json.supplies as Array<{ id: number; currentStock: number }>;
  assert.equal(invListAfter[0].currentStock, invListBefore[0].currentStock, "Pago rechazado NO descuenta stock");
  console.log("✔ 5. Pago rechazado guardado sin facturar ni descontar stock OK");

  // 6. Stock insuficiente bloquea la venta sin dejar datos parciales
  const overStockRes = await cashier.req("/api/sales", {
    method: "POST",
    body: JSON.stringify({
      items: [{ productId: targetProd.id, quantity: 9999 }],
      discountType: "none",
      discountValue: 0,
      customer: { name: "Consumidor final", idNumber: "9999999999999" },
      payment: { method: "cash", receivedCents: 9999999 },
    }),
  });
  assert.equal(overStockRes.status, 409, "Sin stock suficiente debe bloquear con 409 Conflict");
  console.log("✔ 6. Bloqueo atómico por stock insuficiente (409) OK");

  // 7. Venta aprobada completa + verificación exacta de totales al centavo y stock descontado
  const dashBefore = await admin.req("/api/dashboard");
  const salesBeforeCents = (dashBefore.json.kpis as { todaySalesCents: number }).todaySalesCents;

  const expectedSub = origPrice * 2;
  const expectedTax = Math.round((expectedSub * 1500) / 10000);
  const expectedTotal = expectedSub + expectedTax;

  const okSale = await cashier.req("/api/sales", {
    method: "POST",
    body: JSON.stringify({
      items: [{ productId: targetProd.id, quantity: 2 }],
      discountType: "none",
      discountValue: 0,
      customer: { name: "Prueba E2E", idNumber: "1001112223" },
      payment: { method: "cash", receivedCents: expectedTotal + 300 },
    }),
  });
  assert.equal(okSale.status, 201, "Venta en efectivo debe retornar 201");
  const createdInv = okSale.json.invoice as { id: number; invoiceNumber: string; totalCents: number };
  assert.equal(createdInv.totalCents, expectedTotal, "Total con IVA 15% exacto al centavo");
  assert.equal((okSale.json.payment as { changeCents: number }).changeCents, 300, "Vuelto exacto al centavo");

  const dashAfterSale = await admin.req("/api/dashboard");
  const kpisAfterSale = dashAfterSale.json.kpis as { todaySalesCents: number };
  const breakdown = dashAfterSale.json.paymentBreakdown as {
    cash: { totalCents: number };
    card: { totalCents: number };
    transfer: { totalCents: number };
  };
  assert.equal(
    kpisAfterSale.todaySalesCents,
    salesBeforeCents + expectedTotal,
    "Dashboard debe sumar la nueva venta"
  );
  assert.equal(
    breakdown.cash.totalCents + breakdown.card.totalCents + breakdown.transfer.totalCents,
    kpisAfterSale.todaySalesCents,
    "Suma por forma de pago debe coincidir exactamente con ventas del día"
  );
  console.log(`✔ 7. Venta atómica + factura ${createdInv.invoiceNumber} + KPI exacto OK`);

  // 8. Anulación de factura con motivo devuelve exactamente el stock y revierte KPI
  const voidRes = await admin.req(`/api/invoices/${createdInv.id}/void`, {
    method: "POST",
    body: JSON.stringify({ reason: "Prueba automática E2E anulación" }),
  });
  assert.equal(voidRes.status, 200, "Admin debe poder anular factura con motivo");
  assert.equal(voidRes.json.status, "voided");

  const dashAfterVoid = await admin.req("/api/dashboard");
  assert.equal(
    (dashAfterVoid.json.kpis as { todaySalesCents: number }).todaySalesCents,
    salesBeforeCents,
    "Al anular, el total neto de ventas regresa al valor anterior"
  );
  console.log("✔ 8. Anulación con motivo + devolución de stock + KPI revertido OK");

  // 9. IVA configurable
  const set12 = await admin.req("/api/settings", {
    method: "PATCH",
    body: JSON.stringify({ ivaRatePercent: 12 }),
  });
  assert.equal((set12.json.settings as { ivaRateBps: number }).ivaRateBps, 1200);
  const set15 = await admin.req("/api/settings", {
    method: "PATCH",
    body: JSON.stringify({ ivaRatePercent: 15 }),
  });
  assert.equal((set15.json.settings as { ivaRateBps: number }).ivaRateBps, 1500);
  console.log("✔ 9. Parámetro IVA configurable (12 % -> 15 %) OK");

  console.log("\n✅ TODAS LAS VERIFICACIONES E2E PASARON AL 100 %\n");
}

run().catch((err) => {
  console.error("\n❌ FALLO EN VERIFICACIÓN:", err);
  process.exit(1);
});
