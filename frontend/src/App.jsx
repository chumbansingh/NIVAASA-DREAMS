import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import RouteErrorBoundary from './components/RouteErrorBoundary.jsx';
import { ActionLink, PageState } from './components/UI.jsx';
import { applyPageMetadata, pageMetadata } from './services/pageMetadata.js';
import Home from './pages/Home.jsx';

// Keep the landing page eager; defer public subpages and private workspaces.
const About = lazy(() => import('./pages/About.jsx'));
const Services = lazy(() => import('./pages/Services.jsx'));
const Projects = lazy(() => import('./pages/Projects.jsx'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Consultation = lazy(() => import('./pages/Consultation.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const ChangePassword = lazy(() => import('./pages/ChangePassword.jsx'));
const PersonalProfilePage = lazy(() => import('./pages/PersonalProfilePage.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const EngineerDashboard = lazy(() => import('./pages/EngineerDashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));

function Layout() {
  const { pathname } = useLocation();
  const content = useRef(null);
  const previousPath = useRef(pathname);
  useEffect(() => {
    applyPageMetadata(document, pageMetadata(pathname));
    if (previousPath.current !== pathname) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      content.current?.focus({ preventScroll: true });
      previousPath.current = pathname;
    }
  }, [pathname]);
  function skip(event) {
    event.preventDefault();
    content.current?.focus();
  }
  return <><a className="nd-skip" href="#main-content" onClick={skip}>Skip to content</a><Navbar /><div ref={content} className="nd-page-body" id="main-content" tabIndex={-1}>
    <RouteErrorBoundary key={pathname}><Suspense fallback={<PageState title="Loading page" loading />}><Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/services" element={<Services />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/projects/:id" element={<ProjectDetails />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/consultation" element={<ProtectedRoute roles={['client', 'admin']}><Consultation /></ProtectedRoute>} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/change-password" element={<ProtectedRoute allowPasswordChange><ChangePassword /></ProtectedRoute>} />
      <Route path="/account/profile" element={<ProtectedRoute><PersonalProfilePage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute roles={['client']}><Profile /></ProtectedRoute>} />
      <Route path="/engineer/dashboard" element={<ProtectedRoute roles={['engineer']}><EngineerDashboard /></ProtectedRoute>} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/*" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="*" element={<PageState title="Page not found" description="The requested page does not exist." action={<ActionLink to="/">Back to home</ActionLink>} />} />
    </Routes></Suspense></RouteErrorBoundary>
  </div><Footer /></>;
}
export default function App() { return <AuthProvider><BrowserRouter><Layout /></BrowserRouter></AuthProvider>; }
