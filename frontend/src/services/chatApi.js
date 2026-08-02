import api from "./api"; // your existing axios instance

export async function sendChatMessage(message, history) {
  const res = await api.post("/chat", { message, history });
  return res.data.reply;
}