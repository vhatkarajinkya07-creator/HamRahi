import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const LocationAutocomplete = ({ name, value, onChange, placeholder, label, allowCurrentLocation }) => {
  const [query, setQuery] = useState(value);
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (value !== query) setQuery(value);
  }, [value]);

  const searchDestinations = async (searchStr) => {
    if (!searchStr.trim()) {
      setSuggestions([]);
      return;
    }
    try {
      // 1. Search our Database first
      const res = await axios.get(`${API_URL}/destination/search?q=${searchStr}`);
      let dbResults = Array.isArray(res.data) ? res.data : [];
      
      // 2. Also search Nominatim for general places if DB has few results
      let externalResults = [];
      try {
        const nomRes = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${searchStr}&limit=5`);
        externalResults = (nomRes.data || []).map(item => ({
          placeId: item.place_id,
          name: item.name || item.display_name.split(',')[0],
          state: item.display_name.split(',')[1]?.trim(),
          country: item.display_name.split(',').pop()?.trim()
        }));
      } catch (err) {
        console.error("Nominatim search failed", err);
      }

      // Merge and deduplicate by name
      const allResults = [...dbResults, ...externalResults];
      const uniqueResults = allResults.filter((v, i, a) => a.findIndex(t => (t.name && v.name && t.name === v.name)) === i);
      
      setSuggestions(uniqueResults.slice(0, 7));
    } catch (err) {
      console.error(err);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    onChange({ target: { name, value: val } });
    setShowDropdown(true);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchDestinations(val), 300);
  };

  const handleSelect = (destName) => {
    setQuery(destName);
    onChange({ target: { name, value: destName } });
    setShowDropdown(false);
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          
          let locationName = "Current Location";
          if (res.data && res.data.address) {
             locationName = res.data.address.city || 
                            res.data.address.town || 
                            res.data.address.village || 
                            res.data.address.state_district || 
                            res.data.address.county || 
                            res.data.address.state || 
                            res.data.display_name.split(',')[0];
          } else if (res.data && res.data.display_name) {
             locationName = res.data.display_name.split(',')[0];
          }
          
          handleSelect(locationName);
        } catch (err) {
          console.error("Failed to get location", err);
          alert("Failed to reverse geocode your location.");
        } finally {
          setLoadingLocation(false);
        }
      },
      (err) => {
        console.error(err);
        alert("Please allow location access in your browser to use this feature.");
        setLoadingLocation(false);
      }
    );
  };

  return (
    <div className="relative">
      <label className="block text-sm font-bold text-(--text-secondary) mb-1">{label}</label>
      <div className="relative">
        <input 
          type="text" 
          name={name} 
          value={query} 
          onChange={handleInputChange} 
          onFocus={() => setShowDropdown(true)}
          onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
          className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" 
          placeholder={placeholder} 
          autoComplete="off"
        />
        {allowCurrentLocation && (
          <button 
            type="button"
            onClick={handleCurrentLocation}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-(--text-secondary) hover:text-(--text-primary) hover:bg-(--bg-surface) rounded-full transition-colors"
            title="Use Current Location"
          >
            {loadingLocation ? <i className="pi pi-spinner pi-spin"></i> : <i className="pi pi-compass"></i>}
          </button>
        )}
      </div>
      {(showDropdown && (suggestions.length > 0 || query.trim())) ? (
        <div className="absolute z-[100] w-full mt-1 bg-(--bg-surface) border border-(--border-subtle) rounded-xl shadow-2xl max-h-60 overflow-y-auto">
          {suggestions.map(dest => (
            <div 
              key={dest.placeId || dest.name} 
              onMouseDown={() => handleSelect(dest.name)}
              className="px-4 py-3 hover:bg-(--bg-base) cursor-pointer border-b border-(--border-subtle) last:border-0 flex items-center gap-3"
            >
              <i className="pi pi-map-marker text-(--text-secondary)"></i>
              <div>
                <div className="font-bold text-sm text-(--text-primary)">{dest.name}</div>
                {dest.state && dest.country && <div className="text-xs text-(--text-secondary)">{dest.state}, {dest.country}</div>}
              </div>
            </div>
          ))}
          
          {query.trim() && !suggestions.some(s => s.name && s.name.toLowerCase() === query.trim().toLowerCase()) && (
            <div 
              onMouseDown={() => handleSelect(query.trim())}
              className="px-4 py-3 hover:bg-(--bg-base) cursor-pointer border-b border-(--border-subtle) last:border-0 flex items-center gap-3 text-blue-500"
            >
              <i className="pi pi-check-circle"></i>
              <div>
                <div className="font-bold text-sm">Use "{query.trim()}"</div>
                <div className="text-xs opacity-75">Custom Location</div>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};

export default function OrganizeTripWizard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledDest = searchParams.get("dest") || "";

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [itineraryGenerating, setItineraryGenerating] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Consolidated Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    coverImage: "", 
    
    startingPoint: "",
    customDestinationName: prefilledDest,
    departureDate: "",
    returnDate: "",
    duration: "",
    
    budget: "",
    budgetPerPerson: "",
    transportMode: "Bus",
    accommodationType: "",
    foodPreference: "",
    difficulty: "Moderate",
    maxPeople: 5,
    minPeopleRequired: 2,
    
    // Verif
    emergencyContact: "",
    organizerEmail: "",
    
    // AI gen params
    interests: [],
    travelStyle: "Friends",
    
    // Result
    aiItinerary: null,
    isItineraryLocked: false
  });

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === "emergencyContact") {
      value = value.replace(/\D/g, "");
    }
    setFormData({ ...formData, [name]: value });
  };

  const isStepValid = (step) => {
    if (step === 1) return formData.title.trim() && formData.description.trim() && formData.coverImage;
    if (step === 2) return formData.startingPoint.trim() && formData.customDestinationName.trim() && formData.departureDate && formData.returnDate && formData.duration;
    if (step === 3) return formData.budget && formData.budgetPerPerson && formData.maxPeople;
    if (step === 4) return formData.emergencyContact.trim() && formData.organizerEmail.trim();
    if (step === 5) return !!formData.aiItinerary;
    return true;
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const data = new FormData();
      data.append("photo", file);

      // Using the exact same method as Profile.jsx
      const res = await axios.post(`${API_URL}/upload/photo`, data, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true
      });
      
      setFormData({ ...formData, coverImage: res.data.url });
    } catch (err) {
      console.error("Image upload failed:", err);
      alert("Failed to upload image. Please try again.");
    } finally {
      setUploadingImage(false);
      e.target.value = ""; // Reset input
    }
  };

  const handleInterestToggle = (interest) => {
    setFormData(prev => {
      const interests = prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest];
      return { ...prev, interests };
    });
  };

  const handleGenerateItinerary = async () => {
    try {
      setItineraryGenerating(true);
      const res = await axios.post(`${API_URL}/itinerary/generate`, {
        days: parseInt(formData.duration) || 3,
        budget: formData.budget,
        travelStyle: formData.travelStyle,
        interests: formData.interests,
        startingPoint: formData.startingPoint,
        customDestinationName: formData.customDestinationName
      }, { withCredentials: true });
      
      setFormData(prev => ({ ...prev, aiItinerary: res.data }));
    } catch (err) {
      console.error(err);
      alert("Failed to generate itinerary");
    } finally {
      setItineraryGenerating(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      
      const { emergencyContact, organizerEmail, ...rest } = formData;
      const payload = {
        ...rest,
        coverImage: { url: formData.coverImage },
        organizerVerification: {
          emergencyContact,
          organizerEmail
        }
      };
      
      const res = await axios.post(`${API_URL}/group-trips`, payload, { withCredentials: true });
      navigate(`/group-trips/${res.data._id}`);
    } catch (err) {
      console.error(err);
      alert("Failed to publish trip");
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 5));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  return (
    <div className="min-h-screen pt-24 pb-32 bg-(--bg-base)">
      <div className="max-w-3xl mx-auto px-4">
        
        {/* Progress Header */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-extrabold text-(--text-primary) mb-4">Organize a Trip</h1>
          <div className="flex justify-between items-center relative">
            <div className="absolute left-0 right-0 top-1/2 h-1 bg-(--border-subtle) -z-10 rounded-full"></div>
            <div 
              className="absolute left-0 top-1/2 h-1 bg-(--text-primary) -z-10 rounded-full transition-all duration-500"
              style={{ width: `${((currentStep - 1) / 4) * 100}%` }}
            ></div>
            {[1, 2, 3, 4, 5].map(step => (
              <div 
                key={step} 
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                  step <= currentStep ? "bg-(--text-primary) text-(--bg-base)" : "bg-(--bg-surface) text-(--text-secondary) border border-(--border-subtle)"
                }`}
              >
                {step}
              </div>
            ))}
          </div>
        </div>

        {/* Wizard Forms */}
        <div className="bg-(--bg-surface)/60 backdrop-blur-md rounded-3xl border border-(--border-subtle) p-6 sm:p-10 shadow-sm overflow-hidden">
          <AnimatePresence mode="wait">
            
            {currentStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl font-bold mb-6 text-(--text-primary)">Step 1: The Basics</h2>
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-(--text-secondary) mb-1">Trip Title</label>
                    <input type="text" name="title" value={formData.title} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" placeholder="e.g. Backpacking Spiti Valley" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-(--text-secondary) mb-1">Short Description</label>
                    <textarea name="description" value={formData.description} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 h-32 focus:border-(--text-primary) outline-none" placeholder="Tell travelers what makes this trip special..."></textarea>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-(--text-secondary) mb-2">Cover Image</label>
                    <div className="flex items-center gap-4">
                      {formData.coverImage ? (
                        <div className="relative w-32 h-20 rounded-xl overflow-hidden border border-(--border-subtle)">
                          <img src={formData.coverImage} alt="Cover Preview" className="w-full h-full object-cover" />
                          <button 
                            type="button"
                            onClick={() => setFormData({...formData, coverImage: ""})}
                            className="absolute top-1 right-1 w-6 h-6 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black"
                          >
                            <i className="pi pi-times text-xs"></i>
                          </button>
                        </div>
                      ) : (
                        <div className="w-32 h-20 bg-(--bg-base) border border-(--border-subtle) rounded-xl flex items-center justify-center text-(--text-secondary)">
                          <i className="pi pi-image text-2xl"></i>
                        </div>
                      )}
                      
                      <div className="flex-1">
                        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-(--bg-base) border border-(--border-subtle) rounded-xl hover:bg-(--bg-surface) transition-colors">
                          {uploadingImage ? <i className="pi pi-spinner pi-spin"></i> : <i className="pi pi-upload"></i>}
                          <span className="text-sm font-bold">{uploadingImage ? "Uploading..." : "Upload Photo"}</span>
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={handleImageUpload}
                            disabled={uploadingImage}
                          />
                        </label>
                        <p className="text-xs text-(--text-secondary) mt-2">Upload a high-quality landscape photo.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl font-bold mb-6 text-(--text-primary)">Step 2: Routing & Dates</h2>
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <LocationAutocomplete 
                      name="startingPoint" 
                      value={formData.startingPoint} 
                      onChange={handleChange} 
                      label="Starting Point"
                      placeholder="e.g. Delhi" 
                      allowCurrentLocation={true}
                    />
                    <LocationAutocomplete 
                      name="customDestinationName" 
                      value={formData.customDestinationName} 
                      onChange={handleChange} 
                      label="Destination"
                      placeholder="e.g. Manali" 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-(--text-secondary) mb-1">Departure Date</label>
                      <input type="date" name="departureDate" value={formData.departureDate} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-(--text-secondary) mb-1">Return Date</label>
                      <input type="date" name="returnDate" value={formData.returnDate} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-(--text-secondary) mb-1">Duration (Days)</label>
                    <input type="number" name="duration" value={formData.duration} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" placeholder="e.g. 6" />
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl font-bold mb-6 text-(--text-primary)">Step 3: Details & Capacity</h2>
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-(--text-secondary) mb-1">Total Budget</label>
                      <input type="number" name="budget" value={formData.budget} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-(--text-secondary) mb-1">Per Person Budget</label>
                      <input type="number" name="budgetPerPerson" value={formData.budgetPerPerson} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-(--text-secondary) mb-1">Max People</label>
                      <input type="number" name="maxPeople" value={formData.maxPeople} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-(--text-secondary) mb-1">Difficulty</label>
                      <select name="difficulty" value={formData.difficulty} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none">
                        <option value="Easy">Easy</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-(--text-secondary) mb-1">Transport Mode</label>
                    <select name="transportMode" value={formData.transportMode} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none">
                      <option value="Bus">Bus</option>
                      <option value="Train">Train</option>
                      <option value="Flight">Flight</option>
                      <option value="Bike">Bike</option>
                      <option value="Car">Car</option>
                      <option value="Mixed">Mixed</option>
                    </select>
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 4 && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl font-bold mb-6 text-(--text-primary)">Step 4: Organizer Verification</h2>
                <div className="bg-(--bg-surface) border border-(--border-subtle) p-6 rounded-2xl">
                  <div className="flex items-center gap-3 mb-4 text-amber-500">
                    <i className="pi pi-shield"></i>
                    <span className="font-bold">Trust & Safety</span>
                  </div>
                  <p className="text-sm text-(--text-secondary) mb-6">As an organizer, you are responsible for the well-being of the group. Please provide your emergency details. Your core details are already linked from your account.</p>
                  
                  <div>
                    <label className="block text-sm font-bold text-(--text-secondary) mb-1">Emergency Contact Number</label>
                    <input type="text" name="emergencyContact" value={formData.emergencyContact} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" placeholder="e.g. 9876543210" />
                  </div>
                  <div className="mt-4">
                    <label className="block text-sm font-bold text-(--text-secondary) mb-1">Organizer Email</label>
                    <input type="email" name="organizerEmail" value={formData.organizerEmail} onChange={handleChange} className="w-full bg-(--bg-base) border border-(--border-subtle) rounded-xl px-4 py-3 focus:border-(--text-primary) outline-none" placeholder="e.g. you@example.com" />
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 5 && (
              <motion.div key="step5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl font-bold mb-2 text-(--text-primary)">Step 5: AI Shared Itinerary</h2>
                <p className="text-(--text-secondary) mb-6 text-sm">Every trip member will see this official itinerary. Generate it using HAMRAHI's AI planner.</p>
                
                {!formData.aiItinerary ? (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-sm font-bold text-(--text-secondary) mb-2">Interests</label>
                      <div className="flex flex-wrap gap-2">
                        {['Adventure', 'Culture', 'Relaxation', 'Food', 'Nature', 'Nightlife'].map(i => (
                          <button 
                            key={i} 
                            onClick={() => handleInterestToggle(i)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${formData.interests.includes(i) ? 'bg-(--text-primary) text-(--bg-base)' : 'bg-(--bg-base) border border-(--border-subtle) text-(--text-secondary)'}`}
                          >
                            {i}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button 
                      onClick={handleGenerateItinerary}
                      disabled={itineraryGenerating}
                      className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold text-lg shadow-md hover:scale-[1.02] transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {itineraryGenerating ? <i className="pi pi-spinner pi-spin"></i> : <i className="pi pi-sparkles"></i>} 
                      Generate AI Itinerary
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-(--bg-base) border border-(--border-subtle) rounded-2xl p-4 max-h-64 overflow-y-auto">
                      <div className="font-bold text-lg mb-2">{formData.aiItinerary.destination} Itinerary Generated!</div>
                      <p className="text-sm text-(--text-secondary) mb-4">{formData.aiItinerary.tripSummary}</p>
                      <div className="space-y-2">
                        {formData.aiItinerary.days.map(d => (
                          <div key={d.day} className="text-sm font-medium"><i className="pi pi-check-circle text-green-500 mr-1"></i> {d.day}: {d.title}</div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex gap-3">
                      <button onClick={() => setFormData(prev => ({...prev, aiItinerary: null}))} className="flex-1 py-3 rounded-xl border border-(--border-subtle) font-bold text-(--text-secondary) hover:text-(--text-primary) bg-(--bg-base)">
                        Regenerate
                      </button>
                      <button className="flex-1 py-3 rounded-xl border border-(--border-subtle) font-bold text-(--text-secondary) hover:text-(--text-primary) bg-(--bg-base)">
                        Edit
                      </button>
                      <button 
                        onClick={() => setFormData(prev => ({...prev, isItineraryLocked: !prev.isItineraryLocked}))} 
                        className={`flex-1 py-3 rounded-xl border font-bold ${formData.isItineraryLocked ? 'bg-green-500/10 text-green-600 border-green-500/20' : 'bg-(--bg-base) border-(--border-subtle) text-(--text-secondary)'}`}
                      >
                        {formData.isItineraryLocked ? "Locked" : "Lock Itinerary"}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-between mt-8">
          {currentStep > 1 ? (
            <button onClick={prevStep} className="px-6 py-3 rounded-xl font-bold text-(--text-secondary) hover:text-(--text-primary) transition-colors">
              Back
            </button>
          ) : <div></div>}
          
          {currentStep < 5 ? (
            <button 
              onClick={nextStep} 
              disabled={!isStepValid(currentStep)}
              className="px-8 py-3 rounded-xl bg-(--text-primary) text-(--bg-base) font-bold hover:scale-105 transition-transform shadow-md disabled:opacity-50 disabled:hover:scale-100"
            >
              Next Step
            </button>
          ) : (
            <button 
              onClick={handleSubmit} 
              disabled={loading || !formData.aiItinerary}
              className="px-8 py-3 rounded-xl bg-(--text-primary) text-(--bg-base) font-bold hover:scale-105 transition-transform shadow-md disabled:opacity-50 disabled:hover:scale-100 flex items-center gap-2"
            >
              {loading && <i className="pi pi-spinner pi-spin"></i>}
              Publish Group Trip
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
