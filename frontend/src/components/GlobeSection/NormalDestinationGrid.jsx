// GlobeSection/NormalDestinationGrid.jsx

import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";
import { staggerContainer } from "../../animations/variants";
import NormalDestinationCard from "./NormalDestinationCard";

export default function NormalDestinationGrid({ destinations, activeId, onSelect, loadMore, hasMore, status }) {
  const { ref, inView } = useInView({
    threshold: 0.1,
    rootMargin: "200px" // Load slightly before reaching the very bottom
  });

  useEffect(() => {
    if (inView && hasMore && status !== "loadingMore") {
      loadMore();
    }
  }, [inView, hasMore, status, loadMore]);

  return (
    <>
    <motion.div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      variants={staggerContainer(0.08, 0.05)}
    >
      {destinations.map((dest) => (
        <NormalDestinationCard
          key={dest.id}
          destination={dest}
          isActive={dest.id === activeId}
          onSelect={() => onSelect(dest.id)}
        />
      ))}
    </motion.div>
    
    {/* Infinite Scroll Trigger & Loader */}
    {hasMore && (
      <div ref={ref} className="w-full flex justify-center py-10">
         {status === "loadingMore" ? (
           <div className="flex items-center gap-3 text-[var(--text-secondary)] font-medium text-sm">
             <i className="pi pi-spin pi-spinner text-lg text-[var(--theme-primary)]" />
             Loading more destinations...
           </div>
         ) : null}
      </div>
    )}
    
    {!hasMore && destinations.length > 0 && (
      <div className="w-full text-center py-12 text-[var(--text-secondary)] font-medium text-sm">
        You've reached the end of the line.
      </div>
    )}
    </>
  );
}
