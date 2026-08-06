import { useState, useRef, forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const FeedCard = forwardRef(({ post, onLikeUpdate }, ref) => {
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(post.isLiked || false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [isBookmarked, setIsBookmarked] = useState(post.isBookmarked || false);
  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const scrollRef = useRef(null);

  const handleScroll = () => {
    if (scrollRef.current) {
      const scrollPosition = scrollRef.current.scrollLeft;
      const width = scrollRef.current.clientWidth;
      if (width > 0) {
        const newIndex = Math.round(scrollPosition / width);
        setActiveImageIndex(newIndex);
      }
    }
  };

  const toggleLike = async (e) => {
    e?.stopPropagation();
    if (!user) return;
    const previousState = isLiked;
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
    setShowHeartAnim(true);
    setTimeout(() => setShowHeartAnim(false), 700);

    try {
      await api.post('/community/likes', { postId: post._id });
    } catch (err) {
      setIsLiked(previousState);
      setLikesCount(prev => previousState ? prev + 1 : prev - 1);
    }
  };

  const toggleBookmark = async (e) => {
    e?.stopPropagation();
    if (!user) return;
    const previousState = isBookmarked;
    setIsBookmarked(!isBookmarked);
    try {
      await api.post('/community/bookmarks', { postId: post._id });
    } catch (err) {
      setIsBookmarked(previousState);
    }
  };

  const handleShare = async (e) => {
    e?.stopPropagation();
    const url = `${window.location.origin}/community/${post._id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          url
        });
      } catch (err) {
        console.error('Share failed', err);
      }
    } else {
      navigator.clipboard.writeText(url);
      alert('Link copied to clipboard!');
    }
  };

  // Helper to format date cleanly
  const formattedDate = new Date(post.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Strip HTML tags for clean preview text
  const cleanPreviewText = post.content ? post.content.replace(/<[^>]*>?/gm, '') : '';

  return (
    <article 
      ref={ref} 
      className="group relative bg-(--bg-surface)/90 border border-(--border-subtle) rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 flex flex-col md:flex-row mb-8 backdrop-blur-md"
    >
      {/* Left Column: Image Section (30-35% on Desktop/Tablet, top on Mobile) */}
      <div className="w-full md:w-[35%] lg:w-[32%] shrink-0 relative bg-black/5 dark:bg-white/5 overflow-hidden flex flex-col min-h-55 sm:min-h-65 md:min-h-full">
        {post.images && post.images.length > 0 ? (
          <div 
            className="relative w-full h-full min-h-55 sm:min-h-65 md:min-h-full overflow-hidden"
          >
            <div 
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex w-full h-full overflow-x-auto snap-x snap-mandatory hide-scrollbar"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {post.images.map((img, i) => (
                <div key={i} className="flex-none w-full h-full snap-center relative min-h-55 sm:min-h-65 md:min-h-full">
                  <img 
                    src={img.url} 
                    alt={`${post.title} - photo ${i + 1}`} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 cursor-pointer"
                    onClick={() => setIsFullscreen(true)}
                  />
                </div>
              ))}
            </div>

            {/* Micro Indicator Dots (for multiple photos) */}
            {post.images.length > 1 && (
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10 pointer-events-none">
                {post.images.map((_, i) => (
                  <div 
                    key={i} 
                    className={`h-1.5 rounded-full transition-all duration-300 ${activeImageIndex === i ? 'w-4 bg-white shadow-sm' : 'w-1.5 bg-white/60 backdrop-blur-xs'}`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full min-h-55 flex items-center justify-center bg-gray-200 dark:bg-gray-800 text-gray-400">
            <i className="pi pi-compass text-4xl" />
          </div>
        )}
      </div>

      {/* Right Column: Magazine Story Details (65-70% on Desktop) */}
      <div className="flex-1 p-6 md:p-7 flex flex-col justify-between">
        <div>
          {/* Header Info: Author + Location + Bookmark */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Link to={`/community/profile/${post.author?._id}`} className="shrink-0">
                {post.author?.profilePicture?.url ? (
                  <img src={post.author.profilePicture.url} alt={post.author.username} className="w-10 h-10 rounded-full object-cover ring-2 ring-(--theme-primary)/20" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-(--border-subtle)/40 flex items-center justify-center">
                    <i className="pi pi-user text-(--text-secondary)" />
                  </div>
                )}
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <Link to={`/community/profile/${post.author?._id}`} className="font-bold text-(--text-primary) hover:text-(--theme-primary) transition-colors text-[15px] leading-snug">
                    {post.author?.username || 'Explorer'}
                  </Link>
                  {post.author?.verified && <i className="pi pi-verified text-blue-500 text-xs" />}
                </div>
                <div className="text-xs text-(--text-secondary) flex items-center gap-2 mt-0.5">
                  <span>{formattedDate}</span>
                  {post.location?.name && (
                    <>
                      <span>•</span>
                      <Link 
                        to={`/destination/search?q=${post.location.name}`} 
                        className="text-(--theme-primary) hover:underline font-medium inline-flex items-center gap-1"
                      >
                        <i className="pi pi-map-marker text-[10px]" />
                        {post.location.name}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Bookmark Action Button */}
            <motion.button 
              whileTap={{ scale: 0.85 }}
              onClick={toggleBookmark}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                isBookmarked 
                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30' 
                  : 'bg-black/5 dark:bg-white/5 text-(--text-secondary) hover:text-(--text-primary) hover:bg-black/10 dark:hover:bg-white/10'
              }`}
              title={isBookmarked ? "Saved" : "Save Story"}
            >
              <i className={`pi ${isBookmarked ? 'pi-bookmark-fill' : 'pi-bookmark'} text-sm`} />
            </motion.button>
          </div>

          {/* Story Title */}
          <Link to={`/community/${post._id}`} className="block group/title">
            <h2 className="text-xl md:text-2xl font-extrabold text-(--text-primary) group-hover/title:text-(--theme-primary) transition-colors leading-snug mb-3 tracking-tight">
              {post.title}
            </h2>
          </Link>

          {/* 5-7 Line Preview Text */}
          <p className="text-[15px] text-(--text-secondary) leading-relaxed mb-4 [display:-webkit-box] [-webkit-line-clamp:5] [-webkit-box-orient:vertical] overflow-hidden">
            {cleanPreviewText}
          </p>

          {/* Magazine "Continue Reading →" Link */}
          <div className="mb-6">
            <Link 
              to={`/community/${post._id}`} 
              className="inline-flex items-center gap-2 text-sm font-bold text-(--theme-primary) hover:gap-3 transition-all duration-300"
            >
              <span>Continue Reading</span>
              <i className="pi pi-arrow-right text-xs" />
            </Link>
          </div>
        </div>

        {/* Modern Action Bar */}
        <div className="pt-4 border-t border-(--border-subtle)/60 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Like Button */}
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={toggleLike} 
              className={`flex items-center gap-2 px-3.5 py-2 rounded-full font-semibold transition-all backdrop-blur-xs ${
                isLiked 
                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/30' 
                  : 'bg-black/5 dark:bg-white/5 text-(--text-primary) hover:bg-black/10 dark:hover:bg-white/10 border border-transparent'
              }`}
            >
              <motion.i 
                animate={showHeartAnim ? { scale: [1, 1.4, 1] } : {}}
                className={`pi ${isLiked ? 'pi-heart-fill text-rose-500' : 'pi-heart'} text-sm`} 
              />
              <span>{likesCount} {likesCount === 1 ? 'Like' : 'Likes'}</span>
            </motion.button>

            {/* Comments Button */}
            <Link 
              to={`/community/${post._id}`} 
              className="flex items-center gap-2 px-3.5 py-2 rounded-full font-semibold bg-black/5 dark:bg-white/5 text-(--text-primary) hover:bg-black/10 dark:hover:bg-white/10 transition-all border border-transparent"
            >
              <i className="pi pi-comment text-sm text-(--text-secondary)" />
              <span>{post.commentsCount || 0} {post.commentsCount === 1 ? 'Comment' : 'Comments'}</span>
            </Link>

            {/* Share Button */}
            <button 
              onClick={handleShare} 
              className="flex items-center gap-1.5 px-3 py-2 rounded-full font-semibold bg-black/5 dark:bg-white/5 text-(--text-secondary) hover:text-(--text-primary) hover:bg-black/10 dark:hover:bg-white/10 transition-all border border-transparent"
              title="Share Story"
            >
              <i className="pi pi-send text-xs" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>

          {/* Visited Places Badges */}
          {post.visitedPlaces && post.visitedPlaces.length > 0 && (
            <div className="hidden lg:flex items-center gap-1.5">
              <span className="text-[11px] text-(--text-secondary) font-medium">Visited:</span>
              <span className="bg-(--border-subtle)/40 text-(--text-primary) px-2.5 py-1 rounded-full text-[11px] font-semibold">
                {post.visitedPlaces[0].name}
                {post.visitedPlaces.length > 1 && ` +${post.visitedPlaces.length - 1}`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Image Zoom Modal */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
            onClick={() => setIsFullscreen(false)}
          >
            <button className="absolute top-6 right-6 text-white text-3xl hover:opacity-75 z-50">
              <i className="pi pi-times" />
            </button>
            <img 
              src={post.images?.[activeImageIndex]?.url} 
              className="max-w-full max-h-[90vh] object-contain cursor-zoom-out" 
              alt="Fullscreen view"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
});

FeedCard.displayName = 'FeedCard';
export default FeedCard;
