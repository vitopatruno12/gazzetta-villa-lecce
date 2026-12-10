// Fallback automatico per browser con un vecchio index.html in cache
(async () => {
  if (window.__villaStaleBooted) return;
  window.__villaStaleBooted = true;
  try {
    fetch(window.location.href, { cache: 'reload' }).catch(() => {});
    const res = await fetch(`/index.html?_v=${Date.now()}`, { cache: 'no-store' });
    const html = await res.text();
    const cssMatch = html.match(/href="(\/assets\/index-[^"]+\.css)"/);
    if (cssMatch && !document.querySelector(`link[href="${cssMatch[1]}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = cssMatch[1];
      document.head.appendChild(link);
    }
    const jsMatch = html.match(/src="(\/assets\/index-[^"]+\.js)"/);
    if (jsMatch) {
      await import(/* @vite-ignore */ `${jsMatch[1]}?_v=${Date.now()}`);
      return;
    }
  } catch {
    // fallback reload
  }
  if (!sessionStorage.getItem('villa_force_reload_once')) {
    sessionStorage.setItem('villa_force_reload_once', '1');
    window.location.reload();
  }
})();
