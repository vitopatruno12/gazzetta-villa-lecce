import { Navigate, Route, Routes } from 'react-router-dom';
import { getToken } from './api/client';
import LoginPage from './pages/LoginPage';
import AdminLayout from './components/AdminLayout';
import DashboardPage from './pages/DashboardPage';
import ArticlesPage from './pages/ArticlesPage';
import ArticleEditPage from './pages/ArticleEditPage';
import CompaniesPage from './pages/CompaniesPage';
import AdsPage from './pages/AdsPage';
import CommunityPage from './pages/CommunityPage';
import ArchivePage from './pages/ArchivePage';
import AttractionsPage from './pages/AttractionsPage';
import SidebarVideosPage from './pages/SidebarVideosPage';
import CalendarPage from './pages/CalendarPage';
import LogoPage from './pages/LogoPage';
import UpcomingBannerManager from './components/UpcomingBannerManager';

function PrivateRoute({ children }) {
  if (!getToken()) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AdminLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="logo" element={<LogoPage />} />
        <Route path="articoli" element={<ArticlesPage />} />
        <Route path="articoli/nuovo" element={<ArticleEditPage />} />
        <Route path="articoli/:id" element={<ArticleEditPage />} />
        <Route path="archivio" element={<ArchivePage />} />
        <Route path="attrazioni" element={<AttractionsPage />} />
        <Route path="video-sidebar" element={<SidebarVideosPage />} />
        <Route path="calendario" element={<CalendarPage />} />
        <Route path="banner-prossimi" element={<UpcomingBannerManager standalone />} />
        <Route path="aziende" element={<CompaniesPage />} />
        <Route path="partner" element={<CompaniesPage />} />
        <Route path="pubblicita" element={<AdsPage />} />
        <Route path="community" element={<CommunityPage />} />
      </Route>
    </Routes>
  );
}
