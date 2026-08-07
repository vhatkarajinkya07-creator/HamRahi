import api from "./api"; // your existing axios instance

export async function sendChatMessage(message, history, funMode) {
  const res = await api.post("/chat", { message, history, funMode });
  return res.data.reply;
}