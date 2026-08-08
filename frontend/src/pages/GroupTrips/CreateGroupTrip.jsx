import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export default function CreateGroupTrip() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    destination: '',
    placeId: 'dummy_place_id', // Would come from Google Places API ideally
    startDate: '',
    endDate: '',
    maxMembers: 10,
    estimatedBudget: 0,
    budgetBreakdown: {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      miscellaneous: 0
    },
    travelPreferences: [],
    daysCount: 0
  });

  const preferencesOptions = ['Adventure', 'Relaxed', 'Sightseeing', 'Food', 'Nature', 'Nightlife', 'Heritage', 'Photography', 'Shopping', 'Budget', 'Luxury', 'Road Trip'];

  const handleNext = () => setStep(prev => prev + 1);
  const handleBack = () => setStep(prev => prev - 1);

  const calculateDaysCount = (start, end) => {
    if(!start || !end) return 0;
    const s = new Date(start);
    const e = new Date(end);
    return Math.ceil((e - s) / (1000 * 60 * 60 * 24)) + 1;
  };

  const handleCreate = async () => {
    setLoading(true);
    setError('');
    try {
      const days = calculateDaysCount(formData.startDate, formData.endDate);
      const dataToSubmit = {
        ...formData,
        daysCount: days > 0 ? days : 1,
        heroImage: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80',
        days: Array.from({length: days > 0 ? days : 1}).map((_, i) => ({ day: i+1, title: `Day ${i+1}`, activities: [] }))
      };
      
      const { data } = await api.post('/group-trips', dataToSubmit);
      navigate(`/group-trips/${data.trip._id}`);
    } catch (err) {
      setError('Failed to create group trip');
      setLoading(false);
    }
  };

  const togglePreference = (pref) => {
    setFormData(prev => {
      const isSelected = prev.travelPreferences.includes(pref);
      if(isSelected) {
        return { ...prev, travelPreferences: prev.travelPreferences.filter(p => p !== pref) };
      }
      return { ...prev, travelPreferences: [...prev.travelPreferences, pref] };
    });
  };

  const calculateTotalBudget = (breakdown) => {
    return Object.values(breakdown).reduce((a, b) => Number(a) + Number(b), 0);
  };

  return (
    <div className="min-h-screen pt-28 pb-32 px-4 max-w-3xl mx-auto bg-[var(--bg-base)] text-[var(--text-primary)] font-sans">
      <div className="mb-8">
        <button onClick={() => step > 1 ? handleBack() : navigate('/group-trips')} className="text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-6 flex items-center gap-2">
          <i className="pi pi-arrow-left" /> Back
        </button>
        <h1 className="text-4xl font-black mb-2">Create Group Trip</h1>
        <div className="flex gap-2 mt-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`h-2 flex-1 rounded-full ${step >= i ? 'bg-[var(--theme-primary)]' : 'bg-[var(--border-subtle)]'}`} />
          ))}
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] p-6 md:p-10 rounded-[32px] shadow-sm border border-[var(--border-subtle)]">
        {error && <div className="bg-red-500/10 text-red-500 p-4 rounded-xl font-bold mb-6">{error}</div>}

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <h2 className="text-2xl font-black mb-6">The Basics</h2>
              <div>
                <label className="block text-sm font-bold mb-2">Trip Name</label>
                <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-4 font-bold focus:border-[var(--theme-primary)] focus:outline-none" placeholder="e.g. Manali Escape" />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Destination</label>
                <input type="text" value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-4 font-bold focus:border-[var(--theme-primary)] focus:outline-none" placeholder="e.g. Manali, India" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold mb-2">Start Date</label>
                  <input type="date" value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-4 font-bold focus:border-[var(--theme-primary)] focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-2">End Date</label>
                  <input type="date" value={formData.endDate} onChange={e => setFormData({...formData, endDate: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-4 font-bold focus:border-[var(--theme-primary)] focus:outline-none" />
                </div>
              </div>
              <button onClick={handleNext} disabled={!formData.name || !formData.destination || !formData.startDate} className="w-full py-4 mt-4 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black uppercase tracking-wider disabled:opacity-50">Next Step</button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <h2 className="text-2xl font-black mb-6">Group Budget</h2>
              <div className="p-4 bg-[var(--theme-primary)]/10 border border-[var(--theme-primary)]/20 rounded-xl mb-6">
                <p className="text-sm font-bold text-[var(--theme-primary)]">Total Estimated Budget: ₹{calculateTotalBudget(formData.budgetBreakdown).toLocaleString()}</p>
              </div>
              {Object.keys(formData.budgetBreakdown).map(category => (
                <div key={category} className="flex items-center justify-between gap-4">
                  <label className="w-1/3 text-sm font-bold capitalize">{category}</label>
                  <div className="relative w-2/3">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[var(--text-secondary)]">₹</span>
                    <input type="number" min="0" value={formData.budgetBreakdown[category]} onChange={e => {
                      const newBreakdown = { ...formData.budgetBreakdown, [category]: Number(e.target.value) };
                      setFormData({...formData, budgetBreakdown: newBreakdown, estimatedBudget: calculateTotalBudget(newBreakdown)});
                    }} className="w-full pl-8 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 font-bold focus:border-[var(--theme-primary)] focus:outline-none" />
                  </div>
                </div>
              ))}
              <button onClick={handleNext} className="w-full py-4 mt-8 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black uppercase tracking-wider">Next Step</button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <h2 className="text-2xl font-black mb-6">Travel Preferences</h2>
              <p className="text-[var(--text-secondary)] text-sm mb-4 font-bold">Select the vibes for this trip to help with itinerary suggestions.</p>
              
              <div className="flex flex-wrap gap-3">
                {preferencesOptions.map(pref => (
                  <button 
                    key={pref} 
                    onClick={() => togglePreference(pref)}
                    className={`px-4 py-2 rounded-full font-bold text-sm border-2 transition-all ${formData.travelPreferences.includes(pref) ? 'bg-[var(--theme-primary)] border-[var(--theme-primary)] text-white' : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--theme-primary)]/50'}`}
                  >
                    {pref}
                  </button>
                ))}
              </div>

              <button onClick={handleNext} className="w-full py-4 mt-8 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-black uppercase tracking-wider">Final Step</button>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <h2 className="text-2xl font-black mb-6">Group Setup</h2>
              
              <div>
                <label className="block text-sm font-bold mb-2">Maximum Group Size</label>
                <input type="number" min="2" max="50" value={formData.maxMembers} onChange={e => setFormData({...formData, maxMembers: Number(e.target.value)})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-4 font-bold focus:border-[var(--theme-primary)] focus:outline-none" />
              </div>

              <div className="bg-[var(--bg-base)] p-4 rounded-xl border border-[var(--border-subtle)] space-y-2">
                <h4 className="font-bold">Summary</h4>
                <p className="text-sm text-[var(--text-secondary)]">Trip: {formData.name}</p>
                <p className="text-sm text-[var(--text-secondary)]">Destination: {formData.destination}</p>
                <p className="text-sm text-[var(--text-secondary)]">Budget: ₹{formData.estimatedBudget.toLocaleString()}</p>
                <p className="text-sm text-[var(--text-secondary)]">Preferences: {formData.travelPreferences.join(', ') || 'None'}</p>
              </div>

              <button onClick={handleCreate} disabled={loading} className="w-full py-4 mt-8 bg-[var(--theme-primary)] text-white rounded-xl font-black uppercase tracking-wider hover:scale-[1.02] transition-transform flex justify-center items-center gap-2 shadow-lg shadow-[var(--theme-primary)]/30">
                {loading ? <i className="pi pi-spin pi-spinner" /> : <i className="pi pi-check-circle" />}
                {loading ? 'Creating...' : 'Create Group Trip'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
