"use client";

import React, { useMemo, useRef, useState } from "react";
import { Ban, CreditCard, Eye, FileText, Search, X } from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";
import { InvoiceModal, type InvoiceViewData } from "./InvoiceModal";
import { formatUsd } from "@/lib/money";
import { formatEcuadorDateTime } from "@/lib/time";

export interface InvoiceRecord extends InvoiceViewData {
  saleId: number;
  voidedByName: string | null;
  voidedAt: string | null;
}

export interface PaymentAttemptRecord {
  id: number;
  saleId: number | null;
  invoiceNumber: string | null;
  cashierName: string;
  method: string;
  amountCents: number;
  reference: string;
  cardLast4: string;
  status: string;
  rejectionReason: string;
  createdAt: string;
}

interface InvoicesClientProps {
  user: NavUser;
  initialInvoices: InvoiceRecord[];
  initialPayments: PaymentAttemptRecord[];
}

const METHOD_TEXT: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
};

export function InvoicesClient({ user, initialInvoices, initialPayments }: InvoicesClientProps) {
  const [tab, setTab] = useState<"invoices" | "payments">("invoices");
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(initialInvoices);
  const [payments, setPayments] = useState<PaymentAttemptRecord[]>(initialPayments);
  const [statusFilter, setStatusFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [query, setQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceViewData | null>(null);
  const [opening, setOpening] = useState<number | null>(null);
  const [openError, setOpenError] = useState(false);

  async function openReceipt(id: number) {
    if (opening !== null) return;
    setOpening(id);
    setOpenError(false);
    try {
      const response = await fetch(`/api/invoices/${id}`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error();
      setSelectedInvoice((await response.json()).invoice);
    } catch {
      setOpenError(true);
    } finally {
      setOpening(null);
    }
  }

  const voidDialogRef = useRef<HTMLDialogElement>(null);
  const [voidTarget, setVoidTarget] = useState<InvoiceRecord | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidError, setVoidError] = useState("");
  const [voiding, setVoiding] = useState(false);

  const refreshData = async () => {
    const [invRes, payRes] = await Promise.all([fetch("/api/invoices"), fetch("/api/sales")]);
    if (invRes.ok) {
      const d = await invRes.json();
      setInvoices(d.invoices);
    }
    if (payRes.ok) {
      const p = await payRes.json();
      setPayments(p.payments);
    }
  };

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter && inv.status !== statusFilter) return false;
      if (methodFilter && inv.paymentMethod !== methodFilter) return false;
      if (q) {
        const hay = `${inv.invoiceNumber} ${inv.customerName} ${inv.customerIdNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, statusFilter, methodFilter, query]);

  const openVoidDialog = (inv: InvoiceRecord) => {
    setVoidTarget(inv);
    setVoidReason("");
    setVoidError("");
    voidDialogRef.current?.showModal();
  };

  const handleVoidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    setVoidError("");
    setVoiding(true);
    try {
      const res = await fetch(`/api/invoices/${voidTarget.id}/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: voidReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVoidError(data.error || "No se pudo anular la factura.");
        setVoiding(false);
        return;
      }
      voidDialogRef.current?.close();
      await refreshData();
    } catch {
      setVoidError("Error de conexión.");
    } finally {
      setVoiding(false);
    }
  };

  return (
    <AppShell user={user}>
      <div className="space-y-5">
        {openError && <p className="wr-error" role="alert">No se pudo abrir el comprobante. Vuelve a intentarlo.</p>}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Facturación</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Consulta, imprime y revisa los movimientos de cada comprobante.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              data-tour="invoices"
              aria-pressed={tab === "invoices"}
              onClick={() => setTab("invoices")}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: tab === "invoices" ? "var(--brand-royal)" : "var(--bg-surface)",
                color: tab === "invoices" ? "#fff" : "var(--text-main)",
                borderColor: tab === "invoices" ? "var(--brand-royal)" : "var(--border-subtle)",
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              Facturas ({invoices.length})
            </button>
            <button
              type="button"
              data-tour="attempts"
              aria-pressed={tab === "payments"}
              onClick={() => setTab("payments")}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: tab === "payments" ? "var(--brand-berry)" : "var(--bg-surface)",
                color: tab === "payments" ? "#fff" : "var(--text-main)",
                borderColor: tab === "payments" ? "var(--brand-berry)" : "var(--border-subtle)",
              }}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Intentos de Pago ({payments.length})
            </button>
          </div>
        </div>

        {tab === "invoices" ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Buscar por número de factura o cliente"
                  placeholder="Buscar factura o cliente…"
                  className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar estado"
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <option value="">Todos los estados</option>
                <option value="issued">Emitidas</option>
                <option value="voided">Anuladas</option>
              </select>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                aria-label="Filtrar forma de pago"
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <option value="">Todas las formas de pago</option>
                <option value="cash">Efectivo</option>
                <option value="card">Tarjeta</option>
                <option value="transfer">Transferencia</option>
              </select>
            </div>

            <div
              className="page-enter rounded-2xl border table-wrapper"
              tabIndex={0}
              role="region"
              aria-label="Lista de facturas"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <table className="data-table data-table-responsive text-xs">
                <thead>
                  <tr>
                    <th>Número</th>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Pago</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <th className="font-mono font-bold text-left">{inv.invoiceNumber}</th>
                      <td data-label="Fecha">{formatEcuadorDateTime(inv.issuedAt)}</td>
                      <td data-label="Cliente">
                        <span className="font-semibold block">{inv.customerName}</span>
                        <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {inv.customerIdNumber}
                        </span>
                      </td>
                      <td data-label="Pago">{METHOD_TEXT[inv.paymentMethod] || inv.paymentMethod}</td>
                      <td data-label="Total" className="font-extrabold tabular-nums">
                        {formatUsd(inv.totalCents)}
                      </td>
                      <td data-label="Estado">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{
                            backgroundColor: inv.status === "voided" ? "#fee2e2" : "#dcfce7",
                            color: inv.status === "voided" ? "#991b1b" : "#166534",
                          }}
                        >
                          {inv.status === "voided" ? "Anulada" : "Emitida"}
                        </span>
                      </td>
                      <td data-label="Acciones">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openReceipt(inv.id)} disabled={opening !== null}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold border cursor-pointer"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {opening === inv.id ? "Abriendo…" : "Ver / Imprimir"}
                          </button>
                          {inv.status === "issued" && user.role === "admin" && (
                            <button
                              type="button"
                              onClick={() => openVoidDialog(inv)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold border text-red-600 cursor-pointer"
                              style={{ color: "#9b182b", borderColor: "#efb7bf", backgroundColor: "#fef2f2" }}
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Anular
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8" style={{ color: "var(--text-muted)" }}>
                        No se encontraron facturas con esos filtros.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div
            className="page-enter rounded-2xl border table-wrapper"
            tabIndex={0}
            role="region"
            aria-label="Historial de intentos de pago"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <table className="data-table data-table-responsive text-xs">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Método</th>
                  <th>Monto</th>
                  <th>Referencia</th>
                  <th>Estado</th>
                  <th>Factura / Motivo</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <th className="text-left font-normal">{formatEcuadorDateTime(p.createdAt)}</th>
                    <td data-label="Método" className="font-semibold">
                      {METHOD_TEXT[p.method] || p.method}
                      {p.cardLast4 ? ` •••• ${p.cardLast4}` : ""}
                    </td>
                    <td data-label="Monto" className="font-extrabold tabular-nums">
                      {formatUsd(p.amountCents)}
                    </td>
                    <td data-label="Referencia" className="font-mono">
                      {p.reference || "—"}
                    </td>
                    <td data-label="Estado">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: p.status === "approved" ? "#dcfce7" : "#fee2e2",
                          color: p.status === "approved" ? "#166534" : "#991b1b",
                        }}
                      >
                        {p.status === "approved" ? "Aprobado" : "Rechazado"}
                      </span>
                    </td>
                    <td data-label="Detalle">
                      {p.status === "approved" ? (
                        <span className="font-mono font-bold" style={{ color: "var(--brand-royal-ink)" }}>
                          {p.invoiceNumber}
                        </span>
                      ) : (
                        <span className="text-red-600 font-medium">{p.rejectionReason}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Anular Factura */}
      <dialog
        ref={voidDialogRef}
        aria-labelledby="void-title"
        onClick={(e) => {
          if (e.target === voidDialogRef.current) voidDialogRef.current?.close();
        }}
        className="m-auto w-[min(95vw,28rem)] rounded-3xl border p-0 shadow-2xl"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <form onSubmit={handleVoidSubmit} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 id="void-title" className="font-display text-lg font-bold">
              Anular {voidTarget?.invoiceNumber}
            </h1>
            <button
              type="button"
              onClick={() => voidDialogRef.current?.close()}
              aria-label="Cerrar modal"
              className="rounded-xl p-1.5 border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Al confirmar, la venta pasa a estado anulado y todos los insumos consumidos se devuelven automáticamente al inventario.
          </p>
          <div>
            <label htmlFor="void-reason" className="block text-xs font-bold mb-1.5">
              Motivo de anulación *
            </label>
            <textarea
              id="void-reason"
              required
              minLength={5}
              rows={3}
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Ej. Error en pedido digitado / cliente cambió sabor"
              className="w-full rounded-xl border p-3 text-xs"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            />
          </div>
          {voidError && (
            <p role="alert" className="wr-error">{voidError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => voidDialogRef.current?.close()}
              className="rounded-xl px-4 py-2 text-xs font-bold border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={voiding}
              className="rounded-xl px-4 py-2 text-xs font-bold text-white bg-red-600 cursor-pointer"
            >
              {voiding ? "Anulando..." : "Confirmar Anulación"}
            </button>
          </div>
        </form>
      </dialog>

      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </AppShell>
  );
}
