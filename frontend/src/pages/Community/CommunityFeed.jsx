import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import FeedCard from "../../components/Community/FeedCard";

export default function CommunityFeed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const observer = useRef();
  
  const lastPostElementRef = useCallback((node) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        setPage((prevPage) => prevPage + 1);
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore]);

  useEffect(() => {
    if (!user) return; // Wait for login

    const fetchPosts = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/community/posts?page=${page}&limit=10`);
        if (res.data.success) {
          setPosts((prev) => {
            const newPosts = res.data.data.filter(p => !prev.some(existing => existing._id === p._id));
            return [...prev, ...newPosts];
          });
          setHasMore(res.data.data.length === 10);
        }
      } catch (err) {
        setError("Failed to load community feed.");
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [page, user]);

  if (!user) {
    return (
      <div className="min-h-screen pt-nav-h bg-(--bg-base) flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-(--bg-surface) p-8 rounded-3xl border border-(--border-subtle) shadow-xl text-center backdrop-blur-md"
        >
          <div className="w-20 h-20 bg-linear-to-tr from-(--theme-primary) to-purple-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <i className="pi pi-compass text-3xl text-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-(--text-primary) mb-3">HAMRAHI Travel Journal</h2>
          <p className="text-(--text-secondary) mb-8 leading-relaxed text-sm">
            Read real stories from explorers, discover unmapped places, and share your own travel experiences.
          </p>
          <div className="flex flex-col gap-3">
            <Link to="/login" className="w-full py-3 rounded-full bg-(--text-primary) text-(--bg-base) font-bold hover:opacity-90 transition-opacity">
              Login to Read & Share
            </Link>
            <Link to="/register" className="w-full py-3 rounded-full bg-transparent border border-(--border-subtle) text-(--text-primary) font-semibold hover:bg-(--border-subtle)/30 transition-colors">
              Create an Account
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-nav-h bg-(--bg-base)">
      <div className="max-w-4xl lg:max-w-5xl mx-auto px-4 sm:px-6 py-8 relative">
        {/* Magazine Journal Header */}
        <div className="mb-10 text-center max-w-2xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-(--theme-primary)/10 text-(--theme-primary) text-xs font-bold uppercase tracking-wider mb-3">
            Travel Community
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-(--text-primary) tracking-tight">
            Stories & Journeys
          </h1>
          <p className="text-(--text-secondary) mt-2 text-sm sm:text-base">
            Inspiring travel tales, local insights, and adventure journals shared by explorers.
          </p>
        </div>

        {error && <p className="text-red-500 text-center my-4">{error}</p>}

        {/* Magazine Story Cards List */}
        <div className="flex flex-col gap-6 pb-24">
          {posts.map((post, index) => {
            if (posts.length === index + 1) {
              return <FeedCard ref={lastPostElementRef} key={post._id} post={post} />;
            } else {
              return <FeedCard key={post._id} post={post} />;
            }
          })}

          {/* Skeleton Loader for Horizontal Magazine Card */}
          {loading && (
            <div className="flex flex-col md:flex-row gap-6 bg-(--bg-surface) rounded-3xl p-6 border border-(--border-subtle) shadow-sm animate-pulse">
              <div className="w-full md:w-[35%] h-52 md:h-auto rounded-2xl bg-gray-300 dark:bg-gray-700 shrink-0" />
              <div className="flex-1 flex flex-col justify-between py-1">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-gray-700" />
                    <div className="w-36 h-4 rounded-md bg-gray-300 dark:bg-gray-700" />
                  </div>
                  <div className="w-3/4 h-7 rounded-md bg-gray-300 dark:bg-gray-700 mb-3" />
                  <div className="w-full h-4 rounded-md bg-gray-300 dark:bg-gray-700 mb-2" />
                  <div className="w-full h-4 rounded-md bg-gray-300 dark:bg-gray-700 mb-2" />
                  <div className="w-2/3 h-4 rounded-md bg-gray-300 dark:bg-gray-700" />
                </div>
                <div className="w-1/3 h-4 rounded-md bg-gray-300 dark:bg-gray-700 mt-6" />
              </div>
            </div>
          )}

          {!loading && posts.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="text-center py-20 bg-(--bg-surface)/50 rounded-3xl border border-(--border-subtle)"
            >
              <div className="text-6xl mb-4">🗺️</div>
              <h3 className="text-xl font-bold text-(--text-primary) mb-2">No travel stories published yet.</h3>
              <p className="text-(--text-secondary) mb-6 max-w-md mx-auto text-sm">
                Be the first explorer to publish a journey and inspire travelers around the world.
              </p>
              <Link to="/community/create" className="px-6 py-3 rounded-full bg-(--text-primary) text-(--bg-base) font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 text-sm shadow-md">
                <i className="pi pi-plus" />
                <span>Share Your Story</span>
              </Link>
            </motion.div>
          )}
        </div>
      </div>

      {/* Floating Create Button */}
      <Link 
        to="/community/create"
        className="fixed bottom-8 right-8 px-5 py-3.5 bg-(--text-primary) text-(--bg-base) rounded-full flex items-center gap-2.5 shadow-2xl hover:scale-105 active:scale-95 transition-all z-40 font-bold text-sm border border-white/20"
        title="Share your Travel Story"
      >
        <i className="pi pi-pencil text-base" />
        <span className="hidden sm:inline">Share Story</span>
      </Link>
    </div>
  );
}
