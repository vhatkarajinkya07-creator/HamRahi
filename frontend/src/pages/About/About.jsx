// About.jsx
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "primereact/button";
import { fadeUp, staggerContainer } from "../../animations/variants";

const pillars = [
  {
    icon: "pi-globe",
    title: "Cinematic Exploration",
    body: "Explore destinations across the world through a 3D interactive globe and visual feeds that bring travel planning to life.",
  },
  {
    icon: "pi-sparkles",
    title: "AI-Powered Itineraries",
    body: "Tell Humrahi your travel days, budget, and style. Gemini AI crafts a complete day-by-day itinerary with activities and local tips.",
  },
  {
    icon: "pi-users",
    title: "Traveler Community",
    body: "Discover public profiles, save dream destinations to your wishlist, and connect with fellow explorers around the globe.",
  },
];

const steps = [
  {
    step: "01",
    title: "Discover & Search",
    body: "Browse curated category feeds or search directly for cities, regions, and landmarks you want to explore.",
  },
  {
    step: "02",
    title: "Destination Insights",
    body: "Access live weather updates, photo galleries, ratings, and nearby points of interest in one clean detail view.",
  },
  {
    step: "03",
    title: "AI Trip Generation",
    body: "Customize budget, duration, and interests to receive a structured, hour-by-hour itinerary tailored for you.",
  },
  {
    step: "04",
    title: "Save & Revisit",
    body: "Bookmark places to your personal wishlist and access your saved itineraries anytime from your dashboard.",
  },
];

export default function About() {
  return (
    <section className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] px-6 pb-24 pt-[130px] transition-colors duration-300">
      <div className="mx-auto max-w-[1160px]">
        {/* Hero Section */}
        <motion.div
          variants={staggerContainer(0.08, 0.05)}
          initial="hidden"
          animate="visible"
          className="text-center md:text-left"
        >
          <motion.span
            className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[var(--theme-primary)] shadow-sm"
            variants={fadeUp}
          >
            About Humrahi
          </motion.span>

          <motion.h1
            className="mt-6 max-w-[820px] text-4xl leading-[1.08] font-black tracking-tight md:text-6xl text-[var(--text-primary)] font-display"
            variants={fadeUp}
          >
            Your cinematic travel companion for unforgettable journeys.
          </motion.h1>

          <motion.p
            className="mt-6 max-w-[680px] text-base leading-relaxed text-[var(--text-secondary)] md:text-lg"
            variants={fadeUp}
          >
            <strong className="text-[var(--text-primary)]">Humrahi</strong> (meaning <em>"Fellow Traveler"</em>) is designed to make travel discovery seamless and inspiring. Instead of toggling between dozens of tabs, explore destinations on a 3D interactive globe, get real-time insights, and let AI generate complete day-by-day itineraries tailored to your style.
          </motion.p>

          <motion.div className="mt-8 flex flex-wrap justify-center md:justify-start gap-4" variants={fadeUp}>
            <Link to="/">
              <Button label="Explore Destinations" icon="pi pi-compass" />
            </Link>
            <Link to="/itinerary">
              <Button label="Plan an AI Trip" icon="pi pi-sparkles" outlined />
            </Link>
          </motion.div>
        </motion.div>

        {/* Feature Pillars */}
        <motion.div
          className="mt-20 grid gap-6 md:grid-cols-3"
          variants={staggerContainer(0.08, 0.05)}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {pillars.map((pillar) => (
            <motion.article
              key={pillar.title}
              variants={fadeUp}
              className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 shadow-sm transition-all duration-300 hover:border-[var(--theme-primary)]/40 hover:shadow-md"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-raised)] text-[var(--theme-primary)] shadow-xs">
                <i className={`pi ${pillar.icon} text-lg`} aria-hidden="true" />
              </span>
              <h2 className="mt-6 text-xl font-bold text-[var(--text-primary)]">{pillar.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">{pillar.body}</p>
            </motion.article>
          ))}
        </motion.div>

        {/* How It Works */}
        <motion.div
          className="mt-24"
          variants={staggerContainer(0.08, 0.05)}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          <div className="text-center md:text-left mb-12">
            <motion.h2 className="text-3xl font-black md:text-4xl text-[var(--text-primary)] font-display" variants={fadeUp}>
              How a trip comes together
            </motion.h2>
            <motion.p className="mt-2 text-sm text-[var(--text-secondary)]" variants={fadeUp}>
              From discovery to itinerary planning in four simple steps.
            </motion.p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {steps.map((item) => (
              <motion.div
                key={item.step}
                variants={fadeUp}
                className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-xs"
              >
                <span className="font-mono text-xs font-bold text-[var(--theme-primary)]">{item.step}</span>
                <h3 className="mt-2 text-lg font-bold text-[var(--text-primary)]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{item.body}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Bottom Banner */}
        <motion.div
          className="mt-24 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-sm md:p-14"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
        >
          <h2 className="text-3xl font-black md:text-4xl text-[var(--text-primary)] font-display">
            Ready to embark on your next adventure?
          </h2>
          <p className="mx-auto mt-4 max-w-[580px] text-sm leading-relaxed text-[var(--text-secondary)]">
            Humrahi combines full-stack web technologies — Node.js, Express, MongoDB, Gemini AI, Cesium 3D graphics, and React — to give you an effortless travel planning experience.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/register">
              <Button label="Create Account" icon="pi pi-user-plus" />
            </Link>
            <Link to="/login">
              <Button label="Sign In" icon="pi pi-sign-in" outlined />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
