// don't touch 
//      -AJINKYA


import { useEffect, useState } from "react";
import Hero from "../../components/Hero/Hero";
import ThemeSection from "../../components/ThemeSection/ThemeSection";
import GlobeSection from "../../components/GlobeSection/GlobeSection";
import DestinationSearch from "../../components/DestinationSearch/DestinationSearch";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    document.documentElement.classList.add("home-snap-active");
    return () => {
      document.documentElement.classList.remove("home-snap-active");
    };
  }, []);

  return (
    <main className="home-scroll-container">
      <div className="relative home-section-snap">
        <Hero />
        <div 
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-linear-to-b from-transparent to-(--bg-base) z-10"
          aria-hidden="true"
        />
      </div>
      <div className="home-section-snap">
        <ThemeSection setSelectedCategory={setSelectedCategory} />
      </div>
      <div className="home-section-snap">
        <DestinationSearch />
      </div>
      <div className="home-section-snap">
        <GlobeSection selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} />
      </div>
    </main>
  );
}
