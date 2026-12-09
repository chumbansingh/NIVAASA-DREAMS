
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  House,
  Building2,
  DraftingCompass,
  Paintbrush,
  HardHat,
  Ruler,
  ShieldCheck,
  Lightbulb,
  Award,
  Clock,
  CheckCircle2,
  MoveUpRight
} from "lucide-react";

import AnimatedSection from "../components/AnimatedSection";
import Counter from "../components/Counter";
import ServiceCard from "../components/ServiceCard";
import ProjectCard from "../components/ProjectCard";

import "../styles/Home.css";

const services = [
  {
    number: "01",
    title: "Residential Construction",
    description:
      "Building beautiful, comfortable and durable homes designed around your lifestyle.",
    icon: House
  },
  {
    number: "02",
    title: "Commercial Construction",
    description:
      "Creating modern commercial spaces that combine functionality and professional design.",
    icon: Building2
  },
  {
    number: "03",
    title: "Architectural Design",
    description:
      "Thoughtful architectural planning that balances creativity, aesthetics and practicality.",
    icon: DraftingCompass
  },
  {
    number: "04",
    title: "Interior Design",
    description:
      "Transforming interiors into elegant, comfortable and inspiring environments.",
    icon: Paintbrush
  },
  {
    number: "05",
    title: "Renovation",
    description:
      "Giving existing spaces a fresh identity through quality renovation and improvement.",
    icon: HardHat
  },
  {
    number: "06",
    title: "Project Planning",
    description:
      "Careful planning and coordination to ensure smooth project execution.",
    icon: Ruler
  }
];

const projects = [
  {
    id: 1,
    title: "Modern Family Residence",
    category: "Residential Architecture",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85"
  },
  {
    id: 2,
    title: "Contemporary Living",
    category: "Luxury Residential",
    image:
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85"
  },
  {
    id: 3,
    title: "Elegant Architecture",
    category: "Modern Architecture",
    image:
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85"
  },
  {
    id: 4,
    title: "Minimalist Interior",
    category: "Interior Design",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85"
  }
];

const advantages = [
  {
    icon: ShieldCheck,
    title: "Quality Assurance",
    description:
      "We prioritize quality materials, careful workmanship and lasting results."
  },
  {
    icon: Lightbulb,
    title: "Innovative Ideas",
    description:
      "We combine creativity and modern solutions to bring every vision to life."
  },
  {
    icon: Award,
    title: "Professional Service",
    description:
      "We value transparency, responsibility and professional standards."
  },
  {
    icon: Clock,
    title: "Timely Delivery",
    description:
      "We believe in organized planning and efficient project management."
  }
];

const process = [
  {
    number: "01",
    title: "Consultation",
    description: "We understand your requirements, ideas and expectations."
  },
  {
    number: "02",
    title: "Planning & Design",
    description: "We develop creative concepts and practical project plans."
  },
  {
    number: "03",
    title: "Construction",
    description: "We turn the approved design into reality with care."
  },
  {
    number: "04",
    title: "Final Delivery",
    description: "We focus on quality checks and the finishing details."
  }
];

const fadeUp = {
  hidden: { opacity: 0, y: 35 },
  visible: { opacity: 1, y: 0 }
};

function Home() {
  return (
    <main className="home-page">

      {/* ================= HERO SECTION ================= */}

      <section className="hero-section" id="home">

        <div className="hero-background"></div>
        <div className="hero-shade"></div>

        <div className="hero-container">

          <motion.div
            className="hero-content"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: 0.2 }
              }
            }}
          >
            <motion.span
              className="hero-label"
              variants={fadeUp}
              transition={{ duration: 0.8 }}
            >
              NIWASA DREAMS PRIVATE LIMITED
            </motion.span>

            <motion.h1
              variants={fadeUp}
              transition={{ duration: 0.9 }}
            >
              Building Spaces.
              <br />
              <span>Creating Dreams.</span>
            </motion.h1>

            <motion.p
              className="hero-description"
              variants={fadeUp}
              transition={{ duration: 0.9 }}
            >
              We transform ideas into inspiring spaces through
              thoughtful design, quality construction and a
              commitment to excellence.
            </motion.p>

            <motion.div
              className="hero-actions"
              variants={fadeUp}
              transition={{ duration: 0.9 }}
            >
              <a href="/projects" className="btn-gold">
                Explore Our Projects
                <ArrowUpRight size={18} />
              </a>

              <a href="/about" className="btn-hero-outline">
                Discover Our Story
              </a>
            </motion.div>
          </motion.div>

        </div>

        <div className="hero-bottom">
          <span>DESIGN. BUILD. INSPIRE.</span>

          <a href="#introduction">
            SCROLL TO EXPLORE
            <ArrowDown size={15} />
          </a>

          <span>01 / 06</span>
        </div>

      </section>

      {/* ================= INTRODUCTION ================= */}

      <AnimatedSection className="introduction-section" id="introduction">

        <div className="intro-heading">
          <span className="section-eyebrow">WELCOME TO NIWASA DREAMS</span>

          <h2>
            More Than Structures.
            <br />
            <span>We Build Possibilities.</span>
          </h2>
        </div>

        <div className="intro-description">
          <p>
            At Niwasa Dreams Private Limited, we believe that every
            structure begins with a dream. We are dedicated to
            transforming ideas into meaningful spaces through
            thoughtful planning, modern design and dependable
            construction practices.
          </p>

          <a href="/about" className="text-link">
            Discover Our Story
            <ArrowUpRight size={17} />
          </a>
        </div>

      </AnimatedSection>

      {/* ================= ABOUT SECTION ================= */}

      <section className="about-home-section" id="about">

        <AnimatedSection className="about-home-image">

          <motion.img
            src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85"
            alt="Modern architectural residence"
            whileHover={{ scale: 1.04 }}
            transition={{ duration: 0.7 }}
          />

          <div className="image-caption">
            <span>OUR PHILOSOPHY</span>
            <h3>Design With Purpose.</h3>
          </div>

        </AnimatedSection>

        <AnimatedSection className="about-home-content">

          <span className="section-eyebrow">ABOUT OUR COMPANY</span>

          <h2 className="home-heading">
            Turning Visions Into
            <span> Lasting Reality.</span>
          </h2>

          <p>
            Niwasa Dreams Private Limited is built around a simple
            belief: every space should reflect the dreams and
            aspirations of the people who experience it.
          </p>

          <p>
            Our approach brings together creative thinking,
            modern architectural concepts and quality-focused
            construction practices. From residential spaces to
            commercial developments, we aim to create environments
            that are beautiful, practical and lasting.
          </p>

          <div className="about-checks">
            <div>
              <CheckCircle2 />
              Quality-focused approach
            </div>

            <div>
              <CheckCircle2 />
              Client-centered planning
            </div>

            <div>
              <CheckCircle2 />
              Modern design solutions
            </div>

            <div>
              <CheckCircle2 />
              Professional execution
            </div>
          </div>

          <a href="/about" className="btn-dark">
            More About Us
            <ArrowRight size={17} />
          </a>

        </AnimatedSection>

      </section>

      {/* ================= SERVICES SECTION ================= */}

      <section className="home-services-section" id="services">

        <AnimatedSection className="section-header">

          <div>
            <span className="section-eyebrow">WHAT WE DO</span>

            <h2 className="home-heading">
              Our Expertise.
              <br />
              <span>Our Commitment.</span>
            </h2>
          </div>

          <p>
            Comprehensive construction and design solutions
            to bring your vision to life.
          </p>

        </AnimatedSection>

        <div className="home-services-grid">

          {services.map((service, index) => (
            <motion.div
              key={service.number}
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
            >
              <ServiceCard service={service} />
            </motion.div>
          ))}

        </div>

        <div className="section-footer-link">
          <a href="/services" className="text-link">
            Explore All Services
            <ArrowUpRight size={18} />
          </a>
        </div>

      </section>

      {/* ================= PROJECTS SECTION ================= */}

      <section className="home-projects-section" id="projects">

        <AnimatedSection className="section-header">

          <div>
            <span className="section-eyebrow">OUR PORTFOLIO</span>

            <h2 className="home-heading">
              Spaces That
              <span> Inspire.</span>
            </h2>
          </div>

          <p>
            Discover architectural inspiration and the
            possibilities of thoughtfully designed spaces.
          </p>

        </AnimatedSection>

        <div className="home-projects-grid">

          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: index * 0.12 }}
            >
              <ProjectCard project={project} />
            </motion.div>
          ))}

        </div>

        <div className="section-footer-link">
          <a href="/projects" className="text-link">
            View All Projects
            <ArrowUpRight size={18} />
          </a>
        </div>

      </section>

      {/* ================= STATISTICS SECTION ================= */}

      <section className="home-stats-section">

        <AnimatedSection className="stats-intro">

          <span className="section-eyebrow">OUR VISION</span>

          <h2>
            Building Today.
            <br />
            Inspiring Tomorrow.
          </h2>

        </AnimatedSection>

        <div className="home-stats-grid">

          <div className="home-stat">
            <h3>
              <Counter target={100} suffix="%" />
            </h3>
            <p>Commitment to Quality</p>
          </div>

          <div className="home-stat">
            <h3>
              <Counter target={24} suffix="/7" />
            </h3>
            <p>Ideas and Possibilities</p>
          </div>

          <div className="home-stat">
            <h3>
              <Counter target={4} suffix="+" />
            </h3>
            <p>Core Areas of Expertise</p>
          </div>

          <div className="home-stat">
            <h3>
              <Counter target={1} />
            </h3>
            <p>Vision. Endless Possibilities.</p>
          </div>

        </div>

        <p className="stats-disclaimer">
          Illustrative brand statistics, not verified company performance figures.
        </p>

      </section>

      {/* ================= WHY CHOOSE US ================= */}

      <section className="why-home-section" id="why-us">

        <AnimatedSection className="why-home-intro">

          <span className="section-eyebrow">WHY NIWASA DREAMS</span>

          <h2 className="home-heading">
            Built On Trust.
            <br />
            <span>Driven By Vision.</span>
          </h2>

          <p>
            We believe successful construction is about more
            than buildings. It is about trust, understanding
            and attention to every detail.
          </p>

          <a href="/about" className="text-link">
            Learn About Our Values
            <ArrowUpRight size={17} />
          </a>

        </AnimatedSection>

        <div className="why-home-grid">

          {advantages.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                className="why-home-card"
                key={item.title}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.12 }}
                whileHover={{ y: -7 }}
              >
                <Icon size={32} strokeWidth={1.4} />

                <h3>{item.title}</h3>

                <p>{item.description}</p>
              </motion.div>
            );
          })}

        </div>

      </section>

      {/* ================= PROCESS SECTION ================= */}

      <section className="home-process-section">

        <AnimatedSection className="process-header">

          <span className="section-eyebrow">HOW WE WORK</span>

          <h2 className="home-heading">
            From First Idea
            <span> To Final Detail.</span>
          </h2>

          <p>
            A thoughtful process makes every project more meaningful.
          </p>

        </AnimatedSection>

        <div className="home-process-grid">

          {process.map((step, index) => (
            <motion.div
              className="home-process-card"
              key={step.number}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.15 }}
            >
              <span>{step.number}</span>

              <h3>{step.title}</h3>

              <p>{step.description}</p>
            </motion.div>
          ))}

        </div>

      </section>

      {/* ================= CONTACT CTA ================= */}

      <section className="home-contact-section" id="contact">

        <div className="contact-background"></div>

        <div className="contact-shade"></div>

        <AnimatedSection className="home-contact-content">

          <span className="section-eyebrow">
            LET'S BUILD SOMETHING MEANINGFUL
          </span>

          <h2>
            Have A Vision?
            <br />
            <span>Let's Build It Together.</span>
          </h2>

          <p>
            Have a construction project in mind? Let us help
            you turn your ideas into reality. Get in touch
            with our team and take the first step.
          </p>

          <div className="contact-buttons">

            <a href="/consultation" className="btn-gold">
              Book A Consultation
              <ArrowUpRight size={18} />
            </a>

            <a href="/contact" className="btn-hero-outline">
              Contact Us
            </a>

          </div>

        </AnimatedSection>

      </section>

    </main>
  );
}

export default Home;
