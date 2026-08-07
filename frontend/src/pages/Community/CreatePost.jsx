import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../services/api";

export default function CreatePost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [locationName, setLocationName] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]);
  const [visitedPlaces, setVisitedPlaces] = useState([]);
  const [placeInput, setPlaceInput] = useState("");
  
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState("Uploading..."); // "Uploading...", "Success!"
  const [errorMessage, setErrorMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const processFiles = (newFiles) => {
    const validImages = [];
    let oversized = false;

    for (const file of newFiles) {
      if (!file.type.startsWith("image/")) {
        setErrorMessage("Only image files (JPG, PNG, WebP, GIF) are allowed.");
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        oversized = true;
        continue;
      }
      validImages.push(file);
    }

    if (oversized) {
      setErrorMessage("Some images were skipped because they exceed the 10MB file limit.");
    }

    if (images.length + validImages.length > 10) {
      setErrorMessage("You can only upload up to 10 photos per story.");
      const allowed = validImages.slice(0, 10 - images.length);
      setImages(prev => [...prev, ...allowed]);
    } else {
      setImages(prev => [...prev, ...validImages]);
    }
  };

  const handleImageUpload = (e) => {
    setErrorMessage("");
    const files = Array.from(e.target.files);
    processFiles(files);
    e.target.value = "";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    setErrorMessage("");
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      processFiles(files);
    }
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const addVisitedPlace = (e) => {
    if (e.key === "Enter" && placeInput.trim()) {
      e.preventDefault();
      setVisitedPlaces(prev => [...prev, { name: placeInput.trim() }]);
      setPlaceInput("");
    }
  };

  const removePlace = (index) => {
    setVisitedPlaces(prev => prev.filter((_, i) => i !== index));
  };

  // Helper formatting for textarea
  const insertFormatting = (prefix, suffix = "") => {
    if (!textareaRef.current) return;
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const selectedText = content.substring(start, end);
    const replacement = `${prefix}${selectedText || "text"}${suffix}`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);
  };

  const handlePublish = async () => {
    setErrorMessage("");

    if (!title.trim()) {
      setErrorMessage("Please give your travel story a title.");
      return;
    }
    if (!content.trim()) {
      setErrorMessage("Please write your travel experience story.");
      return;
    }

    // Auto-include pending placeInput if user typed it
    let currentPlaces = [...visitedPlaces];
    if (placeInput.trim()) {
      currentPlaces.push({ name: placeInput.trim() });
      setVisitedPlaces(currentPlaces);
      setPlaceInput("");
    }

    setIsPublishing(true);
    setPublishStatus("Uploading story & memories...");

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("content", content.trim());
    formData.append("location", JSON.stringify({ name: locationName.trim() }));
    formData.append("visitedPlaces", JSON.stringify(currentPlaces));
    
    images.forEach(img => {
      formData.append("images", img);
    });

    try {
      await api.post("/community/posts", formData);
      setPublishStatus("Story Published Successfully!");
      setTimeout(() => {
        navigate("/community");
      }, 1200);
    } catch (err) {
      console.error("Publishing error:", err);
      setIsPublishing(false);
      const serverMsg = err.response?.data?.message || err.response?.data?.error || err.message;
      setErrorMessage(serverMsg || "Failed to publish story. Please check your internet connection.");
    }
  };

  return (
    <div className="min-h-screen pt-25 pb-24 bg-(--bg-base)">
      <div className="max-w-3xl mx-auto px-4 relative">
        {/* Top Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-(--theme-primary)">HAMRAHI Community</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-(--text-primary)">Share your Travel Story</h1>
          </div>
          <button 
            onClick={() => navigate("/community")}
            className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-(--text-primary) transition-colors"
            title="Cancel"
          >
            <i className="pi pi-times text-lg" />
          </button>
        </div>

        {/* Error Alert Message */}
        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <i className="pi pi-exclamation-triangle text-lg" />
              <span>{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage("")} className="hover:opacity-75">
              <i className="pi pi-times text-xs" />
            </button>
          </motion.div>
        )}

        <div className="flex flex-col gap-6">
          
          {/* Card 1: Story Details */}
          <div className="bg-(--bg-surface) p-6 md:p-8 rounded-3xl border border-(--border-subtle) shadow-sm flex flex-col gap-6">
            <h2 className="text-lg font-bold text-(--text-primary) border-b border-(--border-subtle) pb-3 mb-2">1. The Journey</h2>
          {/* Story Title */}
          <div>
            <label className="block text-xs font-bold text-(--text-secondary) mb-2 uppercase tracking-wider">
              Story Title <span className="text-rose-500">*</span>
            </label>
            <input 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Journey Through Spiti Valley" 
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold text-(--text-primary) border-b border-(--border-subtle) focus:border-(--theme-primary) outline-none py-2 placeholder:text-gray-300 dark:placeholder:text-gray-700 transition-colors"
            />
          </div>

          {/* Main Location */}
          <div>
            <label className="block text-xs font-bold text-(--text-secondary) mb-2 uppercase tracking-wider">
              Main Destination / Region
            </label>
            <div className="relative">
              <i className="pi pi-map-marker absolute left-0 top-1/2 -translate-y-1/2 text-(--theme-primary) text-lg" />
              <input 
                type="text" 
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. Himachal Pradesh, India" 
                className="w-full bg-transparent text-base text-(--text-primary) border-b border-(--border-subtle) focus:border-(--theme-primary) outline-none py-2 pl-8 placeholder:text-gray-400 dark:placeholder:text-gray-600 transition-colors"
              />
            </div>
          </div>

          {/* Visited Places */}
          <div>
            <label className="block text-xs font-bold text-(--text-secondary) mb-2 uppercase tracking-wider">
              📍 Specific Places Visited (Press Enter to add)
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {visitedPlaces.map((place, index) => (
                <div key={index} className="flex items-center gap-2 bg-(--theme-primary)/10 border border-(--theme-primary)/20 px-3 py-1.5 rounded-full text-xs font-semibold text-(--theme-primary)">
                  <span>{place.name}</span>
                  <button onClick={() => removePlace(index)} className="hover:text-rose-500"><i className="pi pi-times text-[10px]" /></button>
                </div>
              ))}
            </div>
            <input 
              type="text" 
              value={placeInput}
              onChange={(e) => setPlaceInput(e.target.value)}
              onKeyDown={addVisitedPlace}
              placeholder="Type place name (e.g. Kaza, Key Monastery) and press Enter..." 
              className="w-full bg-black/5 dark:bg-white/5 rounded-xl px-4 py-3 text-sm text-(--text-primary) outline-none focus:ring-2 focus:ring-(--theme-primary)/50 border border-(--border-subtle) transition-all"
            />
          </div>

          </div>

          {/* Card 2: Photos Upload with Drag & Drop */}
          <div className="bg-(--bg-surface) p-6 md:p-8 rounded-3xl border border-(--border-subtle) shadow-sm flex flex-col gap-4">
            <h2 className="text-lg font-bold text-(--text-primary) border-b border-(--border-subtle) pb-3 mb-2">2. Photo Memories</h2>
            <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-(--text-secondary) uppercase tracking-wider">
                Photo Memories ({images.length}/10)
              </label>
              <span className="text-xs text-(--text-secondary)">Max 10MB per image</span>
            </div>

            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`p-4 rounded-2xl border-2 border-dashed transition-all ${
                isDragging 
                  ? 'border-(--theme-primary) bg-(--theme-primary)/10' 
                  : 'border-(--border-subtle) bg-black/5 dark:bg-white/5'
              }`}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((img, index) => (
                  <div key={index} className="relative aspect-square rounded-xl overflow-hidden group shadow-xs">
                    <img src={URL.createObjectURL(img)} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-2 right-2 w-7 h-7 bg-black/60 hover:bg-rose-500 rounded-full flex items-center justify-center text-white backdrop-blur-xs opacity-90 group-hover:opacity-100 transition-all shadow-md"
                    >
                      <i className="pi pi-times text-xs" />
                    </button>
                  </div>
                ))}
                
                {images.length < 10 && (
                  <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-xl border border-dashed border-(--border-subtle) flex flex-col items-center justify-center text-(--text-secondary) hover:text-(--theme-primary) hover:border-(--theme-primary) hover:bg-(--theme-primary)/5 transition-all p-3 text-center"
                  >
                    <i className="pi pi-camera text-2xl mb-1.5" />
                    <span className="text-xs font-bold">Add Photo</span>
                    <span className="text-[10px] opacity-60 mt-0.5">or drag & drop</span>
                  </button>
                )}
              </div>
            </div>

            <input 
              type="file" 
              multiple 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleImageUpload} 
            />
          </div>

          </div>

          {/* Card 3: Story Content */}
          <div className="bg-(--bg-surface) p-6 md:p-8 rounded-3xl border border-(--border-subtle) shadow-sm flex flex-col gap-4">
            <h2 className="text-lg font-bold text-(--text-primary) border-b border-(--border-subtle) pb-3 mb-2">3. The Experience</h2>
            <div>
            <label className="block text-xs font-bold text-(--text-secondary) mb-2 uppercase tracking-wider">
              Travel Experience Story <span className="text-rose-500">*</span>
            </label>
            <div className="bg-black/5 dark:bg-white/5 p-2 rounded-t-xl flex items-center gap-1 border border-b-0 border-(--border-subtle) text-xs">
              <button 
                type="button" 
                onClick={() => insertFormatting("<b>", "</b>")}
                className="px-3 py-1.5 hover:bg-black/10 dark:hover:bg-white/10 rounded-md font-bold text-(--text-primary)"
                title="Bold"
              >
                B
              </button>
              <button 
                type="button" 
                onClick={() => insertFormatting("<i>", "</i>")}
                className="px-3 py-1.5 hover:bg-black/10 dark:hover:bg-white/10 rounded-md italic text-(--text-primary)"
                title="Italic"
              >
                I
              </button>
              <button 
                type="button" 
                onClick={() => insertFormatting("\n• ")}
                className="px-3 py-1.5 hover:bg-black/10 dark:hover:bg-white/10 rounded-md text-(--text-primary)"
                title="Bullet point"
              >
                <i className="pi pi-list" />
              </button>
            </div>
            <textarea 
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tell fellow travelers about your journey, recommendations, roads, food, and experience..."
              className="w-full min-h-75 bg-black/5 dark:bg-white/5 rounded-b-xl p-4 text-base text-(--text-primary) outline-none focus:ring-2 focus:ring-(--theme-primary)/50 transition-all resize-y border border-(--border-subtle) leading-relaxed"
            />
          </div>

          </div>

          {/* Card 4: Publish Action */}
          <div className="bg-(--bg-surface) p-6 md:p-8 rounded-3xl border border-(--border-subtle) shadow-sm">
            <button 
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="w-full py-4 rounded-xl bg-(--text-primary) text-(--bg-base) font-bold text-lg hover:opacity-90 transition-all disabled:opacity-50 mt-2 shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2"
          >
            <i className="pi pi-send text-base" />
            <span>Publish Travel Story</span>
          </button>
          </div>
        </div>
      </div>

      {/* Publish Overlay Animation */}
      <AnimatePresence>
        {isPublishing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 bg-(--bg-base)/90 backdrop-blur-xl flex flex-col items-center justify-center"
          >
            <motion.div 
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="w-24 h-24 rounded-full bg-(--text-primary) text-(--bg-base) flex items-center justify-center mb-6 shadow-2xl"
            >
              {publishStatus.includes("Uploading") ? (
                <i className="pi pi-spin pi-spinner text-4xl" />
              ) : (
                <i className="pi pi-check text-5xl text-emerald-400" />
              )}
            </motion.div>
            <h2 className="text-2xl font-bold text-(--text-primary)">{publishStatus}</h2>
            {!publishStatus.includes("Uploading") && <p className="text-(--text-secondary) mt-2">Redirecting to community feed...</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
