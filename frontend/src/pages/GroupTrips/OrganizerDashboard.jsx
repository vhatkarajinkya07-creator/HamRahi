import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function OrganizerDashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await axios.get(`${API_URL}/group-trips/organizer/requests`, { withCredentials: true });
      setRequests(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (requestId, status) => {
    try {
      await axios.patch(`${API_URL}/group-trips/request/${requestId}/status`, { status }, { withCredentials: true });
      setRequests(requests.filter(r => r._id !== requestId));
    } catch (err) {
      console.error("Failed to update status");
    }
  };

  if (loading) return <div className="pt-32 text-center text-(--text-primary)"><i className="pi pi-spinner pi-spin text-3xl"></i></div>;

  return (
    <div className="min-h-screen pt-24 pb-32 bg-(--bg-base)">
      <div className="max-w-4xl mx-auto px-4">
        
        <h1 className="text-3xl font-extrabold text-(--text-primary) mb-8">Organizer Dashboard</h1>

        <div className="bg-(--bg-surface) rounded-3xl p-6 border border-(--border-subtle) shadow-sm">
          <h2 className="text-xl font-bold mb-6 text-(--text-primary)">Pending Join Requests</h2>
          
          {requests.length === 0 ? (
            <div className="text-center py-12 text-(--text-secondary)">
              <i className="pi pi-check-circle text-4xl opacity-50 mb-3"></i>
              <p>You have no pending requests.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map(req => (
                <div key={req._id} className="flex flex-col md:flex-row gap-4 items-center justify-between p-4 bg-(--bg-base) border border-(--border-subtle) rounded-2xl">
                  <div className="flex items-center gap-4">
                    <img 
                      src={req.user?.profilePicture?.url || "https://via.placeholder.com/50"} 
                      alt={req.user?.name} 
                      className="w-12 h-12 rounded-full object-cover border border-(--border-subtle)"
                    />
                    <div>
                      <h3 className="font-bold text-(--text-primary)">{req.fullName} <span className="text-sm font-medium text-(--text-secondary)">({req.age}, {req.gender})</span></h3>
                      <p className="text-sm text-(--text-secondary)">Wants to join: <Link to={`/group-trips/${req.trip?._id}`} className="font-bold hover:underline">{req.trip?.title}</Link></p>
                      <p className="text-xs text-(--text-secondary) mt-1 italic line-clamp-1">"{req.reasonForJoining}"</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 w-full md:w-auto">
                    <button 
                      onClick={() => handleAction(req._id, 'rejected')}
                      className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-red-500/10 text-red-500 font-bold hover:bg-red-500/20 transition-colors"
                    >
                      Decline
                    </button>
                    <button 
                      onClick={() => handleAction(req._id, 'accepted')}
                      className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-green-500/10 text-green-500 font-bold hover:bg-green-500/20 transition-colors"
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
