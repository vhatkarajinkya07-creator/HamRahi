import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../services/api";
import { motion } from "framer-motion";

export default function CommunityProfile() {
  const { userId } = useParams();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get(`/community/profile/${userId}`);
        setProfile(res.data.data.user);
        setPosts(res.data.data.posts);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen pt-25 bg-(--bg-base) px-4">
        <div className="max-w-4xl mx-auto flex items-center gap-6 animate-pulse mb-12">
          <div className="w-24 h-24 rounded-full bg-gray-300 dark:bg-gray-700" />
          <div className="flex-1">
            <div className="w-48 h-8 rounded bg-gray-300 dark:bg-gray-700 mb-3" />
            <div className="w-full max-w-md h-4 rounded bg-gray-300 dark:bg-gray-700 mb-2" />
            <div className="w-32 h-4 rounded bg-gray-300 dark:bg-gray-700" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return <div className="text-center pt-32 text-(--text-primary)">User not found</div>;

  return (
    <div className="min-h-screen pt-25 pb-24 bg-(--bg-base)">
      <div className="max-w-4xl mx-auto px-4">
        
        {/* Profile Header */}
        <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-12 bg-(--bg-surface) p-8 rounded-3xl border border-(--border-subtle) shadow-sm">
          <img 
            src={profile.profilePicture?.url || "https://via.placeholder.com/150"} 
            alt={profile.username}
            className="w-28 h-28 md:w-36 md:h-36 rounded-full object-cover border-4 border-(--bg-base) shadow-lg"
          />
          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-col md:flex-row items-center gap-4 mb-4">
              <h1 className="text-3xl font-extrabold text-(--text-primary)">{profile.username}</h1>
            </div>
            
            <div className="flex flex-wrap justify-center md:justify-start gap-6 mb-4 text-(--text-primary)">
              <div className="flex flex-col md:flex-row md:gap-1 text-center md:text-left">
                <span className="font-bold text-lg">{posts.length}</span>
                <span className="text-(--text-secondary) text-sm md:mt-1">Stories Shared</span>
              </div>
              <div className="flex flex-col md:flex-row md:gap-1 text-center md:text-left">
                <span className="font-bold text-lg">{profile.countriesVisited || 0}</span>
                <span className="text-(--text-secondary) text-sm md:mt-1">Countries Visited</span>
              </div>
              <div className="flex flex-col md:flex-row md:gap-1 text-center md:text-left">
                <span className="font-bold text-lg">{profile.followers?.length || 0}</span>
                <span className="text-(--text-secondary) text-sm md:mt-1">Followers</span>
              </div>
              <div className="flex flex-col md:flex-row md:gap-1 text-center md:text-left">
                <span className="font-bold text-lg">{profile.following?.length || 0}</span>
                <span className="text-(--text-secondary) text-sm md:mt-1">Following</span>
              </div>
            </div>

            {profile.bio && <p className="text-(--text-primary) whitespace-pre-wrap leading-relaxed">{profile.bio}</p>}
            
            <p className="text-(--text-secondary) text-sm mt-3 flex items-center justify-center md:justify-start gap-1">
              <i className="pi pi-calendar text-[12px]" /> Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Tabs for Stories / Trips */}
        <div className="flex justify-center border-t border-(--border-subtle) pt-8 mb-6">
          <div className="flex bg-(--bg-surface)/60 backdrop-blur-md rounded-full p-1.5 shadow-sm border border-(--border-subtle)">
            <button className="px-6 py-2 rounded-full bg-(--text-primary) text-(--bg-base) font-bold text-sm shadow-sm transition-all">
              <i className="pi pi-images mr-2" /> Stories
            </button>
            <button className="px-6 py-2 rounded-full text-(--text-secondary) font-bold text-sm hover:text-(--text-primary) transition-all">
              <i className="pi pi-compass mr-2" /> Group Trips
            </button>
          </div>
        </div>

        {/* Posts Grid */}
        <div>
          {posts.length === 0 ? (
            <div className="text-center py-16 text-(--text-secondary)">No stories shared yet.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4">
              {posts.map(post => (
                <Link key={post._id} to={`/community/${post._id}`} className="group block relative aspect-square overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800">
                  {post.images && post.images.length > 0 && (
                    <img src={post.images[0].url} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  )}
                  {post.images && post.images.length > 1 && (
                    <i className="pi pi-images absolute top-2 right-2 text-white drop-shadow-md z-10 text-sm" />
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-6 text-white transition-opacity duration-300">
                    <span className="flex items-center gap-2 font-bold"><i className="pi pi-heart-fill" /> {post.likesCount}</span>
                    <span className="flex items-center gap-2 font-bold"><i className="pi pi-comment" /> {post.commentsCount}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
