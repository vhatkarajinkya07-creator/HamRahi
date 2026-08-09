//don't copy paste anything here -AJINKYA



import { BrowserRouter, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import AppRoutes from "./routes/AppRoutes";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import ChatWidget from "./components/Chatbot/ChatWidget" ;
import { AnimatePresence, motion } from "framer-motion";
import AnimatedTravelBackground from "./components/AnimatedTravelBackground/AnimatedTravelBackground";

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell() {
  const location = useLocation();
  const allowedBackgroundPaths = [
    "/travel-pulse",
    "/wishlist",
    "/dashboard",
    "/profile",
    "/itinerary"
  ];
  const showBackground = allowedBackgroundPaths.includes(location.pathname) || location.pathname.startsWith("/group-trips");

  const hideDoraPaths = ["/login", "/register"];
  const showDora = !hideDoraPaths.includes(location.pathname);

  return (
    <AuthProvider>
      <ThemeProvider>
        <ScrollToTop />
        <Navbar />

        <AnimatePresence>
          {showBackground && (
            <motion.div
              key="global-background"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
              style={{ position: 'fixed', zIndex: -10, top: 0, left: 0, width: '100%', height: '100%' }}
            >
              <AnimatedTravelBackground />
            </motion.div>
          )}
        </AnimatePresence>

        <main>
          <AppRoutes />
          {showDora && <ChatWidget />}
        </main>
        <Footer isGlass={showBackground} />
      </ThemeProvider>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {googleClientId ? (
        <GoogleOAuthProvider clientId={googleClientId}>
          <AppShell />
        </GoogleOAuthProvider>
      ) : (
        <AppShell />
      )}
    </BrowserRouter>
  );
}
