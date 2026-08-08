import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function GroupExpenses({ trip, expenses, onUpdate }) {
  const { user } = useAuth();
  const [addingExpense, setAddingExpense] = useState(false);
  const [loading, setLoading] = useState(false);
  const [settling, setSettling] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    amount: '',
    category: 'Miscellaneous',
    paidBy: user._id
  });

  const isOrganizer = trip.organizer?._id === user._id || trip.organizer === user._id;

  const totalSpent = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const perPersonBudget = trip.estimatedBudget ? (trip.estimatedBudget / (trip.members?.length || 1)) : 0;

  // 1. Compute Individual Balances & Budget Tracking
  const memberBalances = useMemo(() => {
    return (trip.members || []).map(member => {
      const u = member.user;
      const spent = member.amountOwed || 0; // What they owe to the group (their share of expenses)
      const paid = member.amountPaid || 0;
      const balance = paid - spent; // Positive means they get money back, negative means they owe
      
      const budgetVariance = perPersonBudget - spent; // Positive = under budget, Negative = over budget

      return {
        id: u._id,
        name: u.name,
        profilePicture: u.profilePicture,
        spent,
        paid,
        balance,
        budgetVariance
      };
    });
  }, [trip.members, perPersonBudget]);

  const currentUserBalance = memberBalances.find(m => m.id === user._id);

  // 2. Compute Settlement Transactions
  const settlements = useMemo(() => {
    let debtors = memberBalances.filter(b => b.balance <= -1).map(b => ({ ...b })).sort((a,b) => a.balance - b.balance);
    let creditors = memberBalances.filter(b => b.balance >= 1).map(b => ({ ...b })).sort((a,b) => b.balance - a.balance);
    
    let transactions = [];
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
        let amount = Math.min(Math.abs(debtors[i].balance), creditors[j].balance);
        transactions.push({
            from: debtors[i],
            to: creditors[j],
            amount: parseFloat(amount.toFixed(2))
        });
        
        debtors[i].balance += amount;
        creditors[j].balance -= amount;
        
        if (Math.abs(debtors[i].balance) < 1) i++;
        if (Math.abs(creditors[j].balance) < 1) j++;
    }
    return transactions;
  }, [memberBalances]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.title || !expenseForm.amount || !expenseForm.paidBy) return;
    
    setLoading(true);
    try {
      await api.post(`/group-trips/${trip._id}/expenses`, {
        title: expenseForm.title,
        amount: Number(expenseForm.amount),
        category: expenseForm.category,
        paidBy: expenseForm.paidBy,
        splitType: 'Equal',
        participants: trip.members.map(m => m.user._id || m.user)
      });
      setAddingExpense(false);
      setExpenseForm({ title: '', amount: '', category: 'Miscellaneous', paidBy: user._id });
      onUpdate();
    } catch (err) {
      console.error("Failed to add expense", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSettleAll = async () => {
    if (!window.confirm("Are you sure you want to approve and settle all current debts? This will reset everyone's balances.")) return;
    setSettling(true);
    try {
      await api.post(`/group-trips/${trip._id}/settle`);
      onUpdate();
    } catch (err) {
      console.error("Failed to settle expenses", err);
    } finally {
      setSettling(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[var(--theme-primary)]/10 p-6 rounded-3xl border border-[var(--theme-primary)]/20 text-[var(--theme-primary)] flex flex-col justify-between">
          <div>
             <h3 className="text-sm font-bold mb-2 uppercase tracking-wider">Total Group Spent</h3>
             <p className="text-4xl font-black">₹{totalSpent.toLocaleString()}</p>
          </div>
          <p className="text-xs font-bold mt-4 opacity-80 bg-[var(--theme-primary)]/10 px-3 py-2 rounded-lg inline-block self-start">
             Overall Budget: ₹{trip.estimatedBudget?.toLocaleString()}
          </p>
        </div>

        <div className={`p-6 rounded-3xl border border-[var(--border-subtle)] flex flex-col justify-between ${currentUserBalance?.balance < 0 ? 'bg-red-500/10' : 'bg-[var(--bg-surface)]'}`}>
          <div>
            <h3 className="text-sm font-bold mb-2 uppercase tracking-wider text-[var(--text-secondary)]">Your Balance</h3>
            {currentUserBalance?.balance < -0.5 ? (
              <div>
                <p className="text-4xl font-black text-red-500">Owe ₹{Math.abs(currentUserBalance.balance).toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
                <p className="text-xs font-bold mt-2 text-red-500/80">You owe money to the group.</p>
              </div>
            ) : currentUserBalance?.balance > 0.5 ? (
              <div>
                <p className="text-4xl font-black text-green-500">Get ₹{Math.abs(currentUserBalance.balance).toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
                <p className="text-xs font-bold mt-2 text-green-500/80">The group owes you money.</p>
              </div>
            ) : (
              <div>
                 <p className="text-4xl font-black text-green-500">₹0</p>
                 <p className="text-xs font-bold mt-2 text-[var(--text-secondary)]">You are settled up.</p>
              </div>
            )}
          </div>
          
          <div className="mt-4 flex justify-between items-end border-t border-[var(--border-subtle)] pt-4">
             <div>
                <p className="text-[10px] text-[var(--text-secondary)] uppercase font-bold tracking-wider">Individual Budget</p>
                <p className="text-sm font-bold">₹{perPersonBudget.toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
             </div>
             <div className="text-right">
                <p className="text-[10px] text-[var(--text-secondary)] uppercase font-bold tracking-wider">Your Spend</p>
                <p className={`text-sm font-bold ${currentUserBalance?.budgetVariance < 0 ? 'text-red-500' : 'text-green-500'}`}>
                   {currentUserBalance?.budgetVariance < 0 ? 'Over' : 'Under'} by ₹{Math.abs(currentUserBalance?.budgetVariance || 0).toLocaleString(undefined, {maximumFractionDigits: 0})}
                </p>
             </div>
          </div>
        </div>
      </div>

      {/* Member Balances & Budgets Table */}
      <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] p-6">
        <h3 className="text-xl font-black mb-4 flex items-center gap-2"><i className="pi pi-users text-[var(--theme-primary)]" /> Member Balances & Budget</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm font-bold">
            <thead>
              <tr className="text-[var(--text-secondary)] border-b border-[var(--border-subtle)] uppercase tracking-wider text-[10px]">
                <th className="pb-3 pl-2">Traveller</th>
                <th className="pb-3 text-right">Spent</th>
                <th className="pb-3 text-right">Paid</th>
                <th className="pb-3 text-right">Balance</th>
                <th className="pb-3 text-right pr-2">Budget Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {memberBalances.map(m => (
                <tr key={m.id} className="hover:bg-[var(--bg-surface-raised)] transition-colors">
                  <td className="py-3 pl-2 flex items-center gap-3">
                    <img src={m.profilePicture?.url || 'https://via.placeholder.com/40'} alt={m.name} className="w-8 h-8 rounded-full object-cover bg-gray-200" />
                    <span>{m.name} {m.id === user._id && '(You)'}</span>
                  </td>
                  <td className="py-3 text-right">₹{m.spent.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                  <td className="py-3 text-right text-green-500/80">₹{m.paid.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                  <td className="py-3 text-right">
                    {m.balance < -0.5 ? <span className="text-red-500">Owes ₹{Math.abs(m.balance).toLocaleString(undefined, {maximumFractionDigits: 0})}</span> : 
                     m.balance > 0.5 ? <span className="text-green-500">Gets ₹{Math.abs(m.balance).toLocaleString(undefined, {maximumFractionDigits: 0})}</span> : 
                     <span className="text-[var(--text-secondary)]">Settled</span>}
                  </td>
                  <td className={`py-3 text-right pr-2 ${m.budgetVariance < 0 ? 'text-red-500' : 'text-green-500'}`}>
                    {m.budgetVariance < 0 ? '-' : '+'}₹{Math.abs(m.budgetVariance).toLocaleString(undefined, {maximumFractionDigits: 0})}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Settlement Plan */}
      {settlements.length > 0 && (
        <div className="bg-orange-500/10 border border-orange-500/30 p-6 rounded-3xl relative overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 relative z-10">
            <div>
              <h3 className="text-xl font-black text-orange-500 mb-1 flex items-center gap-2"><i className="pi pi-sync" /> Settlement Plan</h3>
              <p className="text-xs font-bold text-[var(--text-secondary)]">The most efficient way to settle current debts.</p>
            </div>
            {isOrganizer && (
              <button 
                onClick={handleSettleAll}
                disabled={settling}
                className="px-6 py-2.5 bg-orange-500 text-white rounded-xl font-black uppercase tracking-wider text-xs shadow-lg hover:bg-orange-600 transition-colors disabled:opacity-50"
              >
                {settling ? 'Settling...' : 'Approve & Settle All'}
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
            {settlements.map((tx, idx) => (
              <div key={idx} className="bg-[var(--bg-base)] p-4 rounded-2xl border border-[var(--border-subtle)] flex items-center justify-between shadow-sm">
                 <div className="flex items-center gap-3">
                    <img src={tx.from.profilePicture?.url || 'https://via.placeholder.com/30'} alt="" className="w-8 h-8 rounded-full bg-gray-200" />
                    <div className="text-sm">
                      <span className="font-black text-[var(--text-primary)]">{tx.from.name}</span>
                      <span className="text-[var(--text-secondary)] font-bold mx-1">owes</span>
                      <span className="font-black text-[var(--text-primary)]">{tx.to.name}</span>
                    </div>
                 </div>
                 <div className="font-black text-lg text-orange-500">
                    ₹{tx.amount.toLocaleString(undefined, {maximumFractionDigits: 0})}
                 </div>
              </div>
            ))}
          </div>
          
          {/* Decorative background element */}
          <i className="pi pi-sync absolute -bottom-10 -right-10 text-[150px] text-orange-500/10 -rotate-45" />
        </div>
      )}

      {/* Expenses List */}
      <div className="flex justify-between items-center pt-4">
        <h2 className="text-3xl font-black">Expenses Log</h2>
        <button 
          onClick={() => setAddingExpense(!addingExpense)}
          className="px-5 py-2.5 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-xl font-bold text-sm hover:scale-105 transition-transform shadow-sm"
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
            className="bg-[var(--bg-surface-raised)] p-6 rounded-3xl border border-[var(--border-subtle)] overflow-hidden shadow-sm"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div>
                <label className="block text-xs font-bold mb-1">What was it for?</label>
                <input type="text" required value={expenseForm.title} onChange={e => setExpenseForm({...expenseForm, title: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none focus:border-[var(--theme-primary)]" placeholder="e.g. Dinner at Cafe" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Amount (₹)</label>
                <input type="number" required min="1" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none focus:border-[var(--theme-primary)]" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Paid By</label>
                <select value={expenseForm.paidBy} onChange={e => setExpenseForm({...expenseForm, paidBy: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none focus:border-[var(--theme-primary)] font-bold">
                  {trip.members?.map(m => (
                    <option key={m.user._id} value={m.user._id}>{m.user._id === user._id ? 'Me' : m.user.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Category</label>
                <select value={expenseForm.category} onChange={e => setExpenseForm({...expenseForm, category: e.target.value})} className="w-full bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl p-3 focus:outline-none focus:border-[var(--theme-primary)]">
                  {['Accommodation', 'Food', 'Transport', 'Activities', 'Shopping', 'Miscellaneous'].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={loading} className="px-8 py-3 bg-[var(--theme-primary)] text-white rounded-xl font-black tracking-wider uppercase disabled:opacity-50 shadow-lg hover:bg-[var(--theme-primary)]/90 transition-colors">
                {loading ? 'Saving...' : 'Save Expense'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden shadow-sm">
        {expenses.length === 0 ? (
          <div className="py-12 text-center text-[var(--text-secondary)]">
            <i className="pi pi-receipt opacity-30 text-5xl mb-4 block" />
            <p className="font-bold">No expenses recorded yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {expenses.map((expense) => {
              // Find who paid it from members
              const payer = trip.members?.find(m => m.user._id === expense.paidBy?._id || m.user._id === expense.paidBy)?.user || expense.paidBy;
              const isSettled = expense.settledStatus;
              return (
                <div key={expense._id} className={`p-4 md:p-6 flex flex-col md:flex-row justify-between md:items-center gap-4 transition-colors ${isSettled ? 'opacity-60 bg-[var(--bg-base)]' : 'hover:bg-[var(--bg-surface-raised)]'}`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center border ${isSettled ? 'bg-gray-500/10 border-gray-500/20 text-gray-500' : 'bg-[var(--theme-primary)]/10 border-[var(--theme-primary)]/20 text-[var(--theme-primary)]'}`}>
                      <i className={`pi ${isSettled ? 'pi-check-circle' : 'pi-wallet'} text-xl`} />
                    </div>
                    <div>
                      <h4 className={`font-bold text-lg leading-tight ${isSettled ? 'line-through decoration-gray-500/30' : ''}`}>{expense.title}</h4>
                      <p className="text-xs font-bold text-[var(--text-secondary)] mt-1">
                        Paid by {payer?._id === user._id ? 'You' : (payer?.name || 'Someone')}
                        {isSettled && <span className="ml-2 text-green-500 border border-green-500/30 bg-green-500/10 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider">Settled</span>}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`block font-black text-xl ${isSettled ? 'text-[var(--text-secondary)]' : 'text-red-500'}`}>₹{expense.amount.toLocaleString()}</span>
                    <span className="inline-block mt-1 px-2 py-1 bg-[var(--bg-base)] rounded-md text-[10px] uppercase font-bold tracking-wider text-[var(--text-secondary)] border border-[var(--border-subtle)]">{expense.category}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
