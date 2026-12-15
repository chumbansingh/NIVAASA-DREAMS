
import { motion } from "framer-motion";
import {
  Building2,
  Target,
  Eye,
  ShieldCheck,
  Award,
  Users,
  Lightbulb,
  ArrowUpRight,
  CheckCircle2,
  HardHat,
  DraftingCompass,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/About.css";

const About = () => {
  const values = [
    {
      icon: ShieldCheck,
      title: "Quality & Trust",
      description:
        "We believe every successful project begins with trust and ends with exceptional quality.",
    },
    {
      icon: Lightbulb,
      title: "Innovation",
      description:
        "We embrace modern ideas, creative solutions and smart construction practices.",
    },
    {
      icon: Users,
      title: "Client Focus",
      description:
        "Your vision, needs and satisfaction remain at the heart of everything we do.",
    },
    {
      icon: Award,
      title: "Excellence",
      description:
        "We aim for excellence in planning, design, execution and every detail.",
    },
  ];

  const strengths = [
    "Thoughtful planning and design",
    "Quality-focused construction",
    "Professional project management",
    "Transparent communication",
    "Client-centered approach",
    "Attention to every detail",
  ];

  const fadeUp = {
    hidden: { opacity: 0, y: 35 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <main className="about-page">

    

      {/* INTRODUCTION */}
      <section className="about-intro section-padding">
        <motion.div
          className="about-intro-image"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <img
            src="/images/about-construction.jpg"
            alt="Modern architectural construction"
          />
          <div className="about-image-label">
            <Building2 size={28} />
            <div>
              <strong>Building Better</strong>
              <span>One Project at a Time</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="about-intro-content"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <span className="section-tag">WHO WE ARE</span>

          <h2>
            Turning Your Vision Into
            <span> Reality.</span>
          </h2>

          <p>
            Nivaasa Dreams Private Limited is a construction and
            building consultancy company dedicated to transforming
            ideas into thoughtfully designed spaces.
          </p>

          <p>
            We believe that every building represents more than
            concrete and structure. It represents dreams, ambitions
            and the future of the people who use it.
          </p>

          <p>
            Our focus is on quality, thoughtful planning, professional
            execution and building lasting relationships with our clients.
          </p>

          <Link to="/services" className="about-text-link">
            Explore Our Services <ArrowUpRight size={18} />
          </Link>
        </motion.div>
      </section>

      {/* MISSION AND VISION */}
      <section className="about-mission section-padding">
        <div className="about-section-heading">
          <span className="section-tag">OUR PURPOSE</span>
          <h2>What Drives <span>Us</span></h2>
          <p>
            Our purpose guides every decision, every design
            and every project we undertake.
          </p>
        </div>

        <div className="mission-grid">
          <motion.div
            className="mission-card"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <div className="mission-icon">
              <Target size={30} />
            </div>

            <span>01 / OUR MISSION</span>

            <h3>Building With Purpose</h3>

            <p>
              To provide thoughtful construction and consultancy
              solutions that combine quality, functionality and
              innovation while turning our clients' visions into reality.
            </p>
          </motion.div>

          <motion.div
            className="mission-card mission-card-dark"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <div className="mission-icon">
              <Eye size={30} />
            </div>

            <span>02 / OUR VISION</span>

            <h3>Creating A Better Future</h3>

            <p>
              To become a trusted name in the construction and
              consultancy industry through excellence, integrity
              and sustainable building practices.
            </p>
          </motion.div>
        </div>
      </section>

      {/* OUR VALUES */}
      <section className="about-values section-padding">
        <div className="about-section-heading">
          <span className="section-tag">WHAT WE BELIEVE IN</span>
          <h2>Our Core <span>Values</span></h2>
          <p>
            The principles that shape our work and define our identity.
          </p>
        </div>

        <div className="values-grid">
          {values.map((value, index) => {
            const Icon = value.icon;

            return (
              <motion.div
                className="value-card"
                key={value.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                transition={{ delay: index * 0.12 }}
                whileHover={{ y: -8 }}
              >
                <div className="value-icon">
                  <Icon size={28} />
                </div>

                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="about-why section-padding">
        <div className="about-why-image">
          <img
            src="/images/about-team.jpg"
            alt="Construction professionals working together"
          />
        </div>

        <motion.div
          className="about-why-content"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <span className="section-tag">WHY NIVAASA DREAMS</span>

          <h2>
            More Than Construction.
            <span> A Commitment.</span>
          </h2>

          <p>
            Choosing the right construction partner makes
            all the difference. We bring together thoughtful
            planning, professional expertise and a commitment
            to quality.
          </p>

          <div className="strength-list">
            {strengths.map((item) => (
              <div className="strength-item" key={item}>
                <CheckCircle2 size={19} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* FINAL CTA */}
      <section className="about-cta">
        <div className="about-cta-content">
          <span>LET'S BUILD SOMETHING GREAT</span>

          <h2>
            Have A Dream Project
            <br />
            In Mind?
          </h2>

          <p>
            Let's discuss your ideas and take the first step
            towards making them real.
          </p>

          <Link to="/consultation" className="about-cta-button">
            Start Your Project <ArrowUpRight size={19} />
          </Link>
        </div>
      </section>

    </main>
  );
};

export default About;
