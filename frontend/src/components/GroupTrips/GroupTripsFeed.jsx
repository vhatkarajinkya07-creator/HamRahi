import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import OrganiseTripCard from "./OrganiseTripCard";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const POPULAR_DESTINATIONS = [
  { name: "Manali", icon: "🏔" },
  { name: "Goa", icon: "🏖" },
  { name: "Kashmir", icon: "🌸" },
  { name: "Spiti", icon: "🏕" },
  { name: "Kerala", icon: "🌊" },
  { name: "Jaipur", icon: "🛕" },
  { name: "Ladakh", icon: "🏔" }
];

export default function GroupTripsFeed() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDestination, setActiveDestination] = useState("");
  
  // We can expand these filters later
  const [budgetFilter, setBudgetFilter] = useState("");
  
  useEffect(() => {
    fetchTrips();
  }, [activeDestination, budgetFilter]);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      let queryParams = [];
      if (activeDestination) queryParams.push(`destination=${activeDestination}`);
      if (budgetFilter) queryParams.push(`budget=${budgetFilter}`);
      
      const queryString = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';
      const response = await axios.get(`${API_URL}/group-trips${queryString}`);
      
      setTrips(response.data);
    } catch (err) {
      console.error("Failed to fetch trips:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveDestination(searchQuery);
  };

  const handleChipClick = (destName) => {
    if (activeDestination === destName) {
      setActiveDestination("");
      setSearchQuery("");
    } else {
      setActiveDestination(destName);
      setSearchQuery(destName);
    }
  };

  const handleOrganizePrefilled = () => {
    navigate(`/organize-trip?dest=${encodeURIComponent(activeDestination)}`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 pb-32">
      
      {/* Search Bar Container */}
      <div className="mb-6 relative z-30">
        <form onSubmit={handleSearchSubmit} className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <i className="pi pi-search text-(--text-secondary) group-focus-within:text-(--text-primary) transition-colors"></i>
          </div>
          <input
            type="text"
            className="w-full bg-(--bg-surface)/80 backdrop-blur-md text-(--text-primary) border-[1.5px] border-(--border-subtle) rounded-full py-3.5 pl-12 pr-4 shadow-sm focus:outline-none focus:border-(--text-primary) transition-all font-medium placeholder:font-normal"
            placeholder="Search destinations (e.g., Manali, Goa)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button 
              type="button" 
              onClick={() => { setSearchQuery(""); setActiveDestination(""); }}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-(--text-secondary) hover:text-(--text-primary)"
            >
              <i className="pi pi-times-circle"></i>
            </button>
          )}
        </form>
      </div>

      {/* Popular Destination Chips */}
      <div className="flex overflow-x-auto gap-2 pb-2 mb-6 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 mask-edges">
        {POPULAR_DESTINATIONS.map((dest) => (
          <button
            key={dest.name}
            onClick={() => handleChipClick(dest.name)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full border transition-all duration-300 font-medium text-sm ${
              activeDestination === dest.name
                ? "bg-(--text-primary) text-(--bg-base) border-(--text-primary) shadow-md"
                : "bg-(--bg-surface)/60 text-(--text-secondary) border-(--border-subtle) hover:border-(--text-primary) hover:text-(--text-primary)"
            }`}
          >
            <span>{dest.icon}</span>
            <span>{dest.name}</span>
          </button>
        ))}
      </div>

      {/* Minimal Filters Row */}
      <div className="flex flex-wrap gap-3 mb-8">
        <select 
          className="bg-(--bg-surface)/50 border border-(--border-subtle) text-(--text-secondary) text-xs font-medium rounded-lg px-3 py-1.5 focus:outline-none focus:border-(--text-primary)"
          value={budgetFilter}
          onChange={(e) => setBudgetFilter(e.target.value)}
        >
          <option value="">Budget: Any</option>
          <option value="5000">Under ₹5,000</option>
          <option value="15000">Under ₹15,000</option>
          <option value="30000">Under ₹30,000</option>
        </select>
        <button className="bg-(--bg-surface)/50 border border-(--border-subtle) text-(--text-secondary) text-xs font-medium rounded-lg px-3 py-1.5 hover:border-(--text-primary) transition-colors">
          Departure Month <i className="pi pi-angle-down ml-1 text-[10px]"></i>
        </button>
        <button className="bg-(--bg-surface)/50 border border-(--border-subtle) text-(--text-secondary) text-xs font-medium rounded-lg px-3 py-1.5 hover:border-(--text-primary) transition-colors">
          Duration <i className="pi pi-angle-down ml-1 text-[10px]"></i>
        </button>
      </div>

      {/* Results Title */}
      {activeDestination && !loading && (
        <h2 className="text-xl font-bold text-(--text-primary) mb-6">
          Trips available for <span className="text-blue-500">{activeDestination}</span>
          <span className="text-sm font-medium text-(--text-secondary) ml-2 bg-(--bg-surface) px-2 py-0.5 rounded-md border border-(--border-subtle)">
            {trips.length} Found
          </span>
        </h2>
      )}

      {/* Trips Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse bg-(--bg-surface) rounded-2xl h-80 border border-(--border-subtle)">
               <div className="w-full h-48 bg-gray-300 dark:bg-gray-700 rounded-t-2xl"></div>
               <div className="p-4 space-y-3">
                 <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/3"></div>
                 <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-3/4"></div>
                 <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/2"></div>
               </div>
            </div>
          ))}
        </div>
      ) : trips.length > 0 ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {trips.map((trip) => (
            <OrganiseTripCard key={trip._id} trip={trip} />
          ))}
        </motion.div>
      ) : (
        /* Premium Empty State */
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center text-center py-20 px-4 bg-(--bg-surface)/40 border border-(--border-subtle) border-dashed rounded-3xl"
        >
          <div className="w-20 h-20 bg-(--bg-surface) border border-(--border-subtle) rounded-full flex items-center justify-center shadow-sm mb-6 relative">
            <span className="text-4xl">🌍</span>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-(--bg-base) rounded-full flex items-center justify-center text-[10px]">
              ✨
            </div>
          </div>
          
          <h3 className="text-xl font-extrabold text-(--text-primary) mb-2">
            {activeDestination 
              ? `No group trips are currently available for ${activeDestination}.`
              : "No adventures yet."}
          </h3>
          <p className="text-(--text-secondary) max-w-md mb-8">
            {activeDestination 
              ? "Be the first explorer to organize a journey there and bring people together."
              : "Be the first explorer to organize an unforgettable journey. The community is waiting."}
          </p>
          
          <button 
            onClick={activeDestination ? handleOrganizePrefilled : () => navigate("/organize-trip")}
            className="px-6 py-3 rounded-xl bg-(--text-primary) text-(--bg-base) font-bold hover:scale-105 transition-transform shadow-md flex items-center gap-2"
          >
            <i className="pi pi-plus text-sm"></i> Organize {activeDestination ? 'this ' : ''}Trip
          </button>
        </motion.div>
      )}

      {/* Floating Organize Trip Button (Sticky to bottom right) */}
      <Link 
        to="/organize-trip"
        className="fixed bottom-24 right-6 sm:right-8 z-40 bg-(--text-primary) text-(--bg-base) px-5 py-3.5 rounded-full font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2"
      >
        <i className="pi pi-plus"></i> Organize Trip
      </Link>

    </div>
  );
}
