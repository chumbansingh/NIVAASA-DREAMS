
import { ArrowUpRight } from "lucide-react";

function ServiceCard({ service }) {
  const Icon = service.icon;

  return (
    <article className="service-card">

      <div className="service-image">
        <img
          src={service.image}
          alt={service.title}
        />

        <span className="service-number">
          {service.number}
        </span>
      </div>

      <div className="service-card-content">

        <Icon size={30} strokeWidth={1.4} />

        <h3>{service.title}</h3>

        <p>{service.description}</p>

        <a href="/services" aria-label={`Explore ${service.title}`}>
          <ArrowUpRight size={20} />
        </a>

      </div>
    </article>
  );
}

export default ServiceCard;