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
  const [viewMode, setViewMode] = useState("all"); // "all" | "saved"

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
        if (viewMode === "all") {
          const res = await api.get(`/community/posts?page=${page}&limit=10`);
          if (res.data.success) {
            setPosts((prev) => {
              const newPosts = res.data.data.filter(p => !prev.some(existing => existing._id === p._id));
              return [...prev, ...newPosts];
            });
            setHasMore(res.data.data.length === 10);
          }
        } else if (viewMode === "saved") {
          const res = await api.get(`/community/saved`);
          if (res.data.success) {
            setPosts(res.data.data);
            setHasMore(false); // API doesn't support pagination for saved yet
          }
        }
      } catch (err) {
        setError("Failed to load community feed.");
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [page, user, viewMode]);

  const handleViewModeChange = (mode) => {
    if (mode === viewMode) return;
    setViewMode(mode);
    setPosts([]);
    setPage(1);
    setHasMore(true);
    setError(null);
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Are you sure you want to delete this story?")) return;
    try {
      await api.delete(`/community/posts/${postId}`);
      setPosts((prevPosts) => prevPosts.filter((p) => p._id !== postId));
    } catch (err) {
      console.error(err);
      alert("Failed to delete post");
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen pt-nav-h bg-transparent flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-(--bg-surface) p-8 rounded-3xl border border-(--border-subtle) shadow-xl text-center backdrop-blur-md"
        >
          <div className="w-20 h-20 bg-linear-to-tr from-(--theme-primary) to-purple-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <i className="pi pi-compass text-3xl text-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-(--text-primary) mb-3">HUMRAHI Travel Journal</h2>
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
    <div className="bg-transparent w-full pt-6">
      <div className="max-w-4xl lg:max-w-5xl mx-auto px-4 sm:px-6 relative">
        {/* Travel Community Header */}
        <div className="mb-8 text-center max-w-2xl mx-auto flex flex-col items-center">
          <motion.h1 
            initial={{ opacity: 0, y: 15, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="text-3xl md:text-4xl font-extrabold text-(--text-primary) tracking-tight mb-6"
          >
            Inspiring Journeys & Stories
          </motion.h1>

          {/* Toggle All / Saved */}
          <div className="flex bg-(--bg-surface) border border-(--border-subtle) rounded-full p-1 shadow-sm relative">
            <button
              onClick={() => handleViewModeChange("all")}
              className={`relative flex-1 py-2 px-6 rounded-full text-sm font-bold transition-colors ${
                viewMode === "all" ? "text-(--bg-base)" : "text-(--text-secondary) hover:text-(--text-primary)"
              }`}
            >
              {viewMode === "all" && (
                <motion.div
                  layoutId="feedViewMode"
                  className="absolute inset-0 bg-(--text-primary) rounded-full shadow-md"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <span className="relative z-10">Discover</span>
            </button>
            <button
              onClick={() => handleViewModeChange("saved")}
              className={`relative flex-1 py-2 px-6 rounded-full text-sm font-bold transition-colors ${
                viewMode === "saved" ? "text-(--bg-base)" : "text-(--text-secondary) hover:text-(--text-primary)"
              }`}
            >
              {viewMode === "saved" && (
                <motion.div
                  layoutId="feedViewMode"
                  className="absolute inset-0 bg-(--text-primary) rounded-full shadow-md"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <span className="relative z-10 flex items-center justify-center gap-2">
                Saved <i className="pi pi-bookmark" />
              </span>
            </button>
          </div>
        </div>

        {error && <p className="text-red-500 text-center my-4">{error}</p>}

        {/* Magazine Story Cards List */}
        <div className="flex flex-col gap-6 pb-24">
          {posts.map((post, index) => {
            if (posts.length === index + 1) {
              return <FeedCard ref={lastPostElementRef} key={post._id} post={post} onDelete={() => handleDeletePost(post._id)} />;
            } else {
              return <FeedCard key={post._id} post={post} onDelete={() => handleDeletePost(post._id)} />;
            }
          })}

          {/* Skeleton Loader for Horizontal Magazine Card */}
          {loading && (
            <div className="flex flex-col md:flex-row gap-6 bg-(--bg-surface)/40 backdrop-blur-2xl border border-white/30 dark:border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.1)] rounded-3xl p-6 animate-pulse mb-8">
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
              className="text-center py-20 bg-(--bg-surface)/40 backdrop-blur-2xl border border-white/30 dark:border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.1)] rounded-3xl"
            >
              <div className="text-6xl mb-4">{viewMode === "saved" ? "🔖" : "🗺️"}</div>
              <h3 className="text-xl font-bold text-(--text-primary) mb-2">
                {viewMode === "saved" ? "No saved stories yet" : "No travel stories yet"}
              </h3>
              <p className="text-(--text-secondary) mb-6 max-w-md mx-auto text-sm">
                {viewMode === "saved" 
                  ? "When you discover stories you love, click the save button to keep them here." 
                  : "Be the first explorer to inspire others."}
              </p>
              {viewMode !== "saved" && (
                <Link to="/community/create" className="px-6 py-3 rounded-full bg-(--text-primary) text-(--bg-base) font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 text-sm shadow-md">
                  <i className="pi pi-plus" />
                  <span>Share Your Journey</span>
                </Link>
              )}
            </motion.div>
          )}
        </div>
      </div>

      {/* Floating Create Button */}
      <Link 
        to="/community/create"
        className="fixed bottom-8 left-8 px-5 py-3.5 bg-(--text-primary) text-(--bg-base) rounded-full flex items-center gap-2.5 shadow-2xl hover:scale-105 active:scale-95 transition-all z-40 font-bold text-sm border border-white/20"
        title="Share your Travel Story"
      >
        <i className="pi pi-pencil text-base" />
        <span className="hidden sm:inline">Share Story</span>
      </Link>
    </div>
  );
}
