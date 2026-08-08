import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import currencyService from '../../services/currencyService';

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'AUD', 'CAD', 'SGD', 'CHF', 'IDR', 'THB', 'MYR', 'ZAR', 'MVR', 'ISK', 'BRL', 'MAD'];

export default function CurrencyWidget({ 
  startCountry, 
  destinationCountry, 
  startLat, 
  startLon, 
  destLat, 
  destLon, 
  isCustomTrip = false,
  defaultAmount = 1000 
}) {
  const [rates, setRates] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [fromCurrency, setFromCurrency] = useState('USD'); 
  const [toCurrency, setToCurrency] = useState('INR');
  const [amount, setAmount] = useState(defaultAmount.toString());
  
  // Animation state for swapping
  const [isSwapping, setIsSwapping] = useState(false);

  // Helper to get currency from coordinates or fallback
  const resolveCurrency = async (lat, lon, fallbackCountry) => {
    if (lat && lon) {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&accept-language=en`);
        const data = await res.json();
        if (data && data.address && data.address.country) {
          const curr = currencyService.getCurrencyForCountry(data.address.country);
          if (curr) return curr;
        }
      } catch (e) {
        console.warn("Reverse geocode failed, using fallback", e);
      }
    }
    if (fallbackCountry) {
      return currencyService.getCurrencyForCountry(fallbackCountry);
    }
    return null;
  };

  useEffect(() => {
    let active = true;
    
    const initializeCurrencies = async () => {
      setLoading(true);
      
      if (isCustomTrip) {
        // Custom Trip: FROM = Start Location, TO = Destination Location
        const sCurr = await resolveCurrency(startLat, startLon, startCountry);
        const dCurr = await resolveCurrency(destLat, destLon, destinationCountry);
        
        if (active) {
          if (sCurr) setFromCurrency(sCurr);
          if (dCurr) setToCurrency(dCurr);
        }
      } else {
        // Destination Page: FROM = Destination Location, TO = INR (default)
        const dCurr = await resolveCurrency(destLat, destLon, destinationCountry);
        
        if (active) {
          if (dCurr) setFromCurrency(dCurr);
          setToCurrency('INR'); // Enforce INR as default TO location per user request
        }
      }
    };
    
    initializeCurrencies().finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [startLat, startLon, destLat, destLon, startCountry, destinationCountry, isCustomTrip]);

  useEffect(() => {
    let active = true;
    const fetchRates = async () => {
      setError(null);
      try {
        // Fetch rates based on 'INR' as the base for simplicity (the service handles it)
        const data = await currencyService.getRates('INR');
        if (active) {
          setRates(data.conversion_rates);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Exchange rate temporarily unavailable');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchRates();
    return () => { active = false; };
  }, []);

  const convertedAmount = useMemo(() => {
    if (!rates || !amount || isNaN(amount)) return 0;
    const fromRate = rates[fromCurrency];
    const toRate = rates[toCurrency];
    return currencyService.convert(Number(amount), fromRate, toRate);
  }, [amount, fromCurrency, toCurrency, rates]);

  const handleSwap = () => {
    setIsSwapping(true);
    setTimeout(() => {
      setFromCurrency(toCurrency);
      setToCurrency(fromCurrency);
      setIsSwapping(false);
    }, 300);
  };

  const costData = useMemo(() => {
    return currencyService.getCostComparison(destinationCountry, startCountry, fromCurrency);
  }, [destinationCountry, startCountry, fromCurrency]);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 backdrop-blur-xl p-4 shadow-md text-[var(--text-primary)] transition-colors duration-300">
      <h3 className="mb-3 text-[1rem] font-bold flex items-center gap-2">
        <i className="pi pi-money-bill text-[var(--theme-primary)]" />
        Currency & Travel Costs
      </h3>

      {loading || !rates ? (
        <div className="flex flex-col items-center justify-center py-8 gap-3">
          <i className="pi pi-spinner pi-spin text-2xl text-[var(--theme-primary)] opacity-80" />
          <span className="text-xs font-bold text-[var(--text-secondary)]">Fetching live rates...</span>
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 text-amber-500 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl text-xs font-bold">
          <i className="pi pi-exclamation-triangle" />
          {error}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Currency Converter */}
          <div className="relative flex flex-col gap-2 bg-[var(--bg-surface-raised)]/50 p-3 rounded-2xl border border-[var(--border-subtle)]">
            
            {/* From */}
            <div className="flex justify-between items-end gap-2 pb-3">
              <div className="flex flex-col gap-1 w-1/3">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">From</label>
                <select 
                  value={fromCurrency} 
                  onChange={(e) => setFromCurrency(e.target.value)}
                  className="bg-transparent text-sm font-black border-none focus:outline-none cursor-pointer appearance-none"
                >
                  {Array.from(new Set([...CURRENCIES, fromCurrency])).map(c => <option key={c} value={c} className="bg-[var(--bg-surface)]">{c}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1 w-2/3 items-end">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Amount</label>
                <input 
                  type="number" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full text-right bg-transparent text-lg font-bold border-none focus:outline-none truncate"
                  min="0"
                />
              </div>
            </div>

            {/* Swap Button */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
              <motion.button 
                onClick={handleSwap}
                animate={{ rotate: isSwapping ? 180 : 0 }}
                transition={{ duration: 0.3 }}
                className="w-8 h-8 rounded-full bg-[var(--theme-primary)] text-white shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-transform"
              >
                <i className="pi pi-arrow-right-arrow-left text-xs" />
              </motion.button>
            </div>

            {/* Divider */}
            <div className="h-px w-full bg-[var(--border-subtle)] relative"></div>

            {/* To */}
            <div className="flex justify-between items-start gap-2 pt-3">
              <div className="flex flex-col gap-1 w-1/3">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mt-1">To</label>
                <select 
                  value={toCurrency} 
                  onChange={(e) => setToCurrency(e.target.value)}
                  className="bg-transparent text-sm font-black border-none focus:outline-none cursor-pointer appearance-none"
                >
                  {Array.from(new Set([...CURRENCIES, toCurrency])).map(c => <option key={c} value={c} className="bg-[var(--bg-surface)]">{c}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1 w-2/3 items-end">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mt-1">Converted</label>
                <AnimatePresence mode="wait">
                  <motion.span 
                    key={convertedAmount}
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="text-[1.2rem] font-black text-[var(--theme-primary)] truncate max-w-full text-right block"
                  >
                    {convertedAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            {/* Exchange Rate Info */}
            <div className="text-center mt-3">
              <span className="text-[10px] font-bold text-[var(--text-secondary)] opacity-70">
                1 {fromCurrency} {"\u2248"} {currencyService.convert(1, rates[fromCurrency], rates[toCurrency]).toFixed(4)} {toCurrency}
              </span>
            </div>
          </div>

          {/* Cost Comparison */}
          {costData ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-2 border-t border-[var(--border-subtle)] pt-4"
            >
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-3">Approximate Cost Comparison</h4>
              
              <div className="flex items-center gap-2 mb-4 bg-[var(--bg-surface-raised)]/40 p-2.5 rounded-xl border border-[var(--border-subtle)]">
                <span className="text-lg">
                  {costData.type === 'expensive' ? '🔴' : costData.type === 'cheaper' ? '🟢' : '🟡'}
                </span>
                <span className="text-xs font-bold leading-tight">{costData.verdict}</span>
              </div>

              <div className="text-[9px] text-center text-[var(--text-secondary)] opacity-60 mt-2 uppercase tracking-widest">
                Estimated travel costs
              </div>
            </motion.div>
          ) : (
            destinationCountry && (
              <div className="text-[10px] text-center text-[var(--text-secondary)] opacity-60 mt-2">
                Cost comparison unavailable for this destination
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}


