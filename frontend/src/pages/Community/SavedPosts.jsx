import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { motion } from "framer-motion";

export default function SavedPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSaved = async () => {
      try {
        const res = await api.get("/community/saved");
        setPosts(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSaved();
  }, []);

  return (
    <div className="min-h-screen pt-25 pb-24 bg-(--bg-base)">
      <div className="max-w-5xl mx-auto px-4">
        <h1 className="text-3xl font-extrabold text-(--text-primary) mb-8 tracking-tight">My Saved Stories</h1>
        
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1,2,3].map(i => (
              <div key={i} className="aspect-square bg-gray-300 dark:bg-gray-700 animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-20 bg-(--bg-surface) rounded-3xl border border-(--border-subtle)">
            <div className="text-6xl mb-4">🔖</div>
            <h3 className="text-xl font-bold text-(--text-primary) mb-2">No saved stories.</h3>
            <p className="text-(--text-secondary) mb-6">Explore the community and save stories for later.</p>
            <Link to="/community" className="px-6 py-3 rounded-full bg-(--text-primary) text-(--bg-base) font-semibold inline-block">
              Explore Community
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post, index) => (
              <motion.div 
                key={post._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="group block rounded-2xl overflow-hidden bg-(--bg-surface) border border-(--border-subtle) shadow-sm hover:shadow-xl transition-all duration-300"
              >
                <Link to={`/community/${post._id}`}>
                  <div className="aspect-4/5 relative overflow-hidden">
                    {post.images && post.images.length > 0 && (
                      <img src={post.images[0].url} alt={post.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    )}
                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5">
                      <h3 className="text-white text-lg font-bold leading-tight mb-2 line-clamp-2">{post.title}</h3>
                      <div className="flex items-center text-white/80 text-[12px] gap-4">
                        <span className="flex items-center gap-1"><i className="pi pi-heart" /> {post.likesCount}</span>
                        <span className="flex items-center gap-1"><i className="pi pi-comment" /> {post.commentsCount}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
