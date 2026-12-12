"use client";

import Image from "next/image";

import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Printer, X } from "lucide-react";
import { RosineldaLogo } from "./RosineldaLogo";
import { formatUsd } from "@/lib/money";
import { formatEcuadorDateTime } from "@/lib/time";

export interface InvoiceViewData {
  id: number;
  invoiceNumber: string;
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
  const [qrUrl, setQrUrl] = useState<string>("");

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (invoice && !dlg.open) {
      dlg.showModal();
      const payload = `LA-ROSINELDA|${invoice.invoiceNumber}|${invoice.customerIdNumber}|${formatUsd(invoice.totalCents)}|DEMO`;
      QRCode.toDataURL(payload, { width: 132, margin: 1 })
        .then(setQrUrl)
        .catch(() => setQrUrl(""));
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
                  <span>Descuento al pedido</span>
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

            {qrUrl && (
              <div className="pt-2 flex flex-col items-center gap-1 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                <Image unoptimized width={132} height={132} src={qrUrl} alt="Código QR de comprobante demo" className="w-24 h-24 rounded-lg bg-white p-1" />
                <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                  ¡Gracias por visitar La Rosinelda!
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
