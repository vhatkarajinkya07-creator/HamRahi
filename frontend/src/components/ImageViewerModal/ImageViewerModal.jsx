import { useState } from "react";

export default function ImageViewerModal({ isOpen, imageSrc, title = "Full Size View", onClose }) {
  if (!isOpen || !imageSrc) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md transition-opacity"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] p-2 flex flex-col items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-12 right-0 grid h-10 w-10 place-items-center rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
          aria-label="Close modal"
        >
          <i className="pi pi-times text-lg" />
        </button>

        <img
          src={imageSrc}
          alt={title}
          className="max-h-[80vh] max-w-full rounded-3xl object-contain shadow-2xl border border-white/20"
        />

        <p className="mt-3 text-xs font-bold text-white/80 uppercase tracking-wider">
          {title}
        </p>
      </div>
    </div>
  );
}
