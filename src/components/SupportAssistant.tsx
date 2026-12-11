"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mail, Send, Sparkles, X } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  matchedProducts?: Array<{
    id: number;
    name: string;
    priceFormatted: string;
    available: boolean;
  }>;
  needsEmailEscalation?: boolean;
  suggestedSubject?: string;
}

const INITIAL_CHIPS = [
  "¿Qué promociones hay hoy?",
  "¿Qué sabores me recomiendas?",
  "Dirección y horarios en Ibarra",
  "Cotizar evento o pedido especial",
];

export function SupportAssistant({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const msgCounterRef = useRef(1);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hola, soy Rosi. Pregúntame por sabores, precios reales de hoy, promociones o cómo llegar en Ibarra. Si falta algún dato, puedes enviarnos un correo aquí mismo.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Estado del formulario de correo / ticket
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [subject, setSubject] = useState("Consulta desde la web · La Rosinelda");
  const [emailMessage, setEmailMessage] = useState("");
  const [sendingTicket, setSendingTicket] = useState(false);
  const [ticketResult, setTicketResult] = useState<{
    ticketCode: string;
    emailSent: boolean;
    mailtoUrl: string;
  } | null>(null);
  const [ticketError, setTicketError] = useState("");

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const sendQuestion = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${msgCounterRef.current++}`,
      role: "user",
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-4).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        matchedProducts?: ChatMessage["matchedProducts"];
        needsEmailEscalation?: boolean;
        suggestedSubject?: string;
        error?: string;
      };

      const botMsg: ChatMessage = {
        id: `a-${msgCounterRef.current++}`,
        role: "assistant",
        text: data.reply || data.error || "No pude responder en este momento.",
        matchedProducts: data.matchedProducts,
        needsEmailEscalation: data.needsEmailEscalation,
        suggestedSubject: data.suggestedSubject,
      };
      setMessages((prev) => [...prev, botMsg]);

      if (data.needsEmailEscalation) {
        setSubject(data.suggestedSubject || "Consulta especial · La Rosinelda");
        setEmailMessage(trimmed);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${msgCounterRef.current++}`,
          role: "assistant",
          text: "No hubo conexión con el asistente. Puedes enviarnos tu consulta por correo abajo.",
          needsEmailEscalation: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError("");
    setSendingTicket(true);

    try {
      const lastUserPrompt = [...messages].reverse().find((m) => m.role === "user")?.text || "";
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          subject,
          message: emailMessage,
          aiContext: lastUserPrompt,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        ticketCode?: string;
        emailSent?: boolean;
        mailtoUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setTicketError(data.error || "No pudimos enviar la consulta.");
        return;
      }
      setTicketResult({
        ticketCode: data.ticketCode || "TKT-0001",
        emailSent: Boolean(data.emailSent),
        mailtoUrl: data.mailtoUrl || "mailto:atencion@rosinelda.ec",
      });
      setCustomerName("");
      setCustomerEmail("");
      setEmailMessage("");
    } catch {
      setTicketError("Error de red al guardar tu consulta.");
    } finally {
      setSendingTicket(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(94vw,480px)] max-h-[88dvh] rounded-3xl border p-0 shadow-2xl overflow-hidden"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--brand-beige)",
        color: "var(--text-main)",
      }}
      aria-labelledby="assistant-title"
    >
      <div className="flex flex-col max-h-[88dvh]">
        {/* Cabecera */}
        <div
          className="flex items-center justify-between gap-3 px-5 py-4 border-b"
          style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: "var(--brand-red)" }}
            >
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 id="assistant-title" className="font-display text-base font-bold leading-tight">
                Atención al Cliente · La Rosinelda
              </h2>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Asistencia conectada al catálogo real en Turso
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar atención al cliente"
            className="rounded-full p-1.5 border cursor-pointer"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Conversación */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line"
                style={{
                  backgroundColor: msg.role === "user" ? "var(--brand-brown)" : "var(--bg-subtle)",
                  color: msg.role === "user" ? "#ffffff" : "var(--text-main)",
                }}
              >
                {msg.text}
              </div>

              {msg.matchedProducts && msg.matchedProducts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                  {msg.matchedProducts.map((p) => (
                    <span
                      key={p.id}
                      className="rounded-xl px-2.5 py-1 text-[11px] font-bold border"
                      style={{
                        backgroundColor: "var(--bg-page)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      {p.name} ·{" "}
                      <span style={{ color: "var(--brand-berry-ink)" }}>{p.priceFormatted}</span>
                      {!p.available && " (Agotado)"}
                    </span>
                  ))}
                </div>
              )}

              {msg.needsEmailEscalation && !showEmailForm && (
                <button
                  type="button"
                  onClick={() => setShowEmailForm(true)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                  style={{ backgroundColor: "var(--brand-red)" }}
                >
                  <Mail className="w-3.5 h-3.5" />
                  ¿Faltó información? Escribir correo ahora
                </button>
              )}
            </div>
          ))}

          {loading && (
            <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
              Consultando carta en Ibarra...
            </div>
          )}

          {/* Preguntas rápidas */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {INITIAL_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendQuestion(chip)}
                className="rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-page)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Formulario de Correo / Ticket en caso de faltar información */}
          {showEmailForm && (
            <form
              onSubmit={handleSendTicket}
              className="mt-3 rounded-2xl border p-4 space-y-2.5"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--brand-beige)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold flex items-center gap-1.5">
                  <Mail className="w-4 h-4" style={{ color: "var(--brand-red)" }} />
                  Enviar consulta al local
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEmailForm(false)}
                  className="text-[11px] underline cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  Ocultar
                </button>
              </div>

              {ticketResult ? (
                <div
                  className="rounded-xl border p-3 space-y-2 text-xs"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--brand-sky)" }}
                >
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" style={{ color: "var(--brand-sky-ink)" }} />
                    Consulta registrada ({ticketResult.ticketCode})
                  </p>
                  <p style={{ color: "var(--text-muted)" }}>
                    {ticketResult.emailSent
                      ? "Se envió copia por correo al equipo y ya aparece en Administración."
                      : "Ya quedó guardada en el Panel de Administración. También puedes abrir tu correo directo:"}
                  </p>
                  <a
                    href={ticketResult.mailtoUrl}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-white"
                    style={{ backgroundColor: "var(--brand-brown)" }}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Abrir en mi app de correo
                  </a>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    required
                    placeholder="Tu nombre"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    aria-label="Tu nombre"
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                  <input
                    type="email"
                    required
                    placeholder="tu@correo.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    aria-label="Tu correo electrónico"
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Asunto"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    aria-label="Asunto de la consulta"
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Cuéntanos qué necesitas (sabor especial, reserva o evento en Ibarra)..."
                    value={emailMessage}
                    onChange={(e) => setEmailMessage(e.target.value)}
                    aria-label="Mensaje de la consulta"
                    className="w-full rounded-xl border px-3 py-2 text-xs resize-none"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                  {ticketError && (
                    <p className="text-[11px] font-bold" style={{ color: "var(--brand-berry-ink)" }}>
                      {ticketError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={sendingTicket}
                    className="w-full rounded-xl py-2 text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--brand-red)" }}
                  >
                    {sendingTicket ? "Registrando consulta..." : "Enviar consulta y generar respaldo"}
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        {/* Barra inferior de envío y acceso rápido a correo */}
        <div
          className="border-t px-4 py-3 space-y-2"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              id="assistant-input"
              name="assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta por sabores, precios o promos..."
              aria-label="Escribe tu consulta para Rosi"
              className="flex-1 rounded-full border px-3.5 py-2 text-xs"
              style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Enviar pregunta"
              className="rounded-full p-2.5 text-white cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: "var(--brand-red)" }}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="flex items-center justify-between text-[11px]">
            <span style={{ color: "var(--text-muted)" }}>¿Falta información en la carta?</span>
            <button
              type="button"
              onClick={() => {
                setTicketResult(null);
                setShowEmailForm(true);
              }}
              className="inline-flex items-center gap-1 font-bold underline cursor-pointer"
              style={{ color: "var(--brand-royal-ink)" }}
            >
              <Mail className="w-3 h-3" />
              Enviar correo al local
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
