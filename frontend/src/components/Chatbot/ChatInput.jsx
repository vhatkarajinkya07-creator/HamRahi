import { useState } from "react";
import { Send } from "lucide-react";

export default function ChatInput({ onSend, disabled, funMode }) {
  const [value, setValue] = useState("");

  function handleSubmit() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="chatwidget-input-row">
      <textarea
        className="chatwidget-textarea"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={funMode ? "Tell Dora where you wanna go! 🗺️" : "Ask about destinations, plan a trip..."}
        rows={1}
        disabled={disabled}
      />
      <button
        className="chatwidget-send-btn"
        onClick={handleSubmit}
        disabled={disabled || !value.trim()}
        aria-label="Send message"
      >
        <Send size={18} />
      </button>
    </div>
  );
}