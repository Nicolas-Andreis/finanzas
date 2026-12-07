'use strict';
// Ofrecer instalar la app en la pantalla de inicio (Android, iPhone y compu).

/* ---------- instalar la app en el inicio ---------- */
// Android y compu (Chrome/Edge) dejan abrir el cartel de instalar con un botón. iPhone no: ahí se muestran los pasos de Safari.
let bip = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); bip = e; setTimeout(() => ofrecerInstalar(), 2500); });
window.addEventListener('appinstalled', () => { bip = null; if (S.sheet === sheetInstalar) S.sheet = null; toast('Listo: Finanzas quedó instalada'); });
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const esSafari = () => !/crios|fxios|edgios|gsa\/|instagram|fban|fbav|line\//i.test(navigator.userAgent);
const verSafari = () => +((navigator.userAgent.match(/Version\/(\d+)/) || [])[1] || 0);
const esSamsung = () => /samsungbrowser/i.test(navigator.userAgent);
const esAppInterna = () => /; wv\)|fban|fbav|instagram|line\/|whatsapp/i.test(navigator.userAgent); // navegador de adentro de otra app
const esCelu = () => esIOS() || /android|mobile/i.test(navigator.userAgent);
function ofrecerInstalar(forzar) {
  if (instalada()) { if (forzar) toast('La app ya está instalada'); return; }
  if (!forzar) {
    if ((S.cfg && S.cfg.url === 'demo') || S.instOfrecida || S.sheet || S.f.cargar || S.f.loginBusy) return;
    if ((!S.cfg || S.error === 'sesion') && !esCelu()) return; // en la compu, recién después de entrar
    if (Date.now() - (+ls.get('instNo', 0) || 0) < 14 * 864e5) return; // si dijo "Ahora no", no molesta por 2 semanas
    if (!bip && !esIOS() && !esAppInterna()) return;
  }
  S.instOfrecida = true; S.sheet = sheetInstalar; renderLayer();
}
async function instalarAhora() {
  if (!bip) return;
  const e = bip; bip = null;
  try { e.prompt(); const r = await e.userChoice; S.sheet = null; renderLayer(); if (r && r.outcome !== 'accepted') ls.set('instNo', Date.now()); } catch (x) { S.sheet = null; renderLayer(); }
}
function sheetInstalar() {
  const ios = esIOS(), donde = esCelu() ? 'tu celular' : 'tu compu';
  const paso = (n, html) => `<div class="row" style="gap:12px;align-items:center"><span style="width:28px;height:28px;border-radius:14px;background:var(--info-bg);color:var(--info-tx);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex:none">${n}</span><span style="font-size:14px;line-height:1.4">${html}</span></div>`;
  const cuerpo = bip ? `<button class="btn pri" data-act="instalar">${svg('down', 18, 'currentColor', 2.2)}Instalar</button>`
    : ios && esSafari() ? `<div class="col" style="gap:12px;background:var(--sunk);border-radius:14px;padding:14px">
        ${verSafari() >= 26 ? paso(1, 'Tocá los <b>tres puntitos ···</b> al lado de la barra de dirección (abajo)') + paso(2, `Tocá <b>Compartir</b> <span style="display:inline-flex;vertical-align:-3px;color:var(--info-tx)">${svg('share', 18, 'currentColor', 2)}</span>`)
          : paso(1, `Tocá <b>Compartir</b> <span style="display:inline-flex;vertical-align:-3px;color:var(--info-tx)">${svg('share', 18, 'currentColor', 2)}</span> en la barra de Safari (abajo o arriba)`)}
        ${paso(verSafari() >= 26 ? 3 : 2, 'Bajá y tocá <b>Agregar a inicio</b> (si no aparece, tocá <b>Ver más</b>)')}
        ${paso(verSafari() >= 26 ? 4 : 3, verSafari() >= 26 ? 'Dejá prendido <b>Abrir como app web</b> y tocá <b>Agregar</b>' : 'Tocá <b>Agregar</b> arriba a la derecha')}</div>
      <span style="font-size:12px;color:var(--mut);line-height:1.4;text-align:center">Después abrila desde el ícono nuevo de tu pantalla de inicio.</span>`
    : ios ? `<div class="note">${svg('info', 16)}<span>En iPhone solo se puede instalar desde <b>Safari</b>. Copiá el link, abrilo en Safari y tocá otra vez "Instalar la app".</span></div><button class="btn sec" style="height:44px;font-size:14px" data-act="copiarLink">Copiar el link</button>`
    : esAppInterna() ? `<div class="note">${svg('info', 16)}<span>Estás en el navegador de otra app (WhatsApp, Instagram…). Tocá el menú <b>⋮</b> y elegí <b>Abrir en Chrome</b>; ahí te aparece el botón para instalar.</span></div><button class="btn sec" style="height:44px;font-size:14px" data-act="copiarLink">Copiar el link</button>`
    : esSamsung() ? `<div class="col" style="gap:12px;background:var(--sunk);border-radius:14px;padding:14px">${paso(1, 'Tocá el menú <b>≡</b> abajo a la derecha')}${paso(2, 'Tocá <b>Agregar página a</b>')}${paso(3, 'Elegí <b>Pantalla de inicio</b>')}</div>`
    : `<div class="note">${svg('info', 16)}<span>Abrí el menú del navegador (los tres puntitos ⋮) y elegí <b>Instalar app</b> o <b>Agregar a la pantalla de inicio</b>.</span></div>`;
  return `<span class="grab"></span><div class="row" style="gap:12px"><span class="ico" style="background:var(--acc);color:var(--on-acc);width:44px;height:44px;border-radius:12px">${svg('wallet', 22, 'currentColor', 2.2)}</span><div class="col" style="gap:2px"><h2 class="h2" style="font-size:17px;font-weight:700">Instalá Finanzas en ${donde}</h2><span style="font-size:13px;color:var(--mut)">Queda con su ícono en el inicio y abre como una app.</span></div></div>
    ${cuerpo}<button class="link" style="align-self:center;color:var(--mut)" data-act="instNo">Ahora no</button>`;
}
