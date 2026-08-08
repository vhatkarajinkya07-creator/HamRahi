import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// Components
import GroupOverview from '../../components/GroupTrip/GroupOverview';
import GroupItinerary from '../../components/GroupTrip/GroupItinerary';
import GroupMap from '../../components/GroupTrip/GroupMap';
import GroupExpenses from '../../components/GroupTrip/GroupExpenses';
import GroupPolls from '../../components/GroupTrip/GroupPolls';
import GroupMembers from '../../components/GroupTrip/GroupMembers';

export default function GroupTripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [trip, setTrip] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const fetchTripDetails = async () => {
    try {
      const { data } = await api.get(`/group-trips/${id}`);
      setTrip(data.trip);
      setExpenses(data.expenses || []);
      setPolls(data.polls || []);
    } catch (err) {
      setError('Failed to load trip details. You might not have permission.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTripDetails();
    // In a real app, you might set up a polling interval here for updates
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-base)] flex justify-center items-center">
        <i className="pi pi-spin pi-compass text-6xl opacity-50" />
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen pt-28 px-4 flex justify-center bg-[var(--bg-base)]">
         <div className="bg-red-500/10 text-red-500 p-6 rounded-2xl max-w-lg w-full text-center font-bold">
           <i className="pi pi-exclamation-triangle text-3xl mb-4" />
           <p>{error || 'Trip not found'}</p>
           <button onClick={() => navigate('/group-trips')} className="mt-6 px-4 py-2 bg-red-500 text-white rounded-xl text-sm">Back to Group Trips</button>
         </div>
      </div>
    );
  }

  const isOrganizer = user && (trip.organizer._id === user._id || trip.organizer === user._id);

  const tabs = [
    { id: 'overview', icon: 'pi-home', label: 'Overview' },
    { id: 'itinerary', icon: 'pi-list', label: 'Itinerary' },
    { id: 'map', icon: 'pi-map', label: 'Map' },
    { id: 'expenses', icon: 'pi-wallet', label: 'Expenses' },
    { id: 'polls', icon: 'pi-chart-bar', label: 'Polls' },
    { id: 'members', icon: 'pi-users', label: 'Members' }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview': return <GroupOverview trip={trip} expenses={expenses} isOrganizer={isOrganizer} onUpdate={fetchTripDetails} />;
      case 'itinerary': return <GroupItinerary trip={trip} onUpdate={fetchTripDetails} isOrganizer={isOrganizer} />;
      case 'map': return <GroupMap trip={trip} />;
      case 'expenses': return <GroupExpenses trip={trip} expenses={expenses} onUpdate={fetchTripDetails} />;
      case 'polls': return <GroupPolls trip={trip} polls={polls} onUpdate={fetchTripDetails} />;
      case 'members': return <GroupMembers trip={trip} onUpdate={fetchTripDetails} isOrganizer={isOrganizer} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans flex flex-col">
      {/* Header */}
      <div className="relative w-full h-[300px] md:h-[400px]">
        <img src={trip.heroImage || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1'} alt={trip.destination} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="absolute top-24 left-4">
           <button onClick={() => navigate('/group-trips')} className="px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white font-bold text-sm hover:bg-white/20 transition-colors flex items-center gap-2">
             <i className="pi pi-arrow-left" /> Back
           </button>
        </div>
        <div className="absolute bottom-8 left-4 md:left-8 right-4 md:right-8 flex justify-between items-end">
          <div>
            <h1 className="text-4xl md:text-6xl font-black text-white leading-none mb-2">{trip.name}</h1>
            <div className="flex flex-wrap gap-4 text-white/80 font-bold text-sm">
              <span><i className="pi pi-map-marker" /> {trip.destination}</span>
              <span><i className="pi pi-calendar" /> {trip.startDate} — {trip.endDate}</span>
              <span><i className="pi pi-users" /> {trip.members?.length} Travellers</span>
            </div>
          </div>
          <button 
             onClick={() => {
                navigator.clipboard.writeText(trip.inviteCode);
                alert(`Invite code ${trip.inviteCode} copied!`);
             }}
             className="px-5 py-3 bg-[var(--theme-primary)] text-white rounded-xl font-black uppercase tracking-wider hover:bg-[var(--theme-primary)]/90 transition-colors shadow-lg hidden md:block"
          >
            Invite Code: {trip.inviteCode}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-[1400px] mx-auto w-full px-4 md:px-8 py-8 flex flex-col">
        
        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto hide-scrollbar gap-2 mb-8 pb-2 border-b border-[var(--border-subtle)]">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-5 py-3 rounded-xl font-bold text-sm whitespace-nowrap flex items-center gap-2 transition-colors
                ${activeTab === tab.id ? 'bg-[var(--text-primary)] text-[var(--bg-base)]' : 'bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'}`}
            >
              <i className={`pi ${tab.icon}`} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Dynamic Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex-1"
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
