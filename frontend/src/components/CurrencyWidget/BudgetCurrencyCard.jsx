import React, { useState, useEffect } from 'react';
import currencyService from '../../services/currencyService';

export default function BudgetCurrencyCard({ budgetTier, destinationCountry, startCountry }) {
  const [rates, setRates] = useState(null);
  const [loading, setLoading] = useState(true);
  const [destCurrency, setDestCurrency] = useState('USD');
  const [startCurrency, setStartCurrency] = useState('INR');

  // Hardcoded mapping for budget tiers in INR (base)
  const budgetAmountsINR = {
    low: 30000,
    medium: 70000,
    high: 150000
  };
  const baseAmountINR = budgetAmountsINR[budgetTier] || budgetAmountsINR.medium;
  const costData = currencyService.getCostComparison(destinationCountry, startCountry);

  useEffect(() => {
    if (destinationCountry) {
      const curr = currencyService.getCurrencyForCountry(destinationCountry);
      if (curr) setDestCurrency(curr);
    }
    if (startCountry) {
      const sCurr = currencyService.getCurrencyForCountry(startCountry);
      if (sCurr) setStartCurrency(sCurr);
    }
  }, [destinationCountry, startCountry]);

  useEffect(() => {
    let active = true;
    currencyService.getRates('INR')
      .then(data => {
        if (active) setRates(data.conversion_rates);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const convertedToStart = rates ? currencyService.convert(baseAmountINR, rates['INR'], rates[startCurrency]) : 0;
  const convertedToDest = rates ? currencyService.convert(baseAmountINR, rates['INR'], rates[destCurrency]) : 0;

  return (
    <div className="flex items-center gap-4 bg-white/5 dark:bg-black/20 p-3 rounded-2xl backdrop-blur-xl border border-[var(--border-subtle)] shadow-sm">
      <div className="flex flex-col">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Trip Budget</span>
        <div className="flex items-end gap-2">
          <span className="text-lg font-black text-[var(--text-primary)]">
            {convertedToStart.toLocaleString(undefined, { maximumFractionDigits: 0 })} {startCurrency}
          </span>
          {!loading && rates && (
            <span className="text-sm font-bold text-[var(--theme-primary)] mb-0.5">
              &approx; {convertedToDest.toLocaleString(undefined, { maximumFractionDigits: 0 })} {destCurrency}
            </span>
          )}
        </div>
      </div>
      
      {costData && (
        <>
          <div className="w-px h-8 bg-[var(--border-subtle)] mx-2"></div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">{destinationCountry || 'Destination'}</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-sm">
                {costData.type === 'expensive' ? '🔴' : costData.type === 'cheaper' ? '🟢' : '🟡'}
              </span>
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {costData.verdict}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
