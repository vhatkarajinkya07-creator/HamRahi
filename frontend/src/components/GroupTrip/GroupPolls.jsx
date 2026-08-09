import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export default function GroupPolls({ trip, polls, onUpdate }) {
  const [addingPoll, setAddingPoll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pollForm, setPollForm] = useState({
    question: '',
    options: [{ text: '' }, { text: '' }]
  });

  const handleAddOption = () => {
    setPollForm({ ...pollForm, options: [...pollForm.options, { text: '' }] });
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...pollForm.options];
    newOptions[index].text = value;
    setPollForm({ ...pollForm, options: newOptions });
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    const validOptions = pollForm.options.filter(o => o.text.trim() !== '');
    if (!pollForm.question || validOptions.length < 2) return;

    setLoading(true);
    try {
      await api.post(`/group-trips/${trip._id}/polls`, {
        question: pollForm.question,
        options: validOptions
      });
      setAddingPoll(false);
      setPollForm({ question: '', options: [{ text: '' }, { text: '' }] });
      onUpdate();
    } catch (err) {
      console.error("Failed to create poll", err);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (pollId, optionId) => {
    try {
      await api.post(`/group-trips/${trip._id}/polls/${pollId}/vote`, { optionId });
      onUpdate();
    } catch (err) {
      console.error("Failed to vote", err);
    }
  };

  const calculateTotalVotes = (poll) => {
    return poll.options.reduce((acc, opt) => acc + (opt.votes ? opt.votes.length : 0), 0);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black">Group Polls</h2>
          <p className="text-[var(--text-secondary)] font-bold text-sm mt-1">Make decisions together</p>
        </div>
        <button 
          onClick={() => setAddingPoll(!addingPoll)}
          className="px-5 py-2.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-bold text-sm hover:scale-105 transition-transform"
        >
          {addingPoll ? 'Cancel' : 'Create Poll'}
        </button>
      </div>

      <AnimatePresence>
        {addingPoll && (
          <motion.form 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }} 
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleCreatePoll}
            className="bg-[var(--bg-surface-raised)] p-6 rounded-[32px] border border-[var(--border-subtle)] overflow-hidden space-y-4"
          >
            <div>
              <label className="block text-sm font-bold mb-2">Question</label>
              <input type="text" required value={pollForm.question} onChange={e => setPollForm({...pollForm, question: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-4 font-bold focus:outline-none focus:border-[var(--theme-primary)]" placeholder="e.g. Where should we have dinner on Day 1?" />
            </div>
            
            <div className="space-y-3">
              <label className="block text-sm font-bold mb-2">Options</label>
              {pollForm.options.map((opt, idx) => (
                <input 
                  key={idx}
                  type="text" 
                  value={opt.text} 
                  onChange={e => handleOptionChange(idx, e.target.value)} 
                  className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 text-sm focus:outline-none focus:border-[var(--theme-primary)]" 
                  placeholder={`Option ${idx + 1}`} 
                />
              ))}
              <button type="button" onClick={handleAddOption} className="text-sm font-bold text-[var(--theme-primary)] hover:underline">+ Add Option</button>
            </div>

            <button type="submit" disabled={loading} className="px-8 py-3 mt-4 bg-[var(--theme-primary)] text-white rounded-xl font-black tracking-wider uppercase disabled:opacity-50 w-full sm:w-auto">
              {loading ? 'Creating...' : 'Post Poll'}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {polls.length === 0 ? (
          <div className="md:col-span-2 py-12 text-center text-[var(--text-secondary)] bg-white/10 dark:bg-black/20 backdrop-blur-xl rounded-3xl border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
            <i className="pi pi-chart-bar opacity-30 text-5xl mb-4 block" />
            <p className="font-bold">No polls created yet.</p>
          </div>
        ) : (
          polls.map(poll => {
            const totalVotes = calculateTotalVotes(poll);
            return (
              <div key={poll._id} className="bg-white/10 dark:bg-black/20 backdrop-blur-xl p-6 rounded-[32px] border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
                <h3 className="text-xl font-black leading-tight mb-2">{poll.question}</h3>
                <p className="text-xs font-bold text-[var(--text-secondary)] mb-6">Asked by {poll.createdBy?.name || 'Someone'} • {totalVotes} votes</p>
                
                <div className="space-y-3">
                  {poll.options.map(opt => {
                    const votesForOption = opt.votes ? opt.votes.length : 0;
                    const percentage = totalVotes === 0 ? 0 : Math.round((votesForOption / totalVotes) * 100);
                    return (
                      <div key={opt._id} className="relative group cursor-pointer" onClick={() => handleVote(poll._id, opt._id)}>
                        <div className="absolute inset-0 bg-[var(--bg-base)] rounded-xl border border-[var(--border-subtle)] overflow-hidden">
                           <div className="h-full bg-[var(--theme-primary)]/20 transition-all duration-500" style={{ width: `${percentage}%` }} />
                        </div>
                        <div className="relative p-3 flex justify-between items-center z-10">
                           <span className="font-bold text-sm">{opt.text}</span>
                           <span className="text-xs font-black bg-[var(--bg-surface)] px-2 py-1 rounded-md">{percentage}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
