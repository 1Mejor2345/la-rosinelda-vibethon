"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, ChevronLeft, ChevronRight, ImageIcon, Mail, Play, Route, Send } from "lucide-react";
import { publicPages } from "@/lib/public-seo";
import { editorialFilms } from "@/lib/editorial-films";
import type { AssistantAction, replyToQuestion } from "@/lib/rosi-replies";
import { CatalogPhoto } from "./CatalogPhoto";
import { RosiPortrait } from "./RosiPortrait";
import type { StorefrontSection } from "./storefront-section";
import "./rosi-conversation.css";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  products?: ReturnType<typeof replyToQuestion>["matchedProducts"];
  ticketSubject?: string;
  ticketQuestion?: string;
  actions?: AssistantAction[];
};

const pill = "cursor-pointer rounded-full border border-[var(--border-subtle)] px-3 py-2 text-sm hover:bg-[var(--bg-subtle)] disabled:opacity-60";
const inputStyle = "w-full rounded-xl border border-[var(--text-muted)] bg-[var(--bg-surface)] p-3 text-base";

const englishContexts = {
  portada: { greeting: "What would you like to know about the shop?", prompts: ["Specials", "Opening hours"] },
  catalogo: { greeting: "Can I help you choose something from the menu?", prompts: ["What do you recommend?", "How do I order for pickup?"] },
  galeria: { greeting: "Spotted something you like in the album? Ask me about the menu.", prompts: ["Sundae prices", "Available flavors"] },
  "arma-tu-helado": { greeting: "Need a hand building your sundae?", prompts: ["How to build my sundae", "Opening hours"] },
  contacto: { greeting: "Planning a visit?", prompts: ["Get directions", "Opening hours"] },
  promociones: { greeting: "What would you like to know about our specials?", prompts: ["Specials", "Sundae prices"] },
  contactanos: { greeting: "How can I help you reach the shop?", prompts: ["Phone number", "Email address"] },
};
const spanishContexts = {
  portada: { greeting: "¿Qué te gustaría saber de la heladería?", prompts: ["Promociones", "Horarios"] },
  catalogo: { greeting: "¿Te ayudo a elegir algo de la carta?", prompts: ["¿Qué me recomiendas?", "¿Cómo pido para recoger?"] },
  galeria: { greeting: "¿Viste algo que te gustó en el álbum? Pregúntame por la carta.", prompts: ["Precios de copas", "Sabores disponibles"] },
  "arma-tu-helado": { greeting: "¿Te ayudo con la mezcla que estás armando?", prompts: ["Cómo armar mi helado", "Horarios"] },
  contacto: { greeting: "¿Vienes a vernos?", prompts: ["Cómo llegar", "Horarios"] },
  promociones: { greeting: "¿Qué te gustaría saber sobre las ofertas?", prompts: ["Promociones", "Precios de copas"] },
  contactanos: { greeting: "¿Cómo quieres contactar al local?", prompts: ["Teléfono", "Correo electrónico"] },
};

const frequentQuestions = {
  es: ["¿Qué hay por menos de $4?", "Horarios", "Cómo llegar", "¿Cómo pido para recoger?", "Teléfono", "Correo electrónico", "Promociones", "¿Qué me recomiendas?", "Sabores disponibles", "Toppings", "Precios de copas", "Formas de pago", "Cómo armar mi helado"],
  en: ["What can I get for under $4?", "Opening hours", "Get directions", "How do I order for pickup?", "Phone number", "Email address", "Specials", "What do you recommend?", "Available flavors", "Toppings", "Sundae prices", "Payment methods", "How to build my sundae"],
};

function followLink(event: MouseEvent<HTMLAnchorElement>) {
  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && event.currentTarget.target !== "_blank") {
    event.currentTarget.closest("dialog")?.close();
  }
}

function Attachment({ action, english }: { action: AssistantAction; english: boolean }) {
  const frame = useRef<HTMLElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const media = frame.current;
    if (!media) return;
    // A poster, image or video can acquire its real size after the click.
    const reveal = () => media.scrollIntoView({ block: "nearest", behavior: "instant" });
    reveal();
    const resize = new ResizeObserver(reveal);
    resize.observe(media);
    return () => resize.disconnect();
  }, []);
  if (!action.href) return null;
  return <figure className="rosi-attachment" ref={frame}>
    {action.kind === "photo" ? <CatalogPhoto src={action.href} alt={action.label} sizes="(max-width:600px) 88vw, 540px" />
      : failed ? <p role="status">{english ? "Video unavailable." : "El video no está disponible."}</p>
      : <video src={action.href} aria-label={action.label} poster={action.poster} playsInline autoPlay muted controls
        onError={event => {
          const backup = editorialFilms.find(film => film.src === action.href)?.fallbackSrc;
          if (backup && event.currentTarget.getAttribute("src") !== backup) event.currentTarget.src = backup;
          else setFailed(true);
        }} />}
  </figure>;
}

function Suggestions({ products, english }: { products: NonNullable<ChatMessage["products"]>; english: boolean }) {
  return (
    <div className="rosi-results">
      <ul>
        {products.map((p, index) => {
          const content = <>
            <CatalogPhoto src={p.imageUrl} alt="" sizes="72px" />
            <span className="rosi-result-name">
              {p.quantity > 1 && p.quantity + " × "}{p.name}
              {p.flavor && <small>{p.flavor}</small>}
            </span>
            <span className="rosi-result-price">
              <b>{p.available ? p.priceFormatted : english ? "Sold out" : "Agotado"}</b>
              {p.available && p.offerPercent > 0 && <small>−{p.offerPercent}%</small>}
            </span>
            {p.href && <ArrowRight aria-hidden="true" size={16} />}
          </>;
          return <li key={p.id + "-" + index}>
            {p.href ? <a href={p.href} onClick={followLink}>{content}</a> : <div>{content}</div>}
          </li>;
        })}
      </ul>
      <small>{english ? "VAT included" : "IVA incluido"}</small>
    </div>
  );
}

function QuickQuestions({ english, prompts, pending, ask, onMessage }: {
  english: boolean;
  prompts: string[];
  pending: boolean;
  ask: (prompt: string) => void;
  onMessage: () => void;
}) {
  const questions = [...new Set([...prompts, ...frequentQuestions[english ? "en" : "es"]])];
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const [tabStop, setTabStop] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const row = strip.current!;
    function updateEdges() {
      const start = row.scrollLeft <= 1;
      const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
      setEdges(prev => prev.start === start && prev.end === end ? prev : { start, end });
    }
    const resize = new ResizeObserver(updateEdges);
    resize.observe(row);
    row.addEventListener("scroll", updateEdges);
    return () => {
      row.removeEventListener("scroll", updateEdges);
      resize.disconnect();
    };
  }, []);

  function move(direction: -1 | 1) {
    const row = strip.current!;
    const frame = row.getBoundingClientRect();
    const chips = Array.from(row.children, chip => chip.getBoundingClientRect());
    // Align the first clipped question with the opposite edge, even for long labels.
    const next = direction === 1
      ? chips.find(chip => chip.right > frame.right + 1)
      : chips.reverse().find(chip => chip.left < frame.left - 1);
    if (!next) return;
    row.scrollBy({
      left: direction === 1 ? next.left - frame.left : next.right - frame.right,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <div className="rosi-questions">
      <div className="rosi-shortcuts">
        <span id="rosi-prompts">{english ? "Quick questions" : "Preguntas rápidas"}</span>
        <button type="button" className="rosi-message" onClick={onMessage}>
          <Mail size={16} aria-hidden="true" />{english ? "Leave a message" : "Dejar consulta"}
        </button>
      </div>
      <div className="rosi-carousel">
        <button type="button" aria-label={english ? "Previous questions" : "Preguntas anteriores"} disabled={edges.start} onClick={() => move(-1)}>
          <ChevronLeft size={19} aria-hidden="true" />
        </button>
        <div ref={strip} className="rosi-prompts" role="toolbar" aria-labelledby="rosi-prompts"
          onPointerDown={event => {
            // Touch and trackpads already provide native momentum scrolling.
            if (event.pointerType === "mouse" && event.button === 0) {
              drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft };
            }
          }}
          onPointerMove={event => {
            if (!drag.current || !event.buttons) return;
            const row = event.currentTarget;
            const dx = event.clientX - drag.current.x;
            if (!row.hasPointerCapture(event.pointerId)) {
              if (Math.abs(dx) < 5) return;
              // Capture on the strip, not the chip, so releasing a drag cannot submit it.
              row.setPointerCapture(event.pointerId);
            }
            row.scrollLeft = drag.current.left - dx;
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onPointerLeave={() => { drag.current = null; }}>
          {questions.map((prompt, index) => (
            <button key={prompt} type="button" aria-disabled={pending} tabIndex={index === tabStop ? 0 : -1}
              onClick={() => ask(prompt)} onFocus={() => setTabStop(index)}
              onKeyDown={event => {
                const targets: Record<string, number> = {
                  ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: questions.length - 1,
                };
                const next = targets[event.key];
                if (next === undefined) return;
                event.preventDefault();
                strip.current?.querySelectorAll("button")[next]?.focus();
              }}>{prompt}</button>
          ))}
        </div>
        <button type="button" aria-label={english ? "Next questions" : "Preguntas siguientes"} disabled={edges.end} onClick={() => move(1)}>
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function RosiConversation({ english, isOpen, section, onTour }: {
  english: boolean;
  isOpen: boolean;
  section: StorefrontSection;
  onTour?: () => void;
}) {
  const context = (english ? englishContexts : spanishContexts)[section];
  const log = useRef<HTMLDivElement>(null);
  const latestMessage = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLInputElement>(null);
  const ticketField = useRef<HTMLTextAreaElement>(null);
  const confirmation = useRef<HTMLParagraphElement>(null);

  const [view, setView] = useState<"chat" | "ticket" | "saved">("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [asset, setAsset] = useState<AssistantAction>();
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [ticketBody, setTicketBody] = useState("");
  const [subject, setSubject] = useState("");
  const [saving, setSaving] = useState(false);
  const [ticketCode, setTicketCode] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = log.current?.closest("dialog");
    const reset = () => setAsset(undefined);
    dialog?.addEventListener("close", reset);
    return () => dialog?.removeEventListener("close", reset);
  }, []);
  useEffect(() => {
    const pane = log.current;
    const latest = latestMessage.current;
    if (pane && latest && view === "chat") {
      // Start a long reply at its first line, even when it is taller than the pane.
      pane.scrollTop = pending ? pane.scrollHeight
        : pane.scrollTop + latest.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
    }
  }, [messages, pending, view]);

  useEffect(() => {
    if (!isOpen) return;
    if (view === "ticket") ticketField.current?.focus();
    if (view === "saved") confirmation.current?.focus();
    if (view === "chat") {
      const target = matchMedia("(pointer: coarse)").matches ? log : question;
      target.current?.focus({ preventScroll: true });
    }
  }, [isOpen, view]);

  async function ask(text: string, previous = messages.at(-1)) {
    const message = text.trim();
    if (!message || pending) return;
    const contextProductId = previous?.products?.length === 1 ? previous.products[0].id : undefined;
    const canTour = !!log.current?.closest("dialog")?.querySelector(".rosi-chat-guide")?.getClientRects().length;
    if (matchMedia("(pointer: coarse)").matches) question.current?.blur();
    setAsset(undefined);
    setMessages(previous => [...previous, { role: "user", text: message }]);
    setInput("");
    setPending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, language: english ? "en" : "es", section, canTour, contextProductId }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok || !result.reply) throw new Error();
      setMessages(previous => [...previous, {
        role: "assistant",
        text: result.reply,
        products: result.matchedProducts,
        ticketSubject: result.needsEmailEscalation ? (result.suggestedSubject || message) : undefined,
        ticketQuestion: result.needsEmailEscalation ? message : undefined,
        actions: result.actions?.length ? result.actions : result.directionsUrl
          ? [{ kind: "link", label: "Google Maps", href: result.directionsUrl }]
          : result.pickup ? [{ kind: "link", label: english ? "Order for pickup" : "Pedir para recoger", href: publicPages.menu[english ? "en" : "es"] }] : [],
      }]);
    } catch {
      setMessages(previous => [...previous, { role: "assistant", text: english ? "I couldn’t get a reply. Try again or leave the team a message." : "No pude responder. Inténtalo otra vez o deja tu pregunta al equipo.", ticketSubject: message, ticketQuestion: message }]);
    } finally {
      setPending(false);
    }
  }

  function openTicket(suggestedSubject = "", originalQuestion = "") {
    setAsset(undefined);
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

  function renderAction(action: AssistantAction, index: number, message: ChatMessage) {
    const { kind, label, href } = action;
    if (kind === "tour") return onTour && <button type="button" key={index} onClick={onTour}>
      <Route size={16} aria-hidden="true" />{label}
    </button>;
    if (kind === "question") return <button type="button" key={index} disabled={pending}
      onClick={() => ask(action.question || label, message)}>{label}</button>;
    if (!href) return null;
    if (kind === "link") {
      const external = href.startsWith("https://");
      const Arrow = external ? ArrowUpRight : ArrowRight;
      return <a key={index} href={href} onClick={followLink} target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}>{label}<Arrow size={16} aria-hidden="true" /></a>;
    }
    const Icon = kind === "video" ? Play : ImageIcon;
    return <button type="button" key={index} aria-label={label} aria-expanded={asset === action}
      onClick={() => setAsset(asset === action ? undefined : action)}>
      <Icon size={16} aria-hidden="true" />{kind === "video" ? "Video" : english ? "Photo" : "Foto"}
    </button>;
  }

  return view === "chat" ? (
    <>
      <div ref={log} tabIndex={0} role="region" aria-label={english ? "Chat history" : "Historial del chat"} className="rosi-history min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div role="log" aria-label={english ? "Conversation with Rosi" : "Conversación con Rosi"} className="rosi-log">
          {messages.length === 0 && <div className="rosi-welcome">
            <RosiPortrait pose="saludo" width={96} height={120} />
            <p>{context.greeting}</p>
            <span>{english ? "Ask for an idea within your budget, a photo or a video." : "Pídeme ideas según tu presupuesto, una foto o un video."}</span>
          </div>}
          {messages.map((message, index) => (
            <div key={index} ref={index === messages.length - 1 ? latestMessage : undefined}
              className="rosi-bubble" data-role={message.role} data-results={!!message.products?.length}>
              <span className="sr-only">{message.role === "user" ? (english ? "You" : "Tú") : "Rosi"}. </span>
              <p className="whitespace-pre-line wrap-anywhere text-base leading-relaxed">{message.text}</p>
              {!!message.products?.length && <Suggestions products={message.products} english={english} />}
              {!!message.actions?.length && <div className="rosi-actions">
                {message.actions.map((action, i) => renderAction(action, i, message))}
              </div>}
              {asset && isOpen && message.actions?.includes(asset) && <Attachment key={asset.href} action={asset} english={english} />}
              {message.ticketSubject && <button type="button" onClick={() => openTicket(message.ticketSubject, message.ticketQuestion)} className={pill + " mt-2"}>{english ? "Leave this message" : "Dejar esta consulta"}</button>}
            </div>
          ))}
          {pending && <p role="status" className="rosi-typing">{english ? "Rosi is typing" : "Rosi está escribiendo"} <i aria-hidden="true" /></p>}
        </div>
      </div>
      <QuickQuestions key={section} english={english} prompts={context.prompts} pending={pending} ask={ask} onMessage={() => openTicket()} />
      <form className="rosi-compose flex shrink-0 items-center gap-2 p-3" onSubmit={event => { event.preventDefault(); void ask(input); }}>
        <label className="sr-only" htmlFor="rosi-question">{english ? "Your question for Rosi" : "Tu pregunta para Rosi"}</label>
        <input ref={question} id="rosi-question" name="question" enterKeyHint="send" autoComplete="off" required maxLength={500} value={input} onChange={event => setInput(event.target.value)} placeholder={english ? "Type your question…" : "Escribe una pregunta…"} className={inputStyle + " min-w-0 flex-1"} />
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
  );
}
