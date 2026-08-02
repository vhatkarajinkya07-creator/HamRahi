import { useState, useRef, useEffect } from "react";
import { Send, X, Trash2 } from "lucide-react";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import { sendChatMessage } from "../../services/chatApi";
import { useTheme } from "../../context/ThemeContext";
import "./ChatWidget.css";

const SUGGESTIONS = [
  "Suggest a beach destination",
  "Plan a 5-day mountain trip",
  "What's trending this month?",
];

export default function ChatWidget() {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [showTeaser, setShowTeaser] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi, I'm DORA. I can help you find destinations or plan an itinerary." },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    const showTimer = setTimeout(() => setShowTeaser(true), 3000);
    const hideTimer = setTimeout(() => setShowTeaser(false), 10000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  function openChat() {
    setIsOpen(true);
    setShowTeaser(false);
  }

  async function handleSend(text) {
    const userMsg = { role: "user", content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsLoading(true);
    setError(null);

    try {
      const reply = await sendChatMessage(text, messages.slice(-10));
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setError("Couldn't reach the assistant. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleClear() {
    setMessages([{ role: "assistant", content: "Chat cleared. How can I help?" }]);
  }

  const showSuggestions = messages.length === 1 && !isLoading;

  return (
    <div className={theme === "dark" ? "chatwidget-dark" : "chatwidget-light"}>
      {isOpen && (
        <div className="chatwidget-backdrop" onClick={() => setIsOpen(false)}>
          <div className="chatwidget-panel" onClick={(e) => e.stopPropagation()}>
            <div className="chatwidget-panel-texture" />

            <div className="chatwidget-header">
              <div className="chatwidget-header-identity">
                <span className="chatwidget-node">
                  <span className="chatwidget-node-core" />
                </span>
                <div>
                  <div className="chatwidget-header-title">DORA</div>
                  <div className="chatwidget-header-subtitle">The Explorer</div>
                </div>
              </div>
              <div className="chatwidget-header-actions">
                <button className="chatwidget-icon-btn" onClick={handleClear} aria-label="Clear chat">
                  <Trash2 size={15} />
                </button>
                <button className="chatwidget-icon-btn" onClick={() => setIsOpen(false)} aria-label="Close chat">
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="chatwidget-messages" ref={scrollRef}>
              {messages.map((m, i) => (
                <ChatBubble key={i} role={m.role} content={m.content} />
              ))}

              {showSuggestions && (
                <div className="chatwidget-suggestions">
                  <div className="chatwidget-suggestions-label">Try asking</div>
                  {SUGGESTIONS.map((s) => (
                    <button key={s} className="chatwidget-chip" onClick={() => handleSend(s)}>
                      <span className="chatwidget-chip-dot" />
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {isLoading && (
                <div className="chatwidget-typing-row">
                  <span className="chatwidget-mini-node" />
                  <div className="chatwidget-typing">
                    <span /><span /><span />
                  </div>
                </div>
              )}
              {error && <div className="chatwidget-error">{error}</div>}
            </div>

            <ChatInput onSend={handleSend} disabled={isLoading} />
          </div>
        </div>
      )}

      <div className="chatwidget-wrapper">
        {!isOpen && showTeaser && (
          <div className="chatwidget-teaser" onClick={openChat}>
            <span>Need help planning your trip?</span>
            <button
              className="chatwidget-teaser-close"
              onClick={(e) => { e.stopPropagation(); setShowTeaser(false); }}
              aria-label="Dismiss"
            >
              <X size={12} />
            </button>
          </div>
        )}

        {!isOpen && (
          <button className="chatwidget-fab" onClick={openChat} aria-label="Open chat">
            <span className="chatwidget-fab-ring" />
            <Send size={19} strokeWidth={2} className="chatwidget-fab-icon" />
          </button>
        )}
      </div>
    </div>
  );
}