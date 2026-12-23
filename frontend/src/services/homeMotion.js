// Progressive enhancement: content is visible even if motion or the observer is unavailable.
export function observeHomeMotion(root, browser = window) {
  if (!root || !browser.IntersectionObserver || browser.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};
  const observer = new browser.IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('nd-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  root.querySelectorAll('[data-nd-reveal]').forEach(element => observer.observe(element));
  return () => observer.disconnect();
}
