import React from 'react';
import TripMap from '../../pages/Itinerary/TripMap';

export default function GroupMap({ trip }) {
  if (!trip.destinationCoordinates) {
    return (
      <div className="py-20 text-center rounded-[32px] bg-white/10 dark:bg-black/20 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
        <i className="pi pi-map opacity-30 text-5xl mb-4 block" />
        <p className="font-bold">Map data is not available for this destination.</p>
      </div>
    );
  }

  const activeMembers = trip.members?.filter(m => m.locationSharingEnabled && m.lastLocation?.lat && m.lastLocation?.lng) || [];

  // Dynamically compute status as a fallback to ensure map logic is flawless
  let computedStatus = trip.status;
  if (trip.startDate && trip.endDate) {
    // Get local YYYY-MM-DD string
    const now = new Date();
    const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    
    if (todayStr >= trip.startDate && todayStr <= trip.endDate) {
      computedStatus = 'active';
    } else if (todayStr < trip.startDate) {
      computedStatus = 'upcoming';
    } else if (todayStr > trip.endDate) {
      computedStatus = 'completed';
    }
  }

  return (
    <div className="h-[600px] w-full relative z-0 flex flex-col">
      {/* Remove me later: Debug indicator to verify hot-reload */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-black/80 text-white px-4 py-2 rounded-full font-bold text-xs pointer-events-none border border-white/20">
        Status: {computedStatus} | {trip.startDate} to {trip.endDate}
      </div>
      
      <TripMap 
        start={trip.startLocation} 
        destination={{ ...trip.destinationCoordinates, name: trip.destination }} 
        status={computedStatus}
        groupmates={activeMembers}
      />
    </div>
  );
}
