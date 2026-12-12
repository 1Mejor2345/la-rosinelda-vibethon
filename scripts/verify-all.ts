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
  const pubProducts = pubApi.json.products as Array<{ id: number; slug: string; name: string; priceCents: number; offerPercent: number; imageUrl: string }>;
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
  for (const path of ["/api/dashboard", "/api/support"]) {
    assert.equal((await new HttpSession().req(path)).status, 401);
    assert.equal((await cashier.req(path)).status, 403);
  }
  console.log("✔ 3. Control de acceso por rol (403 Forbidden para Cajero) OK");

  // 4. Catálogo vivo: cambio de precio se refleja de inmediato en POS y Sitio Público
  const targetProd = pubProducts.find(product => product.offerPercent === 0);
  assert.ok(targetProd, "La carta de prueba incluye un producto a precio regular");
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

  const declinedAttempt = {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({
      items: [{ productId: targetProd.id, quantity: 1 }],
      discountType: "none",
      discountValue: 0,
      customer: { name: "Consumidor final", idNumber: "9999999999999" },
      payment: { method: "card", testCard: "0002" },
    }),
  };
  const rejRes = await cashier.req("/api/sales", declinedAttempt);
  assert.equal(rejRes.status, 402, "El escenario de rechazo debe fallar (402)");
  assert.equal(rejRes.json.status, "rejected");
  assert.equal((await cashier.req("/api/sales", declinedAttempt)).json.paymentId, rejRes.json.paymentId);

  const invoicesAfterRej = await admin.req("/api/invoices");
  assert.equal(
    (invoicesAfterRej.json.invoices as unknown[]).length,
    countBeforeRej,
    "Pago rechazado NO debe generar factura"
  );
  const invAfterRej = await admin.req("/api/inventory");
  const invListAfter = invAfterRej.json.supplies as Array<{ id: number; currentStock: number }>;
  const stockById = (rows: typeof invListBefore) => new Map(rows.map(row => [row.id, row.currentStock]));
  assert.deepEqual(stockById(invListAfter), stockById(invListBefore), "Pago rechazado conserva todos los insumos");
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
  const taxRate = Number(dashBefore.json.taxRateBps);
  const expectedTax = Math.round((expectedSub * taxRate) / 10000);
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
  const immediateDetail = okSale.json.invoice as { items: {lineTotalCents: number}[]; cashierName: string };
  assert.equal(immediateDetail.items[0].lineTotalCents, expectedSub, "Importe de la línea en el comprobante de caja");
  assert.ok(immediateDetail.cashierName);
  assert.equal(createdInv.totalCents, expectedTotal, "Total con el IVA configurado al centavo");
  assert.equal((okSale.json.payment as { changeCents: number }).changeCents, 300, "Vuelto exacto al centavo");

  const stockAfterSale = stockById((await admin.req("/api/inventory")).json.supplies as typeof invListBefore);
  const posProducts = (await cashier.req("/api/products?activeOnly=1")).json.products as Array<{
    id: number; recipes: {supplyId: number; qtyRequired: number}[];
  }>;
  const recipe = posProducts.find(p => p.id === targetProd.id)?.recipes;
  assert.ok(recipe?.length, "Se verifica un producto con receta");
  for (const supply of recipe) {
    assert.equal(stockAfterSale.get(supply.supplyId),
      Number((stockById(invListBefore).get(supply.supplyId)! - supply.qtyRequired * 2).toFixed(3)));
  }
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
  assert.deepEqual(stockById((await admin.req("/api/inventory")).json.supplies as typeof invListBefore),
    stockById(invListBefore), "La anulación debe restituir todo el inventario");
  assert.equal((await admin.req(`/api/invoices/${createdInv.id}/void`, {
    method: "POST", body: JSON.stringify({reason: "Verificación de doble anulación"}),
  })).status, 409);
  console.log("✔ 8. Anulación con motivo + devolución de stock + KPI revertido OK");

  // 9. IVA configurable
  const set12 = await admin.req("/api/settings", {
    method: "PATCH",
    body: JSON.stringify({ ivaRatePercent: 12 }),
  });
  assert.equal((set12.json.settings as { ivaRateBps: number }).ivaRateBps, 1200);
  const restoredTax = await admin.req("/api/settings", {
    method: "PATCH",
    body: JSON.stringify({ ivaRatePercent: taxRate / 100 }),
  });
  assert.equal((restoredTax.json.settings as { ivaRateBps: number }).ivaRateBps, taxRate);
  console.log("✔ 9. Parámetro IVA configurable y valor inicial restaurado");

  // Completar los otros dos cobros y recorrer el pedido hasta su entrega.
  for (const payment of [
    {method: "card", testCard: "4242"},
    {method: "transfer", reference: "DEMO-VERIFICACION"},
  ]) {
    const attempt = {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({items: [{productId: targetProd.id, quantity: 1}], payment,
        discountType: "percent", discountValue: 10}),
    };
    const result = await cashier.req("/api/sales", attempt);
    assert.equal(result.status, 201);
    const replay = await cashier.req("/api/sales", attempt);
    assert.equal(replay.json.saleId, result.json.saleId, "Reintentar el mismo cobro conserva la venta");
    const invoice = result.json.invoice as { id: number; totalCents: number };
    const taxable = origPrice - Math.round(origPrice * 0.1);
    assert.equal(invoice.totalCents, taxable + Math.round(taxable * taxRate / 10000));
    assert.equal((await cashier.req(`/api/invoices/${invoice.id}`)).status, 200);
    const saleId = Number(result.json.saleId);
    for (const kitchenStatus of ["ready", "delivered"]) {
      const updated = await cashier.req("/api/kitchen", {
        method: "PATCH", body: JSON.stringify({saleId, kitchenStatus}),
      });
      assert.equal(updated.status, 200);
      const orders = (await cashier.req("/api/kitchen")).json.orders as {saleId: number; kitchenStatus: string}[];
      assert.equal(orders.find(order => order.saleId === saleId)?.kitchenStatus, kitchenStatus);
    }
    assert.equal((await admin.req(`/api/invoices/${invoice.id}/void`, {
      method: "POST", body: JSON.stringify({reason: "Fin de la prueba de caja"}),
    })).status, 200);
  }
  console.log("✔ 10. Tarjeta de prueba y transferencia, descuentos, consulta de factura y entrega en cocina");

  const visitor = new HttpSession();
  const assistant = await visitor.req("/api/assistant", {
    method: "POST", body: JSON.stringify({message: "Precios de las copas"}),
  });
  assert.equal(assistant.status, 200);
  assert.equal(assistant.json.poweredBy, "turso-catalog");
  assert.ok((assistant.json.matchedProducts as unknown[]).length);
  for (const [language, hoursPrompt, directionsPrompt] of [
    ["es", "Horarios", "Cómo llegar"],
    ["en", "Opening hours", "Get directions"],
  ]) {
    const ask = (message: string) => visitor.req("/api/assistant", {
      method: "POST", body: JSON.stringify({ message, language }),
    });
    const [hours, directions, unknown] = await Promise.all([ask(hoursPrompt), ask(directionsPrompt), ask("¿Hay estacionamiento cubierto?")]);
    assert.equal(hours.status, 200);
    assert.notEqual(hours.json.reply, directions.json.reply);
    assert.equal(hours.json.directionsUrl, undefined);
    assert.match(String(directions.json.directionsUrl), /^https:\/\/www\.google\.com\/maps\/dir\//);
    assert.equal(unknown.json.needsEmailEscalation, true);
    assert.deepEqual(unknown.json.matchedProducts, []);
  }
  const ticket = await visitor.req("/api/support", {
    method: "POST", body: JSON.stringify({subject: "Consulta de demostración", message: "Consulta ficticia de prueba"}),
  });
  assert.equal(ticket.status, 201);
  const resolved = await admin.req("/api/support", {
    method: "PATCH", body: JSON.stringify({id: ticket.json.ticketId, status: "resolved"}),
  });
  assert.equal(resolved.status, 200);
  const tickets = (await admin.req("/api/support")).json.tickets as {id: number; status: string}[];
  assert.equal(tickets.find(t => t.id === ticket.json.ticketId)?.status, "resolved");
  console.log("✔ 11. Asistente de catálogo y consulta de demostración resuelta en administración");

  // A mixed order keeps the advertised cone discount off the coffee, including after a promotion is edited.
  const cone = pubProducts.find(p => p.slug === "cono-artesanal-doble");
  const vanilla = pubProducts.find(p => p.slug === "bola-vainilla");
  const chocolate = pubProducts.find(p => p.slug === "bola-chocolate");
  const coffee = pubProducts.find(p => p.slug === "affogato-rosinelda");
  assert.ok(cone && coffee && vanilla && chocolate && cone.offerPercent > 0 && coffee.offerPercent === 0);
  const offers = pubApi.json.promotions as { id: number; productId: number; discountPercent: number }[];
  const offer = offers.find(p => p.productId === cone.id && p.discountPercent === cone.offerPercent);
  assert.ok(offer, "El descuento de caja corresponde a la oferta pública");
  const coneUnit = Math.round(cone.priceCents * (100 - cone.offerPercent) / 100);
  const discountedSub = coneUnit * 2 + coffee.priceCents;
  const manualDiscount = Math.round(discountedSub * 0.1);
  const mixedTaxable = discountedSub - manualDiscount;
  const mixedTotal = mixedTaxable + Math.round(mixedTaxable * taxRate / 10000);
  const mixedOrder = { items: [{productId: cone.id, quantity: 2, sundae: {
    flavorId: vanilla.id, secondFlavorId: chocolate.id, extraFlavorIds: [], toppingIds: [],
  }}, {productId: coffee.id, quantity: 1}],
    discountType: "percent", discountValue: 10, expectedTotalCents: mixedTotal,
    payment: {method: "cash", receivedCents: mixedTotal + 100} };
  const shiftedQuote = await cashier.req("/api/sales", { method: "POST", body: JSON.stringify({
    ...mixedOrder, items: [{ ...mixedOrder.items[0], expectedListUnitPriceCents: cone.priceCents + 1 }, mixedOrder.items[1]],
  }) });
  assert.equal(shiftedQuote.status, 409, "Un total coincidente no autoriza cambios de precio por línea");
  const mixed = await cashier.req("/api/sales", { method: "POST", body: JSON.stringify(mixedOrder) });
  assert.equal(mixed.status, 201);
  type ReceiptLine = { productId: number; unitPriceCents: number; lineTotalCents: number; listUnitPriceCents: number; offerPercent: number };
  type Receipt = { id: number; subtotalCents: number; discountCents: number; totalCents: number; items: ReceiptLine[] };
  const receipt = mixed.json.invoice as Receipt;
  try {
    assert.equal(receipt.subtotalCents, discountedSub);
    assert.equal(receipt.discountCents, manualDiscount);
    assert.equal(receipt.totalCents, mixedTotal);
    assert.equal((mixed.json.payment as {changeCents: number}).changeCents, 100);
    const [saleCone, saleCoffee] = receipt.items;
    assert.equal(saleCone.offerPercent, cone.offerPercent);
    assert.equal(saleCone.listUnitPriceCents, cone.priceCents);
    assert.equal(saleCone.unitPriceCents, coneUnit);
    assert.equal(saleCone.lineTotalCents, coneUnit * 2);
    assert.equal(saleCoffee.unitPriceCents, coffee.priceCents);
    assert.equal(saleCoffee.offerPercent, 0);

    const activateOffer = (active: boolean) => admin.req("/api/promotions", { method: "PATCH",
      body: JSON.stringify({id: offer.id, active}) });
    assert.equal((await activateOffer(false)).status, 200);
    try {
      const stale = await cashier.req("/api/sales", { method: "POST", body: JSON.stringify(mixedOrder) });
      assert.equal(stale.status, 409);
      assert.equal(stale.json.code, "price_changed");
      const detail = (await cashier.req(`/api/invoices/${receipt.id}`)).json.invoice as Receipt;
      assert.deepEqual(detail.items, receipt.items, "El comprobante conserva los precios de la venta");
      const invoices = (await cashier.req("/api/invoices")).json.invoices as Receipt[];
      assert.deepEqual(invoices.find(inv => inv.id === receipt.id)?.items, receipt.items);
      const catalog = (await cashier.req("/api/products?activeOnly=1")).json.products as typeof pubProducts;
      assert.equal(catalog.find(p => p.id === cone.id)?.offerPercent, 0);
    } finally {
      assert.equal((await activateOffer(true)).status, 200);
    }
  } finally {
    assert.equal((await admin.req(`/api/invoices/${receipt.id}/void`, {
      method: "POST", body: JSON.stringify({reason: "Fin de la prueba de promoción mixta"}),
    })).status, 200);
  }
  assert.deepEqual(stockById((await admin.req("/api/inventory")).json.supplies as typeof invListBefore), stockById(invListBefore));
  console.log("✔ 12. Oferta por producto, pedido mixto, descuento adicional, factura histórica y anulación");

  console.log("\n✅ TODAS LAS VERIFICACIONES E2E PASARON AL 100 %\n");
}

run().catch((err) => {
  console.error("\n❌ FALLO EN VERIFICACIÓN:", err);
  process.exit(1);
});
