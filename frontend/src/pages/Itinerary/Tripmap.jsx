import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, ZoomControl, Tooltip } from "react-leaflet";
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

const createMemberIcon = (member) => {
  const imgUrl = member.user?.profilePicture?.url;
  const initial = member.user?.name?.charAt(0) || 'U';
  const html = `
    <div style="
      width: 40px; height: 40px; border-radius: 50%; 
      background-color: var(--theme-primary); color: white;
      border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3);
      display: flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 16px; overflow: hidden; font-family: sans-serif;
    ">
      ${imgUrl ? `<img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;" />` : initial}
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-member-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });
};

function MapBounds({ start, destination, pois, status, groupmates }) {
  const map = useMap();
  const [animated, setAnimated] = useState(false);
  
  useEffect(() => {
    // If we have both, it's upcoming, and we haven't animated yet
    if (status === 'upcoming' && start?.lat && start?.lng && destination?.lat && destination?.lng && !animated && (!pois || pois.length === 0)) {
      map.setView([start.lat, start.lng], 13);
      setAnimated(true);
      const timer = setTimeout(() => {
        map.flyTo([destination.lat, destination.lng], 12, { duration: 3.5 });
      }, 1500);
      return () => clearTimeout(timer);
    }

    if (pois && pois.length > 0) {
       const bounds = L.latLngBounds(pois.map(p => [p.lat, p.lon]));
       if (destination?.lat && destination?.lng) bounds.extend([destination.lat, destination.lng]);
       map.fitBounds(bounds, { padding: [50, 50] });
    } else if (status === 'active' && destination?.lat && destination?.lng) {
       // Fit bounds to destination and active groupmates
       const bounds = L.latLngBounds([destination.lat, destination.lng], [destination.lat, destination.lng]);
       if (groupmates && groupmates.length > 0) {
         groupmates.forEach(m => {
           if (m.lastLocation?.lat && m.lastLocation?.lng) {
             bounds.extend([m.lastLocation.lat, m.lastLocation.lng]);
           }
         });
       }
       map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else if (start?.lat && start?.lng && destination?.lat && destination?.lng && (status !== 'upcoming' || animated)) {
      const bounds = L.latLngBounds([start.lat, start.lng], [destination.lat, destination.lng]);
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (start?.lat && start?.lng && (status !== 'upcoming' || animated)) {
      map.setView([start.lat, start.lng], 10);
    } else if (destination?.lat && destination?.lng && (status !== 'upcoming' || animated)) {
      map.setView([destination.lat, destination.lng], 13);
    }
  }, [map, start, destination, pois, status, animated, groupmates]);
  
  return null;
}

function FocusPoi({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.flyTo(coords, 16, { duration: 1.5 });
    }
  }, [coords, map]);
  return null;
}

export default function TripMap({ start, destination, status, groupmates }) {
  const defaultCenter = [20, 0];
  const [activeCategory, setActiveCategory] = useState(null);
  const [pois, setPois] = useState([]);
  const [loading, setLoading] = useState(false);
  const [focusedPoi, setFocusedPoi] = useState(null);
  const [viewMode, setViewMode] = useState('map'); // 'map' or 'list'
  const [routeCoords, setRouteCoords] = useState([]);

  // Fetch real route from OSRM
  useEffect(() => {
    if (start && destination && start.lat && start.lng && destination.lat && destination.lng) {
      const fetchRoute = async () => {
        try {
          const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`);
          const data = await res.json();
          if (data.routes && data.routes.length > 0) {
            const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
            setRouteCoords(coords);
          } else {
            setRouteCoords([[start.lat, start.lng], [destination.lat, destination.lng]]);
          }
        } catch (err) {
          console.error("Failed to fetch route", err);
          setRouteCoords([[start.lat, start.lng], [destination.lat, destination.lng]]);
        }
      };
      fetchRoute();
    } else {
      setRouteCoords([]);
    }
  }, [start, destination]);

  useEffect(() => {
    setFocusedPoi(null);
    if (!destination || !activeCategory) {
      setPois([]);
      return;
    }

    const fetchPOIs = async () => {
      if (!destination.lat || !destination.lng) {
        console.warn("Invalid destination coordinates for POI fetch");
        return;
      }
      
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
        
        if (!res.ok) {
          throw new Error(`Overpass API responded with status: ${res.status}`);
        }
        
        const text = await res.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch (err) {
          throw new Error("Failed to parse Overpass response as JSON");
        }
        
        const results = (data.elements || [])
          .filter(e => e.tags && e.tags.name)
          .map(e => ({
            id: e.id,
            lat: e.lat,
            lon: e.lon,
            name: e.tags.name,
            type: activeCategory,
            website: e.tags.website || e.tags['contact:website'] || null,
            phone: e.tags.phone || e.tags['contact:phone'] || null,
            address: e.tags['addr:street'] ? `${e.tags['addr:street']} ${e.tags['addr:housenumber'] || ''}` : null,
            stars: e.tags.stars || null,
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
        <div className="absolute top-4 left-4 right-4 z-[600] flex flex-wrap items-start justify-between pointer-events-none">
          <div className="flex flex-wrap gap-2 pointer-events-auto">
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

          {activeCategory && pois.length > 0 && (
            <div className="flex bg-black/60 backdrop-blur-md rounded-xl p-1 border border-white/20 pointer-events-auto shadow-sm ml-auto">
              <button 
                onClick={() => setViewMode('map')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 ${viewMode === 'map' ? 'bg-white text-black shadow-sm' : 'text-white/70 hover:text-white'}`}
              >
                <i className="pi pi-map" /> Map
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 ${viewMode === 'list' ? 'bg-white text-black shadow-sm' : 'text-white/70 hover:text-white'}`}
              >
                <i className="pi pi-list" /> List
              </button>
            </div>
          )}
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

        {start && start.lat && start.lng && (
          <Marker position={[start.lat, start.lng]} icon={icons.default}>
            <Popup className="font-sans font-bold text-sm">Origin: {start.name}</Popup>
          </Marker>
        )}
        
        {destination && destination.lat && destination.lng && (
          <Marker position={[destination.lat, destination.lng]} icon={icons.default}>
            <Popup className="font-sans font-bold text-sm text-[var(--theme-primary)]">Destination: {destination.name}</Popup>
          </Marker>
        )}

        {/* POI Markers */}
        {pois.map(poi => (
          <Marker key={poi.id} position={[poi.lat, poi.lon]} icon={icons[poi.type]}>
            <Tooltip direction="top" offset={[0, -35]} opacity={1} permanent className="font-sans font-bold text-[10px] bg-white/90 backdrop-blur-md border-none shadow-md rounded-lg px-2 py-1 text-black">
              {poi.name}
            </Tooltip>
            <Popup className="font-sans font-bold text-xs">{poi.name}</Popup>
          </Marker>
        ))}

        {status !== 'active' && routeCoords.length > 0 && (
          <Polyline 
            positions={routeCoords}
            color="var(--theme-primary)"
            weight={4}
            opacity={0.8}
            dashArray="10, 10" // Make it dashed just to be clear it's the full route
          />
        )}

        {/* Render Groupmates if active */}
        {status === 'active' && groupmates && groupmates.map(member => (
          <Marker 
            key={member.user?._id || Math.random()} 
            position={[member.lastLocation.lat, member.lastLocation.lng]} 
            icon={createMemberIcon(member)}
            zIndexOffset={1000}
          >
            <Tooltip direction="top" offset={[0, -40]} opacity={1} permanent className="font-sans font-bold text-[10px] bg-black text-white border-none shadow-xl rounded-lg px-3 py-1.5 backdrop-blur-md">
              {member.user?.name}
            </Tooltip>
          </Marker>
        ))}
        
        <MapBounds start={start} destination={destination} pois={pois} status={status} groupmates={groupmates} />
        <FocusPoi coords={focusedPoi} />
      </MapContainer>

      {/* Vertical List View Overlay */}
      {viewMode === 'list' && activeCategory && pois.length > 0 && (
        <div className="absolute inset-0 pt-20 pb-6 px-6 bg-[var(--bg-base)] z-[40] overflow-y-auto custom-scrollbar">
          <h2 className="text-2xl font-black mb-6 capitalize text-[var(--text-primary)]">
            <i className={`pi ${activeCategory === 'hotel' ? 'pi-building text-blue-500' : activeCategory === 'restaurant' ? 'pi-shop text-orange-500' : 'pi-camera text-violet-500'} mr-3`} />
            {activeCategory}s nearby
          </h2>
          <div className="flex flex-col gap-4">
            {pois.map(poi => (
              <div key={poi.id} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 hover:border-[var(--theme-primary)] transition-all flex flex-col sm:flex-row gap-4 items-start sm:items-center shadow-sm">
                <div className="flex-1">
                  <h3 className="font-bold text-lg leading-tight mb-2 text-[var(--text-primary)]">{poi.name}</h3>
                  
                  {poi.stars && (
                    <div className="flex items-center gap-1 mb-3">
                      {Array.from({ length: Math.min(5, parseInt(poi.stars) || 0) }).map((_, i) => (
                        <i key={i} className="pi pi-star-fill text-yellow-500 text-xs" />
                      ))}
                    </div>
                  )}
                  
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--text-secondary)] mt-2">
                    {poi.address && <p className="flex items-center gap-2"><i className="pi pi-map-marker text-blue-500/70" /> <span>{poi.address}</span></p>}
                    {poi.phone && <p className="flex items-center gap-2"><i className="pi pi-phone text-green-500/70" /> <span>{poi.phone}</span></p>}
                    {poi.website && (
                      <p className="flex items-center gap-2">
                        <i className="pi pi-globe text-violet-500/70" /> 
                        <a href={poi.website.startsWith('http') ? poi.website : `http://${poi.website}`} target="_blank" rel="noreferrer" className="text-[var(--theme-primary)] hover:underline truncate">Website</a>
                      </p>
                    )}
                  </div>
                </div>
                
                <button 
                  onClick={() => {
                    setFocusedPoi([poi.lat, poi.lon]);
                    setViewMode('map');
                  }}
                  className="w-full sm:w-auto px-6 py-2.5 bg-[var(--bg-surface-raised)] hover:bg-[var(--theme-primary)] hover:text-white text-[var(--text-primary)] rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 shrink-0"
                >
                  <i className="pi pi-map-marker" /> Show on Map
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* POI Side List Overlay (Only in Map View) */}
      {viewMode === 'map' && activeCategory && pois.length > 0 && !loading && (
        <div className="absolute top-20 right-4 bottom-24 w-64 bg-black/70 backdrop-blur-xl rounded-2xl border border-white/20 p-4 shadow-2xl z-[500] flex flex-col overflow-hidden pointer-events-auto">
          <h3 className="text-white font-black mb-4 capitalize flex items-center gap-2">
            <i className={`pi ${activeCategory === 'hotel' ? 'pi-building text-blue-400' : activeCategory === 'restaurant' ? 'pi-shop text-orange-400' : 'pi-camera text-violet-400'}`} />
            {activeCategory}s
          </h3>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
            {pois.map(poi => (
              <div key={poi.id} className="bg-white/10 hover:bg-white/20 transition-all p-3 rounded-xl group border border-white/5">
                <p className="text-white text-xs font-bold leading-snug mb-2">{poi.name}</p>
                <button 
                  onClick={() => setFocusedPoi([poi.lat, poi.lon])}
                  className="text-[var(--theme-primary)] text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-all hover:text-white"
                >
                  <i className="pi pi-map-marker" /> View on map
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}