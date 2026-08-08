import React from 'react';
import { motion } from 'framer-motion';

export default function GroupOverview({ trip, expenses }) {
  const totalSpent = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const budgetPercentage = trip.estimatedBudget ? (totalSpent / trip.estimatedBudget) * 100 : 0;

  // Simple readiness score calculation based on presence of data
  let score = 0;
  if(trip.estimatedBudget > 0) score += 20;
  if(trip.days && trip.days.some(d => d.activities.length > 0)) score += 40;
  if(trip.members && trip.members.length > 1) score += 20;
  if(trip.destinationCoordinates) score += 20;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <motion.div whileHover={{ y: -5 }} className="bg-[var(--bg-surface)] p-6 rounded-3xl border border-[var(--border-subtle)]">
          <h3 className="text-lg font-bold text-[var(--text-secondary)] mb-4 uppercase tracking-wider">Group Readiness</h3>
          <div className="flex items-end gap-4 mb-4">
            <span className="text-5xl font-black">{score}%</span>
          </div>
          <div className="w-full bg-[var(--bg-base)] h-2 rounded-full overflow-hidden">
            <div className="bg-[var(--theme-primary)] h-full" style={{ width: `${score}%` }} />
          </div>
        </motion.div>

        <motion.div whileHover={{ y: -5 }} className="bg-[var(--bg-surface)] p-6 rounded-3xl border border-[var(--border-subtle)]">
          <h3 className="text-lg font-bold text-[var(--text-secondary)] mb-4 uppercase tracking-wider">Budget Status</h3>
          <div className="flex items-end gap-4 mb-4">
            <span className="text-3xl font-black text-red-500">₹{totalSpent.toLocaleString()}</span>
            <span className="text-sm font-bold text-[var(--text-secondary)] mb-1">/ ₹{trip.estimatedBudget?.toLocaleString()}</span>
          </div>
          <div className="w-full bg-[var(--bg-base)] h-2 rounded-full overflow-hidden">
            <div className={`h-full ${budgetPercentage > 90 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${Math.min(budgetPercentage, 100)}%` }} />
          </div>
        </motion.div>

        <motion.div whileHover={{ y: -5 }} className="bg-[var(--bg-surface)] p-6 rounded-3xl border border-[var(--border-subtle)]">
          <h3 className="text-lg font-bold text-[var(--text-secondary)] mb-4 uppercase tracking-wider">Group Vibe</h3>
          {trip.travelPreferences && trip.travelPreferences.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {trip.travelPreferences.map(pref => (
                <span key={pref} className="px-3 py-1 bg-[var(--theme-primary)]/10 text-[var(--theme-primary)] rounded-full text-xs font-bold border border-[var(--theme-primary)]/20">
                  {pref}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)] font-bold">No specific preferences set.</p>
          )}
        </motion.div>

      </div>
    </div>
  );
}
