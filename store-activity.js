(() => {
  const panel = document.querySelector('.store-activity');
  if (!panel) return;
  let visitorId;
  try {
    visitorId = localStorage.getItem('tech_store_vid');
    if (!visitorId) {
      visitorId = 'vid_' + (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now());
      localStorage.setItem('tech_store_vid', visitorId);
    }
  } catch { return; }
  const total = panel.querySelector('[data-total]');
  const live = panel.querySelector('[data-online]');
  const format = new Intl.NumberFormat('en-US');
  let timer, pending = false, last, frame;
  function render(data) {
    live.textContent = format.format(data.online);
    panel.querySelector('[data-base]').textContent = format.format(data.base);
    panel.style.visibility = 'visible';
    cancelAnimationFrame(frame);
    const start = performance.now();
    const from = last ?? Math.max(data.base, data.total - 100);
    last = data.total;
    function step(t) {
      const progress = Math.min(1, Math.max(0, (t - start) / 780));
      total.textContent = format.format(from + Math.floor((last - from) * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || last <= from)
      total.textContent = format.format(last);
    else step(start);
  }
  async function refresh() {
    clearTimeout(timer);
    if (document.hidden || pending) return;
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch('/api/store-activity', { method: 'POST', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({visitorId}), signal: controller.signal });
      if (!response.ok) throw Error();
      const data = await response.json();
      if (![data.total, data.base, data.online].every(Number.isSafeInteger)) throw Error();
      render(data);
    } catch { panel.style.visibility = 'hidden'; }
    finally {
      clearTimeout(timeout);
      pending = false;
      if (!document.hidden) timer = setTimeout(refresh, 25000);
    }
  }
  document.addEventListener('visibilitychange', refresh);
  refresh();
})();
