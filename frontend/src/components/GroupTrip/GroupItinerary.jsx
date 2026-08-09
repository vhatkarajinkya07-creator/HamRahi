import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export default function GroupItinerary({ trip, onUpdate, isOrganizer }) {
  const [selectedDay, setSelectedDay] = useState(0); // 0-indexed for the array
  const [addingActivity, setAddingActivity] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  
  const [activityForm, setActivityForm] = useState({
    time: '',
    activity: '',
    description: '',
    category: 'General',
    estimatedCost: 0
  });

  const handleAddActivity = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post(`/group-trips/${trip._id}/itinerary`, {
        dayIndex: selectedDay,
        activity: activityForm
      });
      setAddingActivity(false);
      setActivityForm({ time: '', activity: '', description: '', category: 'General', estimatedCost: 0 });
      onUpdate();
    } catch (error) {
      console.error("Failed to add activity", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAI = async () => {
    if (!confirm('This will overwrite the current itinerary with AI suggestions. Proceed?')) return;
    
    setGenerating(true);
    try {
      const payload = {
        placeId: trip.placeId || 'dummy_place_id',
        destinationName: trip.destination,
        destinationCoordinates: trip.destinationCoordinates,
        startingPoint: trip.startLocation?.name || '',
        startingCoordinates: trip.startLocation,
        days: trip.daysCount || trip.days?.length || 1,
        budget: 'medium',
        travelStyle: 'friends',
        interests: trip.travelPreferences || [],
      };
      
      const { data } = await api.post("/itinerary/generate", payload);
      
      if (data && data.days) {
        const newDays = data.days.map((d, i) => ({
          day: i + 1,
          title: d.title || `Day ${i + 1}`,
          activities: d.activities || []
        }));
        
        await api.put(`/group-trips/${trip._id}`, { days: newDays });
        onUpdate();
      }
    } catch (err) {
      console.error('Failed to generate AI itinerary', err);
      alert('Failed to generate itinerary. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const currentDay = trip.days?.[selectedDay];

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Day Selector Sidebar */}
      <div className="w-full lg:w-64 shrink-0 flex overflow-x-auto lg:flex-col gap-2 hide-scrollbar pb-4 lg:pb-0">
        {trip.days?.map((day, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedDay(idx)}
            className={`px-6 py-4 rounded-2xl font-black text-sm whitespace-nowrap transition-all text-left
              ${selectedDay === idx ? 'bg-[var(--text-primary)] text-[var(--bg-base)] shadow-lg' : 'bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] hover:bg-[var(--theme-primary)] hover:text-white hover:border-[var(--theme-primary)]'}`}
          >
            Day {day.day}
          </button>
        ))}
        {isOrganizer && (
          <button 
            onClick={handleGenerateAI}
            disabled={generating}
            className="mt-2 px-6 py-4 rounded-2xl font-black text-sm border-2 border-dashed border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--theme-primary)] hover:text-[var(--theme-primary)] transition-all flex items-center justify-center gap-2"
          >
            {generating ? <i className="pi pi-spin pi-spinner" /> : <i className="pi pi-sparkles" />}
            {generating ? 'Generating...' : 'AI Generate'}
          </button>
        )}
      </div>

      {/* Main Itinerary Content */}
      <div className="flex-1 bg-white/10 dark:bg-black/20 backdrop-blur-xl p-6 md:p-8 rounded-[32px] border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-black">Day {currentDay?.day}</h2>
          <button 
            onClick={() => setAddingActivity(!addingActivity)}
            className="px-4 py-2 bg-[var(--theme-primary)] text-white rounded-xl font-bold text-sm hover:opacity-90 transition-opacity flex items-center gap-2"
          >
            <i className={`pi ${addingActivity ? 'pi-times' : 'pi-plus'}`} />
            {addingActivity ? 'Cancel' : 'Add Activity'}
          </button>
        </div>

        {addingActivity && (
          <motion.form 
            initial={{ opacity: 0, y: -10 }} 
            animate={{ opacity: 1, y: 0 }} 
            className="bg-[var(--bg-base)] p-6 rounded-2xl border border-[var(--border-subtle)] mb-8 space-y-4"
            onSubmit={handleAddActivity}
          >
            <h3 className="font-black text-lg mb-4">Suggest Activity</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Time</label>
                <input type="time" required value={activityForm.time} onChange={e => setActivityForm({...activityForm, time: e.target.value})} className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Activity Name</label>
                <input type="text" required value={activityForm.activity} onChange={e => setActivityForm({...activityForm, activity: e.target.value})} className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none" placeholder="e.g. Visit Solang Valley" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold mb-1">Description</label>
                <input type="text" value={activityForm.description} onChange={e => setActivityForm({...activityForm, description: e.target.value})} className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none" placeholder="Optional details..." />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Category</label>
                <select value={activityForm.category} onChange={e => setActivityForm({...activityForm, category: e.target.value})} className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none">
                  <option>General</option>
                  <option>Adventure</option>
                  <option>Food</option>
                  <option>Sightseeing</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Estimated Cost (₹)</label>
                <input type="number" value={activityForm.estimatedCost} onChange={e => setActivityForm({...activityForm, estimatedCost: e.target.value})} className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="px-6 py-3 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-bold w-full md:w-auto">
               {loading ? 'Adding...' : 'Add to Itinerary'}
            </button>
          </motion.form>
        )}

        <div className="space-y-6 relative">
          {(!currentDay?.activities || currentDay.activities.length === 0) ? (
            <div className="py-12 text-center text-[var(--text-secondary)]">
              <i className="pi pi-calendar opacity-30 text-4xl mb-2" />
              <p className="font-bold">No activities planned for this day yet.</p>
            </div>
          ) : (
            currentDay.activities.map((act, idx) => (
              <div key={idx} className="relative pl-8 border-l-2 border-[var(--border-subtle)]">
                <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-[var(--theme-primary)] shadow-[0_0_10px_var(--theme-primary)]" />
                <div className="bg-[var(--bg-base)] p-5 rounded-2xl border border-[var(--border-subtle)] shadow-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider text-[var(--theme-primary)]">{act.time}</span>
                      <h4 className="font-bold text-lg mt-1">{act.activity}</h4>
                      {act.description && <p className="text-sm text-[var(--text-secondary)] mt-1">{act.description}</p>}
                    </div>
                    {act.estimatedCost > 0 && (
                      <span className="text-sm font-bold bg-[var(--bg-surface-raised)] px-2 py-1 rounded-md">
                        ₹{act.estimatedCost}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-4 text-[10px] uppercase font-bold tracking-wider text-[var(--text-secondary)]">
                    <span className="bg-[var(--bg-surface)] px-2 py-1 rounded border border-[var(--border-subtle)]">{act.category}</span>
                    <span className="bg-[var(--bg-surface)] px-2 py-1 rounded border border-[var(--border-subtle)]">{act.status}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
