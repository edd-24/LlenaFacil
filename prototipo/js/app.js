/* LlenaFácil Educativo (Perú · MINEDU / SIAGIE)
   Orquestación de pantallas, subida real + modo demo, revisión humana,
   exportación real (CSV / Word / PDF) y captura asistida en SIAGIE (prueba). */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n) => `<svg class="i"><use href="#i-${n}"/></svg>`;

  const AI = window.LlenaFacilAI;
  const EXP = window.LlenaFacilExport;

  /* ---------------- Integración opcional con Deska SDK ---------------- */
  window.__DESKA_READY__ = false;
  if (window.deska && typeof window.deska.ready === 'function') {
    Promise.race([
      window.deska.ready().then(() => {
        window.__DESKA_READY__ = true;
        if (typeof window.deska.setTitle === 'function') {
          window.deska.setTitle('LlenaFácil Educativo · Perú').catch(() => {});
        }
      }),
      new Promise((r) => setTimeout(r, 1500)),
    ]).catch(() => {});
  }

  function deskaNotify(title, body) {
    if (window.deska && typeof window.deska.notify === 'function' && window.__DESKA_READY__) {
      window.deska.notify(title, body).catch(() => {});
    }
  }

  /* ---------------- Estado ---------------- */
  function cloneStudents(list) {
    return list.map((st) => ({
      ...st,
      doubt: st.doubt ? { ...st.doubt, options: st.doubt.options.map((o) => ({ ...o })) } : undefined,
      doubtResolved: false,
    }));
  }

  const S = {
    students: cloneStudents(STUDENTS),
    originals: cloneStudents(STUDENTS),
    status: STUDENTS.map((_, i) => (i < 2 ? 'ok' : 'new')), // 'ok' | 'pend' | 'new'
    rvIdx: 2,
    uploadedMode: null, // null | 'demo' | 'files'
    uploadedFiles: [],  // [{ file, name, previewUrl, ok, score, reason }]
    blurFixed: false,
    retakenCount: 0,
    docType: 'evaluacion',
    selectedFields: new Set(FIELD_GROUPS.filter((g) => g.defaultOn).map((g) => g.id)),
    corrections: new Set(),
    resolvedAlerts: [], // [{ tag, cls, text }]
    delivered: new Set(),
    current: null,
    ag: {
      pos: 1,
      saved: [0],
      order: AGENT_ORDER.slice(),
      fast: false,
      paused: false,
      manual: false,
      done: false,
      run: 0,
      reject: null,
      resolve: null,
    },
  };

  function getPendingDoubts() {
    const idxs = [];
    S.students.forEach((st, i) => {
      if (st.doubt && !st.doubtResolved) idxs.push(i);
    });
    return idxs;
  }

  function validate(st) {
    return AI.validateStudent(st, S.selectedFields);
  }

  function recordAlert(tag, cls, text) {
    if (!S.resolvedAlerts.some((a) => a.text === text)) {
      S.resolvedAlerts.push({ tag, cls, text });
    }
  }

  /* ---------------- Toast ---------------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastT);
    toastT = setTimeout(() => (t.hidden = true), 2800);
  }

  /* ---------------- Ficha escolar en papel (foto simulada Perú · MINEDU) ---------------- */
  const SCRIBBLE = '<svg class="scribble" viewBox="0 0 56 26" aria-hidden="true"><path d="M2 18c4-10 7 6 10-2s5-9 8 0 4 8 7-3 6-6 8 2 3 7 6-1 5-8 7-1" fill="none" stroke="#1f3f94" stroke-width="2.2" stroke-linecap="round"/><path d="M12 21c10-4 20-2 32-5" fill="none" stroke="#1f3f94" stroke-width="1.6" stroke-linecap="round" opacity=".75"/></svg>';

  function paperHTML(i, opts = {}) {
    const orig = S.originals[i] || S.students[i];
    const curr = S.students[i] || orig;

    if (orig && orig.previewUrl && !opts.forceSimulated) {
      return `<div class="real-photo-wrap">
        <img src="${esc(orig.previewUrl)}" alt="Foto del registro de ${esc(curr.nombre)}">
        <div class="real-photo-cap">Archivo real subido · ${esc(orig.sourceFileName || `Registro ${i + 1}`)}</div>
      </div>`;
    }

    const alerts = opts.marks ? validate(curr).map((a) => a.field) : [];
    const al = (...fs) => (opts.marks && fs.some((x) => alerts.includes(x)) ? ' alert' : '');
    const isDoubtField = (f) => opts.marks && orig.doubt && orig.doubt.field === f && !curr.doubtResolved;
    const c2Display = orig.doubt && orig.doubt.field === 'c2' ? SCRIBBLE : esc(orig.c2);
    const box = (k) => `<span class="pp-chk"><span class="pp-box">${orig.logro === k ? '<span class="hand x">x</span>' : ''}</span>${k}</span>`;

    return `<div class="paper">
      <div class="pp-head">
        <div><b>${esc(COURSE_META.institucion)}</b><small>Registro auxiliar de evaluación · EBR MINEDU (Perú)</small></div>
        <div class="pp-meta"><span class="pp-no">${esc(orig.codigo)}</span><span class="hand xs">${esc(COURSE_META.bimestre)}</span></div>
      </div>
      <p class="pp-sec">Datos del estudiante</p>
      <div class="pp-line${al('nombre')}"><span class="pp-lab">Apellidos y nombres</span><span class="hand">${esc(orig.nombre)}</span></div>
      <div class="pp-cols">
        <div class="pp-line${al('dni')}"><span class="pp-lab">DNI</span><span class="hand">${esc(orig.dni)}</span></div>
        <div class="pp-line"><span class="pp-lab">Grado</span><span class="hand">${esc(orig.grado)}</span></div>
        <div class="pp-line"><span class="pp-lab">Área</span><span class="hand">Com.</span></div>
      </div>
      <p class="pp-sec">Competencias · Escala vigesimal (0–20)</p>
      <div class="pp-grades${al('c1', 'c2', 'c3', 'promedio')}">
        <div><span class="pp-lab">C1 Oral</span><span class="hand">${esc(orig.c1)}</span></div>
        <div class="${isDoubtField('c2') ? 'doubt' : ''}"><span class="pp-lab">C2 Lectura</span><span class="hand">${c2Display}</span></div>
        <div><span class="pp-lab">C3 Escrit.</span><span class="hand">${esc(orig.c3)}</span></div>
        <div><span class="pp-lab">Promedio</span><span class="hand">${esc(orig.promedio)}</span></div>
      </div>
      <p class="pp-sec">Nivel de logro (RVM N.º 094-2020-MINEDU)</p>
      <div class="pp-logro-row${al('logro')}">
        <span class="pp-lab">Escala literal oficial</span>
        <div class="pp-tipo">${box('AD')}${box('A')}${box('B')}${box('C')}</div>
      </div>
      <p class="pp-sec">Control de asistencia (${COURSE_META.diasHabiles} días hábiles)</p>
      <div class="pp-asist${al('asistencias', 'faltas', 'tardanzas')}">
        <div><span class="pp-lab">Asistencias</span><span class="hand">${esc(orig.asistencias)}</span></div>
        <div><span class="pp-lab">Faltas</span><span class="hand">${esc(orig.faltas)}</span></div>
        <div><span class="pp-lab">Tardanzas</span><span class="hand">${esc(orig.tardanzas)}</span></div>
      </div>
      <p class="pp-sec">Conclusión descriptiva</p>
      <div class="pp-rx${al('conclusion')}"><span class="hand">${esc(orig.conclusion)}</span></div>
      <div class="pp-foot">
        <div class="pp-line"><span class="pp-lab">Obs.</span><span class="hand xs">${esc(orig.observacion)}</span></div>
        <div class="pp-sign"><span class="hand">A. López</span>Firma docente · Perú</div>
      </div>
    </div>`;
  }

  /* ---------------- Confirmación de duda (la IA nunca adivina notas) ---------------- */
  function doubtHTML(idx, ctx) {
    const st = S.students[idx];
    const d = st.doubt;
    if (!d) return '';
    if (st.doubtResolved) {
      return `<div class="doubt resolved">
        <div class="doubt-head">${icon('check')}<span>${esc(d.label)} confirmada por ti: <strong>${esc(st[d.field])}</strong> (Promedio ${esc(st.promedio)} · Logro ${esc(st.logro)})</span></div>
        <button type="button" class="btn btn-ghost js-doubt-undo" style="justify-self:start;padding:4px 8px">Cambiar</button>
      </div>`;
    }
    return `<div class="doubt" id="doubt-${ctx}">
      <div class="doubt-head">${icon('alert')}<span>${esc(d.prompt)}</span></div>
      <div><div class="crop"><span class="hand">${esc(d.handText)}</span>${SCRIBBLE}</div><p class="crop-cap">${esc(d.cropLabel)}</p></div>
      <div class="dose-opts" role="radiogroup" aria-label="${esc(d.label)}">
        ${d.options.map((o, k) => `<label class="dose-opt"><input type="radio" name="doubt-${ctx}" id="doubt-${ctx}-${k}" value="${esc(o.value)}"><span>${esc(o.label)}</span></label>`).join('')}
        <input class="dose-other" id="doubt-${ctx}-other" inputmode="numeric" placeholder="Otra (0–20)…" aria-label="Otra nota entre 0 y 20">
      </div>
      <p class="doubt-msg" id="doubt-msg-${ctx}" hidden>La IA nunca inventa una calificación. Elige la nota o usa «Saltar».</p>
    </div>`;
  }

  function resolveDoubt(idx, rawValue, onDone) {
    const val = String(rawValue || '').trim();
    const st = S.students[idx];
    if (!st || !st.doubt) return;
    if (['c1', 'c2', 'c3'].includes(st.doubt.field)) {
      const n = Number(val);
      if (!/^\d{1,2}$/.test(val) || n < 0 || n > 20) {
        toast('Ingresa una nota vigesimal válida entre 0 y 20');
        return;
      }
    }
    st[st.doubt.field] = val;
    st.doubtResolved = true;
    AI.recalcAverage(st);
    S.corrections.add(`${idx}:${st.doubt.field}`);
    recordAlert('Duda IA', 'tag-amber', `Ficha ${idx + 1} · ${st.nombre}: ${st.doubt.label} tachada, confirmada en ${val} (Logro ${st.logro})`);
    if (validate(st).length === 0) S.status[idx] = 'ok';
    onDone();
  }

  function bindDoubt(idx, root, onDone) {
    $$('.dose-opt input', root).forEach((r) => r.addEventListener('change', () => resolveDoubt(idx, r.value, onDone)));
    const other = $('.dose-other', root);
    if (other) {
      const go = () => { if (other.value.trim()) resolveDoubt(idx, other.value.trim(), onDone); };
      other.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      other.addEventListener('blur', go);
    }
    const undo = $('.js-doubt-undo', root);
    if (undo) {
      undo.addEventListener('click', () => {
        const st = S.students[idx];
        st.doubtResolved = false;
        st[st.doubt.field] = '';
        if (S.status[idx] === 'ok') S.status[idx] = 'pend';
        onDone();
      });
    }
  }

  /* ================= PANTALLAS ================= */

  /* ----- 0 · Bienvenida ----- */
  function enterBienvenida() {
    const sp = $('#stage-paper');
    if (sp && !sp.innerHTML) sp.innerHTML = paperHTML(2, { forceSimulated: true });
    setStoryStep(1);
  }
  function setStoryStep(n) {
    const st = $('#stage');
    if (!st) return;
    st.className = 'stage ' + [1, 2, 3, 4, 5].filter((k) => k <= n).map((k) => 's' + k).join(' ');
    $$('.sstep').forEach((li) => li.classList.toggle('active', +li.dataset.step === n));
  }
  function updateReadProgress() {
    if (S.current !== 'bienvenida') return;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#read-progress').style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
  }
  function bindStory() {
    $$('.js-scroll').forEach((b) => b.addEventListener('click', () => {
      const el = document.getElementById(b.dataset.target);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setStoryStep(+e.target.dataset.step); });
    }, { rootMargin: '-42% 0px -42% 0px' });
    $$('.sstep').forEach((li) => io.observe(li));
    window.addEventListener('scroll', updateReadProgress, { passive: true });
  }

  /* ----- 1 · Inicio ----- */
  function enterInicio() {
    $('#home-count').textContent = String(S.students.length);
  }

  /* ----- 2 · Subir (Real + Demo) ----- */
  function scaleThumbs() {
    $$('.thumb-img').forEach((b) => {
      const pp = $('.paper', b);
      if (pp) pp.style.transform = `scale(${b.clientWidth / 420})`;
    });
  }

  function renderThumbs(animate) {
    const box = $('#thumbs');
    if (S.uploadedMode === 'files') {
      box.innerHTML = S.uploadedFiles.map((f, i) => {
        const bad = !f.ok;
        const imgHtml = f.previewUrl
          ? `<img class="real-thumb" src="${esc(f.previewUrl)}" alt="${esc(f.name)}">`
          : paperHTML(i % S.originals.length, { forceSimulated: true });
        return `<div class="thumb${bad ? ' bad' : ''}" style="animation-delay:${animate ? i * 60 : 0}ms" data-i="${i}">
          <div class="thumb-img">${imgHtml}</div>
          ${bad ? `<div class="thumb-flag">${icon('alert')}<span>${esc(f.reason)}</span><button type="button" class="btn btn-amber js-accept-real" data-i="${i}">${icon('check')}Usar igual</button></div>` : ''}
          <div class="thumb-cap"><span title="${esc(f.name)}">${esc(f.name.slice(0, 14))}</span>${bad ? '<span style="color:var(--amber);font-weight:700">Revisar</span>' : `<span class="thumb-ok">${icon('check')}Lista</span>`}</div>
        </div>`;
      }).join('');
      const okCount = S.uploadedFiles.filter((f) => f.ok).length;
      const total = S.uploadedFiles.length;
      const badCount = total - okCount;
      $('#upload-status').innerHTML = badCount
        ? `<strong>${okCount} de ${total}</strong> fotos nítidas · ${badCount} con alerta del Agente Inspector`
        : `<strong>${total} de ${total}</strong> archivo(s) listos para los agentes`;
      $$('.js-accept-real', box).forEach((btn) => btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = +btn.dataset.i;
        S.uploadedFiles[idx].ok = true;
        S.retakenCount++;
        recordAlert('Foto', 'tag-amber', `Archivo «${S.uploadedFiles[idx].name}»: alerta de nitidez revisada por la docente`);
        renderThumbs(false);
        toast('Imagen marcada como lista');
      }));
      scaleThumbs();
      return;
    }

    // Modo demo 12 fichas peruanas
    box.innerHTML = S.students.map((st, i) => {
      const bad = st.blurry && !S.blurFixed;
      return `<div class="thumb${bad ? ' bad' : ''}" style="animation-delay:${animate ? i * 55 : 0}ms" data-i="${i}">
        <div class="thumb-img">${paperHTML(i, { forceSimulated: true })}</div>
        ${bad ? `<div class="thumb-flag">${icon('alert')}<span>Foto borrosa detectada por Agente Inspector</span><button type="button" class="btn btn-amber js-retake">${icon('refresh')}Volver a tomar</button></div>` : ''}
        <div class="thumb-cap"><span>Ficha ${i + 1}</span>${bad ? '<span style="color:var(--amber);font-weight:700">Borrosa</span>' : `<span class="thumb-ok">${icon('check')}Lista</span>`}</div>
      </div>`;
    }).join('');
    scaleThumbs();
    const total = S.students.length;
    const ready = S.blurFixed ? total : total - 1;
    $('#upload-status').innerHTML = S.blurFixed
      ? `<strong>${total} de ${total}</strong> fichas nítidas listas para leer`
      : `<strong>${ready} de ${total}</strong> listas · 1 foto borrosa (Agente Inspector)`;

    const rt = $('.js-retake', box);
    if (rt) {
      rt.addEventListener('click', (e) => {
        e.stopPropagation();
        const th = rt.closest('.thumb');
        th.classList.add('retaking');
        $('.thumb-flag span', th).textContent = 'Capturando foto nítida…';
        rt.remove();
        setTimeout(() => {
          S.blurFixed = true;
          S.retakenCount++;
          const blurred = S.students.find((x) => x.blurry);
          if (blurred) recordAlert('Foto', 'tag-amber', `Ficha 8 · ${blurred.nombre}: foto borrosa detectada por Agente Inspector y reemplazada`);
          renderThumbs(false);
          toast('Foto de la ficha 8 reemplazada con nitidez óptima');
        }, 750);
      });
    }
  }

  function loadDemoBatch() {
    S.uploadedMode = 'demo';
    S.uploadedFiles = [];
    S.students = cloneStudents(STUDENTS);
    S.originals = cloneStudents(STUDENTS);
    S.status = STUDENTS.map((_, i) => (i < 2 ? 'ok' : 'new'));
    S.rvIdx = 2;
    S.ag.order = AGENT_ORDER.slice();
    S.ag.pos = 1;
    S.ag.saved = [0];
    S.ag.done = false;
    $('#dropzone').classList.add('compact');
    $('#upload-result').hidden = false;
    renderThumbs(true);
    toast('Lote de 12 fichas escolares (Perú · MINEDU) cargado');
  }

  async function handleRealFiles(fileList) {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;
    toast(`Agente Inspector analizando ${arr.length} archivo(s)…`);
    const inspected = await Promise.all(arr.map(async (file) => {
      const q = await AI.inspectImageQuality(file);
      return { file, name: file.name, ...q };
    }));
    S.uploadedMode = 'files';
    S.uploadedFiles = inspected;
    $('#dropzone').classList.add('compact');
    $('#upload-result').hidden = false;
    renderThumbs(true);
    const bad = inspected.filter((f) => !f.ok).length;
    toast(bad ? `Agente Inspector detectó ${bad} imagen(es) con poca nitidez` : `${inspected.length} archivo(s) listos`);
  }

  function enterSubir() {
    const hasUpload = Boolean(S.uploadedMode);
    $('#dropzone').classList.toggle('compact', hasUpload);
    $('#upload-result').hidden = !hasUpload;
    if (hasUpload) renderThumbs(false);
  }

  /* ----- 3 · Propuesta (Plan de agentes + Drawer funcional) ----- */
  function renderFieldChips() {
    const html = FIELD_GROUPS
      .filter((g) => S.selectedFields.has(g.id))
      .flatMap((g) => g.chips.map((c) => `<span class="chip${g.extra ? ' added' : ''}">${esc(c)}</span>`))
      .join('');
    $('#field-chips').innerHTML = html || '<span class="muted">Selecciona al menos un grupo de campos.</span>';
  }

  function enterPropuesta() {
    const count = S.uploadedMode === 'files' ? S.uploadedFiles.length : S.students.length;
    const docObj = DOC_TYPES.find((d) => d.id === S.docType) || DOC_TYPES[0];
    $('#prop-title').textContent = `Detecté ${count} ${count === 1 ? 'documento' : 'documentos'} · ${docObj.label}`;
    $('#prop-time-manual').textContent = count <= 3 ? '~20 min' : '~1.5 horas';
    $('#prop-time-auto').textContent = count <= 3 ? '~2 min' : '~6 min';
    renderFieldChips();

    $('#drawer-checks').innerHTML = FIELD_GROUPS.map((g) =>
      `<label class="check"><input type="checkbox" id="${g.id}" ${S.selectedFields.has(g.id) ? 'checked' : ''}> ${esc(g.label)}</label>`
    ).join('');
    $('#f-tipo').innerHTML = DOC_TYPES.map((d) =>
      `<option value="${d.id}" ${d.id === S.docType ? 'selected' : ''}>${esc(d.label)}</option>`
    ).join('');
  }

  /* ----- 4 · Procesando (Orquestación de agentes) ----- */
  let procTimers = [];
  let procRunId = 0;

  async function enterProcesando() {
    const runId = ++procRunId;
    const items = $$('#proc-steps li');
    items.forEach((li) => (li.className = ''));

    const isRealUpload = S.uploadedMode === 'files' && S.uploadedFiles.length > 0;
    const count = isRealUpload ? S.uploadedFiles.length : S.students.length;
    $('#proc-title').textContent = `Coordinando agentes para ${count} ${count === 1 ? 'registro' : 'registros'}`;
    $('#scan-paper').innerHTML = isRealUpload && S.uploadedFiles[0].previewUrl
      ? `<img src="${esc(S.uploadedFiles[0].previewUrl)}" alt="Analizando foto">`
      : paperHTML(2, { forceSimulated: true });

    const apiUrl = AI.AIAgentClient.getApiUrl();
    const setStepState = (idx, note) => {
      items.forEach((li, k) => {
        li.className = k < idx ? 'done' : k === idx ? 'run' : '';
      });
      if (note) $('#proc-note').textContent = note;
    };

    // Si el usuario subió fotos reales Y configuró una API de IA real
    if (isRealUpload && apiUrl) {
      try {
        setStepState(0, 'Agente Inspector verificando fotos…');
        $('#proc-msg-0').textContent = `${count} archivo(s) validados en calidad`;
        await new Promise((r) => setTimeout(r, 400));
        if (procRunId !== runId) return;

        setStepState(1, `Agente Lector consultando API IA (${apiUrl})…`);
        $('#proc-msg-1').textContent = 'Extrayendo campos estructurados (JSON Schema Perú)';
        const extracted = await AI.AIAgentClient.analyzeWithAPI({
          files: S.uploadedFiles,
          docType: S.docType,
          selectedFields: S.selectedFields,
        });
        if (procRunId !== runId) return;

        S.students = cloneStudents(extracted);
        S.originals = cloneStudents(extracted);
        S.originals.forEach((o, i) => {
          if (S.uploadedFiles[i]) {
            o.previewUrl = S.uploadedFiles[i].previewUrl;
            o.sourceFileName = S.uploadedFiles[i].name;
          }
        });
        S.status = S.students.map(() => 'new');
        S.rvIdx = 0;
        S.ag.order = S.students.map((_, i) => i);
        S.ag.pos = 0;
        S.ag.saved = [];
        S.ag.done = false;

        setStepState(2, 'Agente Validador verificando reglas MINEDU / RENIEC…');
        await new Promise((r) => setTimeout(r, 500));
        if (procRunId !== runId) return;

        setStepState(3, 'Agente Generador armando vistas y documentos…');
        await new Promise((r) => setTimeout(r, 450));
        if (procRunId !== runId) return;

        items.forEach((li) => (li.className = 'done'));
        $('#proc-note').textContent = 'Extracción completada con API IA. Pasando a revisión humana.';
        deskaNotify('LlenaFácil Educativo', `${S.students.length} registros extraídos y validados.`);
        procTimers.push(setTimeout(() => { if (S.current === 'procesando') location.hash = 'revision'; }, 700));
        return;
      } catch (err) {
        toast(`No se pudo conectar con la API (${err.message}). Continuando en modo demo.`);
      }
    }

    // Si el usuario subió archivos reales sin API configurada, adjunta sus fotos a los registros demo para probar todo el flujo
    if (isRealUpload && !apiUrl) {
      const subset = cloneStudents(STUDENTS.slice(0, Math.min(S.uploadedFiles.length, STUDENTS.length)));
      subset.forEach((st, i) => {
        st.previewUrl = S.uploadedFiles[i].previewUrl;
        st.sourceFileName = S.uploadedFiles[i].name;
      });
      S.students = cloneStudents(subset);
      S.originals = cloneStudents(subset);
      S.status = S.students.map(() => 'new');
      S.rvIdx = 0;
      S.ag.order = S.students.map((_, i) => i);
      S.ag.pos = 0;
      S.ag.saved = [];
      S.ag.done = false;
    }

    // Animación coordinada de los 4 agentes
    const msgs = [
      'Agente Inspector confirmó la nitidez del lote.',
      'Agente Lector extrajo nombres, DNI, notas y conclusiones.',
      'Agente Validador verificó DNI de 8 dígitos y escala MINEDU.',
      'Agente Generador dejó listos CSV SIAGIE, Word y PDF.',
    ];
    const stepMs = 950;
    items.forEach((li, k) => {
      procTimers.push(setTimeout(() => {
        setStepState(k, msgs[k]);
      }, k * stepMs));
    });
    procTimers.push(setTimeout(() => {
      items.forEach((li) => (li.className = 'done'));
      const doubts = getPendingDoubts().length;
      const valIssues = S.students.filter((st) => validate(st).length > 0).length;
      const attention = doubts + valIssues;
      $('#proc-note').textContent = attention
        ? `${attention} ${attention === 1 ? 'registro necesita' : 'registros necesitan'} tu mirada. Lo demás está listo.`
        : 'Todo validado sin alertas. Pasando a revisión.';
      deskaNotify('LlenaFácil Educativo', 'Los agentes terminaron de leer y validar tu lote escolar.');
    }, 4 * stepMs));
    procTimers.push(setTimeout(() => {
      if (S.current === 'procesando') {
        const firstAttention = S.students.findIndex((st) => (st.doubt && !st.doubtResolved) || validate(st).length > 0);
        if (firstAttention >= 0) S.rvIdx = firstAttention;
        location.hash = 'revision';
      }
    }, 4 * stepMs + 800));
  }

  function leaveProcesando() {
    procRunId++;
    procTimers.forEach(clearTimeout);
    procTimers = [];
  }

  /* ----- 5 · Revisión humana (dinámica según campos activos) ----- */
  function getReviewFields() {
    const on = (id) => S.selectedFields.has(id);
    const fields = [];
    if (on('f-identidad')) {
      fields.push(
        { sec: 'Datos del estudiante (RENIEC / SIAGIE)' },
        { k: 'nombre', l: 'Apellidos y nombres', span: 4 },
        { k: 'grado', l: 'Grado y sección', span: 2 },
        { k: 'dni', l: 'DNI (8 dígitos)', span: 3, mono: 1, num: 1 },
        { k: 'codigo', l: 'Código estudiante SIAGIE', span: 3, mono: 1 },
      );
    }
    if (on('f-competencias')) {
      fields.push(
        { sec: 'Competencias de Comunicación (escala 0–20)' },
        { k: 'c1', l: 'C1 · Oral (0–20)', span: 1, mono: 1, num: 1 },
        { k: 'c2', l: 'C2 · Lectura (0–20)', span: 2, mono: 1, num: 1, mayDoubt: true },
        { k: 'c3', l: 'C3 · Escritura (0–20)', span: 1, mono: 1, num: 1 },
        { k: 'promedio', l: 'Promedio', span: 2, mono: 1, num: 1 },
        { special: 'doubtBox' },
      );
    }
    if (on('f-logro')) {
      fields.push(
        { sec: 'Nivel de logro oficial (RVM N.º 094-2020-MINEDU)' },
        { special: 'logro' },
      );
    }
    if (on('f-asistencia')) {
      fields.push(
        { sec: `Control de asistencia (${COURSE_META.diasHabiles} días hábiles)` },
        { k: 'asistencias', l: 'Asistencias', span: 2, mono: 1, num: 1 },
        { k: 'faltas', l: 'Faltas', span: 2, mono: 1, num: 1 },
        { k: 'tardanzas', l: 'Tardanzas', span: 2, mono: 1, num: 1 },
      );
    }
    if (on('f-conclusion')) {
      fields.push(
        { sec: 'Conclusión descriptiva pedagógica' },
        { k: 'conclusion', l: 'Conclusión descriptiva (obligatoria si logro es C)', span: 6, textarea: true },
      );
    }
    if (on('f-observacion')) {
      fields.push({ k: 'observacion', l: 'Observación / citación a apoderado', span: 6 });
    }
    if (on('f-apoderado')) {
      fields.push({ k: 'apoderadoTel', l: 'Teléfono del apoderado', span: 3, mono: 1 });
    }
    if (on('f-conducta')) {
      fields.push({ k: 'conducta', l: 'Comportamiento en aula', span: 3 });
    }
    return fields;
  }

  function renderReview() {
    if (S.rvIdx >= S.students.length) S.rvIdx = 0;
    const i = S.rvIdx;
    const st = S.students[i];
    const total = S.students.length;

    $('#rv-title').textContent = `Estudiante ${i + 1} de ${total} · ${st.nombre}`;
    $('#rv-photo-label').textContent = st.previewUrl ? 'Foto real subida por ti' : 'Foto del registro auxiliar (Perú · MINEDU)';
    $('#rv-segments').innerHTML = S.status.map((status, k) =>
      `<button type="button" class="seg${status === 'ok' ? ' ok' : status === 'pend' ? ' pend' : ''}${k === i ? ' cur' : ''}" data-k="${k}" aria-label="Estudiante ${k + 1}"></button>`
    ).join('');
    $$('#rv-segments .seg').forEach((b) => b.addEventListener('click', () => { S.rvIdx = +b.dataset.k; renderReview(); }));
    $('#rv-paper').innerHTML = paperHTML(i, { marks: true });

    const hasDoubt = Boolean(st.doubt);
    const fields = getReviewFields();

    const fieldHTML = (f) => {
      if (f.sec) return `<p class="f-sec">${esc(f.sec)}</p>`;
      if (f.special === 'doubtBox') {
        return hasDoubt ? `<div class="span6">${doubtHTML(i, 'rv')}</div>` : '';
      }
      if (f.special === 'logro') {
        return `<div class="field span6" data-f="logro">
          <span><span>Nivel de logro sugerido</span><b class="conf conf-${st.conf}">Confianza ${st.conf}</b></span>
          <div class="seg-ctrl" role="radiogroup" aria-label="Nivel de logro MINEDU">
            ${Object.keys(NIVEL_LOGRO).map((k) =>
              `<label><input type="radio" name="rv-logro" id="rv-logro-${k}" value="${k}"${st.logro === k ? ' checked' : ''}><span><b>${k}</b> · ${NIVEL_LOGRO[k]}</span></label>`
            ).join('')}
          </div>
        </div>`;
      }
      const isFieldDoubt = f.mayDoubt && hasDoubt && st.doubt.field === f.k;
      const extraCls = isFieldDoubt ? (st.doubtResolved ? ' is-green' : ' is-amber') : '';
      const badge = isFieldDoubt && !st.doubtResolved ? ' <b class="conf conf-media">Tachón · confirmar</b>' : '';
      if (f.textarea) {
        return `<label class="field span${f.span || 6}${extraCls}" data-f="${f.k}"><span>${esc(f.l)}${badge}</span><textarea id="rv-${f.k}" data-k="${f.k}" rows="2">${esc(st[f.k])}</textarea></label>`;
      }
      return `<label class="field span${f.span || 1}${f.mono ? ' mono' : ''}${extraCls}" data-f="${f.k}"><span>${esc(f.l)}${badge}</span><input id="rv-${f.k}" data-k="${f.k}" value="${esc(st[f.k])}"${f.num ? ' inputmode="numeric"' : ''}></label>`;
    };

    $('#rv-form').innerHTML = `
      <div class="validator" id="rv-validator"></div>
      <div class="f-grid">${fields.map(fieldHTML).join('')}</div>
      <div class="form-actions">
        <span class="hint">${i + 1 < total ? `Siguiente: estudiante ${i + 2}` : 'Es el último estudiante'}</span>
        <div class="row-gap">
          <button type="button" class="btn btn-secondary" id="rv-skip">Saltar</button>
          <button type="submit" class="btn btn-primary" id="rv-confirm">${icon('check')}Confirmar registro</button>
        </div>
      </div>`;

    if (hasDoubt) {
      bindDoubt(i, $('#rv-form'), () => {
        renderReview();
        if (S.students[i].doubtResolved) toast('Calificación confirmada y promedio actualizado');
      });
    }

    $$('#rv-form [data-k]').forEach((el) => el.addEventListener('input', () => {
      const k = el.dataset.k;
      const prevAlerts = validate(st).map((a) => a.field);
      st[k] = el.value.trim();
      S.corrections.add(`${i}:${k}`);
      if (['c1', 'c2', 'c3'].includes(k)) {
        if (st.doubt && st.doubt.field === k && /^\d{1,2}$/.test(st[k]) && Number(st[k]) <= 20) {
          st.doubtResolved = true;
        }
        AI.recalcAverage(st);
        const promEl = $('#rv-promedio');
        if (promEl) promEl.value = st.promedio;
        const logroRadio = $(`#rv-logro-${st.logro}`);
        if (logroRadio) logroRadio.checked = true;
      }
      const nextAlerts = validate(st).map((a) => a.field);
      if (prevAlerts.includes('dni') && !nextAlerts.includes('dni')) {
        recordAlert('Validador', 'tag-red', `Ficha ${i + 1} · ${st.nombre}: DNI de 7 dígitos corregido a ${st.dni}`);
      }
      refreshValidator();
      if (['dni', 'c1', 'c2', 'c3', 'promedio', 'asistencias', 'faltas', 'tardanzas', 'conclusion'].includes(k)) {
        $('#rv-paper').innerHTML = paperHTML(i, { marks: true });
      }
    }));

    $$('input[name="rv-logro"]').forEach((r) => r.addEventListener('change', () => {
      st.logro = r.value;
      S.corrections.add(`${i}:logro`);
      refreshValidator();
    }));

    $('#rv-skip').addEventListener('click', () => {
      S.status[i] = (hasDoubt && !st.doubtResolved) || validate(st).length ? 'pend' : (S.status[i] === 'ok' ? 'ok' : 'pend');
      nextFicha();
    });

    refreshValidator();
  }

  function refreshValidator() {
    const st = S.students[S.rvIdx];
    const alerts = validate(st);
    $('#rv-validator').innerHTML = alerts.length
      ? alerts.map((a) => `<div class="v-item red">${icon('alert')}<span><strong>Agente Validador:</strong> ${esc(a.msg)}</span></div>`).join('')
      : `<div class="v-item ok">${icon('check')}<span>Agente Validador: DNI, notas (0–20), nivel de logro MINEDU y asistencia correctos.</span></div>`;
    $$('#rv-form .field').forEach((f) => f.classList.toggle('is-red', alerts.some((a) => a.field === f.dataset.f)));
  }

  function confirmFicha(e) {
    e.preventDefault();
    const i = S.rvIdx;
    const st = S.students[i];
    if (st.doubt && !st.doubtResolved) {
      const d = $('#doubt-rv');
      if (d) { d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); }
      const msg = $('#doubt-msg-rv');
      if (msg) msg.hidden = false;
      return;
    }
    const alerts = validate(st);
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
    for (let k = S.rvIdx + 1; k < S.students.length; k++) {
      if (S.status[k] !== 'ok') {
        S.rvIdx = k;
        renderReview();
        window.scrollTo({ top: 0 });
        return;
      }
    }
    location.hash = 'salida';
  }

  function finishReview() {
    S.students.forEach((st, idx) => {
      if (st.demoFixDni && validate(st).some((a) => a.field === 'dni')) {
        st.dni = st.demoFixDni;
        recordAlert('Validador', 'tag-red', `Ficha ${idx + 1} · ${st.nombre}: DNI de 7 dígitos corregido a ${st.dni}`);
      }
      S.status[idx] = (st.doubt && !st.doubtResolved) ? 'pend' : 'ok';
    });
  }

  /* ----- 6 · Salida (Opción A · MVP Real + Opción B · SIAGIE Beta) ----- */
  function renderSalida() {
    const pendingIdxs = getPendingDoubts();
    const pending = pendingIdxs.length;
    const total = S.students.length;

    $('#out-summary').textContent = `${total} registros revisados · ${pending ? `${pending} duda pendiente` : 'todo listo para entregar'}`;
    $('#out-warning').hidden = !pending;
    $('#out-ok').hidden = !!pending;

    if (pending) {
      const firstSt = S.students[pendingIdxs[0]];
      $('#out-warning-text').innerHTML = `<strong>Falta confirmar ${esc(firstSt.doubt.label)} de ${esc(firstSt.nombre)}.</strong> La IA nunca adivina calificaciones.`;
    }

    const b = $('#out-b');
    const wasLocked = b.classList.contains('locked');
    b.classList.toggle('locked', !!pending);
    b.classList.toggle('unlocked', !pending);
    b.setAttribute('aria-disabled', String(!!pending));
    $('#btn-go-agent').disabled = !!pending;
    $('#lock-badge').className = 'lock-badge' + (pending ? '' : ' on');
    $('#lock-badge').innerHTML = pending ? `${icon('lock')}Bloqueada` : `${icon('check')}Lista`;
    $('#lock-reason').textContent = pending
      ? 'Se activa cuando confirmes la calificación pendiente.'
      : 'Todo confirmado. Puedes probar la captura asistida en SIAGIE.';
    if (wasLocked && !pending && S.current === 'salida') toast('Calificación confirmada · Todas las salidas activadas');
  }

  function openDoubtModal(afterResolve) {
    const pendingIdxs = getPendingDoubts();
    if (!pendingIdxs.length) {
      if (afterResolve) afterResolve();
      return;
    }
    const idx = pendingIdxs[0];
    const st = S.students[idx];
    $('#doubt-modal-title').textContent = `Confirmar nota · ${st.nombre}`;
    const body = $('#doubt-modal-body');
    body.innerHTML = `<p class="muted">Registro escolar de <strong>${esc(st.nombre)}</strong> (${esc(st.grado)}):</p>${doubtHTML(idx, 'modal')}`;
    $('#doubt-modal').hidden = false;
    bindDoubt(idx, body, () => {
      body.innerHTML = doubtHTML(idx, 'modal');
      setTimeout(() => {
        $('#doubt-modal').hidden = true;
        renderSalida();
        if (afterResolve && getPendingDoubts().length === 0) afterResolve();
      }, 550);
    });
  }

  async function runExport(kind) {
    if (getPendingDoubts().length > 0) {
      toast('Confirma primero la calificación dudosa antes de generar el documento oficial');
      openDoubtModal(() => runExport(kind));
      return;
    }
    finishReview();
    if (kind === 'csv') {
      const ok = await EXP.exportCSV(S.students, COURSE_META, S.selectedFields);
      if (ok) {
        S.delivered.add('Excel / CSV (SIAGIE)');
        toast('CSV para SIAGIE descargado');
        deskaNotify('Archivo listo', 'Registro_Evaluacion_SIAGIE_3B.csv guardado.');
      }
    } else if (kind === 'word') {
      const ok = await EXP.exportWord(S.students, COURSE_META, S.selectedFields);
      if (ok) {
        S.delivered.add('Word (.doc · MINEDU)');
        toast('Documento Word (.doc) descargado');
        deskaNotify('Archivo listo', 'Registro_Evaluacion_MINEDU_3B.doc guardado.');
      }
    } else if (kind === 'pdf') {
      const ok = await EXP.exportPDF(S.students, COURSE_META, S.selectedFields);
      if (ok) {
        S.delivered.add('PDF oficial MINEDU');
        toast('PDF oficial descargado');
        deskaNotify('Archivo listo', 'Registro_Evaluacion_MINEDU_3B.pdf guardado.');
      }
    }
  }

  /* ----- 7 · Agente en vivo (SIAGIE entorno de prueba) ----- */
  const AG = S.ag;
  const bv = () => $('#bv');
  const edFields = ['ed-nombre', 'ed-dni', 'ed-codigo', 'ed-c1', 'ed-c2', 'ed-c3', 'ed-logro', 'ed-asist', 'ed-conclusion', 'ed-obs'];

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
    c.style.transitionDuration = AG.fast ? '.1s' : '.34s';
    c.style.transform = `translate(${x}px, ${y}px)`;
    await sleep(AG.fast ? 100 : 370, id);
  }
  async function click(id) {
    const c = $('#fake-cursor');
    c.classList.remove('click'); void c.getBoundingClientRect(); c.classList.add('click');
    await sleep(AG.fast ? 40 : 130, id);
  }
  async function typeInto(fid, text, id) {
    const el = $('#' + fid);
    if (!el) return;
    await moveCursor(el, id);
    await click(id);
    el.classList.add('typing');
    el.value = '';
    const str = String(text ?? '');
    if (AG.fast) {
      el.value = str;
      await sleep(35, id);
    } else {
      for (const ch of str) { el.value += ch; await sleep(12, id); }
    }
    el.classList.remove('typing');
    el.classList.add('filled');
  }
  function setStep(k) {
    $$('#ag-steps li').forEach((li, n) => (li.className = n < k ? 'done' : n === k ? 'cur' : ''));
  }
  function clearForm() {
    edFields.forEach((f) => { const el = $('#' + f); if (el) { el.value = ''; el.classList.remove('filled', 'typing'); } });
  }
  function updateSide() {
    const total = AG.order.length;
    const pi = AG.order[Math.min(AG.pos, total - 1)];
    $('#ag-count').textContent = AG.done ? `${total} de ${total} guardados` : `Estudiante ${AG.pos + 1} de ${total}`;
    $('#ag-name').textContent = AG.done ? 'Todos registrados en SIAGIE (prueba)' : S.students[pi].nombre;
    $('#ag-log').innerHTML = AG.saved.slice().reverse().map((k) => `<li>${icon('check')}<span>${esc(S.students[k].nombre)}</span></li>`).join('');
    const pill = $('#ag-pill');
    pill.className = 'pill pill-live' + (AG.done ? ' done' : AG.manual ? ' manual' : AG.paused ? ' paused' : '');
    pill.innerHTML = `<span class="pulse"></span>${AG.done ? 'Terminado' : AG.manual ? 'Control manual' : AG.paused ? 'En pausa' : 'Capturando'}`;
    $('#btn-pause').innerHTML = AG.paused ? `${icon('play')}<span>Continuar</span>` : `${icon('pause')}<span>Pausar</span>`;
    $('#btn-pause').disabled = AG.done || AG.manual;
    $('#btn-control').disabled = AG.done || AG.manual;
    const remaining = total - AG.saved.length;
    const after = $('#agent-after');
    after.hidden = !(AG.done || (AG.saved.length >= Math.min(3, total) && !AG.fast && remaining > 0));
    $('#after-text').textContent = AG.done
      ? `Listo: ${total} de ${total} estudiantes guardados.`
      : `${AG.saved.length} de ${total} guardados. ¿Sigo con los demás sin preguntarte?`;
    $('#btn-fast').hidden = AG.done || remaining <= 0;
    $('#btn-fast').textContent = `Guardar los ${remaining} restantes sin preguntar`;
    $('#done-banner-title').textContent = `${total} de ${total} estudiantes guardados en SIAGIE (prueba)`;
    $('#done-banner').hidden = !AG.done;
  }
  function hcToast(msg) {
    const t = $('#hc-toast');
    $('span', t).textContent = msg;
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(hcToast.t);
    hcToast.t = setTimeout(() => (t.hidden = true), AG.fast ? 550 : 1500);
  }

  async function agentLoop() {
    const id = ++AG.run;
    const total = AG.order.length;
    try {
      while (AG.pos < total) {
        const pi = AG.order[AG.pos];
        const st = S.students[pi];
        updateSide();
        clearForm();
        setStep(0);
        await sleep(AG.fast ? 110 : 450, id);
        setStep(1);
        await typeInto('ed-nombre', st.nombre, id);
        await typeInto('ed-dni', st.dni, id);
        await typeInto('ed-codigo', st.codigo, id);
        setStep(2);
        await typeInto('ed-c1', st.c1, id);
        await typeInto('ed-c2', st.c2, id);
        await typeInto('ed-c3', st.c3, id);
        setStep(3);
        await typeInto('ed-logro', `${st.promedio} · ${st.logro} (${NIVEL_LOGRO[st.logro] || ''})`, id);
        setStep(4);
        await typeInto('ed-asist', `${st.asistencias} A / ${st.faltas} F / ${st.tardanzas} T`, id);
        await typeInto('ed-conclusion', st.conclusion, id);
        await typeInto('ed-obs', st.observacion, id);
        setStep(5);

        const save = $('#hc-save');
        await moveCursor(save, id);
        if (!AG.fast) {
          const short = st.nombre.split(' ').slice(0, 2).join(' ');
          $('#cb-text').textContent = `¿Guardar calificaciones de ${short}?`;
          $('#cb-ok span').textContent = `Confirmar y guardar ${short}`;
          $('#confirm-bar').hidden = false;
          $('#confirm-bar').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          await new Promise((res, rej) => { AG.resolve = res; AG.reject = rej; });
          AG.resolve = AG.reject = null;
          $('#confirm-bar').hidden = true;
        }
        await click(id);
        save.classList.add('pressed');
        await sleep(AG.fast ? 70 : 320, id);
        save.classList.remove('pressed');
        hcToast(`Registro de ${st.nombre} guardado`);
        AG.saved.push(pi);
        AG.pos++;
        updateSide();
        await sleep(AG.fast ? 140 : 650, id);
      }
      AG.done = true;
      S.delivered.add('SIAGIE (entorno de prueba)');
      setStep(6);
      clearForm();
      $('#fake-cursor').style.transform = 'translate(520px, 440px)';
      updateSide();
      toast(`${total} estudiantes registrados en SIAGIE (entorno de prueba)`);
      deskaNotify('Captura finalizada', `${total} estudiantes guardados en SIAGIE (prueba).`);
    } catch (e) {
      if (e !== 'cancel') throw e;
    }
  }

  function setManual(on) {
    AG.manual = on;
    $('.hc').classList.toggle('editable', on);
    edFields.forEach((f) => { const el = $('#' + f); if (el) el.readOnly = !on; });
    $('#fake-cursor').style.opacity = on ? '0' : '1';
    $('#control-banner').hidden = !on;
  }

  function enterAgente() {
    if (getPendingDoubts().length > 0) {
      toast('Primero confirma la calificación pendiente antes de iniciar el agente');
      location.hash = 'salida';
      return;
    }
    finishReview();
    setManual(false);
    AG.paused = false;
    if (AG.done) { setStep(6); updateSide(); return; }
    updateSide();
    agentLoop();
  }
  function leaveAgente() { cancelAgent(); setManual(false); }

  /* ----- 8 · Comprobante (100% dinámico) ----- */
  function getNowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return {
      date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    };
  }

  function buildReceiptSummary() {
    const now = getNowStamp();
    const alerts = S.resolvedAlerts.slice();
    if (!alerts.length) {
      alerts.push({ tag: 'Validación', cls: 'tag-green', text: `Lote de ${S.students.length} estudiantes verificado bajo reglas RVM N.º 094-2020-MINEDU sin errores pendientes.` });
    }
    const delivered = Array.from(S.delivered);
    if (delivered.length) {
      alerts.push({ tag: 'Entrega', cls: 'tag-green', text: `Entregables generados: ${delivered.join(' · ')}` });
    }
    return {
      meta: COURSE_META,
      timestamp: `${now.date} · ${now.time}`,
      timeOnly: now.time,
      totalRecords: S.students.length,
      correctionsCount: S.corrections.size,
      alerts,
      delivered,
    };
  }

  function renderComprobante() {
    finishReview();
    const sum = buildReceiptSummary();
    const docObj = DOC_TYPES.find((d) => d.id === S.docType) || DOC_TYPES[0];
    $('#rc-meta').textContent = `Comprobante · ${sum.timestamp}`;
    $('#rc-headline').textContent = sum.totalRecords >= 8
      ? 'Devolviste más de 1 hora a tus estudiantes'
      : `Procesaste ${sum.totalRecords} ${sum.totalRecords === 1 ? 'registro' : 'registros'} en minutos`;
    $('#rc-total').textContent = String(sum.totalRecords);
    $('#rc-corrected').textContent = String(sum.correctionsCount);
    $('#rc-alerts-count').textContent = String(S.resolvedAlerts.length);
    $('#rc-outputs-count').textContent = String(Math.max(sum.delivered.length, 1));
    $('#rc-time').textContent = sum.timeOnly;
    $('#rc-recipe-name').textContent = docObj.label;

    $('#rc-alert-list').innerHTML = sum.alerts.map((a) =>
      `<li><span class="tag ${a.cls}">${esc(a.tag)}</span><span>${esc(a.text)}</span></li>`
    ).join('');
  }

  /* ----- 9 · Mis plantillas ----- */
  function renderPlantillas() {
    const grid = $('#recipes-grid');
    grid.innerHTML = DEFAULT_RECIPES.map((r) => `
      <article class="card recipe">
        <div class="recipe-top"><span class="recipe-icon">${icon('file')}</span><span class="pill">Usada ${r.uses} veces</span></div>
        <h3>${esc(r.title)}</h3>
        <p class="muted">${esc(r.fieldsText)}</p>
        <p class="recipe-meta">Salida: ${esc(r.output)} · Último uso: ${esc(r.lastUsed)}</p>
        <button type="button" class="btn ${r.primary ? 'btn-primary' : 'btn-secondary'} btn-block js-use-recipe" data-doc="${r.docType}">Usar esta plantilla</button>
      </article>
    `).join('') + `
      <button type="button" class="card recipe recipe-new" id="btn-new-recipe">
        <span class="recipe-icon">${icon('plus')}</span>
        <h3>Nueva plantilla escolar</h3>
        <p class="muted">Sube 1 o 2 fotos de un formato nuevo de tu colegio y el Agente Lector detectará sus campos automáticamente.</p>
      </button>`;

    $$('.js-use-recipe', grid).forEach((btn) => btn.addEventListener('click', () => {
      S.docType = btn.dataset.doc;
      toast('Plantilla educativa seleccionada');
      location.hash = 'subir';
    }));
    const newBtn = $('#btn-new-recipe');
    if (newBtn) newBtn.addEventListener('click', () => {
      toast('Sube una foto del nuevo formato escolar para detectarlo');
      location.hash = 'subir';
    });
  }

  /* ---------------- API IA Config UI ---------------- */
  function refreshApiBadge() {
    const url = AI.AIAgentClient.getApiUrl();
    const btn = $('#btn-api-config');
    btn.classList.toggle('is-live', Boolean(url));
    $('#api-status-label').textContent = url ? 'API IA conectada' : 'Modo demo';
  }

  /* ================= ROUTER ================= */
  const enter = {
    bienvenida: enterBienvenida,
    inicio: enterInicio,
    subir: enterSubir,
    propuesta: enterPropuesta,
    procesando: enterProcesando,
    revision: renderReview,
    salida: renderSalida,
    agente: enterAgente,
    comprobante: renderComprobante,
    plantillas: renderPlantillas,
  };
  const leave = { procesando: leaveProcesando, agente: leaveAgente };

  function route() {
    const raw = location.hash.slice(1);
    const id = SCREENS.some((s) => s.id === raw) ? raw : 'bienvenida';
    if (S.current && leave[S.current]) leave[S.current]();
    S.current = id;
    document.body.classList.toggle('on-welcome', id === 'bienvenida');
    $$('.screen').forEach((s) => s.classList.toggle('active', s.dataset.screen === id));
    $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === id));
    $$('.m-item').forEach((a) => a.classList.toggle('active', a.dataset.id === id));
    const sc = SCREENS.find((s) => s.id === id);
    document.title = `${sc.name} · LlenaFácil Educativo`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (enter[id]) enter[id]();
    updateReadProgress();
  }

  /* ================= EVENTOS ================= */
  function bind() {
    bindStory();

    // Subir (archivos reales + cámara + lote demo Perú)
    const dz = $('#dropzone');
    const fileInput = $('#file-input');
    const camInput = $('#camera-input');

    dz.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      fileInput.click();
    });
    dz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    $('#btn-pick').addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
    $('#btn-camera').addEventListener('click', (e) => { e.stopPropagation(); camInput.click(); });
    $('#btn-demo-batch').addEventListener('click', (e) => { e.stopPropagation(); loadDemoBatch(); });

    fileInput.addEventListener('change', () => { handleRealFiles(fileInput.files); fileInput.value = ''; });
    camInput.addEventListener('change', () => { handleRealFiles(camInput.files); camInput.value = ''; });

    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        handleRealFiles(e.dataTransfer.files);
      }
    });
    $('#btn-reset-upload').addEventListener('click', () => {
      S.uploadedMode = null;
      S.uploadedFiles = [];
      S.blurFixed = false;
      enterSubir();
    });
    window.addEventListener('resize', scaleThumbs);

    // Propuesta: drawer funcional
    const drawer = $('#drawer');
    $('#btn-change').addEventListener('click', () => (drawer.hidden = false));
    $('#drawer-close').addEventListener('click', () => (drawer.hidden = true));
    drawer.addEventListener('click', (e) => { if (e.target === drawer) drawer.hidden = true; });
    $('#drawer-save').addEventListener('click', () => {
      const next = new Set();
      FIELD_GROUPS.forEach((g) => {
        const el = $('#' + g.id);
        if (el && el.checked) next.add(g.id);
      });
      if (!next.size) {
        toast('Mantén al menos un grupo de campos activo');
        return;
      }
      S.selectedFields = next;
      S.docType = $('#f-tipo').value;
      enterPropuesta();
      drawer.hidden = true;
      toast('Campos y tipo de documento actualizados');
    });

    // Revisión
    $('#rv-form').addEventListener('submit', confirmFicha);
    $('#btn-to-summary').addEventListener('click', finishReview);

    // Salida (Opción A · MVP real + Opción B · SIAGIE beta)
    $('#btn-confirm-now').addEventListener('click', () => openDoubtModal());
    $('#doubt-close').addEventListener('click', () => ($('#doubt-modal').hidden = true));
    $('#doubt-modal').addEventListener('click', (e) => { if (e.target.id === 'doubt-modal') e.currentTarget.hidden = true; });

    $('#btn-dl-csv').addEventListener('click', () => runExport('csv'));
    $('#btn-dl-word').addEventListener('click', () => runExport('word'));
    $('#btn-dl-pdf').addEventListener('click', () => runExport('pdf'));

    $('#btn-go-agent').addEventListener('click', () => {
      if (getPendingDoubts().length === 0) location.hash = 'agente';
    });
    $('#out-b').addEventListener('click', (e) => {
      if (getPendingDoubts().length === 0 && !e.target.closest('button')) location.hash = 'agente';
    });

    // Agente SIAGIE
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

    // Comprobante: descargas reales
    $('#btn-rc-pdf').addEventListener('click', async () => {
      const ok = await EXP.exportReceiptPDF(buildReceiptSummary());
      if (ok) toast('Comprobante PDF descargado');
    });
    $('#btn-rc-csv').addEventListener('click', () => runExport('csv'));
    $('#btn-rc-word').addEventListener('click', () => runExport('word'));

    // Modal API IA
    const apiModal = $('#api-modal');
    $('#btn-api-config').addEventListener('click', () => {
      $('#api-url-input').value = AI.AIAgentClient.getApiUrl();
      apiModal.hidden = false;
    });
    $('#api-close').addEventListener('click', () => (apiModal.hidden = true));
    apiModal.addEventListener('click', (e) => { if (e.target === apiModal) apiModal.hidden = true; });
    $('#api-clear').addEventListener('click', async () => {
      await AI.AIAgentClient.setApiUrl('');
      refreshApiBadge();
      apiModal.hidden = true;
      toast('Modo demo local activado');
    });
    $('#api-save').addEventListener('click', async () => {
      const url = $('#api-url-input').value.trim();
      await AI.AIAgentClient.setApiUrl(url);
      refreshApiBadge();
      apiModal.hidden = true;
      toast(url ? 'Endpoint de API IA guardado' : 'Modo demo local activado');
    });

    // Menú de presentación
    const fab = $('#menu-fab');
    const panel = $('#menu-panel');
    $('#menu-list').innerHTML = SCREENS.map((s, k) =>
      `<li><a class="m-item" data-id="${s.id}" href="#${s.id}"><span>${k + 1}</span>${s.name}<small>#${s.id}</small></a></li>`
    ).join('');
    const toggleMenu = (open) => { panel.hidden = !open; fab.setAttribute('aria-expanded', String(open)); };
    fab.addEventListener('click', () => toggleMenu(panel.hidden));
    panel.addEventListener('click', (e) => { if (e.target.closest('.m-item')) toggleMenu(false); });
    document.addEventListener('click', (e) => { if (!panel.hidden && !panel.contains(e.target) && !fab.contains(e.target)) toggleMenu(false); });
    $('#menu-reset').addEventListener('click', (e) => { e.preventDefault(); location.hash = 'bienvenida'; location.reload(); });

    document.addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (e.key === 'Escape') {
        toggleMenu(false);
        $('#drawer').hidden = true;
        $('#doubt-modal').hidden = true;
        apiModal.hidden = true;
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'm' || e.key === 'M') toggleMenu(panel.hidden);
      const k = SCREENS.findIndex((s) => s.id === S.current);
      if (e.key === 'ArrowRight' && k < SCREENS.length - 1) location.hash = SCREENS[k + 1].id;
      if (e.key === 'ArrowLeft' && k > 0) location.hash = SCREENS[k - 1].id;
    });

    window.addEventListener('hashchange', route);
  }

  AI.AIAgentClient.init().then(() => {
    refreshApiBadge();
  });
  bind();
  route();
})();
