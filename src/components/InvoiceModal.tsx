"use client";

import React, { useEffect, useRef } from "react";
import OrderQR from "./OrderQR";
import { ShowOrderQR } from "./ShowOrderQR";
import { trackingPath } from "@/lib/tracking-link";
import { Printer, X } from "lucide-react";
import { RosineldaLogo } from "./RosineldaLogo";
import { formatUsd } from "@/lib/money";
import { formatEcuadorDateTime } from "@/lib/time";

export interface InvoiceViewData {
  loyalty?: { earned: number; spent: number; balance: number };
  id: number;
  invoiceNumber: string;
  trackingToken?: string | null;
  pickupCode?: string | null;
  customerName: string;
  customerIdNumber: string;
  subtotalCents: number;
  discountCents: number;
  taxRateBps: number;
  taxCents: number;
  totalCents: number;
  paymentMethod: string;
  receivedCents?: number | null;
  changeCents?: number | null;
  reference?: string;
  cardLast4?: string;
  status?: string;
  voidReason?: string;
  issuedAt: string;
  cashierName?: string;
  items: Array<{
    name: string;
    quantity: number;
    unitPriceCents: number;
    offerPercent?: number;
    listUnitPriceCents?: number;
    lineTotalCents: number;
    notes?: string;
  }>;
}

const METHOD_LABEL: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta (simulada)",
  transfer: "Transferencia",
};

interface InvoiceModalProps {
  invoice: InvoiceViewData | null;
  onClose: () => void;
}

export function InvoiceModal({ invoice, onClose }: InvoiceModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tracking = invoice?.trackingToken && invoice.status !== "voided" ? trackingPath(invoice.trackingToken) : null;

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (invoice && !dlg.open) {
      dlg.showModal();
      dlg.querySelector("#printable-invoice")?.scrollTo(0, 0);
    } else if (!invoice && dlg.open) {
      dlg.close();
    }
  }, [invoice]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="inv-modal-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(95vw,32rem)] rounded-3xl border p-0 shadow-2xl"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      {invoice && (
        <div className="flex flex-col max-h-[90dvh]">
          <div
            className="flex items-center justify-between px-5 py-3.5 border-b no-print"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <h1 id="inv-modal-title" className="text-base font-extrabold">
              Comprobante {invoice.invoiceNumber}
            </h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--brand-royal)" }}
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar factura"
                className="rounded-xl p-1.5 border cursor-pointer"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div id="printable-invoice" className="p-5 overflow-y-auto space-y-4 text-sm">
            <div className="text-center space-y-1 border-b pb-4" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex justify-center">
                <RosineldaLogo size="sm" />
              </div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                RUC de prueba 1091748800001 · Ibarra, Ecuador
              </p>
              <p className="text-xs font-bold">
                Comprobante interno de demostración (sin validez SRI)
              </p>
              <p className="text-base font-extrabold tabular-nums pt-1">
                N.º {invoice.invoiceNumber}
              </p>
              {invoice.status === "voided" && (
                <div className="inline-block rounded-lg bg-red-600 text-white px-3 py-1 text-xs font-extrabold tracking-wide">
                  ANULADA — {invoice.voidReason}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-bold" style={{ color: "var(--text-muted)" }}>Cliente:</span>{" "}
                <span className="font-semibold">{invoice.customerName}</span>
              </div>
              <div>
                <span className="font-bold" style={{ color: "var(--text-muted)" }}>CI / RUC:</span>{" "}
                <span className="tabular-nums font-semibold">{invoice.customerIdNumber}</span>
              </div>
              <div>
                <span className="font-bold" style={{ color: "var(--text-muted)" }}>Fecha:</span>{" "}
                <span>{formatEcuadorDateTime(invoice.issuedAt)}</span>
              </div>
              <div>
                <span className="font-bold" style={{ color: "var(--text-muted)" }}>Pago:</span>{" "}
                <span>{METHOD_LABEL[invoice.paymentMethod] || invoice.paymentMethod}</span>
              </div>
            </div>

            <table className="w-full text-xs border-t border-b" style={{ borderColor: "var(--border-subtle)" }}>
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}>
                  <th className="py-2 text-left">Cant.</th>
                  <th className="py-2 text-left">Producto</th>
                  <th className="py-2 text-right">P. Unit.</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((it, idx) => (
                  <tr key={idx} className="border-b last:border-b-0" style={{ borderColor: "var(--border-subtle)" }}>
                    <td className="py-2 font-bold tabular-nums">{it.quantity}</td>
                    <td className="py-2">
                      <span className="font-semibold">{it.name}</span>
                      {!!it.offerPercent && it.listUnitPriceCents !== undefined && (
                        <span className="block text-[11px]" style={{ color: "var(--brand-berry-ink)" }}>
                          Oferta −{it.offerPercent} % · Precio regular {formatUsd(it.listUnitPriceCents)}
                        </span>
                      )}
                      {it.notes && (
                        <span className="block text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {it.notes}
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-right tabular-nums">{formatUsd(it.unitPriceCents)}</td>
                    <td className="py-2 text-right font-bold tabular-nums">{formatUsd(it.lineTotalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
                <span className="tabular-nums font-semibold">{formatUsd(invoice.subtotalCents)}</span>
              </div>
              {invoice.discountCents > 0 && (
                <div className="flex justify-between" style={{ color: "var(--brand-berry)" }}>
                  <span>{invoice.loyalty?.spent ? "Huellitas de Rosi" : "Descuento al pedido"}</span>
                  <span className="tabular-nums font-semibold">-{formatUsd(invoice.discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span style={{ color: "var(--text-muted)" }}>
                  IVA ({(invoice.taxRateBps / 100).toLocaleString("es-EC")} %)
                </span>
                <span className="tabular-nums font-semibold">{formatUsd(invoice.taxCents)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold pt-1 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                <span>Total Pagado</span>
                <span className="tabular-nums" style={{ color: "var(--brand-royal-ink)" }}>
                  {formatUsd(invoice.totalCents)}
                </span>
              </div>

              {invoice.loyalty && <p className="text-sm font-bold">
                Huellitas de Rosi · {invoice.loyalty.spent > 0 && `−${invoice.loyalty.spent} · `}
                {invoice.loyalty.earned > 0 && "+1 · "}Saldo al cobrar {invoice.loyalty.balance}
              </p>}
              {invoice.paymentMethod === "cash" && invoice.receivedCents != null && (
                <div className="flex justify-between pt-1" style={{ color: "var(--text-muted)" }}>
                  <span>Recibido: {formatUsd(invoice.receivedCents)}</span>
                  <span className="font-bold">Vuelto: {formatUsd(invoice.changeCents ?? 0)}</span>
                </div>
              )}
              {invoice.reference && (
                <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Referencia: <span className="font-mono font-semibold">{invoice.reference}</span>
                  {invoice.cardLast4 ? ` · Tarjeta •••• ${invoice.cardLast4}` : ""}
                </div>
              )}
            </div>

            {tracking ? (
              <div className="flex flex-wrap items-center justify-center gap-3 border-t pt-3 break-inside-avoid"
                style={{ borderColor: "var(--border-subtle)" }}>
                <OrderQR value={tracking} label="QR de seguimiento del pedido" size={164} />
                <div className="flex-1 min-w-40">
                  <p className="text-xs font-bold">Código de recogida</p>
                  <p className="font-display text-2xl">{invoice.pickupCode || invoice.invoiceNumber.slice(-4)}</p>
                  <p className="text-xs">Escanea para saber cuándo retirar tu pedido y calificar la atención.</p>
                  <div className="no-print flex flex-wrap gap-x-3">
                    <ShowOrderQR href={tracking} code={invoice.pickupCode || invoice.invoiceNumber.slice(-4)} enlarge />
                    <a href={tracking} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center min-h-11 text-xs font-bold underline underline-offset-4">Seguir mi pedido</a>
                  </div>
                </div>
              </div>
            ) : invoice.status !== "voided" && <div className="grid justify-items-center">
              <OrderQR value={`LA-ROSINELDA|${invoice.invoiceNumber}|${formatUsd(invoice.totalCents)}|DEMO`}
                label="Código QR de comprobante demo" size={112} />
            </div>}
          </div>
        </div>
      )}
    </dialog>
  );
}
