import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import TripDiscussion from "../../components/GroupTrips/TripDiscussion";
// We'll mock a Map for now to fit the premium look
import { MapContainer, TileLayer, Marker } from "react-leaflet"; 
import 'leaflet/dist/leaflet.css';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function OrganiseTripDetail() {
  const { id } = useParams();
  const [trip, setTrip] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);

  useEffect(() => {
    fetchTripDetails();
  }, [id]);

  const fetchTripDetails = async () => {
    try {
      const response = await axios.get(`${API_URL}/group-trips/${id}`);
      setTrip(response.data.trip);
      setMembers(response.data.members);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-24 bg-(--bg-base) animate-pulse px-4 max-w-6xl mx-auto">
        <div className="w-full h-80 bg-gray-300 dark:bg-gray-700 rounded-3xl mb-8"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-10 bg-gray-300 dark:bg-gray-700 w-2/3 rounded-xl"></div>
            <div className="h-6 bg-gray-300 dark:bg-gray-700 w-1/3 rounded-md"></div>
          </div>
          <div className="h-64 bg-gray-300 dark:bg-gray-700 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  if (!trip) return <div className="text-center pt-32">Trip not found</div>;

  const filledPercentage = trip.maxPeople > 0 ? (trip.joinedMembersCount / trip.maxPeople) * 100 : 0;
  const isOrganizer = false; // We'll need auth context to check if current user is organizer

  const destName = trip.customDestinationName || "Destination";
  const mapCenter = trip.aiItinerary?.destinationCoordinates 
    ? [trip.aiItinerary.destinationCoordinates.lat, trip.aiItinerary.destinationCoordinates.lng] 
    : [28.6139, 77.2090]; // Fallback

  return (
    <div className="min-h-screen pt-24 pb-32 bg-(--bg-base)">
      <div className="max-w-6xl mx-auto px-4">
        
        {/* Hero Banner */}
        <div className="relative w-full h-80 md:h-[400px] rounded-3xl overflow-hidden mb-8 shadow-sm">
          {trip.coverImage?.url ? (
            <img src={trip.coverImage.url} alt={trip.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gray-200 dark:bg-gray-800 flex items-center justify-center">
              <i className="pi pi-image text-4xl opacity-50"></i>
            </div>
          )}
          
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
          
          <div className="absolute bottom-6 left-6 right-6">
            <div className="flex gap-2 mb-3">
              <span className="bg-white/20 backdrop-blur-md border border-white/30 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                {trip.difficulty}
              </span>
              <span className="bg-white/20 backdrop-blur-md border border-white/30 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                {trip.duration}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-2 leading-tight">
              {trip.title}
            </h1>
            <p className="text-white/80 font-medium text-lg flex items-center gap-2">
              <i className="pi pi-map-marker"></i> {trip.startingPoint} <i className="pi pi-arrow-right text-xs opacity-70"></i> {destName}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative">
          
          {/* Main Content (Left) */}
          <div className="lg:col-span-2 space-y-10">
            
            {/* Organizer Info */}
            <div className="flex items-center gap-4 bg-(--bg-surface)/60 backdrop-blur-md p-4 rounded-2xl border border-(--border-subtle)">
              <img 
                src={trip.organizer?.profilePicture?.url || "https://via.placeholder.com/60"} 
                alt="Organizer" 
                className="w-14 h-14 rounded-full object-cover shadow-sm border border-(--border-subtle)" 
              />
              <div>
                <h3 className="text-sm text-(--text-secondary) font-bold uppercase tracking-widest mb-0.5">Organized By</h3>
                <Link to={`/user/${trip.organizer?.username}`} className="text-lg font-bold text-(--text-primary) hover:underline">
                  {trip.organizer?.name}
                </Link>
                <div className="text-xs text-(--text-secondary)">{trip.organizer?.travelLevel}</div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h2 className="text-xl font-bold mb-4 text-(--text-primary)">About this Trip</h2>
              <p className="text-(--text-secondary) leading-relaxed whitespace-pre-wrap">{trip.description}</p>
            </div>

            {/* Map Preview */}
            <div className="rounded-2xl overflow-hidden border border-(--border-subtle) h-64 z-10 relative">
              <MapContainer center={mapCenter} zoom={10} scrollWheelZoom={false} className="h-full w-full">
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={mapCenter} />
              </MapContainer>
            </div>

            {/* AI Itinerary */}
            {trip.aiItinerary && (
              <div>
                <h2 className="text-xl font-bold mb-6 text-(--text-primary) flex items-center gap-2">
                  <i className="pi pi-sparkles text-blue-500"></i> AI Generated Itinerary
                </h2>
                <div className="space-y-6 relative before:absolute before:inset-y-0 before:left-[11px] before:w-0.5 before:bg-(--border-subtle)">
                  {trip.aiItinerary.days.map((day, idx) => (
                    <div key={idx} className="relative pl-8">
                      <div className="absolute left-0 top-1.5 w-6 h-6 rounded-full bg-(--bg-base) border-2 border-(--text-primary) flex items-center justify-center z-10">
                        <div className="w-2 h-2 rounded-full bg-(--text-primary)"></div>
                      </div>
                      <h3 className="text-lg font-bold text-(--text-primary) mb-1">{day.day}: {day.title}</h3>
                      <div className="space-y-4 mt-3">
                        {day.activities.map((act, i) => (
                          <div key={i} className="bg-(--bg-surface) p-4 rounded-xl border border-(--border-subtle)">
                            <div className="text-xs font-bold text-(--text-secondary) uppercase tracking-widest mb-1">{act.time}</div>
                            <div className="font-bold text-(--text-primary) mb-1">{act.activity}</div>
                            <div className="text-sm text-(--text-secondary)">{act.description}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Discussion Board (Only for members, ideally) */}
            <TripDiscussion tripId={trip._id} isMember={true} />

          </div>

          {/* Sticky Sidebar (Right) */}
          <div className="lg:col-span-1 relative">
            <div className="sticky top-28 space-y-6">
              
              {/* Action Card */}
              <div className="bg-(--bg-surface)/80 backdrop-blur-xl border border-(--border-subtle) rounded-3xl p-6 shadow-sm">
                <div className="text-3xl font-extrabold text-(--text-primary) mb-1">
                  ₹{trip.budgetPerPerson} <span className="text-sm font-medium text-(--text-secondary)">/ person</span>
                </div>
                
                <div className="my-6 space-y-4">
                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-xs font-bold text-(--text-secondary)">SEATS FILLED</span>
                      <span className="text-sm font-bold text-(--text-primary)">
                        {trip.joinedMembersCount} / {trip.maxPeople}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-(--border-subtle) rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${filledPercentage}%` }}
                        transition={{ duration: 1, delay: 0.2 }}
                        className="h-full bg-(--text-primary) rounded-full"
                      />
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setShowJoinModal(true)}
                  disabled={trip.joinedMembersCount >= trip.maxPeople}
                  className="w-full py-4 rounded-xl bg-(--text-primary) text-(--bg-base) font-bold text-lg hover:scale-[1.02] transition-transform shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {trip.joinedMembersCount >= trip.maxPeople ? "Trip Full" : "Join Trip"}
                </button>
              </div>

              {/* Joined Members Floating Avatars */}
              {members.length > 0 && (
                <div className="bg-(--bg-surface)/60 backdrop-blur-md p-6 rounded-3xl border border-(--border-subtle)">
                  <h3 className="font-bold text-(--text-primary) mb-4">Travel Companions</h3>
                  <div className="flex flex-wrap gap-2">
                    {members.map(member => (
                      <Link key={member._id} to={`/user/${member.user?.username}`} className="group relative">
                        <img 
                          src={member.user?.profilePicture?.url || "https://via.placeholder.com/40"} 
                          alt={member.user?.name}
                          className="w-12 h-12 rounded-full border-2 border-(--bg-base) shadow-sm object-cover group-hover:-translate-y-1 transition-transform"
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Details Summary */}
              <div className="bg-(--bg-surface)/60 backdrop-blur-md p-6 rounded-3xl border border-(--border-subtle) space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-(--bg-base) flex items-center justify-center text-(--text-primary)">
                    <i className="pi pi-calendar"></i>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-(--text-secondary) uppercase">Dates</div>
                    <div className="font-medium">{new Date(trip.departureDate).toLocaleDateString()} - {new Date(trip.returnDate).toLocaleDateString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-(--bg-base) flex items-center justify-center text-(--text-primary)">
                    <i className="pi pi-car"></i>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-(--text-secondary) uppercase">Transport</div>
                    <div className="font-medium">{trip.transportMode}</div>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
      
      {/* Join Modal placeholder */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-(--bg-base) w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl relative"
          >
            <button 
              onClick={() => setShowJoinModal(false)}
              className="absolute top-6 right-6 text-(--text-secondary) hover:text-(--text-primary)"
            >
              <i className="pi pi-times text-xl"></i>
            </button>
            <h2 className="text-2xl font-extrabold mb-6">Request to Join</h2>
            <p className="text-(--text-secondary) mb-6">Submit your details to the organizer. They will review your request.</p>
            {/* Form goes here */}
            <button className="w-full py-3 rounded-xl bg-(--text-primary) text-(--bg-base) font-bold">
              Submit Application
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
