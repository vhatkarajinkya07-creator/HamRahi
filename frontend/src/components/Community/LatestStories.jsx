import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../../services/api";

export default function LatestStories() {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStories = async () => {
      try {
        const response = await api.get("/community/posts/latest");
        if (response.data.success) {
          setStories(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch latest stories", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStories();
  }, []);

  if (loading || stories.length === 0) return null;

  return (
    <section className="py-16 px-6 md:px-16 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8 border-b border-(--border-subtle) pb-4">
        <h2 className="text-3xl font-extrabold tracking-tight text-(--text-primary)">
          Latest Travel Stories
        </h2>
        <Link 
          to="/community" 
          className="text-sm font-semibold text-(--theme-primary) hover:underline flex items-center gap-2"
        >
          Explore Community <i className="pi pi-arrow-right text-[12px]" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {stories.map((story, index) => (
          <motion.div
            key={story._id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.1 }}
            className="group block rounded-2xl overflow-hidden bg-(--bg-surface) border border-(--border-subtle) shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <Link to={`/community/${story._id}`}>
              <div className="aspect-4/5 overflow-hidden relative">
                {story.images && story.images.length > 0 ? (
                  <img
                    src={story.images[0].url}
                    alt={story.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <i className="pi pi-image text-4xl text-gray-400" />
                  </div>
                )}
                
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5">
                  <div className="flex items-center gap-3 mb-3">
                    {story.author?.profilePicture?.url ? (
                      <img 
                        src={story.author.profilePicture.url} 
                        className="w-8 h-8 rounded-full border border-white/50" 
                        alt={story.author.username} 
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                        <i className="pi pi-user text-white text-[12px]" />
                      </div>
                    )}
                    <span className="text-white font-medium text-sm">{story.author?.username || 'Traveler'}</span>
                  </div>
                  <h3 className="text-white text-lg font-bold leading-tight mb-2 line-clamp-2">
                    {story.title}
                  </h3>
                  <div className="flex items-center text-white/80 text-[12px] gap-4">
                    <span className="flex items-center gap-1"><i className="pi pi-heart" /> {story.likesCount}</span>
                    <span className="flex items-center gap-1"><i className="pi pi-comment" /> {story.commentsCount}</span>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
