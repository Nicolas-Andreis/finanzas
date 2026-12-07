'use strict';
// Utilidades sin estado: formatos de plata y fechas, íconos, colores y tema.

/* ---------- utilidades ---------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtN = (n) => Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// Monto que se escribe en Cargar: "1234" o "1234,5" (hasta 2 decimales).
const amtNum = (a) => Math.round((parseFloat(String(a || '0').replace(',', '.')) || 0) * 100) / 100;
const amtTxt = (a) => { const [e, d] = String(a || '0').split(','); return fmtN(+e || 0) + (d !== undefined ? ',' + d : ''); };
const amtDe = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
// Entiende montos copiados de cualquier lado: "$ 12.345,67", "12345.67", "12,345.67", "700.000".
function parseMonto(t) {
  const s = String(t || '').replace(/[^\d.,]/g, ''); if (!/\d/.test(s)) return null;
  const lp = s.lastIndexOf('.'), lc = s.lastIndexOf(',');
  let dec = -1;
  if (lp >= 0 && lc >= 0) dec = Math.max(lp, lc);
  else { const i = Math.max(lp, lc), ch = s[i], resto = s.length - i - 1; if (i >= 0 && s.split(ch).length === 2 && resto > 0 && resto <= 2) dec = i; }
  const ent = (dec >= 0 ? s.slice(0, dec) : s).replace(/\D/g, ''), d = dec >= 0 ? s.slice(dec + 1).replace(/\D/g, '').slice(0, 2) : '';
  const n = (+ent || 0) + (d ? +('0.' + d) : 0);
  return n > 0 && n < 1e10 ? Math.round(n * 100) / 100 : null;
}
function pegarMontoTxt(t) {
  const F = S.f.cargar, n = parseMonto(t); if (!F) return;
  if (!n) { toast('No encontré un monto en lo que copiaste'); return; }
  F.amt = amtDe(n); renderLayer(); toast('Pegado: $ ' + amtTxt(F.amt));
}
// Plata: "$ 12.345" y, si tiene centavos, "$ 12.345,50" (así las sumas cierran justo).
const fmt = (n) => { const a = Math.round(Math.abs(n) * 100), c = a % 100; return (n < 0 && a ? '− ' : '') + '$ ' + fmtN(Math.floor(a / 100)) + (c ? ',' + pad(c) : ''); };
const fmtK = (n) => { const a = Math.abs(n); if (!a) return '0'; const s = a >= 1e6 ? (a / 1e6).toFixed(2).replace('.', ',') + 'M' : Math.round(a / 1000) + 'k'; return (n < 0 ? '−' : '') + s; };
const fmtU = (n) => (n < 0 ? '−' : '') + 'US$ ' + Math.abs(n).toLocaleString('es-AR', { maximumFractionDigits: 2 });
const fmtMon = (c, n) => (c.moneda === 'USD' ? fmtU(n) : fmt(n));
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const pad = (n) => (n < 10 ? '0' : '') + n;
const hoyISO = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const mesActual = () => hoyISO().slice(0, 7);
const mesSum = (m, k) => { let y = +m.slice(0, 4), mm = +m.slice(5, 7) + k; while (mm > 12) { mm -= 12; y++; } while (mm < 1) { mm += 12; y--; } return y + '-' + pad(mm); };
const mesNombre = (m, corto) => { const n = MESES[+m.slice(5, 7) - 1]; return corto ? n.slice(0, 3) + ' ' + m.slice(2, 4) : n[0].toUpperCase() + n.slice(1) + ' ' + m.slice(0, 4); };
const diasDelMes = (m) => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
const mesesEntre = (a, b) => { const o = []; let m = a; while (m <= b && o.length < 60) { o.push(m); m = mesSum(m, 1); } return o; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ls = {
  get(k, d) { try { const v = localStorage.getItem('fin.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fin.' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- íconos ---------- */
const IC = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', building: 'M5 21V4h10v17M15 9h4v12M3 21h18M8 8h2M8 12h2M8 16h2',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z', receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  health: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11zM9 11h6M12 8v6',
  repeat: 'M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4', food: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2 6 0 8v10',
  cig: 'M3 15h13v3H3zM18 15v3M21 15v3M18 11c0-2 2-2 2-4s-2-2-2-4', heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  fuel: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3',
  scissors: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', card: 'M3 6h18v12H3zM3 10h18M7 15h3',
  dumbbell: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12', book: 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', car: 'M5 17h14v-5l-2-5H7l-2 5zM5 17v2M19 17v2M5 12h14M8 15h.01M16 15h.01',
  wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4v4M17 14h.01', gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7S10 3 8 3a2 2 0 0 0 0 4M12 7s2-4 4-4a2 2 0 0 1 0 4',
  clock: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', arrow: 'M5 12h14M13 6l6 6-6 6', plus: 'M12 5v14M5 12h14',
  piggy: 'M4 10h16v10H4zM8 10V7a4 4 0 0 1 8 0v3M12 14v2', dot: 'M12 12h.01', more: 'M5 12h.01M12 12h.01M19 12h.01',
  paste: 'M9 3h6v4H9zM9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3', trend: 'M3 17l6-6 4 4 8-8M15 7h6v6', list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  pie: 'M21 12A9 9 0 1 1 12 3v9zM15 3.5A9 9 0 0 1 20.5 9H15z', back: 'M15 18l-6-6 6-6', next: 'M9 18l6-6-6-6', x: 'M6 6l12 12M18 6L6 18',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01', warn: 'M12 3l9 16H3zM12 10v4M12 17h.01', check: 'M5 12l5 5 9-10',
  wifi: 'M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M3 3l18 18', sync: 'M20 11a8 8 0 0 0-14.9-3M4 5v3h3M4 13a8 8 0 0 0 14.9 3M20 19v-3h-3',
  archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4', edit: 'M4 20h4L19 9l-4-4L4 16z', down: 'M12 3v12M7 10l5 5 5-5M5 21h14', share: 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7',
  lock: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3', cal: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4'
};
const ICON_NAMES = ['food', 'home', 'building', 'bolt', 'receipt', 'health', 'repeat', 'cig', 'heart', 'fuel', 'car', 'scissors', 'star', 'card', 'dumbbell', 'book', 'shield', 'wallet', 'gift', 'clock', 'piggy', 'plus'];
const svg = (name, size = 18, stroke = 'currentColor', w = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" style="stroke:${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[name] || IC.dot}"/></svg>`;
const tint = (hex) => { const h = col(hex || '#A3A9B4').replace('#', ''); const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return `rgba(${r},${g},${b},0.14)`; };
// En tema claro, los colores pastel de las categorías se oscurecen para que se lean bien sobre blanco.
const esClaro = () => document.documentElement.getAttribute('data-tema') === 'light';
const colCache = {};
function col(hex) { return hex && esClaro() && hex[0] === '#' ? oscurecer(hex) : hex; }
function oscurecer(hex) {
  if (!hex || hex[0] !== '#') return hex || '#5C6370';
  if (colCache[hex]) return colCache[hex];
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, sat = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  const L = Math.min(l, 0.36), S2 = Math.min(1, sat * 1.05);
  const q = L < 0.5 ? L * (1 + S2) : L + S2 - L * S2, pp = 2 * L - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? pp + (q - pp) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp; };
  const out = '#' + [h + 1 / 3, h, h - 1 / 3].map((t) => Math.round(f(t) * 255).toString(16).padStart(2, '0')).join('');
  return (colCache[hex] = out);
}
function aplicarTema() {
  const t = S.tema, d = t === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
  document.documentElement.setAttribute('data-tema', d);
  for (const k in colCache) delete colCache[k];
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', d === 'light' ? '#F4F5F7' : '#0B0C0F');
}
const SWATCHES = ['#7CF2B5', '#7DD3FC', '#8DB8FF', '#C4B5FD', '#F0ABFC', '#FF8FA3', '#FFB27A', '#E6D27A', '#7FD8E0', '#A0AEC0'];
