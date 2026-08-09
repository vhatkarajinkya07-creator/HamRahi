import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function GroupTrips() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const { data } = await api.get('/group-trips');
        setTrips(data.trips || []);
      } catch (error) {
        console.error("Failed to fetch group trips", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();
  }, []);

  const getDaysCountdown = (dateString) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateString);
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  return (
    <div className="min-h-screen pt-28 pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto bg-transparent text-[var(--text-primary)] font-sans">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-12">
        <div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-none mb-2">Group Trips.</h1>
          <p className="text-[var(--text-secondary)] font-bold tracking-wide">Plan Together. Travel Together.</p>
        </div>
        <div className="flex gap-4 flex-wrap">
          <button 
            onClick={() => navigate('/group-trips/join/')} // Will require user to enter code in a modal or direct route
            className="px-6 py-3.5 border-2 border-[var(--theme-primary)] text-[var(--theme-primary)] rounded-xl font-black tracking-wider uppercase hover:bg-[var(--theme-primary)] hover:text-white transition-colors"
          >
            Join a Trip
          </button>
          <button 
            onClick={() => navigate('/group-trips/create')}
            className="px-6 py-3.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black tracking-wider uppercase hover:scale-105 transition-transform duration-300"
          >
            Create Group Trip
          </button>
        </div>
      </motion.div>
      
      {loading ? (
        <div className="flex justify-center py-20">
          <i className="pi pi-spin pi-compass text-6xl opacity-50" />
        </div>
      ) : trips.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-24 rounded-3xl bg-white/10 dark:bg-black/20 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          <i className="pi pi-users text-5xl opacity-30 mb-4 block" />
          <h3 className="text-xl font-bold mb-2">Your next adventure doesn't have to be planned alone.</h3>
          <p className="text-[var(--text-secondary)] text-sm mb-6 max-w-sm mx-auto">Create a group trip or join one with an invite code.</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map((trip) => (
            <motion.div 
              key={trip._id}
              whileHover={{ y: -5 }}
              onClick={() => navigate(`/group-trips/${trip._id}`)}
              className="p-6 rounded-3xl bg-white/10 dark:bg-black/20 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)] flex flex-col gap-6 hover:shadow-2xl hover:border-white/40 dark:hover:border-white/20 transition-all cursor-pointer group"
            >
              <div className="relative">
                <img src={trip.heroImage || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'} alt={trip.destination} className="w-full h-48 object-cover rounded-2xl border border-[var(--border-subtle)]" />
                <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10 text-white text-[10px] font-black uppercase tracking-widest">
                  {trip.status}
                </div>
              </div>
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-2xl font-black group-hover:text-[var(--theme-primary)] transition-colors">{trip.name}</h2>
                  <span className="bg-[var(--bg-surface-raised)] px-3 py-1 rounded-full text-xs font-bold shrink-0">{getDaysCountdown(trip.startDate)} days left</span>
                </div>
                <p className="text-[var(--text-secondary)] text-sm mb-4"><i className="pi pi-map-marker" /> {trip.destination}</p>
                <div className="flex items-center gap-2 mb-2">
                  <i className="pi pi-users text-[var(--theme-primary)]" />
                  <span className="text-sm font-bold">{trip.members?.length || 1} Travellers</span>
                </div>
                {trip.estimatedBudget > 0 && (
                  <div className="flex items-center gap-2">
                    <i className="pi pi-wallet text-[var(--theme-primary)]" />
                    <span className="text-sm font-bold">₹{trip.estimatedBudget.toLocaleString()} Budget</span>
                  </div>
                )}
              </div>
              <div className="mt-auto pt-4 border-t border-[var(--border-subtle)] flex justify-between items-center text-xs font-bold text-[var(--text-secondary)]">
                <span>{trip.startDate} — {trip.endDate}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
