import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { ActionLink, PageState } from './components/UI.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Services from './pages/Services.jsx';
import Projects from './pages/Projects.jsx';
import ProjectDetails from './pages/ProjectDetails.jsx';
import Contact from './pages/Contact.jsx';
import Consultation from './pages/Consultation.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import EngineerDashboard from './pages/EngineerDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <><a className="nd-skip" href="#main-content">Skip to content</a><Navbar /><div className="nd-page-body" id="main-content" tabIndex={-1}><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/about" element={<About />} />
    <Route path="/services" element={<Services />} />
    <Route path="/projects" element={<Projects />} />
    <Route path="/projects/:id" element={<ProjectDetails />} />
    <Route path="/contact" element={<Contact />} />
    <Route path="/consultation" element={<Consultation />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/profile" element={<ProtectedRoute roles={['client']}><Profile /></ProtectedRoute>} />
    <Route path="/engineer/dashboard" element={<ProtectedRoute roles={['engineer']}><EngineerDashboard /></ProtectedRoute>} />
    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
    <Route path="/admin/*" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
    <Route path="*" element={<PageState title="Page not found" description="The requested page does not exist." action={<ActionLink to="/">Back to home</ActionLink>} />} />
  </Routes></div><Footer /></>;
}

export default function App() { return <AuthProvider><BrowserRouter><Layout /></BrowserRouter></AuthProvider>; }
