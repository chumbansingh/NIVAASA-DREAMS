
import React, { useState } from 'react';
import './App.css';

function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  const services = [
    {
      number: '01',
      title: 'Luv Kush Pratisthan Community Building',
      description: 'Building beautiful, comfortable and durable homes designed around your lifestyle.',
      image: 'c:\Users\ACER\Desktop\xyz\3D ALL IMAGES\LUV KUSH PRATHISTHAN\2122.png'
    },
    {
      number: '02',
      title: 'Commercial Construction',
      description: 'Modern commercial spaces built with quality, precision and professional expertise.',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=900'
    },
    {
      number: '03',
      title: 'Architecture & Design',
      description: 'Creative architectural planning that brings your vision into reality.',
      image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900'
    }
  ];

  const projects = [
    {
      title: 'Modern Family Residence',
      category: 'Residential',
      image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000'
    },
    {
      title: 'Contemporary Living',
      category: 'Luxury Homes',
      image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1000'
    },
    {
      title: 'Modern Architecture',
      category: 'Commercial',
      image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1000'
    }
  ];

  return (
    <div className="website">

      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#home" className="logo">
          <span className="logo-icon">N</span>
          <span>
            <strong>NIWASA DREAMS</strong>
            <small>PRIVATE LIMITED</small>
          </span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          ☰
        </button>

        <div className={`nav-links ${menuOpen ? 'active' : ''}`}>
          {['Home', 'About', 'Services', 'Projects', 'Contact'].map(item => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              onClick={() => setMenuOpen(false)}
            >
              {item}
            </a>
          ))}
          <a href="#contact" className="nav-button" onClick={() => setMenuOpen(false)}>
            Let's Talk <span>↗</span>
          </a>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="hero" id="home">
        <div className="hero-overlay"></div>

        <div className="hero-content">
          <span className="eyebrow">
            BUILDING DREAMS. CREATING LEGACIES.
          </span>

          <h1>
            We Build Spaces.<br />
            <span>You Build Dreams.</span>
          </h1>

          <p>
            From thoughtful design to exceptional construction,
            we transform your vision into spaces that inspire,
            endure and feel like home.
          </p>

          <div className="hero-buttons">
            <a href="#projects" className="primary-button">
              Explore Our Projects ↗
            </a>
            <a href="#about" className="secondary-button">
              Discover Our Story
            </a>
          </div>
        </div>

        <div className="hero-bottom">
          <span>01 — 03</span>
          <span>CRAFTING TOMORROW, TODAY</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section className="about section-padding" id="about">
        <div className="about-image">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000"
            alt="Beautiful modern architecture"
          />
          <div className="image-label">
            <strong>DESIGNED WITH PURPOSE</strong>
            <span>BUILT TO LAST</span>
          </div>
        </div>

        <div className="about-content">
          <span className="section-tag">WHO WE ARE</span>
          <h2>
            Turning Your <span>Vision</span> Into Reality.
          </h2>

          <p>
            Welcome to Niwasa Dreams Private Limited, where
            creativity meets construction. We are committed
            to creating meaningful spaces through thoughtful
            planning, quality workmanship and modern design.
          </p>

          <p>
            We believe every structure tells a story. Our goal
            is to make that story beautiful, functional and
            lasting through dedication and attention to detail.
          </p>

          <a href="#contact" className="text-link">
            Get to Know Us <span>↗</span>
          </a>
        </div>
      </section>

      {/* SERVICES SECTION */}
      <section className="services section-padding" id="services">
        <div className="section-heading">
          <div>
            <span className="section-tag">WHAT WE DO</span>
            <h2>Our Expertise.</h2>
          </div>
          <p>
            Comprehensive construction solutions
            designed to bring your ideas to life.
          </p>
        </div>

        <div className="service-grid">
          {services.map(service => (
            <div className="service-card" key={service.number}>
              <div className="service-image">
                <img src={service.image} alt={service.title} />
                <span className="service-number">{service.number}</span>
              </div>
              <div className="service-info">
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <a href="#contact">Learn More ↗</a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PROJECTS SECTION */}
      <section className="projects section-padding" id="projects">
        <div className="section-heading">
          <div>
            <span className="section-tag">OUR PORTFOLIO</span>
            <h2>Spaces That Inspire.</h2>
          </div>
          <p>
            A glimpse into our vision of modern,
            elegant and purposeful architecture.
          </p>
        </div>

        <div className="project-grid">
          {projects.map((project, index) => (
            <div className="project-card" key={project.title}>
              <img src={project.image} alt={project.title} />
              <div className="project-info">
                <span>0{index + 1} / {project.category}</span>
                <h3>{project.title}</h3>
                <a href="#contact">↗</a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="why-us section-padding">
        <div className="why-content">
          <span className="section-tag">THE NIWASA PROMISE</span>
          <h2>Built on Trust.<br /><span>Driven by Excellence.</span></h2>
          <p>
            We bring together thoughtful design, reliable
            execution and a commitment to quality in every
            project we undertake.
          </p>
        </div>

        <div className="why-grid">
          <div>
            <span>01</span>
            <h3>Quality First</h3>
            <p>We value durable materials and careful workmanship.</p>
          </div>
          <div>
            <span>02</span>
            <h3>Modern Design</h3>
            <p>We create spaces with contemporary style and purpose.</p>
          </div>
          <div>
            <span>03</span>
            <h3>Client Focused</h3>
            <p>Your ideas and expectations guide our approach.</p>
          </div>
          <div>
            <span>04</span>
            <h3>Reliable Service</h3>
            <p>We aim for transparent communication and dependable execution.</p>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section className="contact section-padding" id="contact">
        <span className="section-tag">LET'S BUILD SOMETHING GREAT</span>
        <h2>Your Dream Project<br />Starts <span>Here.</span></h2>
        <p>
          Have an idea in mind? Let's discuss how we can
          turn your vision into something extraordinary.
        </p>
        <a href="mailto:info@niwasadreams.com" className="primary-button">
          Get in Touch ↗
        </a>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-top">
          <a href="#home" className="logo footer-logo">
            <span className="logo-icon">N</span>
            <span>
              <strong>NIWASA DREAMS</strong>
              <small>PRIVATE LIMITED</small>
            </span>
          </a>

          <p>Building spaces. Creating possibilities.</p>

          <a href="#home" className="back-top">BACK TO TOP ↑</a>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Niwasa Dreams Private Limited.</span>
          <span>Designed with purpose. Built with passion.</span>
        </div>
      </footer>

    </div>
  );
}

export default App;
