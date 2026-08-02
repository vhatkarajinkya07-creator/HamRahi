import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Trash2 } from "lucide-react";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import { sendChatMessage } from "../../services/chatApi";
import { useTheme } from "../../context/ThemeContext";
import "./ChatWidget.css";

export default function ChatWidget() {
  const { theme } = useTheme() // expects "light" | "dark"
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! I can help you find destinations or plan your itinerary. What are you looking for?" },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isLoading]);

  async function handleSend(text) {
    const userMsg = { role: "user", content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsLoading(true);
    setError(null);

    try {
      const reply = await sendChatMessage(text, nextMessages.slice(-10));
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

  return (
    <div className={`chatwidget-wrapper ${theme === "dark" ? "chatwidget-dark" : "chatwidget-light"}`}>
      {isOpen && (
        <div className="chatwidget-panel">
          <div className="chatwidget-header">
            <span className="chatwidget-header-title">Ask Humrahi</span>
            <div className="chatwidget-header-actions">
              <button className="chatwidget-icon-btn" onClick={handleClear} aria-label="Clear chat">
                <Trash2 size={16} />
              </button>
              <button className="chatwidget-icon-btn" onClick={() => setIsOpen(false)} aria-label="Close chat">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="chatwidget-messages" ref={scrollRef}>
            {messages.map((m, i) => (
              <ChatBubble key={i} role={m.role} content={m.content} />
            ))}
            {isLoading && (
              <div className="chatwidget-typing">
                <span /><span /><span />
              </div>
            )}
            {error && <div className="chatwidget-error">{error}</div>}
          </div>

          <ChatInput onSend={handleSend} disabled={isLoading} />
        </div>
      )}

      <button
        className="chatwidget-fab"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>
    </div>
  );
}