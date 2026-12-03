import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import api from "./api";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import About from "./pages/About";
import Academics from "./pages/Academics";
import Announcements from "./pages/Announcements";
import Administration from "./pages/Administration";
import Contact from "./pages/Contact";
import Faculty from "./pages/Faculty";
import Gallery from "./pages/Gallery";
import Recruitment from "./pages/Recruitment";
import Stipends from "./pages/Stipends";
import Students from "./pages/Students";
import Tenders from "./pages/Tenders";
import Chatbot from "./components/Chatbot";
import WelcomePopup from "./components/WelcomePopup";
import NotFound from "./pages/NotFound";

const ROUTE_TITLES = {
  "/": "Home | Phulo Jhano Medical College & Hospital, Dumka",
  "/about": "About Us | Phulo Jhano Medical College & Hospital, Dumka",
  "/academics": "Academics | Phulo Jhano Medical College & Hospital, Dumka",
  "/announcements": "Announcements | Phulo Jhano Medical College & Hospital, Dumka",
  "/administration": "Administration | Phulo Jhano Medical College & Hospital, Dumka",
  "/contact": "Contact Us | Phulo Jhano Medical College & Hospital, Dumka",
  "/faculty": "Faculty & Department | Phulo Jhano Medical College & Hospital, Dumka",
  "/department": "Department & Faculty | Phulo Jhano Medical College & Hospital, Dumka",
  "/gallery": "Gallery | Phulo Jhano Medical College & Hospital, Dumka",
  "/recruitment": "Recruitment | Phulo Jhano Medical College & Hospital, Dumka",
  "/stipends": "Stipends | Phulo Jhano Medical College & Hospital, Dumka",
  "/students": "Students | Phulo Jhano Medical College & Hospital, Dumka",
  "/tender": "Tenders | Phulo Jhano Medical College & Hospital, Dumka",
};

function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname.toLowerCase();
    const title = ROUTE_TITLES[path] || "Phulo Jhano Medical College & Hospital (PJMC), Dumka";
    document.title = title;

    if (typeof window.gtag === "function") {
      window.gtag("event", "page_view", {
        page_path: location.pathname + location.search,
        page_location: window.location.href,
        page_title: title,
      });
    }
  }, [location.pathname, location.search]);

  return null;
}

export default function App() {
  useEffect(() => {
    if (!sessionStorage.getItem('pjmc_visited')) {
      sessionStorage.setItem('pjmc_visited', 'true');
      api.post('/dashboard/visit').catch(() => {
        sessionStorage.removeItem('pjmc_visited');
      });
    }
  }, []);

  return (
    <BrowserRouter>
      <AnalyticsTracker />
      <div className="flex min-h-screen flex-col overflow-x-hidden">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/academics" element={<Academics />} />
            <Route path="/announcements" element={<Announcements />} />
            <Route path="/administration" element={<Administration />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/faculty" element={<Faculty />} />
            <Route path="/department" element={<Faculty />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/recruitment" element={<Recruitment />} />
            <Route path="/stipends" element={<Stipends />} />
            <Route path="/students" element={<Students />} />
            <Route path="/tender" element={<Tenders />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
        <Chatbot />
        <WelcomePopup />
      </div>
    </BrowserRouter>
  );
}