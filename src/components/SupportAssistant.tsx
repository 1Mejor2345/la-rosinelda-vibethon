"use client";

import { RosiPortrait } from "./RosiPortrait";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Route, Send, X } from "lucide-react";

const PublicTour = dynamic(() => import("./RosiTour").then(module => module.RosiTour));

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  products?: { id: number; name: string; priceFormatted: string; available: boolean }[];
  ticketSubject?: string;
  ticketQuestion?: string;
  directionsUrl?: string;
};

const pill = "cursor-pointer rounded-full border border-[var(--border-subtle)] px-3 py-2 text-sm hover:bg-[var(--bg-subtle)] disabled:opacity-60";
const iconButton = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15";
const inputStyle = "w-full rounded-xl border border-[var(--text-muted)] bg-[var(--bg-surface)] p-3 text-base";

const englishContexts = {
  portada: { greeting: "What would you like to know about the shop?", prompts: ["Specials", "Opening hours"] },
  catalogo: { greeting: "Can I help you choose something from the menu?", prompts: ["What do you recommend?", "Specials"] },
  "arma-tu-helado": { greeting: "Need a hand building your sundae?", prompts: ["How to build my sundae", "Opening hours"] },
  contacto: { greeting: "Planning a visit?", prompts: ["Get directions", "Opening hours"] },
  promociones: { greeting: "What would you like to know about our specials?", prompts: ["Specials", "Sundae prices"] },
  contactanos: { greeting: "How can I help you reach the shop?", prompts: ["Phone number", "Email address"] },
};
const spanishContexts = {
  portada: { greeting: "¿Qué te gustaría saber de la heladería?", prompts: ["Promociones", "Horarios"] },
  catalogo: { greeting: "¿Te ayudo a elegir algo de la carta?", prompts: ["¿Qué me recomiendas?", "Promociones"] },
  "arma-tu-helado": { greeting: "¿Te ayudo con la mezcla que estás armando?", prompts: ["Cómo armar mi helado", "Horarios"] },
  contacto: { greeting: "¿Vienes a vernos?", prompts: ["Cómo llegar", "Horarios"] },
  promociones: { greeting: "¿Qué te gustaría saber sobre las ofertas?", prompts: ["Promociones", "Precios de copas"] },
  contactanos: { greeting: "¿Cómo quieres contactar al local?", prompts: ["Teléfono", "Correo electrónico"] },
};

const frequentQuestions = {
  es: ["Horarios", "Cómo llegar", "Teléfono", "Correo electrónico", "Promociones", "¿Qué me recomiendas?", "Sabores disponibles", "Toppings", "Precios de copas", "Opciones económicas", "Formas de pago", "Cómo armar mi helado"],
  en: ["Opening hours", "Get directions", "Phone number", "Email address", "Specials", "What do you recommend?", "Available flavors", "Toppings", "Sundae prices", "Budget options", "Payment methods", "How to build my sundae"],
};

function currentHelpContext(helpContexts: typeof spanishContexts) {
  const center = window.innerHeight / 2;
  for (const [id, context] of Object.entries(helpContexts)) {
    const bounds = document.getElementById(id)?.getBoundingClientRect();
    if (bounds && bounds.top <= center && bounds.bottom > center) return context;
  }
  return helpContexts.portada;
}

export function SupportAssistant({ english = false }: { english?: boolean }) {
  const helpContexts = english ? englishContexts : spanishContexts;
  const openGuide = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const latestMessage = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLInputElement>(null);
  const ticketField = useRef<HTMLTextAreaElement>(null);
  const confirmation = useRef<HTMLParagraphElement>(null);
  const topics = useRef<HTMLDetailsElement>(null);

  const [view, setView] = useState<"chat" | "ticket" | "saved">("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [ticketBody, setTicketBody] = useState("");
  const [subject, setSubject] = useState("");
  const [saving, setSaving] = useState(false);
  const [ticketCode, setTicketCode] = useState("");
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [context, setContext] = useState(helpContexts.portada);

  useEffect(() => {
    const pane = log.current;
    const latest = latestMessage.current;
    if (pane && latest && view === "chat") {
      // Start a long reply at its first line, even when it is taller than the pane.
      pane.scrollTop += latest.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
    }
  }, [messages, pending, view]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = dialog.current;
    if (!isOpen || !viewport || !panel) return;
    const fitKeyboard = () => {
      if (viewport.scale !== 1) return;
      panel.style.setProperty("--rosi-visible-height", viewport.height + "px");
      panel.style.setProperty("--rosi-keyboard", Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + "px");
    };
    fitKeyboard();
    viewport.addEventListener("resize", fitKeyboard);
    viewport.addEventListener("scroll", fitKeyboard);
    return () => {
      viewport.removeEventListener("resize", fitKeyboard);
      viewport.removeEventListener("scroll", fitKeyboard);
      panel.style.removeProperty("--rosi-visible-height");
      panel.style.removeProperty("--rosi-keyboard");
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !dialog.current?.open) return;
    if (view === "ticket") ticketField.current?.focus();
    if (view === "saved") confirmation.current?.focus();
    if (view === "chat") question.current?.focus();
  }, [isOpen, view]);

  async function ask(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    if (topics.current) topics.current.open = false;
    setMessages(previous => [...previous, { role: "user", text: message }]);
    setInput("");
    setPending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, language: english ? "en" : "es" }),
      });
      const result = await response.json();
      if (!response.ok || !result.reply) throw new Error();
      setMessages(previous => [...previous, {
        role: "assistant",
        text: result.reply,
        products: result.matchedProducts,
        ticketSubject: result.needsEmailEscalation ? (result.suggestedSubject || message) : undefined,
        ticketQuestion: result.needsEmailEscalation ? message : undefined,
        directionsUrl: result.directionsUrl,
      }]);
    } catch {
      setMessages(previous => [...previous, { role: "assistant", text: english ? "I couldn’t load the menu. Please try again in a moment." : "No pude consultar la carta. Inténtalo de nuevo en un momento." }]);
    } finally {
      setPending(false);
    }
  }

  function openTicket(suggestedSubject = "", originalQuestion = "") {
    setSubject(suggestedSubject);
    setError("");
    if (originalQuestion) setTicketBody(originalQuestion);
    setView("ticket");
  }

  async function saveTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const message = ticketBody.trim();
    if (message.length < 6) {
      setError(english ? "Please enter a message of at least six characters." : "Escribe una consulta de al menos seis caracteres.");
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
          subject: subject || (english ? "Menu enquiry" : "Consulta desde la carta"),
          message,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.ticketCode) {
        setError(english ? "Your message could not be saved. Please try again." : result.error || "No se pudo registrar la consulta. Vuelve a intentarlo.");
        return;
      }
      setTicketCode(result.ticketCode);
      setTicketBody("");
      setView("saved");
    } catch {
      setError(english ? "Check your connection and try sending your message again." : "Revisa la conexión y vuelve a registrar la consulta.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="no-print">
      <button ref={launcher} type="button" title={english ? "Help from Rosi" : "Ayuda de Rosi"} aria-label={english ? "Help from Rosi" : "Ayuda de Rosi"} aria-haspopup="dialog" aria-expanded={isOpen} aria-controls="rosi-chat"
        onClick={() => {
          setContext(currentHelpContext(helpContexts));
          setHasOpened(true);
          dialog.current?.showModal();
          setIsOpen(true);
        }}
        className="help-launcher">
        <RosiPortrait pose="gatita" width={44} height={44} />
        <span>{english ? "Help" : "Ayuda"}</span>
      </button>
      <dialog ref={dialog} id="rosi-chat" aria-labelledby="rosi-chat-title" onClose={() => {
        setIsOpen(false);
        if (openGuide.current) {
          openGuide.current = false;
          setTourOpen(true);
        } else launcher.current?.focus({ preventScroll: true });
      }}
        className="rosi-chat overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0 text-[var(--text-main)] shadow-2xl">
        <div className="rosi-panel" data-expanded={messages.length > 0 || view === "ticket"}>
          <div className="flex shrink-0 items-center gap-2 bg-[#95134e] px-3 py-2 text-white sm:gap-3 sm:px-4">
            <RosiPortrait pose="gatita" width={36} height={36} className="size-9 rounded-full bg-white object-contain" />
            <h2 id="rosi-chat-title" className="grow">Rosi</h2>
            <button type="button" className="rosi-chat-guide" onClick={() => { openGuide.current = true; dialog.current?.close(); }}>
              <Route size={16} aria-hidden="true" />{english ? "Rosi’s tour" : "Guía de Rosi"}
            </button>
            <button type="button" aria-label={english ? "Close help" : "Cerrar ayuda"} onClick={() => dialog.current?.close()} className={iconButton}><X size={20} aria-hidden="true" /></button>
          </div>
          {hasOpened && (view === "chat" ? (
            <>
              <div ref={log} tabIndex={0} role="region" aria-label={english ? "Chat history and shortcuts" : "Historial y opciones del chat"} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <div role="log" aria-label={english ? "Conversation with Rosi" : "Conversación con Rosi"} className="space-y-3 p-4">
                  {messages.length === 0 && <p className="text-base">{context.greeting}</p>}
                  {messages.map((message, index) => (
                    <div key={index} ref={index === messages.length - 1 ? latestMessage : undefined} className={message.role === "user" ? "ml-auto w-fit max-w-[90%] rounded-2xl bg-[#95134e] px-3.5 py-2.5 text-white" : "mr-auto w-fit max-w-full rounded-2xl bg-[var(--bg-subtle)] px-3.5 py-2.5"}>
                      <span className="sr-only">{message.role === "user" ? (english ? "You" : "Tú") : "Rosi"}. </span>
                      <p className="whitespace-pre-line wrap-anywhere text-base leading-relaxed">{message.text}</p>
                      {!!message.products?.length && <ul className="mt-2 space-y-1 text-base">
                        {message.products.map(product => <li key={product.id}>{product.name} · <b>{product.priceFormatted}</b>{!product.available && (english ? " · Sold out" : " · Agotado")}</li>)}
                      </ul>}
                      {message.directionsUrl && <a href={message.directionsUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1 font-semibold underline"><Route size={16} aria-hidden="true" />Google Maps</a>}
                      {message.ticketSubject && <button type="button" onClick={() => openTicket(message.ticketSubject, message.ticketQuestion)} className={pill + " mt-2"}>{english ? "Leave this message" : "Dejar esta consulta"}</button>}
                    </div>
                  ))}
                  {pending && <p className="text-sm">{english ? "Checking the menu…" : "Consultando la carta…"}</p>}
                </div>
                <div className="flex flex-wrap gap-1.5 px-4 pb-2">
                  {context.prompts.map(prompt => <button key={prompt} type="button" className={pill} disabled={pending} onClick={() => ask(prompt)}>{prompt}</button>)}
                  <button type="button" className={pill} onClick={() => openTicket()}>{english ? "Leave a message" : "Dejar consulta"}</button>
                  <details ref={topics} className="w-full">
                    <summary className="w-fit cursor-pointer py-2 text-sm font-semibold underline">{english ? "More questions" : "Más preguntas"}</summary>
                    <div className="flex flex-wrap gap-1.5 pb-1">
                      {frequentQuestions[english ? "en" : "es"].filter(prompt => !context.prompts.includes(prompt)).map(prompt =>
                        <button key={prompt} type="button" className={pill} disabled={pending} onClick={() => ask(prompt)}>{prompt}</button>
                      )}
                    </div>
                  </details>
                </div>
              </div>
              <form className="flex shrink-0 items-center gap-2 border-t border-[var(--border-subtle)] p-3" onSubmit={event => { event.preventDefault(); void ask(input); }}>
                <label className="sr-only" htmlFor="rosi-question">{english ? "Your question for Rosi" : "Tu pregunta para Rosi"}</label>
                <input ref={question} id="rosi-question" name="question" autoComplete="off" required maxLength={500} value={input} onChange={event => setInput(event.target.value)} placeholder={english ? "Type your question…" : "Escribe una pregunta…"} className={inputStyle + " min-w-0 flex-1"} />
                <button type="submit" disabled={pending} aria-label={english ? "Send question" : "Enviar pregunta"} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-[#bb1f34] text-white hover:bg-[#92172a] disabled:opacity-60"><Send size={18} aria-hidden="true" /></button>
              </form>
            </>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <button type="button" disabled={saving} onClick={() => setView("chat")} className={pill + " mb-4 inline-flex items-center gap-2"}><ArrowLeft size={16} aria-hidden="true" /> {english ? "Back to chat" : "Volver al chat"}</button>
              {view === "saved" ? (
                <p ref={confirmation} tabIndex={-1} role="status" className="rounded-2xl bg-[var(--bg-subtle)] p-4">
                  <CheckCircle2 aria-hidden="true" size={24} className="mb-2" />{english ? "Message received. Your reference is" : "Consulta registrada. Tu referencia es"} <strong>{ticketCode}</strong>.
                </p>
              ) : (
                <form onSubmit={saveTicket} className="space-y-3">
                  <label htmlFor="rosi-ticket" className="block font-display text-xl">{english ? "Message for our team" : "Consulta para el equipo"}</label>
                  <p id="rosi-ticket-hint" className="text-sm">{english ? "This is a demo. Use an example without personal details." : "Esta es una demostración. Escribe un ejemplo sin datos personales."}</p>
                  <textarea ref={ticketField} id="rosi-ticket" name="message" required minLength={6} maxLength={1200} rows={4} autoComplete="off" aria-describedby="rosi-ticket-hint" value={ticketBody} onChange={event => setTicketBody(event.target.value)} className={inputStyle} />
                  {error && <p role="alert" className="text-sm font-medium">{error}</p>}
                  <button type="submit" disabled={saving} className="min-h-11 cursor-pointer rounded-full bg-[#bb1f34] px-5 py-2 font-bold text-white hover:bg-[#92172a] disabled:opacity-60">{saving ? (english ? "Sending…" : "Registrando…") : (english ? "Send message" : "Registrar consulta")}</button>
                </form>
              )}
            </div>
          ))}
        </div>
      </dialog>
      {tourOpen && <PublicTour area="public" english={english} onFinish={() => setTourOpen(false)} />}
    </div>
  );
}
