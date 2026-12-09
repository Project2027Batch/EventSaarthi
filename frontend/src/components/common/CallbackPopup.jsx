import { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, X } from "lucide-react";
import { communicationService } from "../../services/communicationService";
import { getApiErrorMessage } from "../../utils/formatters";

const SUPPORT_PHONE_DISPLAY = "+91 79030 63561";
const SUPPORT_PHONE_TEL = "tel:+917903063561";
const SUPPORT_WHATSAPP_NUMBER = "917903063561";

const INITIAL_FORM = {
  name: "",
  phone: "",
  eventType: "Wedding",
  city: "",
  preferredTime: "Afternoon (1 PM - 5 PM)",
  notes: "",
};

const QUICK_PROMPTS = [
  "How do I book a vendor?",
  "How do vendor quotes work?",
  "How can vendors join?",
  "Contact details",
];

function getBotReply(rawMessage) {
  const text = rawMessage.toLowerCase();

  if (
    text.includes("vendor") &&
    (text.includes("join") || text.includes("register") || text.includes("partner"))
  ) {
    return {
      text: "Vendors can register directly via Vendor Sign Up, set up their services and pricing, and start receiving enquiries once verified.",
      linkTo: "/register?role=VENDOR",
      linkLabel: "Vendor Sign Up",
    };
  }

  if (
    text.includes("quote") ||
    text.includes("price") ||
    text.includes("cost") ||
    text.includes("budget")
  ) {
    return {
      text: "Open any vendor profile in the Marketplace and click Send Enquiry. Vendors send itemized quotes directly to your dashboard.",
      linkTo: "/vendors",
      linkLabel: "Browse Marketplace",
    };
  }

  if (
    text.includes("book") ||
    text.includes("service") ||
    text.includes("photographer") ||
    text.includes("caterer") ||
    text.includes("venue") ||
    text.includes("decor")
  ) {
    return {
      text: "Browse Photographers, Caterers, Decorators, Venues, Makeup Artists, DJs, and Transportation filtered by city.",
      linkTo: "/vendors",
      linkLabel: "Explore Vendors",
    };
  }

  if (
    text.includes("contact") ||
    text.includes("phone") ||
    text.includes("call") ||
    text.includes("whatsapp") ||
    text.includes("email") ||
    text.includes("support")
  ) {
    return {
      text: `You can call or WhatsApp ${SUPPORT_PHONE_DISPLAY}, email eventshaarthi@gmail.com, or request a callback right here.`,
      switchTab: "callback",
      switchLabel: "Open Call & Callback",
    };
  }

  return {
    text: `I can help with finding vendors, quotes, or vendor sign-up. You can also call or WhatsApp us on ${SUPPORT_PHONE_DISPLAY}.`,
    linkTo: "/vendors",
    linkLabel: "Open Marketplace",
  };
}

export default function CallbackPopup({ open: controlledOpen, onOpenChange }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("chatbot");

  const isControlled = typeof controlledOpen === "boolean";
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setOpen = (next) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const [whatsappMessage, setWhatsappMessage] = useState(
    "Hi EventSaarthi, I would like help planning an event."
  );

  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "bot",
      text: "Hi! Welcome to EventSaarthi. Ask a question below, request a call, or connect on WhatsApp.",
    },
  ]);

  const handleSubmitCallback = async (event) => {
    event.preventDefault();
    setError("");

    const digits = form.phone.replace(/\D/g, "");
    if (!form.name.trim() || digits.length < 10) {
      setError("Enter your name and a 10-digit phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await communicationService.submitCallbackRequest({
        name: form.name.trim(),
        phone: `+91${digits.slice(-10)}`,
        eventType: form.eventType,
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        preferredTime: form.preferredTime,
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
      });
      setSubmittedRecord(created);
      setForm(INITIAL_FORM);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to submit request."));
    } finally {
      setSubmitting(false);
    }
  };

  const sendChatMessage = (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const reply = getBotReply(trimmed);
    const stamp = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: `u-${stamp}`, sender: "user", text: trimmed },
      { id: `b-${stamp}`, sender: "bot", ...reply },
    ]);
    setChatInput("");
  };

  const handleChatSubmit = (event) => {
    event.preventDefault();
    sendChatMessage(chatInput);
  };

  const whatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    whatsappMessage.trim() || "Hi EventSaarthi, I need help with an event."
  )}`;

  return (
    <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end">
      {isOpen ? (
        <div
          role="dialog"
          aria-label="EventSaarthi Support Chat"
          className="mb-3 w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[360px]"
        >
          <div className="flex items-center justify-between bg-[#ad6d6d] px-4 py-3.5 text-white">
            <div>
              <h3 className="text-sm font-semibold">EventSaarthi Assistant</h3>
              <p className="text-[11px] text-white/85">
                Chat, Call ({SUPPORT_PHONE_DISPLAY}) &amp; WhatsApp
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat widget"
              className="rounded-lg p-1.5 text-white/85 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1 text-xs font-medium">
            {[
              { key: "chatbot", label: "Chat" },
              { key: "callback", label: "Call" },
              { key: "whatsapp", label: "WhatsApp" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-lg py-1.5 transition ${
                  activeTab === tab.key
                    ? "bg-white font-semibold text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "chatbot" ? (
            <div className="flex h-[350px] flex-col">
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.sender === "user"
                        ? "ml-auto rounded-br-sm bg-[#ad6d6d] text-white"
                        : "rounded-bl-sm bg-slate-100 text-slate-800"
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.linkTo ? (
                      <Link
                        to={msg.linkTo}
                        onClick={() => setOpen(false)}
                        className="mt-1.5 inline-block font-semibold text-[#ad6d6d] underline underline-offset-2"
                      >
                        {msg.linkLabel} →
                      </Link>
                    ) : null}
                    {msg.switchTab ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab(msg.switchTab)}
                        className="mt-1.5 block font-semibold text-[#ad6d6d] underline underline-offset-2"
                      >
                        {msg.switchLabel} →
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3 py-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendChatMessage(prompt)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form onSubmit={handleChatSubmit} className="flex gap-2 border-t border-slate-200 p-3">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#ad6d6d] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#995c5c]"
                >
                  Send
                </button>
              </form>
            </div>
          ) : null}

          {activeTab === "callback" ? (
            submittedRecord ? (
              <div className="space-y-4 p-5">
                <div>
                  <p className="text-sm font-semibold text-slate-950">Callback scheduled</p>
                  <p className="mt-1 text-xs text-slate-600">
                    We will call {submittedRecord.phone} shortly.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSubmittedRecord(null)}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    New Request
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setOpen(false);
                    }}
                    className="flex-1 rounded-lg bg-slate-950 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4">
                <a
                  href={SUPPORT_PHONE_TEL}
                  className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  <span>Call Directly</span>
                  <span className="font-semibold text-[#ad6d6d]">{SUPPORT_PHONE_DISPLAY}</span>
                </a>

                <form onSubmit={handleSubmitCallback} className="space-y-2.5">
                  {error ? (
                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {error}
                    </p>
                  ) : null}

                  <div>
                    <label className="block text-xs font-medium text-slate-600">Name</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Full name"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600">Phone</label>
                    <div className="mt-1 flex items-center overflow-hidden rounded-lg border border-slate-200">
                      <span className="border-r border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        value={form.phone}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                          }))
                        }
                        placeholder="10-digit number"
                        className="w-full px-3 py-1.5 text-xs text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600">Event</label>
                      <select
                        value={form.eventType}
                        onChange={(e) => setForm((p) => ({ ...p, eventType: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="Wedding">Wedding</option>
                        <option value="Birthday">Birthday</option>
                        <option value="Corporate">Corporate</option>
                        <option value="Private Party">Private Party</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600">City</label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                        placeholder="City"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600">Notes</label>
                    <textarea
                      rows={2}
                      value={form.notes}
                      onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Optional details"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#995c5c] disabled:opacity-60"
                  >
                    {submitting ? "Sending..." : "Request Callback"}
                  </button>
                </form>
              </div>
            )
          ) : null}

          {activeTab === "whatsapp" ? (
            <div className="space-y-3 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-950">WhatsApp Chat</p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Message our team directly on {SUPPORT_PHONE_DISPLAY}.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">Message</label>
                <textarea
                  rows={3}
                  value={whatsappMessage}
                  onChange={(e) => setWhatsappMessage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-xl bg-[#ad6d6d] px-4 py-2.5 text-center text-xs font-semibold text-white transition hover:bg-[#995c5c]"
              >
                Open WhatsApp Chat
              </a>
            </div>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close EventSaarthi chat" : "Open EventSaarthi chat"}
        className="flex h-13 w-13 items-center justify-center rounded-full bg-slate-950 text-white shadow-xl ring-2 ring-white/85 transition hover:scale-105 hover:bg-slate-800"
      >
        {isOpen ? (
          <X className="h-5 w-5" strokeWidth={2} />
        ) : (
          <MessageCircle className="h-5 w-5" strokeWidth={2} />
        )}
      </button>
    </div>
  );
}
