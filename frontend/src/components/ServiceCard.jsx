
import { ArrowUpRight } from "lucide-react";

function ServiceCard({ service }) {
  const Icon = service.icon;

  return (
    <article className="service-card">
      <div className="service-card-top">
        <Icon size={30} strokeWidth={1.4} />
        <span>{service.number}</span>
      </div>

      <h3>{service.title}</h3>
      <p>{service.description}</p>

      <a href="/services" aria-label={`Explore ${service.title}`}>
        <ArrowUpRight size={20} />
      </a>
    </article>
  );
}

export default ServiceCard;
