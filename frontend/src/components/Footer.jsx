
import { Link } from "react-router-dom";
import {
  MapPin,
  Phone,
  Mail,
  ArrowUpRight,
} from "lucide-react";

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">

        <div className="footer-grid">

          {/* Company Information */}
          <div className="footer-brand">
            <h2>
              NIVAASA <span>DREAMS</span>
            </h2>

            <p>
              Building dreams into reality through innovative design,
              quality construction and trusted consultancy services.
            </p>
          </div>

          {/* Quick Links */}
          <div className="footer-column">
            <h3>Quick Links</h3>

            <div className="footer-links">
              <Link to="/">Home</Link>
              <Link to="/about">About Us</Link>
              <Link to="/services">Services</Link>
              <Link to="/projects">Projects</Link>
              <Link to="/contact">Contact</Link>
            </div>
          </div>

          {/* Services */}
          <div className="footer-column">
            <h3>Our Services</h3>

            <div className="footer-links">
              <p>Architectural Design</p>
              <p>Construction Consultancy</p>
              <p>Interior Design</p>
              <p>Project Management</p>
              <p>Structural Planning</p>
            </div>
          </div>

          {/* Contact */}
          <div className="footer-column">
            <h3>Get In Touch</h3>

            <div className="footer-contact">
              <p><MapPin size={18} /> Nepal</p>
              <p><Phone size={18} /> Contact us</p>
              <p><Mail size={18} /> Email us</p>
            </div>

            <div className="footer-socials">
              <a href="#" aria-label="Instagram">Instagram</a>
              <a href="#" aria-label="LinkedIn">LinkedIn</a>
            </div>
          </div>

        </div>

        {/* Bottom Footer */}
        <div className="footer-bottom">

          <p>
            © {new Date().getFullYear()} Nivaasa Dreams Private Limited.
            All rights reserved.
          </p>

          <a href="#top" className="back-top">
            Back to top <ArrowUpRight size={16} />
          </a>

        </div>

      </div>
    </footer>
  );
};

export default Footer;