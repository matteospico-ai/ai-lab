// Motore delle animazioni dei siti d'esempio di AI Lab.
// Caricamento col contatore, lettere che entrano una a una, maschere sulle foto,
// scene bloccate allo scorrimento (window.SCENE), scritte che scorrono, cursore, modalità ?demo.
(() => {
  const H = document.documentElement;
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const demo = /[?&]demo\b/.test(location.search);
  const tocco = matchMedia('(hover: none)').matches;
  if (demo) H.classList.add('demo');
  const M = window.M = {
    clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    tratto: (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))),
    morbido: t => 1 - Math.pow(1 - t, 3),
    dentro: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    mix: (a, b, t) => a + (b - a) * t,
  };

  // 1. lettere una a una
  const dividi = (el) => {
    let i = 0;
    const giro = (nodo) => {
      [...nodo.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(parola => {
            if (!parola) return;
            if (/^\s+$/.test(parola)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'pw';
            [...parola].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.style.setProperty('--i', i++); w.appendChild(s); });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') giro(n);
      });
    };
    giro(el);
  };
  document.querySelectorAll('[data-chars]').forEach(dividi);

  // 2. caricamento
  const carica = document.querySelector('.carica');
  const parti = () => { H.classList.add('pronto'); };
  if (carica && !ridotto) {
    const num = carica.querySelector('.num');
    const durata = demo ? 700 : 1500; const t0 = performance.now();
    const conta = (t) => {
      const p = M.clamp((t - t0) / durata); const v = Math.round(M.dentro(p) * 100);
      if (num) num.textContent = String(v).padStart(3, '0');
      carica.style.setProperty('--p', p);
      if (p < 1) requestAnimationFrame(conta);
      else { carica.classList.add('via'); setTimeout(parti, 250); setTimeout(() => carica.remove(), 1400); }
    };
    requestAnimationFrame(conta);
  } else { if (carica) carica.remove(); requestAnimationFrame(() => requestAnimationFrame(parti)); }

  // 3. comparse e maschere
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-rise], [data-mask], [data-chars-in]').forEach(el => io.observe(el));
  document.querySelectorAll('[data-chars-in]').forEach(dividi);

  // 4. scorrimento: scene bloccate, scritte che scorrono, parallasse
  const scene = [...document.querySelectorAll('[data-scena]')];
  const scorri = [...document.querySelectorAll('[data-x]')];
  const par = [...document.querySelectorAll('[data-par]')];
  const giro = () => {
    const h = innerHeight;
    scene.forEach(s => {
      const r = s.getBoundingClientRect();
      const p = M.clamp(-r.top / Math.max(1, r.height - h));
      s.style.setProperty('--p', p.toFixed(4));
      const f = window.SCENE && window.SCENE[s.dataset.scena]; if (f) f(p, s);
    });
    scorri.forEach(el => { const r = el.getBoundingClientRect(); const p = (h - r.top) / (h + r.height); el.style.transform = `translate3d(${(p - .5) * parseFloat(el.dataset.x) * 100}%,0,0)`; });
    par.forEach(el => { const r = el.parentElement.getBoundingClientRect(); el.style.transform = `translate3d(0,${((r.top + r.height / 2) - h / 2) * -parseFloat(el.dataset.par)}px,0)`; });
  };
  if (!ridotto) { addEventListener('scroll', () => requestAnimationFrame(giro), { passive: true }); addEventListener('resize', giro); }
  addEventListener('load', giro); giro();

  // 5. cursore che segue
  if (!tocco && !demo && !ridotto) {
    const c = document.createElement('div'); c.className = 'cursore'; document.body.appendChild(c); H.classList.add('senza-cursore');
    document.addEventListener('mouseleave', () => c.style.opacity = 0); document.addEventListener('mouseenter', () => c.style.opacity = 1);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; });
    document.addEventListener('mouseover', e => c.classList.toggle('su', !!e.target.closest('a, button, [data-hover]')));
    const segui = () => { cx += (x - cx) * .18; cy += (y - cy) * .18; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(segui); };
    segui();
  }

  // 6. pulsanti calamita
  if (!tocco && !ridotto) document.querySelectorAll('[data-calamita]').forEach(b => {
    b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    b.addEventListener('mouseleave', () => b.style.transform = '');
  });

  // 7. modalità demo: scorre da sola e ricomincia
  if (demo && !ridotto) {
    const VEL = 260; let fermo = 1800, t0 = performance.now(), y = 0;
    const passo = t => {
      const dt = Math.min(64, t - t0); t0 = t;
      const max = H.scrollHeight - innerHeight;
      if (fermo > 0) fermo -= dt;
      else { y += VEL * dt / 1000; if (y >= max) { y = max; fermo = 99999; setTimeout(() => { y = 0; scrollTo(0, 0); fermo = 2400; }, 2200); } else scrollTo(0, y); }
      requestAnimationFrame(passo);
    };
    addEventListener('load', () => requestAnimationFrame(passo));
  }
})();
