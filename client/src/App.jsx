import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import Navbar from "./components/Navbar";
import { CommandPaletteProvider } from "./components/CommandPalette";
import { ScrollProgressBar } from "./components/Motion";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Content from "./pages/Content";
import ContentDetail from "./pages/ContentDetail";
import Doubts from "./pages/Doubts";
import Seminars from "./pages/Seminars";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/profile";
import PhilosopherProfile from "./pages/PhilosopherProfile";
import ArgumentMap from "./pages/ArgumentMap";
import Analyze from "./pages/Analyze";
import NotFound from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  const { pathname } = useLocation();
  return (
    <AuthProvider>
      <CommandPaletteProvider>
      <ScrollToTop />
      <ScrollProgressBar />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] btn-primary">
        Skip to content
      </a>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main id="main" key={pathname} className="page-in flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/content" element={<Content />} />
            <Route path="/content/:id" element={<ContentDetail />} />
            <Route path="/doubts" element={<Doubts />} />
            <Route path="/seminars" element={<Seminars />} />
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/argument-map" element={<ArgumentMap />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/philosopher-profile" element={<PhilosopherProfile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
      </CommandPaletteProvider>
    </AuthProvider>
  );
}

export default App;
