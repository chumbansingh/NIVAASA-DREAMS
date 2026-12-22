import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, MapPin } from "lucide-react";
import { motion } from "framer-motion";

const projects = [
  {
    id: "1",
    name: "Modern Residential House",
    category: "Residential",
    location: "Nepal",
    image: "/brand/design-study.webp",
    description: "A thoughtfully designed contemporary residential space.",
    details: "This residential concept focuses on functional planning, comfortable spaces and a modern architectural appearance.",
  },
  {
    id: "2",
    name: "Contemporary Family Residence",
    category: "Residential",
    location: "Nepal",
    image: "/brand/architecture.webp",
    description: "A modern home combining comfort and functionality.",
    details: "A family-oriented design concept with attention to space, natural light and everyday comfort.",
  },
  {
    id: "3",
    name: "Commercial Building",
    category: "Commercial",
    location: "Nepal",
    image: "/brand/architecture.webp",
    description: "A practical and modern commercial development.",
    details: "A commercial development concept designed around functionality and efficient space utilization.",
  },
  {
    id: "4",
    name: "Interior Design Project",
    category: "Interior",
    location: "Nepal",
    image: "/brand/site-engineering.webp",
    description: "An elegant interior with thoughtful detailing.",
    details: "An interior concept combining visual appeal, practical layouts and carefully selected finishes.",
  },
];

const ProjectDetails = () => {
  const { id } = useParams();
  const project = projects.find((item) => item.id === id);

  if (!project) {
    return (
      <main style={{ padding: "120px 8%", textAlign: "center" }}>
        <h2>Project Not Found</h2>
        <Link to="/projects">Return to Projects</Link>
      </main>
    );
  }

  return (
    <main style={{ background: "#faf9f6", color: "#252820" }}>
      <section style={{ padding: "70px 8% 35px" }}>
        <Link to="/projects" style={{ color: "#a47d40" }}>
          <ArrowLeft size={17} /> Back to Projects
        </Link>
        <motion.h1
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ fontFamily: "Georgia, serif", fontSize: "clamp(36px, 5vw, 60px)", marginTop: 35 }}
        >
          {project.name}
        </motion.h1>
        <p>{project.category} · <MapPin size={15} /> {project.location}</p>
      </section>

      <div style={{ padding: "0 8%" }}>
        <img
          src={project.image}
          alt={project.name}
          style={{ width: "100%", height: "min(600px, 65vw)", minHeight: 280, objectFit: "cover" }}
        />
      </div>

      <section style={{ padding: "75px 8%", maxWidth: 950 }}>
        <span style={{ color: "#b18a4b", letterSpacing: 3 }}>PROJECT OVERVIEW</span>
        <h2 style={{ fontFamily: "Georgia, serif", fontSize: 38 }}>{project.description}</h2>
        <p style={{ lineHeight: 2, color: "#73766e" }}>{project.details}</p>
        <Link to="/consultation" style={{ display: "inline-flex", gap: 10, marginTop: 25, color: "#a47d40" }}>
          Discuss a Similar Project <ArrowUpRight size={18} />
        </Link>
      </section>
    </main>
  );
};

export default ProjectDetails;