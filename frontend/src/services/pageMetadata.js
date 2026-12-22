const brand = 'Nivaasa Dreams';
const defaults = {
  title: `${brand} | Architecture, Engineering & Construction Consultancy`,
  description: 'Nivaasa Dreams Private Limited — architectural design, engineering and construction consultancy in Nepal.',
  indexable: true,
};
const publicPages = new Map([
  ['/', defaults],
  ['/about', { title: 'About Us', description: 'Learn about the design approach and engineering consultancy services of Nivaasa Dreams Private Limited.' }],
  ['/services', { title: 'Engineering & Design Services', description: 'Explore architectural design, structural engineering and construction consultancy services.' }],
  ['/projects', { title: 'Project Portfolio', description: 'Explore the published project portfolio of Nivaasa Dreams.' }],
  ['/consultation', { title: 'Request a Consultation', description: 'Discuss your project requirements and request a consultation with Nivaasa Dreams.' }],
  ['/contact', { title: 'Contact Us', description: 'Contact the Nivaasa Dreams team for architecture, engineering and construction enquiries.' }],
]);
const privatePages = new Map([
  ['/login', 'Sign In'], ['/change-password', 'Change Password'], ['/register', 'Create an Account'], ['/profile', 'Client Workspace'], ['/engineer/dashboard', 'Engineering Workspace'],
]);
export function pageMetadata(pathname) {
  const path = String(pathname).toLowerCase().replace(/\/+$/, '') || '/';
  if (path === '/') return { ...defaults };
  const publicPage = publicPages.get(path) || (/^\/projects\/[1-9]\d{0,9}$/.test(path) && Number(path.split('/').pop()) <= 2147483647 ? { title: 'Project Details', description: 'View published project details and images from Nivaasa Dreams.' } : null);
  if (publicPage) return { ...publicPage, title: `${publicPage.title} | ${brand}`, indexable: true };
  const title = privatePages.get(path) || (/^\/admin(?:\/|$)/.test(path) ? 'Administrator Workspace' : 'Page Not Found');
  return { title: `${title} | ${brand}`, description: 'Nivaasa Dreams website and account portal.', indexable: false };
}

export function projectPageMetadata(project, errorStatus) {
  const fallback = pageMetadata('/projects/1');
  if (errorStatus === 404 || errorStatus === 400) return { ...fallback, title: `Project Unavailable | ${brand}`, indexable: false };
  if (!project?.title) return fallback;
  return { ...fallback, title: `${project.title} | ${brand}` };
}

// Client-side metadata supplements the public HTML shell; it is not an SSR solution.
export function applyPageMetadata(document, meta) {
  document.title = meta.title;
  function setMeta(attribute, name, content) {
    let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
    if (!element) {
      element = document.createElement('meta');
      element.setAttribute(attribute, name);
      document.head.appendChild(element);
    }
    element.setAttribute('content', content);
  }
  setMeta('name', 'description', meta.description);
  setMeta('name', 'robots', meta.indexable ? 'index, follow' : 'noindex, nofollow');
  setMeta('property', 'og:title', meta.title);
  setMeta('property', 'og:description', meta.description);
}
