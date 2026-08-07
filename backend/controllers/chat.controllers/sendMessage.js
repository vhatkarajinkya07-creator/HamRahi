const { getChatReply } = require("../../services/ai.service");

const sendMessage = async (req, res) => {
  try {
    const { message, history, funMode } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required." });
    }

    // Frontend sends plain {role, content} — convert to Gemini's {role, parts} format.
    // Gemini uses "model" instead of "assistant" for the AI's role.
    const firstUserIndex = (history || []).findIndex((h) => h.role === "user");
    const trimmedHistory = firstUserIndex === -1 ? [] : history.slice(firstUserIndex);

    const geminiHistory = trimmedHistory.map((h) => ({
    role: h.role === "assistant" ? "model" : "user",
    parts: [{ text: h.content }],
    }));
    const reply = await getChatReply(message.trim(), geminiHistory, funMode);

    return res.json({ reply });
  } catch (err) {
    console.error("Chat sendMessage error:", err);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
};

module.exports = sendMessage;