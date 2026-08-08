import { Routes, Route } from "react-router-dom";
import Home from "../pages/Home/Home";
import Destination from "../pages/Destination/Destination";
import About from "../pages/About/About";
import Login from "../pages/Login/Login";
import Register from "../pages/Register/Register";
import VerifyEmail from "../pages/VerifyEmail/VerifyEmail";
import Wishlist from "../pages/Wishlist/Wishlist";
import Itinerary from "../pages/Itinerary/Itinerary";
import Profile from "../pages/Profile/Profile";
import Dashboard from "../pages/Dashboard/Dashboard";
import Travelers from "../pages/Travelers/Travelers";
import UserProfile from "../pages/UserProfile/UserProfile";
import TravelPulsePage from "../pages/TravelPulse/TravelPulsePage";
import ProtectedRoute from "../components/ProtectedRoute/ProtectedRoute";
import GuestRoute from "../components/GuestRoute/GuestRoute";
import Test1 from "../pages/test/test1";
import CommunityPage from "../pages/Community/CommunityPage";
import CommunityFeed from "../pages/Community/CommunityFeed";
import PostDetails from "../pages/Community/PostDetails";
import CreatePost from "../pages/Community/CreatePost";
import SavedPosts from "../pages/Community/SavedPosts";
import CommunityProfile from "../pages/Community/CommunityProfile";
import GroupTrips from "../pages/GroupTrips/GroupTrips";
import CreateGroupTrip from "../pages/GroupTrips/CreateGroupTrip";
import JoinGroupTrip from "../pages/GroupTrips/JoinGroupTrip";
import GroupTripDetail from "../pages/GroupTrips/GroupTripDetail";

export default function AppRoutes() {
  return (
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
    </Routes>
  );
}
