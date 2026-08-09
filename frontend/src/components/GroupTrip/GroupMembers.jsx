import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import UserCard from '../UserCard/UserCard';
import { useAuth } from '../../context/AuthContext';

export default function GroupMembers({ trip, onUpdate, isOrganizer }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [sharingLocation, setSharingLocation] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [editingMembers, setEditingMembers] = useState(false);
  const [maxMembersInput, setMaxMembersInput] = useState(trip.maxMembers || 10);
  const [updating, setUpdating] = useState(false);
  const [tagInputs, setTagInputs] = useState({});

  useEffect(() => {
    if (trip && user) {
      const myMemberDoc = trip.members?.find(m => (m.user?._id || m.user) === user._id);
      if (myMemberDoc) {
        setSharingLocation(myMemberDoc.locationSharingEnabled || false);
      }
    }
  }, [trip, user]);

  const handleAddTag = async (memberId, currentTags, newTag) => {
    if (!newTag || !newTag.trim() || currentTags.includes(newTag.trim())) return;
    try {
      await api.put(`/group-trips/${trip._id}/members/${memberId}/tags`, {
        tags: [...currentTags, newTag.trim()]
      });
      onUpdate();
    } catch (err) {
      console.error('Failed to add tag', err);
    }
  };

  const handleRemoveTag = async (memberId, currentTags, tagToRemove) => {
    try {
      await api.put(`/group-trips/${trip._id}/members/${memberId}/tags`, {
        tags: currentTags.filter(t => t !== tagToRemove)
      });
      onUpdate();
    } catch (err) {
      console.error('Failed to remove tag', err);
    }
  };

  const toggleLocationSharing = async () => {
    setLoading(true);
    const newStatus = !sharingLocation;
    try {
      const payload = { enabled: newStatus };
      if (newStatus && trip.destinationCoordinates) {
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

  const handleUpdateMaxMembers = async () => {
    if (!maxMembersInput || maxMembersInput < trip.members.length) {
      alert(`Cannot set max members below current member count (${trip.members.length})`);
      return;
    }
    setUpdating(true);
    try {
      await api.put(`/group-trips/${trip._id}`, { maxMembers: Number(maxMembersInput) });
      setEditingMembers(false);
      onUpdate();
    } catch (err) {
      console.error('Failed to update max members', err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black mb-1">Group Members</h2>
          
          <div className="flex items-center gap-3">
            {editingMembers ? (
              <div className="flex items-center gap-2">
                <span className="text-[var(--text-secondary)] font-bold text-sm">Max:</span>
                <input 
                  type="number" 
                  min={trip.members.length}
                  value={maxMembersInput}
                  onChange={(e) => setMaxMembersInput(e.target.value)}
                  className="bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-lg px-2 py-1 w-20 text-sm font-bold focus:outline-none"
                />
                <button 
                  onClick={handleUpdateMaxMembers}
                  disabled={updating}
                  className="bg-[var(--theme-primary)] text-white text-xs px-2 py-1.5 rounded-lg font-bold"
                >
                  {updating ? '...' : 'Save'}
                </button>
                <button 
                  onClick={() => setEditingMembers(false)}
                  className="text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <p className="text-[var(--text-secondary)] font-bold text-sm">
                {trip.members?.length || 0} / {trip.maxMembers} Travellers
                {isOrganizer && (
                  <button 
                    onClick={() => setEditingMembers(true)}
                    className="ml-3 text-[10px] uppercase tracking-wider bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] px-2 py-1 rounded-md hover:text-[var(--theme-primary)] transition-colors"
                  >
                    Edit Limit
                  </button>
                )}
              </p>
            )}
          </div>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
        {trip.members?.map((member, idx) => {
          const isOrg = member.role === 'Organizer';
          return (
            <div key={member._id || idx} className="flex flex-col relative group">
              
              {/* Badge Overlays */}
              <div className="absolute -top-3 -left-3 z-30 flex flex-col gap-2 pointer-events-none">
                {isOrg && (
                  <span className="bg-[var(--theme-primary)] text-white text-[10px] font-black px-3 py-1.5 rounded-lg shadow-lg uppercase tracking-widest border border-black/10">
                    Organizer
                  </span>
                )}
                {member.locationSharingEnabled && (
                  <span className="bg-green-500/90 backdrop-blur-md text-white text-[10px] font-black px-3 py-1.5 rounded-lg shadow-lg uppercase tracking-widest flex items-center gap-2 border border-black/10">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> Live Map
                  </span>
                )}
              </div>
              
              {/* Profile Card */}
              <div className="relative z-20">
                <UserCard user={member.user} />
              </div>

              {/* Tags Section */}
              <div className="bg-white/10 dark:bg-black/20 backdrop-blur-xl p-4 pt-12 -mt-8 rounded-b-3xl border-x border-b border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)] flex flex-col gap-2 relative z-10 w-[96%] mx-auto transition-all group-hover:border-white/40 dark:group-hover:border-white/20">
                <div className="flex flex-wrap gap-2 items-center min-h-[24px]">
                  {member.tags?.map((tag, i) => (
                    <span key={i} className="bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 group/tag shadow-sm transition-colors hover:border-[var(--theme-primary)]">
                      {tag}
                      {isOrganizer && (
                        <i 
                          className="pi pi-times cursor-pointer text-[var(--text-secondary)] hover:text-red-500 transition-colors" 
                          onClick={() => handleRemoveTag(member._id, member.tags || [], tag)}
                        />
                      )}
                    </span>
                  ))}
                  
                  {isOrganizer && (
                    <div className="flex items-center gap-1 relative z-20">
                       {tagInputs[member._id] !== undefined ? (
                         <input 
                           autoFocus
                           type="text"
                           value={tagInputs[member._id]}
                           onChange={e => setTagInputs({...tagInputs, [member._id]: e.target.value})}
                           onKeyDown={e => {
                             if (e.key === 'Enter') {
                               handleAddTag(member._id, member.tags || [], tagInputs[member._id]);
                               const newInputs = {...tagInputs}; delete newInputs[member._id]; setTagInputs(newInputs);
                             } else if (e.key === 'Escape') {
                               const newInputs = {...tagInputs}; delete newInputs[member._id]; setTagInputs(newInputs);
                             }
                           }}
                           onBlur={() => {
                             const newInputs = {...tagInputs}; delete newInputs[member._id]; setTagInputs(newInputs);
                           }}
                           placeholder="Type Tag"
                           className="bg-[var(--bg-base)] border-2 border-[var(--theme-primary)] rounded-full px-3 py-1 text-[10px] font-bold outline-none w-28 shadow-sm text-center uppercase tracking-widest focus:ring-2 focus:ring-[var(--theme-primary)]/20"
                         />
                       ) : (
                         <button 
                           onClick={() => setTagInputs({...tagInputs, [member._id]: ''})}
                           className="h-6 px-3 rounded-full border border-dashed border-[var(--border-subtle)] flex items-center justify-center gap-1.5 hover:bg-[var(--bg-surface-raised)] hover:border-[var(--theme-primary)] text-[var(--text-secondary)] hover:text-[var(--theme-primary)] transition-all text-[9px] font-black uppercase tracking-widest"
                         >
                           <i className="pi pi-plus" /> Add Role
                         </button>
                       )}
                    </div>
                  )}
                  
                  {(!member.tags || member.tags.length === 0) && !isOrganizer && (
                    <span className="text-[10px] text-[var(--text-secondary)] italic font-bold">No assigned roles</span>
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
