import { useState, useEffect } from "react";
import axios from "axios";
import { formatDistanceToNow } from "date-fns";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function TripDiscussion({ tripId, isMember }) {
  const [activeChannel, setActiveChannel] = useState("general"); // general, questions, announcements
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isMember) {
      fetchMessages();
    }
  }, [tripId, activeChannel, isMember]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/group-trips/${tripId}/discussion?channel=${activeChannel}`, { withCredentials: true });
      setMessages(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    try {
      const res = await axios.post(`${API_URL}/group-trips/${tripId}/discussion`, {
        channel: activeChannel,
        content: newMessage
      }, { withCredentials: true });
      
      setMessages(prev => [...prev, res.data]);
      setNewMessage("");
    } catch (err) {
      console.error("Failed to post message", err);
    }
  };

  if (!isMember) {
    return (
      <div className="bg-(--bg-surface)/40 border border-(--border-subtle) rounded-2xl p-8 text-center mt-12">
        <i className="pi pi-lock text-3xl text-(--text-secondary) mb-3"></i>
        <h3 className="font-bold text-lg mb-1 text-(--text-primary)">Group Discussion</h3>
        <p className="text-(--text-secondary) text-sm">Join this trip to participate in the planning and discussion.</p>
      </div>
    );
  }

  return (
    <div className="mt-12 bg-(--bg-surface)/60 backdrop-blur-md rounded-3xl border border-(--border-subtle) overflow-hidden shadow-sm flex flex-col h-[500px]">
      
      {/* Header Tabs */}
      <div className="flex border-b border-(--border-subtle) bg-(--bg-surface)">
        {['general', 'questions', 'announcements'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveChannel(tab)}
            className={`flex-1 py-4 text-sm font-bold capitalize transition-colors ${
              activeChannel === tab 
                ? "text-(--text-primary) border-b-2 border-(--text-primary)" 
                : "text-(--text-secondary) hover:text-(--text-primary)"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <i className="pi pi-spinner pi-spin text-2xl text-(--text-primary)"></i>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-full text-(--text-secondary)">
            <i className="pi pi-comments text-4xl opacity-50 mb-3"></i>
            <p>No messages in {activeChannel} yet.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg._id} className="flex gap-3">
              <img 
                src={msg.author?.profilePicture?.url || "https://via.placeholder.com/30"} 
                alt={msg.author?.name} 
                className="w-8 h-8 rounded-full mt-1 object-cover"
              />
              <div className="bg-(--bg-base) border border-(--border-subtle) p-3 rounded-2xl rounded-tl-sm max-w-[85%]">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-sm text-(--text-primary)">{msg.author?.name || msg.author?.username}</span>
                  <span className="text-[10px] text-(--text-secondary)">
                    {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                  </span>
                  {msg.isPinned && <i className="pi pi-thumbtack text-[10px] text-blue-500"></i>}
                </div>
                <p className="text-sm text-(--text-primary) whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input Area */}
      <div className="p-3 bg-(--bg-surface) border-t border-(--border-subtle)">
        <form onSubmit={handleSendMessage} className="relative">
          <input 
            type="text" 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={`Message ${activeChannel}...`}
            className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-full py-3 pl-4 pr-12 focus:outline-none focus:border-(--text-primary) text-sm text-(--text-primary)"
          />
          <button 
            type="submit"
            disabled={!newMessage.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-(--text-primary) text-(--bg-base) flex items-center justify-center disabled:opacity-50"
          >
            <i className="pi pi-send text-xs"></i>
          </button>
        </form>
      </div>

    </div>
  );
}
