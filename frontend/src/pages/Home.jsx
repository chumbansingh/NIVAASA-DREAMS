import { useEffect, useRef } from 'react';
import { observeHomeMotion } from '../services/homeMotion.js';
import { Link } from 'react-router-dom';
import { ActionLink, Arrow, SectionHeading } from '../components/UI.jsx';

const expertise = [
  ['01', 'Architectural design', 'Spaces shaped around the people who use them, with attention to function, context and character.'],
  ['02', 'Structural engineering', 'Practical structural solutions with safety, durability and constructability at the centre of design.'],
  ['03', 'Construction consultancy', 'Technical guidance, cost planning and coordination from design through implementation.'],
];
const steps = [['01', 'Discover', 'Understand your vision, site and project requirements.'], ['02', 'Design', 'Translate requirements into thoughtful technical solutions.'], ['03', 'Deliver', 'Coordinate the next steps with clarity and care.']];

export default function Home() {
  const home = useRef(null);
  useEffect(() => observeHomeMotion(home.current), []);
  return <main ref={home} className="nd-home">
    <section className="nd-hero">
      <div className="nd-hero-content">
        <div className="nd-hero-inner"><span className="nd-eyebrow nd-eyebrow--light"><span /> NIVAASA DREAMS PRIVATE LIMITED</span>
          <h1 className="nd-hero-title"><span className="nd-hero-line"><span>Building dreams.</span></span>{' '}<span className="nd-hero-line"><em>Engineering</em></span>{' '}<span className="nd-hero-line"><span>excellence.</span></span></h1>
          <p>Architecture, engineering and construction consultancy. A thoughtful approach to creating spaces that work beautifully and last.</p>
          <div className="nd-actions"><ActionLink to="/consultation" variant="white">Start your project</ActionLink><ActionLink to="/projects" variant="outline-light">Explore our work</ActionLink></div>
          <div className="nd-hero-meta"><span>DESIGN</span><i /><span>ENGINEERING</span><i /><span>CONSTRUCTION</span></div>
        </div>
      </div>
      <figure className="nd-hero-image"><img src="/brand/architecture.webp" alt="Architectural rendering of a contemporary multistorey building" srcSet="/brand/architecture-640.webp 640w, /brand/architecture-960.webp 960w, /brand/architecture.webp 1800w" sizes="(max-width: 820px) 100vw, 52vw" fetchPriority="high" width="1800" height="910" /><figcaption><span>ARCHITECTURAL CONCEPT</span><span>DESIGN VISION</span></figcaption></figure>
    </section>
    <div className="nd-intro-strip"><div className="nd-container"><span>DESIGN WITH PURPOSE.</span><span>ENGINEER WITH CARE.</span><span>BUILD WITH CONFIDENCE.</span></div></div>
    <section className="nd-section nd-container">
      <div className="nd-section-top" data-nd-reveal><SectionHeading eyebrow="OUR EXPERTISE" title="From first idea to final detail." description="Integrated technical and design services to help you approach each stage of your project with confidence." /><ActionLink to="/services" variant="outline">Explore services</ActionLink></div>
      <div className="nd-expertise-grid">{expertise.map(([number,title,description]) => <article className="nd-expertise-card" data-nd-reveal key={number}><span className="nd-index">{number} /</span><h3>{title}</h3><p>{description}</p><Link to="/services" className="nd-inline-link" aria-label={`Learn more about ${title.toLowerCase()}`}>Learn more <Arrow diagonal /></Link></article>)}</div>
    </section>
    <section className="nd-section nd-work-section"><div className="nd-container"><div className="nd-section-top" data-nd-reveal><SectionHeading eyebrow="DESIGN & IMPLEMENTATION" title="Vision meets reality." description="Explore design concepts and construction details that illustrate our approach." /><ActionLink to="/projects" variant="outline">Visit portfolio</ActionLink></div>
      <div className="nd-work-grid"><figure data-nd-reveal><img src="/brand/design-study.webp" alt="Exterior architectural design study at sunset" loading="lazy" width="1050" height="549" /><figcaption><span>DESIGN STUDY</span><h3>Considered architecture</h3><p>Form, function and context.</p></figcaption></figure><figure data-nd-reveal><img src="/brand/site-engineering.webp" alt="Workers installing steel reinforcement on a construction site" loading="lazy" width="1050" height="700" /><figcaption><span>SITE ENGINEERING</span><h3>Detail in execution</h3><p>Technical care at every stage.</p></figcaption></figure></div>
    </div></section>
    <section className="nd-section nd-container"><div className="nd-section-top" data-nd-reveal><SectionHeading eyebrow="HOW WE WORK" title="A clear path forward." description="Start with a conversation. Our consultation process is designed to make the next step easier to understand." /></div><div className="nd-process-grid">{steps.map(([number,title,description])=><article key={number} data-nd-reveal><span>{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div></section>
    <section className="nd-cta"><div className="nd-container" data-nd-reveal><div><span className="nd-eyebrow nd-eyebrow--light">LET'S TALK</span><h2>Make the next step<br />your best one.</h2><p>Tell us about your project and discuss it with our team.</p></div><ActionLink to="/consultation" variant="white">Request a consultation</ActionLink></div></section>
  </main>;
}
