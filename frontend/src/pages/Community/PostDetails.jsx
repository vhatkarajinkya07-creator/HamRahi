import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function PostDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const [postRes, commentsRes] = await Promise.all([
          api.get(`/community/posts/${id}`),
          api.get(`/community/comments/${id}`)
        ]);
        setPost(postRes.data.data);
        setComments(commentsRes.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [id]);

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;
    try {
      const res = await api.post("/community/comments", { postId: id, content: newComment });
      if (res.data.success) {
        setComments([res.data.data, ...comments]);
        setNewComment("");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/community/comments/${commentId}`);
      setComments(comments.filter(c => c._id !== commentId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm("Are you sure you want to delete this story?")) return;
    try {
      await api.delete(`/community/posts/${id}`);
      navigate('/community');
    } catch (err) {
      console.error(err);
      alert("Failed to delete post");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-nav-h bg-(--bg-base) flex justify-center p-8">
        <div className="w-full max-w-4xl animate-pulse">
          <div className="w-full aspect-21/9 bg-gray-300 dark:bg-gray-700 rounded-3xl mb-8" />
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-gray-300 dark:bg-gray-700" />
            <div className="w-48 h-6 rounded bg-gray-300 dark:bg-gray-700" />
          </div>
          <div className="w-3/4 h-10 rounded bg-gray-300 dark:bg-gray-700 mb-4" />
          <div className="w-full h-40 rounded bg-gray-300 dark:bg-gray-700" />
        </div>
      </div>
    );
  }

  if (!post) return <div className="text-center pt-32">Post not found</div>;

  return (
    <div className="min-h-screen pt-nav-h bg-(--bg-base)">
      <div className="max-w-4xl mx-auto px-4 py-8">
        
        {/* Back Button */}
        <button onClick={() => navigate(-1)} className="mb-6 flex items-center gap-2 text-(--text-secondary) hover:text-(--text-primary) font-semibold transition-colors">
          <i className="pi pi-arrow-left" /> Back to Feed
        </button>

        {/* Medium-style Article Layout */}
        <div className="max-w-3xl mx-auto">
          {/* Article Header */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-5xl font-extrabold text-(--text-primary) mb-6 leading-tight tracking-tight">
              {post.title}
            </h1>
            
            {/* Author & Location Metadata */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6 border-y border-(--border-subtle)">
              <div className="flex items-center gap-4">
                <Link to={`/community/profile/${post.author?._id}`}>
                  <img 
                    src={post.author?.profilePicture?.url || "https://via.placeholder.com/150"} 
                    className="w-12 h-12 rounded-full object-cover ring-2 ring-(--theme-primary)/20" 
                    alt="Author" 
                  />
                </Link>
                <div>
                  <div className="flex items-center gap-2">
                    <Link to={`/community/profile/${post.author?._id}`} className="font-bold text-base text-(--text-primary) hover:text-(--theme-primary) transition-colors">
                      {post.author?.username || "Traveler"}
                    </Link>
                    {post.author?.verified && <i className="pi pi-verified text-blue-500 text-sm" />}
                  </div>
                  <div className="text-sm text-(--text-secondary) flex items-center gap-2">
                    <span>{new Date(post.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>
              </div>

              {(post.location?.name || (post.visitedPlaces && post.visitedPlaces.length > 0) || (user?.id === post.author?._id || user?._id === post.author?._id)) && (
                <div className="flex flex-col items-start sm:items-end gap-2">
                  <div className="flex flex-wrap justify-end gap-2">
                    {post.location?.name && (
                      <Link to={`/destination/search?q=${post.location.name}`} className="flex items-center gap-1.5 bg-(--theme-primary)/10 text-(--theme-primary) px-3 py-1.5 rounded-full text-xs font-bold hover:bg-(--theme-primary)/20 transition-colors">
                        <i className="pi pi-map-marker" /> {post.location.name}
                      </Link>
                    )}
                    {(user?.id === post.author?._id || user?._id === post.author?._id) && (
                      <button 
                        onClick={handleDeletePost}
                        className="flex items-center gap-1.5 bg-rose-500/10 text-rose-500 px-3 py-1.5 rounded-full text-xs font-bold hover:bg-rose-500/20 transition-colors"
                      >
                        <i className="pi pi-trash" /> Delete Story
                      </button>
                    )}
                  </div>
                  {post.visitedPlaces && post.visitedPlaces.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {post.visitedPlaces.map((place, idx) => (
                        <Link 
                          key={idx} 
                          to={`/destination/search?q=${place.name}`}
                          className="bg-(--border-subtle)/30 px-2 py-1 rounded-md text-[11px] font-semibold text-(--text-secondary) hover:bg-(--theme-primary)/10 hover:text-(--theme-primary) transition-colors"
                        >
                          {place.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Hero Image Gallery */}
          <div className="relative w-full aspect-[16/9] md:aspect-[2/1] rounded-3xl overflow-hidden mb-12 bg-black group shadow-lg">
            <img 
              src={post.images?.[activeImage]?.url} 
              alt="Gallery" 
              className="w-full h-full object-cover cursor-zoom-in"
              onClick={() => setIsFullscreen(true)}
            />
            
            {post.images?.length > 1 && (
              <>
                <button 
                  onClick={() => setActiveImage(prev => (prev === 0 ? post.images.length - 1 : prev - 1))}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm hover:bg-black/80"
                >
                  <i className="pi pi-angle-left text-xl" />
                </button>
                <button 
                  onClick={() => setActiveImage(prev => (prev === post.images.length - 1 ? 0 : prev + 1))}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm hover:bg-black/80"
                >
                  <i className="pi pi-angle-right text-xl" />
                </button>
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                  {post.images.map((_, i) => (
                    <button 
                      key={i} 
                      onClick={() => setActiveImage(i)}
                      className={`w-2 h-2 rounded-full transition-all ${activeImage === i ? 'bg-white scale-125' : 'bg-white/50'}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Article Content */}
          <div 
            className="prose dark:prose-invert max-w-none text-(--text-primary) leading-loose text-lg md:text-xl mb-16 font-serif"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* Divider */}
          <hr className="border-(--border-subtle) my-12" />

          {/* Responses / Comments Section */}
          <div className="mb-24">
            <h3 className="text-2xl font-bold text-(--text-primary) mb-8">Responses ({post.commentsCount})</h3>
            
            {user ? (
              <form onSubmit={handleCommentSubmit} className="mb-12">
                <div className="flex gap-4">
                  <img src={user.profilePicture?.url || "https://via.placeholder.com/50"} className="w-10 h-10 rounded-full object-cover shrink-0" alt="You" />
                  <div className="flex-1">
                    <textarea 
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="What are your thoughts?"
                      className="w-full bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-4 text-(--text-primary) text-sm outline-none focus:border-(--theme-primary) resize-y min-h-24 mb-3 shadow-sm transition-colors"
                    />
                    <div className="flex justify-end">
                      <button type="submit" disabled={!newComment.trim()} className="px-5 py-2 rounded-full bg-(--text-primary) text-(--bg-base) text-sm font-bold hover:opacity-90 disabled:opacity-50 transition-opacity shadow-md">
                        Post Response
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <div className="bg-(--bg-surface) p-6 rounded-2xl border border-(--border-subtle) text-center mb-12 shadow-sm">
                <p className="text-(--text-primary) font-medium mb-4">Sign in to leave a response</p>
                <Link to="/login" className="px-6 py-2 rounded-full bg-(--text-primary) text-(--bg-base) text-sm font-bold inline-block hover:opacity-90 transition-opacity">Login</Link>
              </div>
            )}

            <div className="flex flex-col gap-8">
              {comments.map(comment => (
                <div key={comment._id} className="flex gap-4 border-b border-(--border-subtle)/50 pb-8 last:border-0 last:pb-0">
                  <img 
                    src={comment.user?.profilePicture?.url || "https://via.placeholder.com/50"} 
                    className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-(--border-subtle)" 
                  />
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="font-bold text-(--text-primary) text-sm">{comment.user?.username}</span>
                      <span className="text-xs text-(--text-secondary)">{new Date(comment.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-(--text-primary) text-[15px] leading-relaxed mb-3">{comment.content}</p>
                    
                    {user && user.id === comment.user?._id && (
                      <button onClick={() => handleDeleteComment(comment._id)} className="text-xs text-rose-500 font-semibold hover:underline">Delete</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Image Zoom Modal */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-100 bg-black/95 flex items-center justify-center p-4"
          >
            <button 
              onClick={() => setIsFullscreen(false)}
              className="absolute top-6 right-6 text-white text-4xl hover:opacity-75 z-50 transition-opacity"
            >
              <i className="pi pi-times" />
            </button>
            <img 
              src={post.images?.[activeImage]?.url} 
              className="max-w-full max-h-[90vh] object-contain" 
              alt="Fullscreen"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
