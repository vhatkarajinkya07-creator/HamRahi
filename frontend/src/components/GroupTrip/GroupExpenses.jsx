import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

export default function GroupExpenses({ trip, expenses, onUpdate }) {
  const [addingExpense, setAddingExpense] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    amount: '',
    category: 'Miscellaneous'
  });

  const totalSpent = expenses.reduce((acc, curr) => acc + curr.amount, 0);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount) return;
    
    setLoading(true);
    try {
      await api.post(`/group-trips/${trip._id}/expenses`, {
        title: expenseForm.title,
        amount: Number(expenseForm.amount),
        category: expenseForm.category,
        paidBy: trip.organizer._id, // Simplification for demo: assuming current user is organizer or we pass user from AuthContext
        splitType: 'Equal',
        participants: trip.members.map(m => m.user._id || m.user)
      });
      setAddingExpense(false);
      setExpenseForm({ title: '', amount: '', category: 'Miscellaneous' });
      onUpdate();
    } catch (err) {
      console.error("Failed to add expense", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[var(--theme-primary)]/10 p-6 rounded-3xl border border-[var(--theme-primary)]/20 text-[var(--theme-primary)]">
          <h3 className="text-sm font-bold mb-2 uppercase tracking-wider">Total Spent</h3>
          <p className="text-4xl font-black">₹{totalSpent.toLocaleString()}</p>
          <p className="text-xs font-bold mt-2 opacity-80">of ₹{trip.estimatedBudget?.toLocaleString()} budget</p>
        </div>
        <div className="bg-[var(--bg-surface)] p-6 rounded-3xl border border-[var(--border-subtle)]">
          <h3 className="text-sm font-bold mb-2 uppercase tracking-wider text-[var(--text-secondary)]">Your Balance</h3>
          <p className="text-4xl font-black text-green-500">₹0</p>
          <p className="text-xs font-bold mt-2 text-[var(--text-secondary)]">You are settled up.</p>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-black">Expenses</h2>
        <button 
          onClick={() => setAddingExpense(!addingExpense)}
          className="px-5 py-2.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-bold text-sm hover:scale-105 transition-transform"
        >
          {addingExpense ? 'Cancel' : 'Add Expense'}
        </button>
      </div>

      <AnimatePresence>
        {addingExpense && (
          <motion.form 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }} 
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleAddExpense}
            className="bg-[var(--bg-surface-raised)] p-6 rounded-3xl border border-[var(--border-subtle)] overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-xs font-bold mb-1">What was it for?</label>
                <input type="text" required value={expenseForm.title} onChange={e => setExpenseForm({...expenseForm, title: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none" placeholder="e.g. Dinner at Cafe" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Amount (₹)</label>
                <input type="number" required min="1" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Category</label>
                <select value={expenseForm.category} onChange={e => setExpenseForm({...expenseForm, category: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none">
                  {['Accommodation', 'Food', 'Transport', 'Activities', 'Shopping', 'Miscellaneous'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <button type="submit" disabled={loading} className="px-8 py-3 bg-[var(--theme-primary)] text-white rounded-xl font-black tracking-wider uppercase disabled:opacity-50">
              {loading ? 'Adding...' : 'Save Expense'}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden">
        {expenses.length === 0 ? (
          <div className="py-12 text-center text-[var(--text-secondary)]">
            <i className="pi pi-receipt opacity-30 text-5xl mb-4 block" />
            <p className="font-bold">No expenses recorded yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {expenses.map((expense) => (
              <div key={expense._id} className="p-4 md:p-6 flex flex-col md:flex-row justify-between md:items-center gap-4 hover:bg-[var(--bg-surface-raised)] transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[var(--bg-base)] border border-[var(--border-subtle)] flex items-center justify-center">
                    <i className="pi pi-wallet text-[var(--theme-primary)]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-lg leading-tight">{expense.title}</h4>
                    <p className="text-xs font-bold text-[var(--text-secondary)] mt-1">Paid by {expense.paidBy?.name || 'Someone'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="block font-black text-xl text-red-500">₹{expense.amount.toLocaleString()}</span>
                  <span className="inline-block mt-1 px-2 py-1 bg-[var(--bg-base)] rounded text-[10px] uppercase font-bold tracking-wider text-[var(--text-secondary)] border border-[var(--border-subtle)]">{expense.category}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
