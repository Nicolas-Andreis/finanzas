'use strict';
// Pantalla para entrar.

/* ---------- pantalla: iniciar sesión (Supabase) ---------- */
function vLogin() {
  const F = S.f;
  return `<div class="page" style="padding-top:calc(70px + var(--safe-t));gap:26px">
  <div class="col" style="gap:14px">
    <span style="width:56px;height:56px;border-radius:18px;background:var(--acc);color:var(--on-acc);display:flex;align-items:center;justify-content:center">${svg('trend', 28, 'currentColor', 2.2)}</span>
    <h1 class="h1" style="font-size:30px;line-height:1.1">${S.error === 'sesion' ? 'Volvé a entrar' : 'Entrá a tus finanzas'}</h1>
    <p style="margin:0;font-size:16px;color:var(--tx2);line-height:1.5">${S.error === 'sesion' ? 'Tu sesión venció. Lo que cargaste sin conexión sigue guardado en el celu.' : 'Entrás <b style="color:var(--tx)">una sola vez</b> en este celular y queda abierto.'}</p>
  </div>
  <form class="col" style="gap:12px" data-form="login" autocomplete="on">
    <label class="fld"><span class="lbl">Mail</span><input name="email" type="email" autocomplete="username" inputmode="email" value="${esc(F.loginEmail || (S.cfg && S.cfg.email) || '')}" placeholder="vos@mail.com"></label>
    <label class="fld"><span class="lbl">Contraseña</span><input name="pass" type="password" autocomplete="current-password" placeholder="••••••••"></label>
    ${F.loginErr ? `<span class="row" style="font-size:14px;color:var(--over)">${svg('info', 16)}${esc(F.loginErr)}</span>` : ''}
    <button class="btn pri" type="submit">${F.loginBusy ? `<span class="spin">${svg('sync', 18, 'currentColor', 2.2)}</span> Entrando…` : 'Entrar'}</button>
    ${window.DEMO ? '<button class="btn sec" type="button" data-act="demo">Probar la demo</button>' : ''}
  </form>
  <div class="card col" style="gap:14px;padding:16px;background:var(--sunk)">
    <div class="row" style="align-items:flex-start;gap:12px">${svg('lock', 18, 'var(--ok)', 2)}<span style="font-size:14px;color:var(--tx2);line-height:1.45">Cada persona entra con su mail y en la app ve solo sus propios gastos.</span></div>
  </div>
  ${!instalada() && esCelu() ? `<button class="card row" style="padding:14px 16px;gap:12px;text-align:left;width:100%" data-act="instalarApp"><span class="ico" style="background:var(--acc);color:var(--on-acc)">${svg('down', 18, 'currentColor', 2.2)}</span><span class="col" style="flex:1;gap:2px"><span style="font-size:15px;font-weight:600">Poné la app en tu pantalla de inicio</span><span style="font-size:13px;color:var(--mut);line-height:1.4">${esIOS() ? 'Hacelo antes de entrar: así ponés la contraseña una sola vez, ya en la app.' : 'Queda con su ícono, como cualquier app.'}</span></span>${svg('next', 16, 'var(--mut2)', 2)}</button>` : ''}</div>`;
}
async function doLogin(form) {
  const email = form.email.value.trim(), pass = form.pass.value;
  S.f.loginEmail = email;
  if (!email || !pass) { S.f.loginErr = 'Completá mail y contraseña.'; return render(); }
  S.f.loginBusy = true; S.f.loginErr = null; render();
  try {
    const { data, error } = await sb().auth.signInWithPassword({ email, password: pass });
    if (error) throw error;
    const otro = S.cfg && S.cfg.uid && S.cfg.uid !== data.user.id;
    if (otro) { S.queue = []; S.data = { categorias: [], presupuesto: [], movimientos: [] }; }
    S.cfg = { mode: 'supabase', email: data.user.email, uid: data.user.id }; ls.set('cfg', S.cfg);
    S.error = null; S.f = {}; idx.dirty = true; save();
    ls.set('modoPend', 0); leerModo(data.user);
    go('inicio'); await flush(true); toast('¡Hola! Ya estás adentro'); setTimeout(() => ofrecerInstalar(), 2500);
  } catch (e) {
    S.f.loginBusy = false;
    S.f.loginErr = /invalid login|credentials/i.test(e.message || '') ? 'Mail o contraseña incorrectos.' : /confirm/i.test(e.message || '') ? 'Falta confirmar el mail.' : esRed(e) ? 'Sin conexión. Probá de nuevo cuando tengas señal.' : 'No pude entrar: ' + (e.message || 'error');
    render();
  }
}
