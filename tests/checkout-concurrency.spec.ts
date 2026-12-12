import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

async function signIn(session: APIRequestContext, email: string, password: string) {
  await expect(await session.post("/api/auth/login", { data: { email, password } })).toBeOK();
}

for (const replay of [false, true]) {
  test(replay ? "simultaneous retries return the same receipt" : "two tills cannot sell the same last portion", async ({ request: admin, playwright, baseURL }) => {
    const first = await playwright.request.newContext({ baseURL });
    const second = await playwright.request.newContext({ baseURL });
    const name = "Prueba de caja " + randomUUID().slice(0, 8);
    const initialStock = replay ? 2 : 1;
    try {
      await Promise.all([
        signIn(admin, "admin@rosinelda.ec", "Admin123!"),
        signIn(first, "cajero@rosinelda.ec", "Cajero123!"),
        signIn(second, "cajero@rosinelda.ec", "Cajero123!"),
      ]);
      const supply = await admin.post("/api/inventory", { data: { action: "create", name, unit: "u", qty: initialStock } });
      await expect(supply).toBeOK();
      const { id: supplyId } = await supply.json();
      const product = await admin.post("/api/products", {
        data: { name, category: "toppings", priceCents: 100, recipes: [{ supplyId, qtyRequired: 1 }] },
      });
      await expect(product).toBeOK();
      const { product: { id: productId } } = await product.json();
      const data = {
        items: [{ productId, quantity: 1 }], customer: { name, idNumber: "9999999999999" },
        payment: { method: "card", testCard: "4242" },
      };
      const charge = (till: APIRequestContext, key: string) => till.post("/api/sales", { headers: { "Idempotency-Key": key }, data });
      const key = randomUUID();
      const responses = await Promise.all([charge(first, key), charge(second, replay ? key : randomUUID())]);
      expect(responses.map(res => res.status()).sort()).toEqual(replay ? [201, 201] : [201, 409]);
      const approved = await responses.find(res => res.status() === 201)!.json();
      if (replay) {
        expect(await responses[1].json()).toEqual(approved);
      } else {
        const declined = await responses.find(res => res.status() === 409)!.json();
        expect(declined.shortages).toHaveLength(1);
      }

      const [invoicesResult, paymentResult, inventoryResult] = await Promise.all([
        admin.get("/api/invoices", { params: { q: name } }), admin.get("/api/sales"), admin.get("/api/inventory"),
      ]);
      const { invoices } = await invoicesResult.json();
      const { payments } = await paymentResult.json();
      const { supplies, movements } = await inventoryResult.json();
      expect(invoices).toHaveLength(1);
      expect(invoices[0]).toMatchObject({ id: approved.invoice.id, saleId: approved.saleId, status: "issued" });
      const approvedPayments = payments.filter((p: { saleId: number }) => p.saleId === approved.saleId);
      expect(approvedPayments).toHaveLength(1);
      expect(approvedPayments[0]).toMatchObject({ id: approved.payment.id, amountCents: approved.invoice.totalCents, status: "approved" });
      expect(supplies.find((s: { id: number }) => s.id === supplyId).currentStock).toBe(initialStock - 1);
      const deductions = movements.filter((m: { supplyId: number; movementType: string }) => m.supplyId === supplyId && m.movementType === "sale_out");
      expect(deductions).toHaveLength(1);
      expect(deductions[0]).toMatchObject({ invoiceId: approved.invoice.id, qtyDelta: -1, stockBefore: initialStock, stockAfter: initialStock - 1 });

      await expect(await admin.post(`/api/invoices/${approved.invoice.id}/void`, { data: { reason: "Fin de la prueba de concurrencia" } })).toBeOK();
      await expect(await admin.patch(`/api/products/${productId}`, { data: { active: false } })).toBeOK();
    } finally {
      await Promise.all([first.dispose(), second.dispose()]);
    }
  });
}
