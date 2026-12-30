import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import ArticlePage from './pages/ArticlePage';
import SectionPage from './pages/SectionPage';
import SponsorsPage from './pages/SponsorsPage';
import ProjectPage from './pages/ProjectPage';
import ProjectPhotosPage from './pages/ProjectPhotosPage';
import MediaGalleryPage from './pages/MediaGalleryPage';
import AdvertisePage from './pages/AdvertisePage';
import JobsPage from './pages/JobsPage';
import LoginPage from './pages/LoginPage';
import JoinPage from './pages/JoinPage';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';
import ContactsPage from './pages/ContactsPage';
import AboutPage from './pages/AboutPage';
import ReviewsPage from './pages/ReviewsPage';
import DeleteAccountPage from './pages/DeleteAccountPage';
import PrivacyPage from './pages/PrivacyPage';

function AnalyticsRouteTracker() {
  const location = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'page_view',
        page_path: `${location.pathname}${location.search}`,
        page_location: window.location.href,
        page_title: document.title,
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  return null;
}

export default function App() {
  return (
    <>
      <AnalyticsRouteTracker />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="articolo/:slug" element={<ArticlePage />} />
          <Route path="simona-quarta" element={<ArticlePage fixedSlug="simona-quarta-elevation-coach" />} />
          <Route path="sezione/:type" element={<SectionPage />} />
          <Route path="recensioni" element={<ReviewsPage />} />
          <Route path="sponsor" element={<SponsorsPage />} />
          <Route path="progetto" element={<ProjectPage />} />
          <Route path="progetto/foto" element={<ProjectPhotosPage />} />
          <Route path="foto" element={<MediaGalleryPage />} />
          <Route path="chi-siamo" element={<AboutPage />} />
          <Route path="contatti" element={<ContactsPage />} />
          <Route path="fai-pubblicita" element={<AdvertisePage />} />
          <Route path="lavora-con-noi" element={<JobsPage />} />
          <Route path="accedi" element={<LoginPage />} />
          <Route path="adesione" element={<JoinPage />} />
          <Route path="profilo" element={<ProfilePage />} />
          <Route path="eliminazione-account" element={<DeleteAccountPage />} />
          <Route path="elimina-account" element={<DeleteAccountPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="cerca" element={<SearchPage />} />
        </Route>
      </Routes>
    </>
  );
}
