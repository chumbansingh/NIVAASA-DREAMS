
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

function ProjectCard({ project }) {
  return (
    <article className="project-card">
      <Link to={`/projects/${project.id}`} className="project-card-link">

        <div className="project-card-image">
          <img src={project.image} alt={project.title} />

          <div className="project-card-overlay">
            <span>{project.category}</span>
            <h3>{project.title}</h3>
            <ArrowUpRight size={22} />
          </div>
        </div>

      </Link>
    </article>
  );
}

export default ProjectCard;
