import React, { useMemo } from 'react';
import './InfiniteTravelBackground.css';

// High quality travel imagery covering various biomes/activities
const IMAGES = [
  "https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=600&q=80", // beach
  "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=600&q=80", // mountain
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=600&q=80", // lake
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=600&q=80", // road trip
  "https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=600&q=80", // waterfall
  "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=80", // snow
  "https://images.unsplash.com/photo-1480497490787-505ec076689f?auto=format&fit=crop&w=600&q=80", // northern lights
  "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=600&q=80", // city (venice)
  "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=600&q=80", // paris
  "https://images.unsplash.com/photo-1504280656632-8fb8eb615e45?auto=format&fit=crop&w=600&q=80", // historical (taj mahal)
  "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=600&q=80", // camping
  "https://images.unsplash.com/photo-1483683804023-6ccdb62f86ef?auto=format&fit=crop&w=600&q=80", // adventure
  "https://images.unsplash.com/photo-1517824806704-9040b037703b?auto=format&fit=crop&w=600&q=80", // forest
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80", // clear beach
  "https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=600&q=80", // hike
];

const getHeightClass = (index) => {
  const mod = index % 4;
  if (mod === 0) return 'card-h-short';
  if (mod === 1) return 'card-h-tall';
  if (mod === 2) return 'card-h-medium';
  return 'card-h-medium';
};

const Column = ({ direction, speed, imagesOffset, images }) => {
  // Rotate the array based on offset to make each column look different
  const columnImages = useMemo(() => {
    return [...images.slice(imagesOffset), ...images.slice(0, imagesOffset)];
  }, [images, imagesOffset]);

  // We duplicate the array to achieve the seamless infinite scroll
  const duplicatedImages = [...columnImages, ...columnImages];

  return (
    <div className={`infinite-travel-column`} data-direction={direction} data-speed={speed}>
      {duplicatedImages.map((src, index) => (
        <div key={`${index}-${src}`} className={`infinite-travel-card ${getHeightClass(index)}`}>
          <img src={src} alt="Travel Destination" loading="lazy" />
        </div>
      ))}
    </div>
  );
};

export default function InfiniteTravelBackground() {
  return (
    <div className="infinite-travel-bg-container">
      {/* 
        A grid of 5 columns. 
        Middle column is centered and goes opposite direction.
        Different speeds and offsets create a dynamic, natural layered parallax look.
      */}
      <div className="infinite-travel-grid">
        <Column direction="up" speed="slow" imagesOffset={0} images={IMAGES} />
        <Column direction="down" speed="fast" imagesOffset={3} images={IMAGES} />
        <Column direction="up" speed="medium" imagesOffset={6} images={IMAGES} />
        <Column direction="down" speed="slow" imagesOffset={9} images={IMAGES} />
        <Column direction="up" speed="fast" imagesOffset={12} images={IMAGES} />
      </div>
      <div className="infinite-travel-overlay"></div>
    </div>
  );
}
