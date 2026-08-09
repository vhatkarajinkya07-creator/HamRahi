import { lazy, Suspense } from 'react';
import { Routes, Route } from "react-router-dom";
import { ProgressSpinner } from "primereact/progressspinner";
import ProtectedRoute from "../components/ProtectedRoute/ProtectedRoute";
import GuestRoute from "../components/GuestRoute/GuestRoute";
import AdminRoute from "../components/AdminRoute/AdminRoute";

// Lazy-loaded pages
const Home = lazy(() => import("../pages/Home/Home"));
const Destination = lazy(() => import("../pages/Destination/Destination"));
const About = lazy(() => import("../pages/About/About"));
const Login = lazy(() => import("../pages/Login/Login"));
const Register = lazy(() => import("../pages/Register/Register"));
const VerifyEmail = lazy(() => import("../pages/VerifyEmail/VerifyEmail"));
const Wishlist = lazy(() => import("../pages/Wishlist/Wishlist"));
const Itinerary = lazy(() => import("../pages/Itinerary/Itinerary"));
const Profile = lazy(() => import("../pages/Profile/Profile"));
const Dashboard = lazy(() => import("../pages/Dashboard/Dashboard"));
const Travelers = lazy(() => import("../pages/Travelers/Travelers"));
const UserProfile = lazy(() => import("../pages/UserProfile/UserProfile"));
const TravelPulsePage = lazy(() => import("../pages/TravelPulse/TravelPulsePage"));
const Test1 = lazy(() => import("../pages/test/test1"));
const CommunityPage = lazy(() => import("../pages/Community/CommunityPage"));
const CommunityFeed = lazy(() => import("../pages/Community/CommunityFeed"));
const PostDetails = lazy(() => import("../pages/Community/PostDetails"));
const CreatePost = lazy(() => import("../pages/Community/CreatePost"));
const SavedPosts = lazy(() => import("../pages/Community/SavedPosts"));
const CommunityProfile = lazy(() => import("../pages/Community/CommunityProfile"));
const GroupTrips = lazy(() => import("../pages/GroupTrips/GroupTrips"));
const CreateGroupTrip = lazy(() => import("../pages/GroupTrips/CreateGroupTrip"));
const JoinGroupTrip = lazy(() => import("../pages/GroupTrips/JoinGroupTrip"));
const GroupTripDetail = lazy(() => import("../pages/GroupTrips/GroupTripDetail"));
const AdminDashboard = lazy(() => import("../pages/Admin/AdminDashboard"));

const Fallback = () => (
  <div className="flex h-screen items-center justify-center bg-[#050505]">
    <ProgressSpinner strokeWidth="4" />
  </div>
);

export default function AppRoutes() {
  return (
    <Suspense fallback={<Fallback />}>
      <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/destination/:id" element={<Destination />} />
      <Route path="/about" element={<About />} />
      <Route path="/travel-pulse" element={<TravelPulsePage />} />
      <Route path="/user/:username" element={<UserProfile />} />
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
      <Route path="/verify-email/:verificationToken" element={<VerifyEmail />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/test1" element={<Test1 />} />
      <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
      <Route path="/itinerary" element={<ProtectedRoute><Itinerary /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/community" element={<CommunityPage />} />
      <Route path="/community/:id" element={<PostDetails />} />
      <Route path="/community/create" element={<ProtectedRoute><CreatePost /></ProtectedRoute>} />
      <Route path="/community/saved" element={<ProtectedRoute><SavedPosts /></ProtectedRoute>} />
      <Route path="/community/profile/:userId" element={<CommunityProfile />} />
      
      {/* Group Trips Routes */}
      <Route path="/group-trips" element={<ProtectedRoute><GroupTrips /></ProtectedRoute>} />
      <Route path="/group-trips/create" element={<ProtectedRoute><CreateGroupTrip /></ProtectedRoute>} />
      <Route path="/group-trips/join/:inviteCode?" element={<ProtectedRoute><JoinGroupTrip /></ProtectedRoute>} />
      <Route path="/group-trips/:id" element={<ProtectedRoute><GroupTripDetail /></ProtectedRoute>} />

      {/* Admin Route */}
      <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
    </Routes>
    </Suspense>
  );
}
