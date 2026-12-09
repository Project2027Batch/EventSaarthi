import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { MessageSquare, Send } from "lucide-react";
import EmptyState from "./EmptyState";
import ErrorState from "./ErrorState";
import { SkeletonTable } from "./LoadingSkeleton";
import { useAuth } from "../../context/AuthContext";
import { TOKEN_STORAGE_KEY } from "../../services/api";
import { communicationService } from "../../services/communicationService";
import { formatDateTime, getApiErrorMessage } from "../../utils/formatters";

export default function MessagesWorkspace() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(async () => {
    setLoadingConvos(true);
    setError(null);
    try {
      const list = await communicationService.getConversations();
      const convos = Array.isArray(list) ? list : [];
      setConversations(convos);
      if (convos.length > 0 && !selectedConversationId) {
        setSelectedConversationId(convos[0]._id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load conversations."));
    } finally {
      setLoadingConvos(false);
    }
  }, [selectedConversationId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return undefined;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || "/";
    const socket = io(socketUrl, {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
    });
    socket.on("disconnect", () => {
      setSocketConnected(false);
    });
    socket.on("receive_message", (incoming) => {
      setMessages((prev) => {
        if (prev.some((m) => m._id === incoming._id)) return prev;
        if (incoming.conversationId !== selectedConversationId) return prev;
        return [...prev, incoming];
      });
      setConversations((prev) =>
        prev.map((c) =>
          c._id === incoming.conversationId
            ? { ...c, lastMessage: incoming.text || "Attachment", updatedAt: incoming.createdAt }
            : c,
        ),
      );
    });
    socket.on("message_error", (errPayload) => {
      setError(errPayload?.message || "Message delivery failed.");
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [selectedConversationId]);

  const loadMessages = useCallback(async (conversationId) => {
    if (!conversationId) return;
    setLoadingMessages(true);
    try {
      const data = await communicationService.getMessages(conversationId, { limit: 100 });
      setMessages(Array.isArray(data?.messages) ? data.messages : []);
      if (socketRef.current?.connected) {
        socketRef.current.emit("join_conversation", { conversationId });
        socketRef.current.emit("mark_read", { conversationId });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load messages."));
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (selectedConversationId) {
      loadMessages(selectedConversationId);
      if (socketRef.current?.connected) {
        socketRef.current.emit("join_conversation", { conversationId: selectedConversationId });
      }
    }
  }, [loadMessages, selectedConversationId, socketConnected]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const text = messageInput.trim();
    if (!text || !selectedConversationId || !socketRef.current) return;

    setSending(true);
    setError(null);
    socketRef.current.emit(
      "send_message",
      { conversationId: selectedConversationId, text },
      (ack) => {
        setSending(false);
        if (ack?.success) {
          setMessageInput("");
        } else {
          setError(ack?.message || "Failed to send message.");
        }
      },
    );
  };

  const currentUserId = user?.id || user?._id;
  const activeConversation = conversations.find((c) => c._id === selectedConversationId);

  const getOtherParticipant = (convo) => {
    const others = (convo?.participants || []).filter(
      (p) => (p._id || p) !== currentUserId,
    );
    return others[0] || convo?.participants?.[0] || { name: "Participant" };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Messages</h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time booking conversations automatically created when quotes are accepted.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
            socketConnected
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-50 text-slate-500"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${socketConnected ? "bg-emerald-500" : "bg-slate-400"}`}
          />
          {socketConnected ? "Live connected" : "Connecting..."}
        </span>
      </div>

      {error ? <ErrorState message={error} onRetry={loadConversations} /> : null}

      {loadingConvos ? (
        <SkeletonTable rows={4} columns={3} />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No active booking conversations yet"
          description="Conversations are created automatically once a customer accepts a vendor quote."
        />
      ) : (
        <div className="grid min-h-[520px] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
          <div className="border-b border-slate-200 lg:col-span-4 lg:border-r lg:border-b-0">
            <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Conversations ({conversations.length})
            </div>
            <div className="divide-y divide-slate-100">
              {conversations.map((convo) => {
                const other = getOtherParticipant(convo);
                const selected = convo._id === selectedConversationId;
                return (
                  <button
                    key={convo._id}
                    type="button"
                    onClick={() => setSelectedConversationId(convo._id)}
                    className={`w-full px-4 py-3.5 text-left transition ${
                      selected ? "bg-slate-100/90" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {other.name || "Conversation"}
                      </p>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {other.role || ""}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {convo.lastMessage || "Start chatting about your event booking"}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col lg:col-span-8">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <p className="text-sm font-semibold text-slate-900">
                {getOtherParticipant(activeConversation).name}
              </p>
              <p className="text-xs text-slate-500">
                {activeConversation?.bookingRef
                  ? `Booking Ref: ${activeConversation.bookingRef}`
                  : "Direct Booking Thread"}
              </p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-5" style={{ maxHeight: "390px" }}>
              {loadingMessages ? (
                <p className="text-center text-xs text-slate-500">Loading messages...</p>
              ) : messages.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  No messages yet. Say hello to coordinate your event details.
                </p>
              ) : (
                messages.map((msg) => {
                  const senderId = msg.senderId?._id || msg.senderId;
                  const isMine = senderId === currentUserId;
                  return (
                    <div
                      key={msg._id}
                      className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          isMine
                            ? "bg-[var(--es-indigo)] text-white"
                            : "border border-slate-200 bg-white text-slate-900"
                        }`}
                      >
                        {!isMine && msg.senderId?.name ? (
                          <p className="mb-0.5 text-[11px] font-semibold text-indigo-600">
                            {msg.senderId.name}
                          </p>
                        ) : null}
                        <p className="leading-relaxed">{msg.text}</p>
                      </div>
                      <span className="mt-1 text-[10px] text-slate-400">
                        {formatDateTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5"
            >
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder={
                  socketConnected
                    ? "Type a message..."
                    : "Waiting for real-time connection..."
                }
                disabled={!socketConnected || sending}
                className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-50"
              />
              <button
                type="submit"
                disabled={!socketConnected || sending || !messageInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
