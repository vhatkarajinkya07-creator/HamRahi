import ReactMarkdown from 'react-markdown';

export default function ChatBubble({ role, content, funMode }) {
  const isUser = role === "user";
  return (
    <div className={`chatwidget-bubble-row ${isUser ? "chatwidget-bubble-row-user" : ""}`}>
      {!isUser && (
        funMode ? (
          <img src="/dora-avatar.jpg" alt="Dora" className="chatwidget-bubble-avatar" />
        ) : (
          <span className="chatwidget-mini-node" />
        )
      )}
      <div className={`chatwidget-bubble ${isUser ? "chatwidget-bubble-user" : "chatwidget-bubble-assistant"}`}>
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
    </div>
  );
}