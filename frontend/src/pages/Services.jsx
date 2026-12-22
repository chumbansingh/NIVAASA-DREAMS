import { motion } from "framer-motion";
import {
  Building2,
  DraftingCompass,
  Paintbrush,
  HardHat,
  ClipboardCheck,
  Lightbulb,
  CheckCircle2,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/Services.css";

const Services = () => {
  const services = [
    {
      number: "01",
      icon: DraftingCompass,
      title: "Architecture & Planning",
      description:
        "Thoughtful architectural planning and creative design solutions that balance aesthetics, functionality and practicality.",
      image: "/images/service-architecture.jpg.jpg",
    },
    {
      number: "02",
      icon: Building2,
      title: "Building Construction",
      description:
        "Construction solutions focused on quality workmanship, reliable execution and attention to structural details.",
      image: "/images/service-construction.jpg.jpg",
    },
    {
      number: "03",
      icon: Paintbrush,
      title: "Interior Design",
      description:
        "Beautiful and functional interior spaces designed to reflect your personality, lifestyle and vision.",
      image: "/images/service-interior.jpg.jpg",
    },
    {
      number: "04",
      icon: ClipboardCheck,
      title: "Project Management",
      description:
        "Organized project coordination, planning and monitoring to help projects progress efficiently.",
      image: "/images/service-management.jpg.png",
    },

      ];

  const benefits = [
    "Client-focused planning and solutions",
    "Attention to quality and detail",
    "Modern and practical design ideas",
    "Professional project coordination",
    "Clear communication and guidance",
    "Commitment to client satisfaction",
  ];

  const fadeUp = {
    hidden: { opacity: 0, y: 35 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <main className="services-page">

      {/* HERO SECTION */}
      <section className="services-hero">
        <div className="services-hero-overlay"></div>

        <motion.div
          className="services-hero-content"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9 }}
        >
          <span className="services-eyebrow">
            WHAT WE DO
          </span>

          <h1>
            Thoughtful Design.
            <br />
            <span>Exceptional Construction.</span>
          </h1>

          <p>
            From the first idea to the final details,
            we provide construction and consultancy
            solutions designed around your vision.
          </p>

          <Link to="/consultation" className="services-hero-btn">
            Explore Possibilities
            <ArrowUpRight size={18} />
          </Link>
        </motion.div>
      </section>

      {/* INTRODUCTION */}
      <section className="services-intro">
        <motion.div
          className="services-intro-content"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className="services-tag">OUR EXPERTISE</span>

          <h2>
            Comprehensive Solutions
            <span> For Every Space.</span>
          </h2>

          <p>
            Every successful project begins with a clear vision
            and the right expertise. At Nivaasa Dreams Private
            Limited, we focus on providing integrated construction
            and consultancy services.
          </p>

          <p>
            Whether you are planning a new home, developing
            a commercial space or improving an existing property,
            our goal is to help turn your ideas into reality.
          </p>
        </motion.div>

        <motion.div
          className="services-intro-image"
          initial={{ opacity: 0, scale: 0.94 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <img
            src="/images/2122.png"
            alt="Modern building architecture"
          />
        </motion.div>
      </section>

      {/* SERVICES GRID */}
      <section className="services-list-section">
        <div className="services-heading">
          <span className="services-tag">WHAT WE OFFER</span>
          <h2>Our Professional <span>Services</span></h2>
          <p>
            Explore our range of services designed to support
            your construction and development journey.
          </p>
        </div>

        <div className="services-grid">
          {services.map((service, index) => {
            const Icon = service.icon;

            return (
              <motion.article
                className="service-item-card"
                key={service.number}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <div className="service-item-image">
                  <img
                    src={service.image}
                    alt={service.title}
                    loading="lazy"
                  />
                  <span className="service-number">
                    {service.number}
                  </span>
                </div>

                <div className="service-item-content">
                  <div className="service-item-icon">
                    <Icon size={26} />
                  </div>

                  <h3>{service.title}</h3>

                  <p>{service.description}</p>

                  <Link
                    to="/consultation"
                    className="service-learn-more"
                  >
                    Enquire Now <ArrowUpRight size={17} />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="services-why">
        <motion.div
          className="services-why-image"
          initial={{ opacity: 0, x: -35 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <img
            src="/images/11.png"
            alt="Construction planning and teamwork"
          />
        </motion.div>

        <motion.div
          className="services-why-content"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <span className="services-tag">THE NIVAASA DIFFERENCE</span>

          <h2>
            Your Vision Deserves
            <span> The Right Partner.</span>
          </h2>

          <p>
            We believe that a successful project is built
            on more than materials and design. It requires
            planning, communication, responsibility and
            a genuine understanding of client expectations.
          </p>

          <div className="services-benefits">
            {benefits.map((benefit) => (
              <div key={benefit} className="service-benefit">
                <CheckCircle2 size={19} />
                <span>{benefit}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* WORK PROCESS */}
      <section className="services-process">
        <div className="services-heading">
          <span className="services-tag">HOW WE WORK</span>
          <h2>From Vision to <span>Reality</span></h2>
          <p>
            A thoughtful approach to bringing your project to life.
          </p>
        </div>

        <div className="process-grid">
          <div className="process-card">
            <span>01</span>
            <Lightbulb size={30} />
            <h3>Understand</h3>
            <p>
              We understand your requirements, ideas and project goals.
            </p>
          </div>

          <div className="process-card">
            <span>02</span>
            <DraftingCompass size={30} />
            <h3>Plan & Design</h3>
            <p>
              We develop thoughtful plans and design solutions.
            </p>
          </div>

          <div className="process-card">
            <span>03</span>
            <HardHat size={30} />
            <h3>Execute</h3>
            <p>
              We focus on coordination and quality throughout execution.
            </p>
          </div>

          <div className="process-card">
            <span>04</span>
            <ShieldCheck size={30} />
            <h3>Deliver</h3>
            <p>
              We work towards delivering a result that meets your expectations.
            </p>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="services-cta">
        <motion.div
          className="services-cta-content"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span>LET'S BUILD TOGETHER</span>

          <h2>
            Ready To Start
            <br />
            Your Next Project?
          </h2>

          <p>
            Tell us about your ideas. Let's explore how we
            can bring your vision to life.
          </p>

          <Link to="/consultation" className="services-cta-btn">
            Get A Consultation
            <ArrowUpRight size={18} />
          </Link>
        </motion.div>
      </section>

    </main>
  );
};

export default Services;