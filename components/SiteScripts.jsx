'use client';
import { useEffect } from 'react';

// The site's behaviour (scroll, motion, forms, booking) is plain JavaScript in public/site.
// It runs once React has finished taking over the page, in this order. work.js is written by /admin.
const FILES = ["/work.js", "/site/main.js", "/site/hero-phone.js", "/site/menu.js", "/site/book.js", "/site/click.js", "/site/footer.js"];

export default function SiteScripts() {
  useEffect(() => {
    if (window.__siteScripts) return;
    window.__siteScripts = true;
    for (const src of FILES) {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      document.body.appendChild(s);
    }
  }, []);
  return null;
}
