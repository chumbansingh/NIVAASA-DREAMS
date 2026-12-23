// Enhance only elements below the viewport; visible content never jumps backwards.
export function observeHomeMotion(root, browser = window) {
  if (!root || !browser.IntersectionObserver || browser.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};
  const pending = new Set();
  const observer = new browser.IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('nd-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -3% 0px' });
  root.querySelectorAll('[data-nd-reveal]').forEach(element => {
    const rect = element.getBoundingClientRect?.();
    if (rect && Number.isFinite(browser.innerHeight)) {
      // On restoration or direct anchor navigation, never dim visible/previously passed content.
      if (rect.top < browser.innerHeight || element.classList.contains('nd-revealed')) return;
      element.classList.add('nd-reveal-ready');
      pending.add(element);
    }
    observer.observe(element);
  });
  return () => {
    observer.disconnect();
    for (const element of pending) element.classList.remove('nd-reveal-ready');
  };
}
