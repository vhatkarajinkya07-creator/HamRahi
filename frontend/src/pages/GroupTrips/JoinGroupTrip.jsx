import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../../services/api';

export default function JoinGroupTrip() {
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  
  // Also support manual input if no inviteCode in URL
  const [manualCode, setManualCode] = useState(inviteCode || '');

  useEffect(() => {
    if (inviteCode) {
      fetchInviteDetails(inviteCode);
    } else {
      setLoading(false);
    }
  }, [inviteCode]);

  const fetchInviteDetails = async (code) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/group-trips/invite/${code}`);
      setTrip(data.trip);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired invite code');
      setTrip(null);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!trip && !manualCode) return;
    
    const codeToUse = trip ? inviteCode : manualCode;
    
    setJoining(true);
    setError('');
    try {
      const { data } = await api.post('/group-trips/join', { inviteCode: codeToUse });
      // Redirect to trip detail
      navigate(`/group-trips/${data.tripId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join group trip');
      setJoining(false);
    }
  };

  const handleManualSearch = (e) => {
    e.preventDefault();
    if(manualCode.trim()) {
       navigate(`/group-trips/join/${manualCode.trim()}`);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-32 px-4 bg-transparent text-[var(--text-primary)] flex items-center justify-center font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="bg-white/10 dark:bg-black/20 backdrop-blur-xl p-8 rounded-[32px] border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)] relative overflow-hidden">
          
          <h1 className="text-3xl font-black text-center mb-2">Join a Trip</h1>
          <p className="text-[var(--text-secondary)] text-center text-sm font-bold mb-8">Enter an invite code to travel together</p>

          {loading ? (
             <div className="flex justify-center py-8">
               <i className="pi pi-spin pi-spinner text-3xl opacity-50" />
             </div>
          ) : trip ? (
            <div className="space-y-6">
               <div className="relative h-48 rounded-2xl overflow-hidden border border-[var(--border-subtle)]">
                 <img src={trip.heroImage || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1'} alt={trip.destination} className="w-full h-full object-cover" />
                 <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                 <div className="absolute bottom-4 left-4 right-4">
                   <h2 className="text-2xl font-black text-white">{trip.name}</h2>
                   <p className="text-white/80 font-bold text-sm"><i className="pi pi-map-marker"/> {trip.destination}</p>
                 </div>
               </div>

               <div className="bg-[var(--bg-base)] p-4 rounded-2xl border border-[var(--border-subtle)]">
                 <p className="text-sm text-[var(--text-secondary)] font-bold mb-1">Organized by</p>
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[var(--theme-primary)] text-white flex items-center justify-center font-bold">
                       {trip.organizer?.name?.charAt(0) || 'U'}
                    </div>
                    <span className="font-bold">{trip.organizer?.name}</span>
                 </div>
               </div>
               
               {error && <p className="text-red-500 text-sm font-bold text-center bg-red-500/10 p-3 rounded-xl">{error}</p>}

               <button 
                  onClick={handleJoin}
                  disabled={joining}
                  className="w-full py-4 bg-[var(--theme-primary)] text-white rounded-xl font-black uppercase tracking-wider hover:scale-[1.02] transition-transform flex justify-center items-center gap-2"
               >
                 {joining ? <i className="pi pi-spin pi-spinner" /> : <i className="pi pi-check" />}
                 {joining ? 'Joining...' : 'Join Group Trip'}
               </button>
               
               <button onClick={() => navigate('/group-trips')} className="w-full text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-center mt-4">
                 Cancel
               </button>
            </div>
          ) : (
            <form onSubmit={handleManualSearch} className="space-y-6">
              <div>
                <label className="block text-sm font-bold mb-2">Invite Code</label>
                <input 
                  type="text" 
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HR-A1B2C3" 
                  className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-4 font-bold text-center tracking-widest uppercase focus:border-[var(--theme-primary)] focus:outline-none transition-colors"
                  required
                />
              </div>
              
              {error && <p className="text-red-500 text-sm font-bold text-center bg-red-500/10 p-3 rounded-xl">{error}</p>}

              <button 
                type="submit"
                className="w-full py-4 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black uppercase tracking-wider hover:bg-[var(--theme-primary)] hover:text-white transition-colors"
              >
                Find Trip
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
