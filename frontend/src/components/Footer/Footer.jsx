// Footer.jsx
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";

function TypingTitle() {
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const fullText = "HUMRAHI";
  
  useEffect(() => {
    // Respect prefers-reduced-motion
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      setText(fullText);
      return;
    }

    let timeoutId;
    
    if (!isDeleting && text === fullText) {
      // Pause after full word
      timeoutId = setTimeout(() => setIsDeleting(true), 1800);
    } else if (isDeleting && text === "") {
      // Pause before typing again
      setIsDeleting(false);
      timeoutId = setTimeout(() => {}, 400);
    } else {
      // Type or delete characters
      const nextDelay = isDeleting ? 80 : 120;
      timeoutId = setTimeout(() => {
        setText(fullText.substring(0, text.length + (isDeleting ? -1 : 1)));
      }, nextDelay);
    }

    return () => clearTimeout(timeoutId);
  }, [text, isDeleting]);

  return (
    <Link
      to="/"
      className="text-2xl font-black tracking-tighter hover:opacity-85 transition-opacity text-[var(--text-primary)] inline-flex items-center justify-center"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {text}
      <span className="inline-block w-[3px] h-[1em] bg-[var(--text-primary)] ml-[2px] animate-pulse rounded-full opacity-80" style={{ animationDuration: '1s' }} />
    </Link>
  );
}

export default function Footer({ isGlass = false }) {
  const bgClass = isGlass ? "bg-[var(--bg-surface)]/60 backdrop-blur-xl" : "bg-[var(--bg-surface)]";
  
  return (
    <footer className={`w-full ${bgClass} text-[var(--text-primary)] border-t border-[var(--border-subtle)] px-[6vw] py-6 transition-colors duration-300`}>
      <div className="mx-auto max-w-[1240px] flex flex-col items-center text-center">
        
        <TypingTitle />
        
        <p className="mt-2 max-w-[360px] text-sm leading-relaxed text-[var(--text-secondary)]">
          Cinematic travel discovery for places, moods, and stories around the world.
        </p>

        <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]/40 flex flex-col gap-2 text-xs text-[var(--text-secondary)]/70 sm:flex-row w-full items-center justify-center">
          <span>© {new Date().getFullYear()} HUMRAHI. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
