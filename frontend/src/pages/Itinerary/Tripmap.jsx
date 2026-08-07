import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix for default marker icons in Leaflet when using Webpack/Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Custom Icons for POIs
const createIcon = (color) => {
  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

const icons = {
  hotel: createIcon('blue'),
  restaurant: createIcon('orange'),
  attraction: createIcon('violet'),
  default: createIcon('red')
};

function MapBounds({ start, destination, pois }) {
  const map = useMap();
  
  useEffect(() => {
    if (pois && pois.length > 0) {
       // Fit bounds to POIs if they exist
       const bounds = L.latLngBounds(pois.map(p => [p.lat, p.lon]));
       if (destination) bounds.extend([destination.lat, destination.lng]);
       map.fitBounds(bounds, { padding: [50, 50] });
    } else if (start && destination) {
      const bounds = L.latLngBounds([start.lat, start.lng], [destination.lat, destination.lng]);
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (start) {
      map.setView([start.lat, start.lng], 10);
    } else if (destination) {
      map.setView([destination.lat, destination.lng], 13);
    }
  }, [map, start, destination, pois]);
  
  return null;
}

export default function TripMap({ start, destination }) {
  const defaultCenter = [20, 0];
  const [activeCategory, setActiveCategory] = useState(null);
  const [pois, setPois] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!destination || !activeCategory) {
      setPois([]);
      return;
    }

    const fetchPOIs = async () => {
      setLoading(true);
      try {
        let tagQuery = "";
        if (activeCategory === "hotel") tagQuery = 'node["tourism"="hotel"]';
        else if (activeCategory === "restaurant") tagQuery = 'node["amenity"="restaurant"]';
        else if (activeCategory === "attraction") tagQuery = 'node["tourism"="attraction"]';

        const query = `
          [out:json];
          (
            ${tagQuery}(around:5000,${destination.lat},${destination.lng});
          );
          out body 15;
        `;
        
        const res = await fetch(`https://overpass-api.de/api/interpreter`, {
          method: "POST",
          body: query
        });
        const data = await res.json();
        const results = data.elements
          .filter(e => e.tags && e.tags.name)
          .map(e => ({
            id: e.id,
            lat: e.lat,
            lon: e.lon,
            name: e.tags.name,
            type: activeCategory
          }));
        setPois(results);
      } catch (err) {
        console.error("Failed to fetch POIs", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPOIs();
  }, [destination, activeCategory]);

  return (
    <div className="w-full relative h-full overflow-hidden rounded-[32px] border border-white/20 shadow-2xl z-0 group bg-[var(--bg-surface)]">
      
      {/* POI Overlay Controls */}
      {destination && (
        <div className="absolute top-4 left-4 z-[400] flex flex-wrap gap-2 pointer-events-auto">
          <button 
            type="button"
            onClick={() => setActiveCategory(activeCategory === 'hotel' ? null : 'hotel')}
            className={`px-3 py-1.5 text-xs font-bold rounded-full backdrop-blur-md transition-all shadow-sm flex items-center gap-1.5 border
              ${activeCategory === 'hotel' 
                ? 'bg-blue-500 text-white border-blue-500' 
                : 'bg-[var(--bg-surface)]/80 text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface-raised)]'}`}
          >
            <i className="pi pi-building text-[10px]" /> Hotels
          </button>
          <button 
            type="button"
            onClick={() => setActiveCategory(activeCategory === 'restaurant' ? null : 'restaurant')}
            className={`px-3 py-1.5 text-xs font-bold rounded-full backdrop-blur-md transition-all shadow-sm flex items-center gap-1.5 border
              ${activeCategory === 'restaurant' 
                ? 'bg-orange-500 text-white border-orange-500' 
                : 'bg-[var(--bg-surface)]/80 text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface-raised)]'}`}
          >
            <i className="pi pi-shop text-[10px]" /> Food
          </button>
          <button 
            type="button"
            onClick={() => setActiveCategory(activeCategory === 'attraction' ? null : 'attraction')}
            className={`px-3 py-1.5 text-xs font-bold rounded-full backdrop-blur-md transition-all shadow-sm flex items-center gap-1.5 border
              ${activeCategory === 'attraction' 
                ? 'bg-violet-500 text-white border-violet-500' 
                : 'bg-[var(--bg-surface)]/80 text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface-raised)]'}`}
          >
            <i className="pi pi-camera text-[10px]" /> Attractions
          </button>
        </div>
      )}

      {loading && (
        <div className="absolute top-16 left-4 z-[400] bg-[var(--bg-surface)]/90 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)] flex items-center gap-2">
          <i className="pi pi-spin pi-spinner text-[10px]" /> Loading {activeCategory}s...
        </div>
      )}

      <style>{`
        .leaflet-control-zoom {
          border: none !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
          margin: 16px !important;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .leaflet-control-zoom a {
          background-color: var(--bg-surface) !important;
          color: var(--text-primary) !important;
          border: 1px solid var(--border-subtle) !important;
          border-radius: 12px !important;
          width: 36px !important;
          height: 36px !important;
          line-height: 34px !important;
          font-size: 18px !important;
          font-weight: 600 !important;
          display: flex !important;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease !important;
          text-decoration: none !important;
        }
        .leaflet-control-zoom a:hover {
          background-color: var(--theme-primary) !important;
          color: #fff !important;
          border-color: var(--theme-primary) !important;
        }
        .leaflet-control-attribution { display: none !important; }
      `}</style>
      
      <MapContainer
        center={defaultCenter}
        zoom={2}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%", zIndex: 1 }}
        attributionControl={false}
        zoomControl={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
        <ZoomControl position="bottomright" />

        {start && (
          <Marker position={[start.lat, start.lng]} icon={icons.default}>
            <Popup className="font-sans font-bold text-sm">Origin: {start.name}</Popup>
          </Marker>
        )}
        
        {destination && (
          <Marker position={[destination.lat, destination.lng]} icon={icons.default}>
            <Popup className="font-sans font-bold text-sm text-[var(--theme-primary)]">Destination: {destination.name}</Popup>
          </Marker>
        )}

        {/* POI Markers */}
        {pois.map(poi => (
          <Marker key={poi.id} position={[poi.lat, poi.lon]} icon={icons[poi.type]}>
            <Popup className="font-sans font-bold text-xs">{poi.name}</Popup>
          </Marker>
        ))}

        {start && destination && (
          <Polyline 
            positions={[[start.lat, start.lng], [destination.lat, destination.lng]]}
            color="var(--theme-primary)"
            weight={3}
            dashArray="8, 8"
            opacity={0.8}
          />
        )}
        
        <MapBounds start={start} destination={destination} pois={pois} />
      </MapContainer>
    </div>
  );
}