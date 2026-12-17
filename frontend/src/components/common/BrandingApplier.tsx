import { useEffect } from 'react';
import { useSiteSettings } from '../../hooks/useSiteSettings';

/**
 * Applies the site's branding (browser tab title + favicon) to the live
 * document at runtime, based on the values saved in Admin → Site Settings.
 *
 * This is required because the app is a single-page app: the static
 * index.html title/favicon are baked in at build time, so any admin change
 * must be reflected in the DOM at runtime instead.
 *
 * Renders nothing — it's a side-effect-only component mounted at the app root.
 */
const BrandingApplier = () => {
  const { data } = useSiteSettings();

  // ── Browser tab title ──
  useEffect(() => {
    if (!data) return;
    const title = data.page_title || data.app_name;
    if (title && document.title !== title) {
      document.title = title;
    }
  }, [data?.page_title, data?.app_name]);

  // ── Favicon ──
  useEffect(() => {
    if (!data) return;

    // Prefer the dedicated favicon; fall back to the logo; then the built-in ico.
    const faviconFile = data.favicon || data.logo;
    const href = faviconFile
      ? `/media/${faviconFile}?v=${encodeURIComponent(faviconFile)}`
      : '/favicon.ico';

    // Remove any existing icon links to avoid the browser keeping a stale one.
    const existing = document.querySelectorAll<HTMLLinkElement>(
      "link[rel~='icon'], link[rel='shortcut icon']"
    );
    existing.forEach((el) => el.parentNode?.removeChild(el));

    const link = document.createElement('link');
    link.rel = 'icon';
    link.href = href;
    document.head.appendChild(link);

    // Apple touch icon (home-screen bookmark)
    if (faviconFile) {
      const apple = document.createElement('link');
      apple.rel = 'apple-touch-icon';
      apple.href = `/media/${faviconFile}`;
      document.head.appendChild(apple);
    }
  }, [data?.favicon, data?.logo]);

  return null;
};

export default BrandingApplier;
