import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function OrganiseTripCard({ trip }) {
  const { 
    _id, 
    title, 
    destination,
    customDestinationName,
    coverImage, 
    budgetPerPerson, 
    duration, 
    departureDate, 
    maxPeople, 
    joinedMembersCount,
    organizer 
  } = trip;

  const destName = customDestinationName || "Destination";
  const filledPercentage = maxPeople > 0 ? (joinedMembersCount / maxPeople) * 100 : 0;
  
  // Create solid block progress bar
  const totalBlocks = 10;
  const filledBlocks = Math.round((filledPercentage / 100) * totalBlocks);
  const progressBarString = '█'.repeat(filledBlocks) + '░'.repeat(totalBlocks - filledBlocks);

  const formattedDate = new Date(departureDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });

  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className="group relative flex flex-col bg-(--bg-surface)/70 backdrop-blur-md rounded-2xl overflow-hidden border border-(--border-subtle) shadow-sm hover:shadow-md transition-all duration-300"
    >
      <Link to={`/group-trips/${_id}`} className="absolute inset-0 z-10" />
      
      {/* Cover Image */}
      <div className="relative h-48 w-full overflow-hidden bg-(--bg-base)">
        {coverImage?.url ? (
          <img 
            src={coverImage.url} 
            alt={title} 
            className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-(--bg-base) text-(--text-secondary)">
            <i className="pi pi-image text-3xl opacity-50"></i>
          </div>
        )}
        
        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex gap-2">
          <div className="bg-white/90 backdrop-blur-sm text-black px-2.5 py-1 rounded-full text-xs font-bold shadow-sm">
            {duration}
          </div>
        </div>
        
        <div className="absolute top-3 right-3">
          <div className="bg-black/60 backdrop-blur-md text-white px-2.5 py-1 rounded-full text-xs font-medium border border-white/20">
            ₹{budgetPerPerson}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-grow">
        {/* Organizer info */}
        <div className="flex items-center gap-2 mb-3 relative z-20">
          <Link to={`/user/${organizer?.username}`}>
            <img 
              src={organizer?.profilePicture?.url || "https://via.placeholder.com/40"} 
              alt={organizer?.name} 
              className="w-6 h-6 rounded-full object-cover border border-(--border-subtle) hover:ring-2 hover:ring-(--text-primary) transition-all"
            />
          </Link>
          <span className="text-xs text-(--text-secondary) font-medium truncate">
            Organized by <span className="text-(--text-primary) font-semibold">{organizer?.name || organizer?.username}</span>
          </span>
        </div>

        <h3 className="font-bold text-lg text-(--text-primary) leading-tight mb-1 line-clamp-1">
          {title}
        </h3>
        
        <p className="text-sm text-(--text-secondary) font-medium mb-4 flex items-center gap-1.5">
          <i className="pi pi-map-marker text-xs"></i> {destName} • {formattedDate}
        </p>

        {/* Seat Progress */}
        <div className="mt-auto">
          <div className="flex justify-between items-end mb-1">
            <span className="text-xs font-bold text-(--text-secondary)">SEATS</span>
            <span className="text-xs font-bold text-(--text-primary)">
              {joinedMembersCount} / {maxPeople}
            </span>
          </div>
          <div className="text-[10px] tracking-[2px] leading-none text-(--text-primary) font-mono opacity-80">
            {progressBarString}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
