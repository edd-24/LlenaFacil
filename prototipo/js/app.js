/* LlenaFácil Salud · prototipo visual. Sin backend: todo es estado en memoria. */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n) => `<svg class="i"><use href="#i-${n}"/></svg>`;
  const JUAN = 2;

  /* ---------------- Estado ---------------- */
  const S = {
    patients: PATIENTS.map((p) => ({ ...p })),
    status: PATIENTS.map((_, i) => (i < 2 ? 'ok' : 'new')), // 'ok' | 'pend' | 'new'
    rvIdx: 2,
    uploaded: false,
    blurFixed: false,
    doseOk: false,
    dose: '',
    current: null,
    ag: { pos: 1, saved: [0], fast: false, paused: false, manual: false, done: false, run: 0, reject: null, resolve: null },
  };

  /* ---------------- Toast ---------------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastT);
    toastT = setTimeout(() => (t.hidden = true), 2600);
  }

  /* ---------------- Validador ---------------- */
  function validate(p) {
    const out = [];
    const digits = String(p.dni).replace(/\D/g, '');
    if (!/^\d{8}$/.test(p.dni)) {
      out.push({ field: 'dni', msg: /^\d+$/.test(p.dni) ? `DNI con ${digits.length} dígitos. Debe tener 8. Compáralo con la foto.` : 'DNI con caracteres no válidos. Debe tener 8 dígitos.' });
    }
    const e = Number(p.edad);
    if (!/^\d{1,3}$/.test(p.edad) || e > 120) out.push({ field: 'edad', msg: 'Edad no válida. Usa un número entre 0 y 120.' });
    if (!/^\d{2,3}\/\d{2,3}$/.test(p.pa)) out.push({ field: 'pa', msg: 'Presión arterial con formato no válido (ejemplo: 120/80).' });
    const fc = Number(p.fc);
    if (!(fc >= 30 && fc <= 220)) out.push({ field: 'fc', msg: 'Frecuencia cardiaca fuera de rango (30 a 220 lpm).' });
    const t = Number(String(p.temp).replace(',', '.'));
    if (!(t >= 34 && t <= 42)) out.push({ field: 'temp', msg: 'Temperatura fuera de rango (34 a 42 °C).' });
    if (!/^[A-Z]\d{2}(\.\d{1,2})?$/.test(String(p.cie).trim().toUpperCase())) out.push({ field: 'cie', msg: 'Código CIE-10 con formato no válido (ejemplo: F41.1).' });
    if (!TIPO_DX[p.tipo]) out.push({ field: 'tipo', msg: 'Marca el tipo de diagnóstico: P, D o R.' });
    return out;
  }

  /* ---------------- Ficha en papel (foto simulada) ---------------- */
  const SCRIBBLE = '<svg class="scribble" viewBox="0 0 56 26" aria-hidden="true"><path d="M2 18c4-10 7 6 10-2s5-9 8 0 4 8 7-3 6-6 8 2 3 7 6-1 5-8 7-1" fill="none" stroke="#1f3f94" stroke-width="2.2" stroke-linecap="round"/><path d="M14 22c8-3 18-2 30-4" fill="none" stroke="#1f3f94" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>';

  function paperHTML(i, opts = {}) {
    const p = PATIENTS[i]; // la foto muestra lo escrito originalmente
    const alerts = validate(S.patients[i]).map((a) => a.field);
    const al = (...f) => (opts.marks && f.some((x) => alerts.includes(x)) ? ' alert' : '');
    const doubtCls = opts.marks && p.doubt && !S.doseOk ? ' doubt' : '';
    const tto = p.doubt ? `${esc(p.doubt.handText)}${SCRIBBLE}` : esc(p.tto);
    const box = (k) => `<span class="pp-chk"><span class="pp-box">${p.tipo === k ? '<span class="hand x">x</span>' : ''}</span>${k}</span>`;
    const vit = (lab, v) => `<div><span class="pp-lab">${lab}</span><span class="hand">${esc(v)}</span></div>`;
    return `<div class="paper">
      <div class="pp-head"><div><b>Establecimiento de Salud Demo</b><small>Formato de atención · Consulta externa · Documento de prueba</small></div>
        <div class="pp-meta"><span class="pp-no">HC ${esc(p.hc)}</span><span class="hand xs">12/12/26 · ${esc(p.hora)}</span></div></div>
      <p class="pp-sec">Filiación</p>
      <div class="pp-line"><span class="pp-lab">Apellidos y nombres</span><span class="hand">${esc(p.nombre)}</span></div>
      <div class="pp-cols">
        <div class="pp-line${al('dni')}"><span class="pp-lab">DNI</span><span class="hand">${esc(p.dni)}</span></div>
        <div class="pp-line${al('edad')}"><span class="pp-lab">Edad</span><span class="hand">${esc(p.edad)} a</span></div>
        <div class="pp-line"><span class="pp-lab">Sexo</span><span class="hand">${esc(p.sexo)}</span></div>
      </div>
      <p class="pp-sec">Enfermedad actual</p>
      <div class="pp-line"><span class="pp-lab">Motivo de consulta</span><span class="hand">${esc(p.motivo)}</span></div>
      <div class="pp-line"><span class="pp-lab">Tiempo de enfermedad</span><span class="hand">${esc(p.tiempo)}</span></div>
      <p class="pp-sec">Funciones vitales</p>
      <div class="pp-vitals${al('pa', 'fc', 'temp')}">${vit('PA', p.pa)}${vit('FC', p.fc)}${vit('FR', p.fr)}${vit('T°', p.temp)}${vit('Peso', p.peso)}${vit('Talla', p.talla)}</div>
      <p class="pp-sec">Diagnóstico (CIE-10)</p>
      <div class="pp-dx"><span class="hand">${esc(p.dx)}</span><div class="pp-tipo">${box('P')}${box('D')}${box('R')}<span class="pp-cie">CIE-10 <i></i></span></div></div>
      <p class="pp-sec">Tratamiento</p>
      <div class="pp-rx${doubtCls}"><span class="hand">Rp. ${tto}</span></div>
      <div class="pp-foot">
        <div class="pp-line"><span class="pp-lab">Próxima cita</span><span class="hand">${esc(p.cita)}</span></div>
        <div class="pp-sign"><span class="hand">A. López</span>Firma, sello y CMP 000000</div>
      </div>
    </div>`;
  }

  /* ---------------- Doble confirmación de dosis ---------------- */
  function doubtHTML(ctx) {
    const d = PATIENTS[JUAN].doubt;
    if (S.doseOk) {
      return `<div class="doubt resolved">
        <div class="doubt-head">${icon('check')}<span>Dosis confirmada por ti: ${esc(d.base)} ${esc(S.dose)}</span></div>
        <button type="button" class="btn btn-ghost js-dose-undo" style="justify-self:start;padding:4px 8px">Cambiar</button>
      </div>`;
    }
    return `<div class="doubt" id="doubt-${ctx}">
      <div class="doubt-head">${icon('alert')}<span>No pude leer bien la frecuencia de la dosis. Confírmala.</span></div>
      <div><div class="crop"><span class="hand">c/</span>${SCRIBBLE}</div><p class="crop-cap">Recorte de la ficha · Tratamiento, línea 1</p></div>
      <div class="dose-opts" role="radiogroup" aria-label="Frecuencia de la dosis">
        ${d.options.map((o, k) => `<label class="dose-opt"><input type="radio" name="dose-${ctx}" id="dose-${ctx}-${k}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join('')}
        <input class="dose-other" id="dose-${ctx}-other" placeholder="Otra…" aria-label="Otra frecuencia">
      </div>
      <p class="doubt-msg" id="doubt-msg-${ctx}" hidden>No adivino dosis. Elige la frecuencia o usa «Saltar».</p>
    </div>`;
  }

  function bindDoubt(root, onDone) {
    $$('.dose-opt input', root).forEach((r) => r.addEventListener('change', () => resolveDose(r.value, onDone)));
    const other = $('.dose-other', root);
    if (other) {
      const go = () => { if (other.value.trim()) resolveDose(other.value.trim(), onDone); };
      other.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      other.addEventListener('blur', go);
    }
    const undo = $('.js-dose-undo', root);
    if (undo) undo.addEventListener('click', () => { S.doseOk = false; S.dose = ''; S.patients[JUAN].tto = PATIENTS[JUAN].doubt.base; onDone(); });
  }

  function resolveDose(value, onDone) {
    S.doseOk = true;
    S.dose = value;
    S.patients[JUAN].tto = `${PATIENTS[JUAN].doubt.base} ${value}`;
    if (S.status[JUAN] === 'pend') S.status[JUAN] = 'ok';
    onDone();
  }

  /* ================= PANTALLAS ================= */

  /* ----- 2 · Subir ----- */
  function renderThumbs(animate) {
    const box = $('#thumbs');
    box.innerHTML = S.patients.map((p, i) => {
      const bad = p.blurry && !S.blurFixed;
      return `<div class="thumb${bad ? ' bad' : ''}" style="animation-delay:${animate ? i * 70 : 0}ms" data-i="${i}">
        <div class="thumb-img">${paperHTML(i)}</div>
        ${bad ? `<div class="thumb-flag">${icon('alert')}<span>Foto borrosa, vuelve a tomarla</span><button class="btn btn-amber js-retake">${icon('refresh')}Volver a tomar</button></div>` : ''}
        <div class="thumb-cap"><span>Ficha ${i + 1}</span>${bad ? '<span style="color:var(--amber);font-weight:700">Borrosa</span>' : `<span class="thumb-ok">${icon('check')}Lista</span>`}</div>
      </div>`;
    }).join('');
    scaleThumbs();
    const ready = S.blurFixed ? 12 : 11;
    $('#upload-status').innerHTML = S.blurFixed ? '<strong>12 de 12</strong> listas para leer' : `<strong>${ready} de 12</strong> listas · 1 necesita otra foto`;
    const rt = $('.js-retake', box);
    if (rt) rt.addEventListener('click', (e) => {
      e.stopPropagation();
      const th = rt.closest('.thumb');
      th.classList.add('retaking');
      $('.thumb-flag span', th).textContent = 'Tomando otra foto…';
      rt.remove();
      setTimeout(() => { S.blurFixed = true; renderThumbs(false); toast('Foto de la ficha 8 reemplazada'); }, 900);
    });
  }
  function scaleThumbs() {
    $$('.thumb-img').forEach((b) => { const pp = $('.paper', b); if (pp) pp.style.transform = `scale(${b.clientWidth / 420})`; });
  }
  function simulateUpload() {
    S.uploaded = true;
    $('#dropzone').classList.add('compact');
    $('#upload-result').hidden = false;
    renderThumbs(true);
  }
  function enterSubir() {
    $('#dropzone').classList.toggle('compact', S.uploaded);
    $('#upload-result').hidden = !S.uploaded;
    if (S.uploaded) renderThumbs(false);
  }

  /* ----- 4 · Procesando ----- */
  let procTimers = [];
  function enterProcesando() {
    $('#scan-paper').innerHTML = paperHTML(JUAN);
    const items = $$('#proc-steps li');
    items.forEach((li) => (li.className = ''));
    $('#proc-note').textContent = 'Esto toma unos segundos.';
    const step = 1150;
    items.forEach((li, k) => {
      procTimers.push(setTimeout(() => { li.className = 'run'; if (k) items[k - 1].className = 'done'; }, k * step));
    });
    procTimers.push(setTimeout(() => { items[3].className = 'done'; $('#proc-note').textContent = '3 cosas necesitan tu mirada. Lo demás está listo.'; }, 4 * step));
    procTimers.push(setTimeout(() => { if (S.current === 'procesando') location.hash = 'revision'; }, 4 * step + 900));
  }
  function leaveProcesando() { procTimers.forEach(clearTimeout); procTimers = []; }

  /* ----- 5 · Revisión ----- */
  const RV_FIELDS = [
    { sec: 'Filiación' },
    { k: 'nombre', l: 'Paciente', span: 4 },
    { k: 'edad', l: 'Edad', span: 1, num: 1 },
    { k: 'sexo', l: 'Sexo', span: 1 },
    { k: 'dni', l: 'DNI', span: 3, mono: 1, num: 1 },
    { k: 'hc', l: 'N.º de historia clínica', span: 3, mono: 1 },
    { sec: 'Enfermedad actual' },
    { k: 'motivo', l: 'Motivo de consulta', span: 4 },
    { k: 'tiempo', l: 'Tiempo de enfermedad', span: 2 },
    { sec: 'Funciones vitales' },
    { k: 'pa', l: 'PA (mmHg)', mono: 1 }, { k: 'fc', l: 'FC (lpm)', mono: 1 }, { k: 'fr', l: 'FR (rpm)', mono: 1 },
    { k: 'temp', l: 'T° (°C)', mono: 1 }, { k: 'peso', l: 'Peso (kg)', mono: 1 }, { k: 'talla', l: 'Talla (m)', mono: 1 },
    { sec: 'Diagnóstico' },
    { k: 'dx', l: 'Diagnóstico', span: 6 },
    { special: 'cie' }, { special: 'tipo' },
    { sec: 'Tratamiento y próxima cita' },
    { special: 'tto' },
    { k: 'cita', l: 'Próxima cita', span: 2, mono: 1 },
  ];

  function renderReview() {
    const i = S.rvIdx;
    const p = S.patients[i];
    $('#rv-title').textContent = `Ficha ${i + 1} de 12`;
    $('#rv-segments').innerHTML = S.status.map((st, k) =>
      `<button class="seg${st === 'ok' ? ' ok' : st === 'pend' ? ' pend' : ''}${k === i ? ' cur' : ''}" data-k="${k}" aria-label="Ficha ${k + 1}"></button>`).join('');
    $$('#rv-segments .seg').forEach((b) => b.addEventListener('click', () => { S.rvIdx = +b.dataset.k; renderReview(); }));
    $('#rv-paper').innerHTML = paperHTML(i, { marks: true });

    const isJuan = !!PATIENTS[i].doubt;
    const ttoCls = isJuan ? (S.doseOk ? ' is-green' : ' is-amber') : '';
    const fieldHTML = (f) => {
      if (f.sec) return `<p class="f-sec">${f.sec}</p>`;
      if (f.special === 'cie') return `<div class="field mono span3" data-f="cie"><span><label for="rv-cie">Código CIE-10 sugerido</label><b class="conf conf-${p.conf}">Confianza ${p.conf}</b></span>
          <input id="rv-cie" data-k="cie" value="${esc(p.cie)}"><small class="cie-desc">Sugerido a partir del diagnóstico escrito</small></div>`;
      if (f.special === 'tipo') return `<div class="field span3" data-f="tipo"><span>Tipo de diagnóstico</span>
          <div class="seg-ctrl" role="radiogroup" aria-label="Tipo de diagnóstico">${Object.keys(TIPO_DX).map((k) =>
            `<label><input type="radio" name="rv-tipo" id="rv-tipo-${k}" value="${k}"${p.tipo === k ? ' checked' : ''}><span><b>${k}</b> ${TIPO_DX[k]}</span></label>`).join('')}</div></div>`;
      if (f.special === 'tto') return `<label class="field span6${ttoCls}" data-f="tto"><span>Tratamiento (medicamento, presentación, dosis, frecuencia, vía, duración)${isJuan && !S.doseOk ? ' <b class="conf conf-media">Falta la frecuencia</b>' : ''}</span><textarea id="rv-tto" data-k="tto" rows="2">${esc(p.tto)}</textarea></label>
          ${isJuan ? `<div class="span6">${doubtHTML('rv')}</div>` : ''}`;
      return `<label class="field span${f.span || 1}${f.mono ? ' mono' : ''}" data-f="${f.k}"><span>${f.l}</span><input id="rv-${f.k}" data-k="${f.k}" value="${esc(p[f.k])}"${f.num ? ' inputmode="numeric"' : ''}></label>`;
    };
    $('#rv-form').innerHTML = `
      <div class="validator" id="rv-validator"></div>
      <div class="f-grid">${RV_FIELDS.map(fieldHTML).join('')}</div>
      <div class="form-actions">
        <span class="hint">${i + 1 < 12 ? `Siguiente: ficha ${i + 2}` : 'Es la última ficha'}</span>
        <div class="row-gap">
          <button type="button" class="btn btn-secondary" id="rv-skip">Saltar</button>
          <button type="submit" class="btn btn-primary" id="rv-confirm">${icon('check')}Confirmar ficha</button>
        </div>
      </div>`;
    if (isJuan) bindDoubt($('#rv-form'), () => { renderReview(); if (S.doseOk) toast('Dosis confirmada'); });

    $$('#rv-form [data-k]').forEach((el) => el.addEventListener('input', () => {
      const k = el.dataset.k;
      S.patients[i][k] = k === 'cie' ? el.value.trim().toUpperCase() : el.value.trim();
      refreshValidator();
      if (['dni', 'edad', 'pa', 'fc', 'temp'].includes(k)) $('#rv-paper').innerHTML = paperHTML(i, { marks: true });
    }));
    $$('input[name="rv-tipo"]').forEach((r) => r.addEventListener('change', () => { S.patients[i].tipo = r.value; refreshValidator(); }));
    $('#rv-skip').addEventListener('click', () => { S.status[i] = isJuan && !S.doseOk ? 'pend' : (S.status[i] === 'ok' ? 'ok' : 'pend'); nextFicha(); });
    refreshValidator();
  }

  function refreshValidator() {
    const p = S.patients[S.rvIdx];
    const alerts = validate(p);
    $('#rv-validator').innerHTML = alerts.length
      ? alerts.map((a) => `<div class="v-item red">${icon('alert')}<span><strong>Validador:</strong> ${esc(a.msg)}</span></div>`).join('')
      : `<div class="v-item ok">${icon('check')}<span>El validador no encontró problemas en DNI, edad, funciones vitales ni código.</span></div>`;
    $$('#rv-form .field').forEach((f) => f.classList.toggle('is-red', alerts.some((a) => a.field === f.dataset.f)));
  }

  function confirmFicha(e) {
    e.preventDefault();
    const i = S.rvIdx;
    if (PATIENTS[i].doubt && !S.doseOk) {
      const d = $('#doubt-rv');
      d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
      $('#doubt-msg-rv').hidden = false;
      return;
    }
    const alerts = validate(S.patients[i]);
    if (alerts.length) {
      const v = $('#rv-validator');
      v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake');
      toast('Corrige la alerta del validador o usa «Saltar»');
      return;
    }
    S.status[i] = 'ok';
    nextFicha();
  }

  function nextFicha() {
    for (let k = S.rvIdx + 1; k < 12; k++) if (S.status[k] !== 'ok') { S.rvIdx = k; renderReview(); window.scrollTo({ top: 0 }); return; }
    location.hash = 'salida';
  }

  function finishReview() {
    S.status = S.status.map((st, k) => (k === JUAN && !S.doseOk ? 'pend' : 'ok'));
    // Si la doctora salta al resumen sin corregir el DNI, aplicamos la corrección de la demo
    const lucia = S.patients[3];
    if (validate(lucia).length) lucia.dni = '72345190';
  }

  /* ----- 6 · Salida ----- */
  function renderSalida() {
    const pending = S.doseOk ? 0 : 1;
    $('#out-summary').textContent = `12 fichas revisadas · ${pending ? '1 pendiente' : 'ninguna pendiente'}`;
    $('#out-warning').hidden = !pending;
    $('#out-ok').hidden = !!pending;
    const b = $('#out-b');
    const wasLocked = b.classList.contains('locked');
    b.classList.toggle('locked', !!pending);
    b.classList.toggle('unlocked', !pending);
    b.setAttribute('aria-disabled', String(!!pending));
    $('#btn-go-agent').disabled = !!pending;
    $('#lock-badge').className = 'lock-badge' + (pending ? '' : ' on');
    $('#lock-badge').innerHTML = pending ? `${icon('lock')}Bloqueada` : `${icon('check')}Lista`;
    $('#lock-reason').textContent = pending ? 'Se activa cuando confirmes la dosis pendiente.' : 'Todo confirmado. Puedes empezar.';
    if (wasLocked && !pending && S.current === 'salida') toast('Opción B activada');
  }
  function openDoseModal() {
    const body = $('#dose-modal-body');
    body.innerHTML = `<p class="muted">Tratamiento escrito: <strong>${esc(PATIENTS[JUAN].doubt.base)} …</strong></p>${doubtHTML('modal')}`;
    $('#dose-modal').hidden = false;
    bindDoubt(body, () => {
      body.innerHTML = doubtHTML('modal');
      setTimeout(() => { $('#dose-modal').hidden = true; renderSalida(); }, 650);
    });
  }

  /* ----- 7 · Agente en vivo ----- */
  const AG = S.ag;
  const bv = () => $('#bv');
  const hcFields = ['hc-nombre', 'hc-dni', 'hc-hc', 'hc-edad', 'hc-sexo', 'hc-motivo', 'hc-tiempo', 'hc-vitales', 'hc-dx', 'hc-cie', 'hc-tipo', 'hc-tto', 'hc-cita'];

  function sleep(ms, id) {
    return new Promise((res, rej) => {
      let left = ms;
      const tick = () => {
        if (AG.run !== id) return rej('cancel');
        if (AG.paused) return setTimeout(tick, 100);
        if (left <= 0) return res();
        const d = Math.min(40, left); left -= d; setTimeout(tick, d);
      };
      tick();
    });
  }
  function cancelAgent() {
    AG.run++;
    if (AG.reject) { AG.reject('cancel'); AG.reject = AG.resolve = null; }
    $('#confirm-bar').hidden = true;
  }
  async function moveCursor(el, id) {
    const c = $('#fake-cursor');
    const v = bv().getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const x = r.left - v.left + Math.min(r.width * 0.25, 70);
    const y = r.top - v.top + r.height * 0.55;
    c.style.transitionDuration = AG.fast ? '.1s' : '.36s';
    c.style.transform = `translate(${x}px, ${y}px)`;
    await sleep(AG.fast ? 110 : 390, id);
  }
  async function click(id) {
    const c = $('#fake-cursor');
    c.classList.remove('click'); void c.getBoundingClientRect(); c.classList.add('click');
    await sleep(AG.fast ? 40 : 140, id);
  }
  async function typeInto(fid, text, id) {
    const el = $('#' + fid);
    await moveCursor(el, id);
    await click(id);
    el.classList.add('typing');
    el.value = '';
    const per = AG.fast ? 3 : 13;
    if (AG.fast) { el.value = text; await sleep(40, id); }
    else for (const ch of text) { el.value += ch; await sleep(per, id); }
    el.classList.remove('typing');
    el.classList.add('filled');
  }
  function setStep(k) {
    $$('#ag-steps li').forEach((li, n) => (li.className = n < k ? 'done' : n === k ? 'cur' : ''));
  }
  function clearForm() {
    hcFields.forEach((f) => { const el = $('#' + f); el.value = ''; el.classList.remove('filled', 'typing'); });
  }
  function updateSide() {
    const pi = AGENT_ORDER[Math.min(AG.pos, 11)];
    $('#ag-count').textContent = AG.done ? '12 de 12 registrados' : `Paciente ${AG.pos + 1} de 12`;
    $('#ag-name').textContent = AG.done ? 'Todos guardados en la historia clínica (prueba)' : S.patients[pi].nombre;
    $('#ag-log').innerHTML = AG.saved.slice().reverse().map((k) => `<li>${icon('check')}<span>${esc(S.patients[k].nombre)}</span></li>`).join('');
    const pill = $('#ag-pill');
    pill.className = 'pill pill-live' + (AG.done ? ' done' : AG.manual ? ' manual' : AG.paused ? ' paused' : '');
    pill.innerHTML = `<span class="pulse"></span>${AG.done ? 'Terminado' : AG.manual ? 'Control manual' : AG.paused ? 'En pausa' : 'Registrando'}`;
    $('#btn-pause').innerHTML = AG.paused ? `${icon('play')}<span>Continuar</span>` : `${icon('pause')}<span>Pausar</span>`;
    $('#btn-pause').disabled = AG.done || AG.manual;
    $('#btn-control').disabled = AG.done || AG.manual;
    const after = $('#agent-after');
    after.hidden = !(AG.done || (AG.saved.length >= 3 && !AG.fast));
    $('#after-text').textContent = AG.done ? 'Listo: 12 de 12 pacientes guardados.' : `${AG.saved.length} de 12 guardados. ¿Sigo con los demás sin preguntarte?`;
    $('#btn-fast').hidden = AG.done;
    $('#done-banner').hidden = !AG.done;
    $('#btn-fast').textContent = `Guardar los ${12 - AG.saved.length} restantes sin preguntar`;
  }
  function hcToast(msg) {
    const t = $('#hc-toast');
    $('span', t).textContent = msg;
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(hcToast.t);
    hcToast.t = setTimeout(() => (t.hidden = true), AG.fast ? 600 : 1600);
  }

  async function agentLoop() {
    const id = ++AG.run;
    try {
      while (AG.pos < 12) {
        const pi = AGENT_ORDER[AG.pos];
        const p = S.patients[pi];
        updateSide();
        clearForm();
        setStep(0);
        await sleep(AG.fast ? 120 : 500, id);
        setStep(1);
        await typeInto('hc-nombre', p.nombre, id);
        await typeInto('hc-dni', p.dni, id);
        await typeInto('hc-hc', p.hc, id);
        await typeInto('hc-edad', p.edad, id);
        await typeInto('hc-sexo', p.sexo, id);
        setStep(2);
        await typeInto('hc-motivo', p.motivo, id);
        await typeInto('hc-tiempo', p.tiempo, id);
        await typeInto('hc-vitales', `PA ${p.pa} · FC ${p.fc} · FR ${p.fr} · T° ${p.temp} · Peso ${p.peso} kg · Talla ${p.talla} m`, id);
        setStep(3);
        await typeInto('hc-dx', p.dx, id);
        await typeInto('hc-cie', p.cie, id);
        await typeInto('hc-tipo', `${p.tipo} · ${TIPO_DX[p.tipo] || ''}`, id);
        setStep(4);
        await typeInto('hc-tto', p.tto, id);
        await typeInto('hc-cita', p.cita, id);
        setStep(5);
        const save = $('#hc-save');
        await moveCursor(save, id);
        if (!AG.fast) {
          const short = p.nombre.split(' ').slice(0, 2).join(' ');
          $('#cb-text').textContent = `¿Guardar a ${short}?`;
          $('#cb-ok span').textContent = `Confirmar y guardar ${short}`;
          $('#confirm-bar').hidden = false;
          $('#confirm-bar').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          await new Promise((res, rej) => { AG.resolve = res; AG.reject = rej; });
          AG.resolve = AG.reject = null;
          $('#confirm-bar').hidden = true;
        }
        await click(id);
        save.classList.add('pressed');
        await sleep(AG.fast ? 80 : 350, id);
        save.classList.remove('pressed');
        hcToast(`Atención de ${p.nombre} guardada`);
        AG.saved.push(pi);
        AG.pos++;
        updateSide();
        await sleep(AG.fast ? 150 : 700, id);
      }
      AG.done = true;
      setStep(6);
      clearForm();
      $('#fake-cursor').style.transform = 'translate(560px, 480px)';
      updateSide();
      toast('12 pacientes registrados en la historia clínica (prueba)');
    } catch (e) {
      if (e !== 'cancel') throw e;
    }
  }

  function setManual(on) {
    AG.manual = on;
    $('.hc').classList.toggle('editable', on);
    hcFields.forEach((f) => { $('#' + f).readOnly = !on; });
    $('#fake-cursor').style.opacity = on ? '0' : '1';
    $('#control-banner').hidden = !on;
  }

  function enterAgente() {
    if (!S.doseOk) {
      toast('Primero confirma la dosis pendiente de Juan Pérez');
      location.hash = 'salida';
      return;
    }
    const lucia = S.patients[3];
    if (validate(lucia).length) lucia.dni = '72345190'; // corrección de la demo si se saltó
    setManual(false);
    AG.paused = false;
    if (AG.done) { setStep(6); updateSide(); return; }
    updateSide();
    agentLoop();
  }
  function leaveAgente() { cancelAgent(); setManual(false); }

  /* ----- 0 · Bienvenida con scroll ----- */
  function enterSector() {
    const sp = $('#stage-paper');
    if (!sp.innerHTML) sp.innerHTML = paperHTML(JUAN);
    setStoryStep(1);
  }
  function setStoryStep(n) {
    const st = $('#stage');
    st.className = 'stage ' + [1, 2, 3, 4, 5].filter((k) => k <= n).map((k) => 's' + k).join(' ');
    $$('.sstep').forEach((li) => li.classList.toggle('active', +li.dataset.step === n));
  }
  function updateReadProgress() {
    if (S.current !== 'sector') return;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#read-progress').style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
  }
  function bindStory() {
    $$('.js-scroll').forEach((b) => b.addEventListener('click', () => document.getElementById(b.dataset.target).scrollIntoView({ behavior: 'smooth', block: 'start' })));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setStoryStep(+e.target.dataset.step); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    $$('.sstep').forEach((li) => io.observe(li));
    window.addEventListener('scroll', updateReadProgress, { passive: true });
  }

  /* ================= ROUTER ================= */
  const enter = {
    sector: enterSector,
    subir: enterSubir,
    procesando: enterProcesando,
    revision: renderReview,
    salida: renderSalida,
    agente: enterAgente,
  };
  const leave = { procesando: leaveProcesando, agente: leaveAgente };

  function route() {
    const raw = location.hash.slice(1);
    const id = SCREENS.some((s) => s.id === raw) ? raw : 'sector';
    if (S.current && leave[S.current]) leave[S.current]();
    S.current = id;
    document.body.classList.toggle('on-sector', id === 'sector');
    $$('.screen').forEach((s) => s.classList.toggle('active', s.dataset.screen === id));
    $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === id));
    $$('.m-item').forEach((a) => a.classList.toggle('active', a.dataset.id === id));
    const sc = SCREENS.find((s) => s.id === id);
    document.title = `${sc.name} · LlenaFácil Salud`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (enter[id]) enter[id]();
    updateReadProgress();
  }

  /* ================= EVENTOS ================= */
  function bind() {
    // Sector: solo Salud está disponible en el prototipo
    $$('.sector-card.is-soon').forEach((c) => c.addEventListener('click', () => toast(`${c.dataset.sector} llega pronto. Por ahora el prototipo muestra Salud.`)));

    bindStory();

    // Subir
    const dz = $('#dropzone');
    dz.addEventListener('click', () => simulateUpload());
    dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); simulateUpload(); } });
    $('#btn-pick').addEventListener('click', (e) => { e.stopPropagation(); simulateUpload(); });
    $('#btn-camera').addEventListener('click', (e) => { e.stopPropagation(); toast('Cámara simulada: 12 fotos tomadas'); simulateUpload(); });
    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', () => simulateUpload());
    $('#btn-reset-upload').addEventListener('click', () => { S.uploaded = false; S.blurFixed = false; enterSubir(); });
    window.addEventListener('resize', scaleThumbs);

    // Propuesta: cambiar algo
    const drawer = $('#drawer');
    $('#btn-change').addEventListener('click', () => (drawer.hidden = false));
    $('#drawer-close').addEventListener('click', () => (drawer.hidden = true));
    drawer.addEventListener('click', (e) => { if (e.target === drawer) drawer.hidden = true; });
    $('#drawer-save').addEventListener('click', () => {
      const f = [['f-paciente', ['Paciente', 'DNI', 'Edad', 'Sexo']], ['f-hc', ['N.º de historia clínica']], ['f-motivo', ['Motivo de consulta', 'Tiempo de enfermedad']],
        ['f-vitales', ['Funciones vitales']], ['f-dx', ['Diagnóstico', 'Tipo de Dx (P/D/R)']], ['f-cie', ['Código CIE-10']], ['f-tto', ['Tratamiento']], ['f-cita', ['Próxima cita']]];
      const extra = [['f-antec', ['Antecedentes']], ['f-examen', ['Examen físico']]];
      const chips = (list, cls) => list.filter(([id]) => $('#' + id).checked).flatMap(([, ns]) => ns).map((n) => `<span class="chip${cls}">${n}</span>`).join('');
      $('#field-chips').innerHTML = chips(f, '') + chips(extra, ' added');
      drawer.hidden = true;
      toast('Propuesta actualizada');
    });

    // Revisión
    $('#rv-form').addEventListener('submit', confirmFicha);
    $('#btn-to-summary').addEventListener('click', finishReview);

    // Salida
    $('#btn-confirm-now').addEventListener('click', openDoseModal);
    $('#dose-close').addEventListener('click', () => ($('#dose-modal').hidden = true));
    $('#dose-modal').addEventListener('click', (e) => { if (e.target.id === 'dose-modal') e.currentTarget.hidden = true; });
    $('#btn-go-agent').addEventListener('click', () => { if (S.doseOk) location.hash = 'agente'; });
    $('#out-b').addEventListener('click', (e) => { if (S.doseOk && !e.target.closest('button')) location.hash = 'agente'; });

    // Agente
    $('#cb-ok').addEventListener('click', () => { if (AG.resolve) AG.resolve(); });
    $('#cb-fix').addEventListener('click', () => { cancelAgent(); setManual(true); updateSide(); });
    $('#btn-pause').addEventListener('click', () => { AG.paused = !AG.paused; updateSide(); });
    $('#btn-control').addEventListener('click', () => { cancelAgent(); AG.paused = false; setManual(true); updateSide(); });
    $('#btn-return').addEventListener('click', () => { setManual(false); updateSide(); agentLoop(); });
    $('#btn-fast').addEventListener('click', () => {
      AG.fast = true;
      updateSide();
      if (AG.resolve) AG.resolve();
    });

    // Descargas simuladas
    $$('.js-fake-download').forEach((b) => b.addEventListener('click', () => toast('Prototipo: la descarga no está activa')));

    // Menú de presentación
    const fab = $('#menu-fab');
    const panel = $('#menu-panel');
    $('#menu-list').innerHTML = SCREENS.map((s, k) => `<li><a class="m-item" data-id="${s.id}" href="#${s.id}"><span>${k + 1}</span>${s.name}<small>#${s.id}</small></a></li>`).join('');
    const toggleMenu = (open) => { panel.hidden = !open; fab.setAttribute('aria-expanded', String(open)); };
    fab.addEventListener('click', () => toggleMenu(panel.hidden));
    panel.addEventListener('click', (e) => { if (e.target.closest('.m-item')) toggleMenu(false); });
    document.addEventListener('click', (e) => { if (!panel.hidden && !panel.contains(e.target) && !fab.contains(e.target)) toggleMenu(false); });
    $('#menu-reset').addEventListener('click', (e) => { e.preventDefault(); location.hash = 'sector'; location.reload(); });

    document.addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (e.key === 'Escape') { toggleMenu(false); $('#drawer').hidden = true; $('#dose-modal').hidden = true; return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'm' || e.key === 'M') toggleMenu(panel.hidden);
      const k = SCREENS.findIndex((s) => s.id === S.current);
      if (e.key === 'ArrowRight' && k < SCREENS.length - 1) location.hash = SCREENS[k + 1].id;
      if (e.key === 'ArrowLeft' && k > 0) location.hash = SCREENS[k - 1].id;
    });

    window.addEventListener('hashchange', route);
  }

  bind();
  route();
})();
