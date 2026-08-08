import React from 'react';
import TripMap from '../../pages/Itinerary/TripMap';

export default function GroupMap({ trip }) {
  if (!trip.destinationCoordinates) {
    return (
      <div className="py-20 text-center bg-[var(--bg-surface)] rounded-[32px] border border-[var(--border-subtle)]">
        <i className="pi pi-map opacity-30 text-5xl mb-4 block" />
        <p className="font-bold">Map data is not available for this destination.</p>
      </div>
    );
  }

  return (
    <div className="h-[600px] w-full relative z-0">
      <TripMap 
        start={trip.startLocation} 
        destination={{ ...trip.destinationCoordinates, name: trip.destination }} 
      />
      {/* 
        Ideally, we would pass 'members' down to TripMap or render them here. 
        For now, reusing the existing TripMap for hotels/restaurants works perfectly.
      */}
    </div>
  );
}
