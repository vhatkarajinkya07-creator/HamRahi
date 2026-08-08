import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import CommunityFeed from "./CommunityFeed";
import Travelers from "../Travelers/Travelers";
import GroupTripsFeed from "../../components/GroupTrips/GroupTripsFeed";
import DataTunnelBackground from "../../components/DataTunnelBackground/DataTunnelBackground";

export default function CommunityPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "travelers" ? "travelers" : "stories";
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const currentTab = searchParams.get("tab");
    if (currentTab === "travelers" || currentTab === "stories") {
      setActiveTab(currentTab);
    } else {
      setActiveTab("stories");
    }
  }, [searchParams]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="min-h-screen pt-nav-h bg-(--bg-base) transition-colors duration-300">
      {/* Data Tunnel animated background — Community page only */}
      <DataTunnelBackground />
      {/* Premium Segmented Toggle Container */}
      <div className="max-w-md mx-auto pt-8 px-4 relative z-10">
        <div className="flex relative p-1.5 bg-(--bg-surface)/60 backdrop-blur-xl border border-(--border-subtle) rounded-full shadow-inner shadow-black/5">
          {["stories", "travelers", "group-trips"].map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={`relative flex-1 py-2.5 text-sm font-bold capitalize transition-colors duration-300 z-10 ${
                  isActive ? "text-(--bg-base)" : "text-(--text-secondary) hover:text-(--text-primary)"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="community-active-tab"
                    className="absolute inset-0 bg-(--text-primary) rounded-full shadow-md"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative z-10">
                  {tab === 'stories' ? 'Travel Stories' : tab === 'travelers' ? 'Travellers' : 'Group Trips'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content Area */}
      <div className="relative">
        <AnimatePresence mode="wait">
          {activeTab === "stories" && (
            <motion.div
              key="stories"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <CommunityFeed />
            </motion.div>
          )}
          {activeTab === "travelers" && (
            <motion.div
              key="travelers"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <Travelers />
            </motion.div>
          )}
          {activeTab === "group-trips" && (
            <motion.div
              key="group-trips"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <GroupTripsFeed />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
