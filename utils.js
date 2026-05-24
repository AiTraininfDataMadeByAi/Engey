/* ===== FORGE ENGINE — Utilities ===== */
window.FORGE = window.FORGE || {};

FORGE.Utils = {
  uid: () => Math.random().toString(36).substr(2, 9),
  
  clamp: (v, min, max) => Math.max(min, Math.min(max, v)),
  
  lerp: (a, b, t) => a + (b - a) * t,
  
  degToRad: (d) => d * Math.PI / 180,
  
  radToDeg: (r) => r * 180 / Math.PI,
  
  deepClone: (obj) => JSON.parse(JSON.stringify(obj)),
  
  throttle: (fn, ms) => {
    let last = 0;
    return (...args) => {
      const now = Date.now();
      if (now - last >= ms) { last = now; fn(...args); }
    };
  },
  
  debounce: (fn, ms) => {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  },
  
  el: (tag, attrs = {}, children = []) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else e.setAttribute(k, v);
    }
    children.forEach(c => {
      if (typeof c === 'string') e.appendChild(document.createTextNode(c));
      else if (c) e.appendChild(c);
    });
    return e;
  },
  
  $(sel) { return document.querySelector(sel); },
  $$(sel) { return document.querySelectorAll(sel); },
};
