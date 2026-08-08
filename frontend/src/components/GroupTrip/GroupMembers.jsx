import React, { useState } from 'react';
import api from '../../services/api';

export default function GroupMembers({ trip, onUpdate }) {
  const [sharingLocation, setSharingLocation] = useState(false);
  const [loading, setLoading] = useState(false);

  const toggleLocationSharing = async () => {
    setLoading(true);
    const newStatus = !sharingLocation;
    try {
      // In a real implementation, we would get real coords from navigator.geolocation
      // For this implementation, we simulate it
      const payload = { enabled: newStatus };
      if (newStatus && trip.destinationCoordinates) {
         // simulate user being near destination
         payload.lat = trip.destinationCoordinates.lat + (Math.random() - 0.5) * 0.01;
         payload.lng = trip.destinationCoordinates.lng + (Math.random() - 0.5) * 0.01;
      }
      await api.post(`/group-trips/${trip._id}/location`, payload);
      setSharingLocation(newStatus);
      onUpdate();
    } catch (err) {
      console.error("Failed to update location sharing", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black">Group Members</h2>
          <p className="text-[var(--text-secondary)] font-bold text-sm mt-1">{trip.members?.length || 0} / {trip.maxMembers} Travellers</p>
        </div>
        
        {/* Location Privacy Control */}
        <div className="bg-[var(--bg-surface-raised)] p-4 rounded-2xl border border-[var(--border-subtle)] flex items-center gap-4 shadow-sm">
          <div className="flex-1">
            <h4 className="font-bold text-sm leading-tight">Live Location</h4>
            <p className="text-[10px] text-[var(--text-secondary)] font-bold">Share on Group Map</p>
          </div>
          <button 
            onClick={toggleLocationSharing}
            disabled={loading}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${sharingLocation ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
          >
            <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${sharingLocation ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {trip.members?.map((member, idx) => {
          const isOrganizer = member.role === 'Organizer';
          return (
            <div key={idx} className="bg-[var(--bg-surface)] p-6 rounded-3xl border border-[var(--border-subtle)] flex items-center gap-4 hover:shadow-md transition-shadow relative overflow-hidden">
              {isOrganizer && (
                 <div className="absolute top-0 right-0 bg-[var(--theme-primary)] text-[var(--bg-base)] text-[10px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-widest">
                   Organizer
                 </div>
              )}
              <div className="w-16 h-16 rounded-full bg-[var(--bg-surface-raised)] border-2 border-[var(--border-subtle)] flex items-center justify-center shrink-0 overflow-hidden text-xl font-black text-[var(--theme-primary)]">
                {member.user?.profilePicture ? (
                   <img src={member.user.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                   member.user?.name?.charAt(0) || 'U'
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-lg truncate">{member.user?.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] font-bold truncate">@{member.user?.username || 'user'}</p>
                <div className="mt-2 flex items-center gap-2">
                   {member.locationSharingEnabled ? (
                     <span className="flex items-center gap-1 text-[10px] font-bold text-green-500 uppercase tracking-wider">
                       <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Location On
                     </span>
                   ) : (
                     <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Location Off</span>
                   )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
