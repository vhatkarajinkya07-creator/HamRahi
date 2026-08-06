import React, { useEffect } from "react";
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

function MapBounds({ start, destination }) {
  const map = useMap();
  
  useEffect(() => {
    if (start && destination) {
      const bounds = L.latLngBounds([start.lat, start.lng], [destination.lat, destination.lng]);
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (start) {
      map.setView([start.lat, start.lng], 10);
    } else if (destination) {
      map.setView([destination.lat, destination.lng], 10);
    }
  }, [map, start, destination]);
  
  return null;
}

export default function TripMap({ start, destination }) {
  // Default world view if no coordinates are provided
  const defaultCenter = [20, 0];

  return (
    <div className="w-full h-[300px] md:h-[400px] rounded-[24px] overflow-hidden border border-[var(--border-subtle)] shadow-sm relative z-0 group">
      <style>{`
        /* Custom Leaflet Zoom Controls */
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
          transform: translateY(-1px);
        }
        .leaflet-control-zoom a:active {
          transform: translateY(1px);
        }
        
        /* Optional: Hide attribution if required */
        .leaflet-control-attribution {
          display: none !important;
        }
      `}</style>
      
      <MapContainer
        center={defaultCenter}
        zoom={2}
        scrollWheelZoom={true}
        style={{ height: "100%", width: "100%", zIndex: 1 }}
        attributionControl={false} /* Removes leaflet branding */
        zoomControl={false} /* Disable default zoom to use custom positioned one */
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        
        {/* Custom Zoom Control Placement */}
        <ZoomControl position="bottomright" />

        {start && (
          <Marker position={[start.lat, start.lng]}>
            <Popup className="font-sans font-bold text-sm">
              Origin: {start.name}
            </Popup>
          </Marker>
        )}
        
        {destination && (
          <Marker position={[destination.lat, destination.lng]}>
            <Popup className="font-sans font-bold text-sm text-[var(--theme-primary)]">
              Destination: {destination.name}
            </Popup>
          </Marker>
        )}

        {start && destination && (
          <Polyline 
            positions={[[start.lat, start.lng], [destination.lat, destination.lng]]}
            color="var(--theme-primary)"
            weight={3}
            dashArray="8, 8"
            opacity={0.8}
          />
        )}
        
        <MapBounds start={start} destination={destination} />
      </MapContainer>
    </div>
  );
}