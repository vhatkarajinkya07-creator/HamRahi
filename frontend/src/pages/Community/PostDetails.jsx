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

        {/* Image Gallery */}
        <div className="relative w-full aspect-4/3 md:aspect-21/9 rounded-3xl overflow-hidden mb-10 bg-black group">
          <img 
            src={post.images?.[activeImage]?.url} 
            alt="Gallery" 
            className="w-full h-full object-contain"
            onClick={() => setIsFullscreen(true)}
          />
          
          {post.images?.length > 1 && (
            <>
              <button 
                onClick={() => setActiveImage(prev => (prev === 0 ? post.images.length - 1 : prev - 1))}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
              >
                <i className="pi pi-angle-left text-xl" />
              </button>
              <button 
                onClick={() => setActiveImage(prev => (prev === post.images.length - 1 ? 0 : prev + 1))}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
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

        <div className="grid grid-cols-1 md:grid-cols-[1fr_350px] gap-12">
          
          {/* Main Content Area */}
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-(--text-primary) mb-4 leading-tight">{post.title}</h1>
            
            {(post.location?.name || (post.visitedPlaces && post.visitedPlaces.length > 0)) && (
              <div className="flex flex-col gap-3 mb-8">
                {post.location?.name && (
                  <div className="flex items-center gap-2 text-(--theme-primary) font-semibold">
                    <i className="pi pi-map-marker" /> {post.location.name}
                  </div>
                )}
                {post.visitedPlaces && post.visitedPlaces.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    <span className="text-sm font-bold text-(--text-secondary) flex items-center mr-2">📍 Places visited:</span>
                    {post.visitedPlaces.map((place, idx) => (
                      <Link 
                        key={idx} 
                        to={`/destination/search?q=${place.name}`}
                        className="bg-(--border-subtle)/30 px-3 py-1.5 rounded-full text-xs font-semibold text-(--text-primary) hover:bg-(--theme-primary)/10 transition-colors"
                      >
                        {place.name} <i className="pi pi-arrow-up-right text-[9px] ml-1 opacity-50" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div 
              className="prose dark:prose-invert max-w-none text-(--text-primary) leading-relaxed text-lg"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
          </div>

          {/* Sidebar Area */}
          <div>
            {/* Author Card */}
            <div className="bg-(--bg-surface) p-6 rounded-3xl border border-(--border-subtle) shadow-sm mb-8">
              <div className="flex items-center gap-4 mb-4">
                <img 
                  src={post.author?.profilePicture?.url || "https://via.placeholder.com/150"} 
                  className="w-16 h-16 rounded-full object-cover" 
                  alt="Author" 
                />
                <div>
                  <h3 className="font-bold text-lg text-(--text-primary)">
                    {post.author?.username || "Traveler"}
                    {post.author?.verified && <i className="pi pi-verified text-blue-500 ml-1 text-sm" />}
                  </h3>
                  <p className="text-sm text-(--text-secondary)">{new Date(post.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              {post.author?.bio && <p className="text-sm text-(--text-secondary) mb-4 line-clamp-3">{post.author.bio}</p>}
              <Link 
                to={`/community/profile/${post.author?._id}`}
                className="block w-full py-2.5 text-center rounded-xl bg-(--border-subtle)/30 text-(--text-primary) font-semibold hover:bg-(--border-subtle)/50 transition-colors"
              >
                View Profile
              </Link>
            </div>

            {/* Comments Section */}
            <div>
              <h3 className="text-xl font-bold text-(--text-primary) mb-6">Responses ({post.commentsCount})</h3>
              
              {user ? (
                <form onSubmit={handleCommentSubmit} className="mb-8">
                  <textarea 
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write something about this trip..."
                    className="w-full bg-(--bg-surface) border border-(--border-subtle) rounded-2xl p-4 text-(--text-primary) outline-none focus:border-(--theme-primary) resize-y min-h-25 mb-3"
                  />
                  <button type="submit" disabled={!newComment.trim()} className="px-6 py-2 rounded-xl bg-(--text-primary) text-(--bg-base) font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">
                    Post Response
                  </button>
                </form>
              ) : (
                <div className="bg-(--bg-surface) p-6 rounded-2xl border border-(--border-subtle) text-center mb-8">
                  <p className="text-(--text-primary) mb-4">Sign in to leave a response</p>
                  <Link to="/login" className="px-6 py-2 rounded-full bg-(--text-primary) text-(--bg-base) font-semibold inline-block">Login</Link>
                </div>
              )}

              <div className="flex flex-col gap-6">
                {comments.map(comment => (
                  <div key={comment._id} className="flex gap-4">
                    <img 
                      src={comment.user?.profilePicture?.url || "https://via.placeholder.com/50"} 
                      className="w-10 h-10 rounded-full object-cover shrink-0" 
                    />
                    <div>
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-bold text-(--text-primary) text-sm">{comment.user?.username}</span>
                        <span className="text-xs text-(--text-secondary)">{new Date(comment.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-(--text-primary) text-sm leading-relaxed mb-2">{comment.content}</p>
                      
                      {user && user.id === comment.user?._id && (
                        <button onClick={() => handleDeleteComment(comment._id)} className="text-xs text-red-500 font-semibold hover:underline">Delete</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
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
