import React, { useMemo } from "react";
import "./AnimatedTravelBackground.css";

// Premium travel images extracted from destinationMapper.js
const travelImages = [
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1517299321609-52687d1bc55a?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1483921020237-2ff51e8e4b22?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=800&q=80"
];

// Helper to shuffle array cleanly
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function AnimatedTravelBackground() {
  // Memoize column images to avoid reshuffling on every render
  const columns = useMemo(() => {
    return Array.from({ length: 4 }).map(() => {
      // Create a shuffled subset of images
      const shuffled = shuffleArray(travelImages).slice(0, 8);
      // Duplicate them to allow seamless infinite scrolling
      return [...shuffled, ...shuffled];
    });
  }, []);

  return (
    <div className="travel-background-container" aria-hidden="true">
      <div className="travel-background-overlay" />
      <div className="travel-gallery">
        {columns.map((colImages, colIndex) => {
          // Alternate direction: UP, DOWN, UP, DOWN
          const directionClass = colIndex % 2 === 0 ? "up" : "down";
          
          return (
            <div key={`col-${colIndex}`} className={`travel-column ${directionClass}`}>
              {colImages.map((src, imgIndex) => (
                <div key={`img-${colIndex}-${imgIndex}`} className="travel-image-wrapper">
                  <img src={src} alt="" loading="lazy" />
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
