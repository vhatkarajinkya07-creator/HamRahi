// Footer.jsx
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors duration-300 py-6 px-6 md:px-16">
      <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 sm:flex-row">
        {/* Logo */}
        <Link
          to="/"
          className="text-xl font-black tracking-tighter text-[var(--text-primary)] hover:opacity-80 transition-opacity"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          HUMRAHI<span className="text-[var(--theme-primary)]">.</span>
        </Link>

        {/* Links & Copyright */}
        <div className="flex items-center gap-6 text-sm">
          <Link
            to="/about"
            className="font-semibold text-[var(--text-secondary)] hover:text-[var(--theme-primary)] transition-colors"
          >
            About Us
          </Link>
          <span className="text-[var(--border-subtle)]">•</span>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            © {new Date().getFullYear()} HUMRAHI
          </span>
        </div>
      </div>
    </footer>
  );
}
