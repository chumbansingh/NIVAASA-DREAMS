import { motion } from "framer-motion";
import { ArrowUpRight, Building2 } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/Projects.css";

const projects = [
  {
    id: 1,
    name: "Modern Residential House",
    category: "Residential",
    location: "Nepal",
    image: "/brand/design-study.webp",
    description: "A thoughtfully designed contemporary residential space.",
  },
  {
    id: 2,
    name: "Contemporary Family Residence",
    category: "Residential",
    location: "Nepal",
    image: "/brand/architecture.webp",
    description: "A modern home combining comfort and functionality.",
  },
  {
    id: 3,
    name: "Commercial Building",
    category: "Commercial",
    location: "Nepal",
    image: "/brand/architecture.webp",
    description: "A practical and modern commercial development.",
  },
  {
    id: 4,
    name: "Interior Design Project",
    category: "Interior",
    location: "Nepal",
    image: "/brand/site-engineering.webp",
    description: "An elegant interior with thoughtful detailing.",
  },
];

const Projects = () => {
  return (
    <main className="projects-page">
      <section className="projects-hero">
        <div>
          <span>OUR PORTFOLIO</span>
          <h1>Spaces That Tell <strong>Stories.</strong></h1>
          <p>Explore our construction, design and development portfolio.</p>
        </div>
      </section>

      <section className="projects-content">
        <div className="projects-heading">
          <span>OUR WORK</span>
          <h2>Selected <strong>Projects</strong></h2>
          <p>Every project represents an idea brought closer to reality.</p>
        </div>

        <div className="projects-grid">
          {projects.map((project, index) => (
            <motion.article
              className="portfolio-card"
              key={project.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <Link to={`/projects/${project.id}`}>
                <div className="portfolio-image">
                  <img src={project.image} alt={project.name} />
                  <span><ArrowUpRight /></span>
                </div>
                <div className="portfolio-info">
                  <small>{project.category} · {project.location}</small>
                  <h3>{project.name}</h3>
                  <p>{project.description}</p>
                  <span className="portfolio-link">
                    View Project <ArrowUpRight size={16} />
                  </span>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="projects-cta">
        <Building2 size={35} />
        <h2>Have a project in mind?</h2>
        <p>Let's discuss how we can bring your vision to life.</p>
        <Link to="/consultation">Discuss Your Project <ArrowUpRight size={17} /></Link>
      </section>
    </main>
  );
};

export default Projects;