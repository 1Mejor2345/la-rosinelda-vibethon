"use client";

import React, { useRef, useState } from "react";
import {
  CheckCircle2,
  Mail,
  Maximize2,
  MessageSquare,
  Minimize2,
  Send,
  X,
} from "lucide-react";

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

const QUICK_PROMPTS = ["Promociones", "Horarios", "Escribir correo"];

export function SupportAssistant({
  avatarSrc = "/brand/rosinelda_logo_Color.svg",
}: {
  avatarSrc?: string;
}) {
  const msgSeq = useRef(1);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [teaserDismissed, setTeaserDismissed] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "w1",
      role: "assistant",
      text: "¿Tienes alguna pregunta? Estamos encantados de ayudarte.",
    },
    {
      id: "w2",
      role: "assistant",
      text: "Bienvenido a La Rosinelda. Déjanos tu consulta aquí.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Formulario simple de correo/ticket si falta información
  const [emailMode, setEmailMode] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [subject, setSubject] = useState("Consulta desde La Rosinelda Web");
  const [emailBody, setEmailBody] = useState("");
  const [sendingTicket, setSendingTicket] = useState(false);
  const [ticketDone, setTicketDone] = useState<{
    ticketCode: string;
    emailSent: boolean;
    mailtoUrl: string;
  } | null>(null);
  const [ticketError, setTicketError] = useState("");

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    if (trimmed.toLowerCase() === "escribir correo") {
      setEmailMode(true);
      setTicketDone(null);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${msgSeq.current++}`,
      role: "user",
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setEmailMode(false);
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

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${msgSeq.current++}`,
          role: "assistant",
          text: data.reply || data.error || "No pudimos responder en este momento.",
          matchedProducts: data.matchedProducts,
          needsEmailEscalation: data.needsEmailEscalation,
          suggestedSubject: data.suggestedSubject,
        },
      ]);

      if (data.needsEmailEscalation) {
        setSubject(data.suggestedSubject || "Consulta · La Rosinelda");
        setEmailBody(trimmed);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${msgSeq.current++}`,
          role: "assistant",
          text: "Sin conexión ahora. Puedes enviarnos un correo directo abajo.",
          needsEmailEscalation: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError("");
    setSendingTicket(true);

    try {
      const lastUser = [...messages].reverse().find((m) => m.role === "user")?.text || "";
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          subject,
          message: emailBody,
          aiContext: lastUser,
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
        setTicketError(data.error || "No se pudo enviar tu consulta.");
        return;
      }
      setTicketDone({
        ticketCode: data.ticketCode || "TKT-0001",
        emailSent: Boolean(data.emailSent),
        mailtoUrl: data.mailtoUrl || "mailto:atencion@rosinelda.ec",
      });
      setCustomerName("");
      setCustomerEmail("");
      setEmailBody("");
    } catch {
      setTicketError("Error de red al guardar tu correo.");
    } finally {
      setSendingTicket(false);
    }
  };

  return (
    <div className="no-print">
      {/* Tarjetita compacta de bienvenida estilo TradeBot encima del botón */}
      {!open && !teaserDismissed && (
        <div
          className="fixed bottom-[148px] md:bottom-24 right-4 sm:right-6 z-40 w-[265px] rounded-2xl border bg-white p-4 pt-6 shadow-xl"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-main)",
          }}
        >
          <div
            className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full border bg-white overflow-hidden shadow-sm flex items-center justify-center p-1"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <img src={avatarSrc} alt="Asistente Rosinelda" className="w-full h-full object-contain" />
          </div>

          <button
            type="button"
            onClick={() => setTeaserDismissed(true)}
            aria-label="Cerrar saludo de ayuda"
            className="absolute top-2.5 right-2.5 rounded-full p-1 hover:opacity-70 cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setTeaserDismissed(true);
              setOpen(true);
            }}
            className="w-full text-center text-sm font-medium leading-snug cursor-pointer"
          >
            ¿Tienes alguna pregunta? Estamos encantados de ayudarte.
          </button>
        </div>
      )}

      {/* Ventana flotante de chat limpia en esquina inferior derecha */}
      {open && (
        <section
          aria-label="Asistente La Rosinelda"
          className={`fixed right-4 sm:right-6 z-40 rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${
            expanded
              ? "bottom-[148px] md:bottom-24 w-[min(92vw,440px)] h-[min(70dvh,540px)]"
              : "bottom-[148px] md:bottom-24 w-[min(92vw,360px)] h-[440px]"
          }`}
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-main)",
          }}
        >
          {/* Cabecera roja limpia */}
          <div
            className="flex items-center justify-between px-4 py-3 text-white shrink-0"
            style={{ backgroundColor: "#BB1F34" }}
          >
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 rounded-full bg-white p-0.5 overflow-hidden shrink-0">
                <img src={avatarSrc} alt="Asistente Rosinelda" className="w-full h-full object-contain" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white" />
              </div>
              <span className="font-display text-sm font-bold tracking-tight">RosiBot</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-label={expanded ? "Compactar chat" : "Ampliar chat"}
                className="rounded-full p-1.5 hover:bg-white/15 cursor-pointer"
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar chat"
                className="rounded-full p-1.5 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Cuerpo aireado */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5">
            {!emailMode ? (
              <>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className="max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line"
                      style={{
                        backgroundColor: msg.role === "user" ? "#61340E" : "var(--bg-subtle)",
                        color: msg.role === "user" ? "#FFFFFF" : "var(--text-main)",
                      }}
                    >
                      {msg.text}
                    </div>

                    {msg.matchedProducts && msg.matchedProducts.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[92%]">
                        {msg.matchedProducts.map((p) => (
                          <span
                            key={p.id}
                            className="rounded-xl px-2.5 py-1 text-xs font-semibold border"
                            style={{
                              backgroundColor: "var(--bg-page)",
                              borderColor: "var(--border-subtle)",
                              color: "var(--text-main)",
                            }}
                          >
                            {p.name} · <span className="font-bold">{p.priceFormatted}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {msg.needsEmailEscalation && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode(true);
                          setTicketDone(null);
                        }}
                        className="mt-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer"
                        style={{
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-main)",
                        }}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Enviar correo
                      </button>
                    )}
                  </div>
                ))}

                {loading && (
                  <p className="text-xs px-1" style={{ color: "var(--text-muted)" }}>
                    Escribiendo...
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {QUICK_PROMPTS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => sendQuestion(chip)}
                      className="rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer transition-colors"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-page)",
                      }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <form onSubmit={handleSendEmail} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">Enviar correo al local</p>
                  <button
                    type="button"
                    onClick={() => setEmailMode(false)}
                    className="text-xs underline cursor-pointer"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Volver al chat
                  </button>
                </div>

                {ticketDone ? (
                  <div
                    className="rounded-2xl border p-3.5 space-y-2 text-xs"
                    style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--border-subtle)" }}
                  >
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" style={{ color: "#15803d" }} />
                      Registrado ({ticketDone.ticketCode})
                    </p>
                    <p style={{ color: "var(--text-muted)" }}>
                      {ticketDone.emailSent
                        ? "Copia enviada al equipo de La Rosinelda."
                        : "Guardado en Administración. También puedes abrir tu correo:"}
                    </p>
                    <a
                      href={ticketDone.mailtoUrl}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white"
                      style={{ backgroundColor: "#61340E" }}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Abrir correo
                    </a>
                  </div>
                ) : (
                  <>
                    <input
                      id="support-name"
                      name="customerName"
                      type="text"
                      required
                      placeholder="Tu nombre"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-xs"
                      style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                    />
                    <input
                      id="support-email"
                      name="customerEmail"
                      type="email"
                      required
                      placeholder="tu@correo.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-xs"
                      style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                    />
                    <input
                      id="support-subject"
                      name="subject"
                      type="text"
                      required
                      placeholder="Asunto"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-xs"
                      style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                    />
                    <textarea
                      id="support-message"
                      name="message"
                      required
                      rows={3}
                      placeholder="Escribe tu consulta o pedido especial..."
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-xs resize-none"
                      style={{ backgroundColor: "var(--bg-page)", borderColor: "var(--border-subtle)" }}
                    />
                    {ticketError && (
                      <p className="text-xs font-semibold" style={{ color: "#BB1F34" }}>
                        {ticketError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={sendingTicket}
                      className="w-full rounded-full py-2 text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: "#BB1F34" }}
                    >
                      {sendingTicket ? "Enviando..." : "Enviar correo"}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Barra inferior limpia estilo píldora */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="p-3 border-t shrink-0"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
          >
            <div
              className="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-page)" }}
            >
              <input
                id="assistant-input"
                name="assistant-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pregúntame lo que quieras..."
                aria-label="Pregúntame lo que quieras"
                className="flex-1 bg-transparent text-[13px] outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setTicketDone(null);
                  setEmailMode((v) => !v);
                }}
                aria-label="Enviar correo al local"
                title="Enviar correo al local"
                className="p-1.5 rounded-full hover:opacity-75 cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                <Mail className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Enviar"
                className="p-1.5 rounded-full hover:opacity-75 cursor-pointer disabled:opacity-40"
                style={{ color: "var(--text-main)" }}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Botón flotante redondo #BB1F34 */}
      <button
        type="button"
        onClick={() => {
          setTeaserDismissed(true);
          setOpen((v) => !v);
        }}
        aria-label={open ? "Cerrar asistente" : "Abrir asistente de ayuda"}
        className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 w-13 h-13 rounded-full text-white shadow-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        style={{ backgroundColor: "#BB1F34" }}
      >
        {open ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>
    </div>
  );
}
