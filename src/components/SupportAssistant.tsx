"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, MessageCircle, Send, X } from "lucide-react";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  products?: { id: number; name: string; priceFormatted: string; available: boolean }[];
  ticketSubject?: string;
};

const pill = "cursor-pointer rounded-full border border-[var(--border-subtle)] px-3 py-2 text-sm hover:bg-[var(--bg-subtle)] disabled:opacity-60";
const iconButton = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15";
const inputStyle = "w-full rounded-xl border border-[var(--text-muted)] bg-[var(--bg-surface)] p-3 text-base";

export function SupportAssistant({ avatarSrc = "/brand/rosinelda_logo_Color.svg" }: { avatarSrc?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLInputElement>(null);
  const ticketField = useRef<HTMLTextAreaElement>(null);
  const confirmation = useRef<HTMLParagraphElement>(null);

  const [view, setView] = useState<"chat" | "ticket" | "saved">("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [ticketBody, setTicketBody] = useState("");
  const [subject, setSubject] = useState("");
  const [saving, setSaving] = useState(false);
  const [ticketCode, setTicketCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, pending, view]);

  useEffect(() => {
    if (!dialog.current?.open) return;
    if (view === "ticket") ticketField.current?.focus();
    if (view === "saved") confirmation.current?.focus();
    if (view === "chat") question.current?.focus();
  }, [view]);

  async function ask(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setMessages(previous => [...previous, { role: "user", text: message }]);
    setInput("");
    setPending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const result = await response.json();
      if (!response.ok || !result.reply) throw new Error();
      setMessages(previous => [...previous, {
        role: "assistant",
        text: result.reply,
        products: result.matchedProducts,
        ticketSubject: result.needsEmailEscalation ? (result.suggestedSubject || message) : undefined,
      }]);
    } catch {
      setMessages(previous => [...previous, { role: "assistant", text: "No pude consultar la carta. Inténtalo de nuevo en un momento." }]);
    } finally {
      setPending(false);
    }
  }

  function openTicket(suggestedSubject = "") {
    setSubject(suggestedSubject);
    setError("");
    if (suggestedSubject) setTicketBody(suggestedSubject);
    setView("ticket");
  }

  async function saveTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const message = ticketBody.trim();
    if (message.length < 6) {
      setError("Escribe una consulta de al menos seis caracteres.");
      ticketField.current?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject || "Consulta desde la carta",
          message,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.ticketCode) {
        setError(result.error || "No se pudo registrar la consulta. Vuelve a intentarlo.");
        return;
      }
      setTicketCode(result.ticketCode);
      setTicketBody("");
      setView("saved");
    } catch {
      setError("Revisa la conexión y vuelve a registrar la consulta.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="no-print">
      <button ref={launcher} type="button" title="Pregúntale a Rosi" aria-label="Abrir ayuda de Rosi" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid size-12 cursor-pointer place-items-center rounded-full border-2 border-white bg-[#61340e] text-white shadow-md hover:bg-[#875c38] sm:right-6">
        <MessageCircle size={23} aria-hidden="true" />
      </button>
      <dialog ref={dialog} aria-labelledby="rosi-chat-title" onClose={() => launcher.current?.focus({ preventScroll: true })}
        className="fixed top-auto right-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] left-auto m-0 w-[min(24rem,calc(100%-1.5rem))] max-w-none overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0 text-[var(--text-main)] shadow-2xl sm:right-6 sm:bottom-6">
        <div className="flex h-[min(33rem,calc(100dvh-2rem))] min-h-0 flex-col">
          <div className="flex shrink-0 items-center gap-3 bg-[#61340e] px-4 py-2 text-white">
            <Image src={avatarSrc} alt="" width={36} height={36} unoptimized className="size-9 rounded-full bg-white object-contain" />
            <h2 id="rosi-chat-title" className="grow font-display text-xl">Rosi</h2>
            <button type="button" aria-label="Cerrar ayuda" onClick={() => dialog.current?.close()} className={iconButton}><X size={20} aria-hidden="true" /></button>
          </div>
          {view === "chat" ? (
            <>
              <div ref={log} role="log" aria-label="Conversación con Rosi" className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
                <p className="text-base">¿Qué te gustaría saber de la heladería?</p>
                {messages.map((message, index) => (
                  <div key={index} className={message.role === "user" ? "ml-auto w-fit max-w-[90%] rounded-2xl bg-[#61340e] px-3.5 py-2.5 text-white" : "mr-auto w-fit max-w-[96%] rounded-2xl bg-[var(--bg-subtle)] px-3.5 py-2.5"}>
                    <span className="sr-only">{message.role === "user" ? "Tú" : "Rosi"}. </span>
                    <p className="whitespace-pre-line wrap-anywhere text-sm leading-relaxed">{message.text}</p>
                    {!!message.products?.length && <ul className="mt-2 space-y-1 text-sm">
                      {message.products.map(product => <li key={product.id}>{product.name} · <b>{product.priceFormatted}</b>{!product.available && " · Agotado"}</li>)}
                    </ul>}
                    {message.ticketSubject && <button type="button" onClick={() => openTicket(message.ticketSubject)} className={pill + " mt-2"}>Dejar esta consulta</button>}
                  </div>
                ))}
                {pending && <p className="text-sm">Consultando la carta…</p>}
              </div>
              <div className="flex flex-wrap gap-1.5 px-4 pb-2">
                {["Promociones", "Horarios"].map(prompt => <button key={prompt} type="button" className={pill} disabled={pending} onClick={() => ask(prompt)}>{prompt}</button>)}
                <button type="button" className={pill} onClick={() => openTicket()}>Dejar consulta</button>
              </div>
              <form className="flex shrink-0 items-center gap-2 border-t border-[var(--border-subtle)] p-3" onSubmit={event => { event.preventDefault(); void ask(input); }}>
                <label className="sr-only" htmlFor="rosi-question">Tu pregunta para Rosi</label>
                <input ref={question} id="rosi-question" name="question" autoComplete="off" required maxLength={500} value={input} onChange={event => setInput(event.target.value)} placeholder="Escribe una pregunta…" className={inputStyle + " min-w-0 flex-1"} />
                <button type="submit" disabled={pending} aria-label="Enviar pregunta" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-[#bb1f34] text-white hover:bg-[#92172a] disabled:opacity-60"><Send size={18} aria-hidden="true" /></button>
              </form>
            </>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <button type="button" disabled={saving} onClick={() => setView("chat")} className={pill + " mb-4 inline-flex items-center gap-2"}><ArrowLeft size={16} aria-hidden="true" /> Volver al chat</button>
              {view === "saved" ? (
                <p ref={confirmation} tabIndex={-1} role="status" className="rounded-2xl bg-[var(--bg-subtle)] p-4">
                  <CheckCircle2 aria-hidden="true" size={24} className="mb-2" />Consulta registrada. Tu referencia es <strong>{ticketCode}</strong>.
                </p>
              ) : (
                <form onSubmit={saveTicket} className="space-y-3">
                  <label htmlFor="rosi-ticket" className="block font-display text-xl">Consulta para el equipo</label>
                  <p id="rosi-ticket-hint" className="text-sm">Esta es una demostración. Escribe un ejemplo sin datos personales.</p>
                  <textarea ref={ticketField} id="rosi-ticket" name="message" required minLength={6} maxLength={1200} rows={4} autoComplete="off" aria-describedby="rosi-ticket-hint" value={ticketBody} onChange={event => setTicketBody(event.target.value)} className={inputStyle} />
                  {error && <p role="alert" className="text-sm font-medium">{error}</p>}
                  <button type="submit" disabled={saving} className="min-h-11 cursor-pointer rounded-full bg-[#bb1f34] px-5 py-2 font-bold text-white hover:bg-[#92172a] disabled:opacity-60">{saving ? "Registrando…" : "Registrar consulta"}</button>
                </form>
              )}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
