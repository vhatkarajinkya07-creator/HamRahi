export default function ChatBubble({ role, content }) {
  const isUser = role === "user";
  return (
    <div className={`chatwidget-bubble-row ${isUser ? "chatwidget-bubble-row-user" : ""}`}>
      <div className={`chatwidget-bubble ${isUser ? "chatwidget-bubble-user" : "chatwidget-bubble-assistant"}`}>
        {content}
      </div>
    </div>
  );
}