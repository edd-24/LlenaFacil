/* LlenaFácil Educativo (Perú) · Capa de Agentes y Adaptador de API IA.
   Coordina el flujo multi-agente:
   1. Agente Inspector de Calidad (heurística real de nitidez en canvas)
   2. Agente Lector (API IA multimodal con JSON Schema o modo demo offline)
   3. Agente Validador (reglas deterministas MINEDU / SIAGIE / RENIEC)
   4. Agente Generador (en exporters.js: CSV, Word, PDF) */

(function (global) {
  'use strict';

  /* Esquema JSON listo para conectar Gemini Structured Outputs / OpenAI JSON Schema */
  const EDU_PERU_SCHEMA = {
    type: 'object',
    properties: {
      doc_type: { type: 'string', enum: ['evaluacion', 'asistencia', 'matricula'] },
      students: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            nombre:       { type: 'string' },
            dni:          { type: 'string', description: '8 dígitos RENIEC Perú' },
            codigo:       { type: 'string', description: 'Código del estudiante SIAGIE' },
            c1:           { type: 'string', description: 'Nota 0-20 C1 Se comunica oralmente' },
            c2:           { type: 'string', description: 'Nota 0-20 C2 Lee textos escritos' },
            c3:           { type: 'string', description: 'Nota 0-20 C3 Escribe diversos textos' },
            promedio:     { type: 'string', description: 'Promedio entero 0-20' },
            logro:        { type: 'string', enum: ['AD', 'A', 'B', 'C'] },
            conf:         { type: 'string', enum: ['alta', 'media'] },
            asistencias:  { type: 'string' },
            faltas:       { type: 'string' },
            tardanzas:    { type: 'string' },
            conclusion:   { type: 'string' },
            observacion:  { type: 'string' },
            doubt: {
              type: ['object', 'null'],
              properties: {
                field:  { type: 'string' },
                prompt: { type: 'string' },
                bbox:   { type: 'array', items: { type: 'number' } },
              },
            },
          },
          required: ['nombre', 'dni', 'logro'],
        },
      },
    },
    required: ['doc_type', 'students'],
  };

  /* ---------------- Adaptador de almacenamiento (Deska SDK o localStorage) ---------------- */
  const Storage = {
    async get(key, fallback = null) {
      try {
        if (global.deska && global.deska.storage && global.__DESKA_READY__) {
          const val = await global.deska.storage.get(key);
          return val !== null && val !== undefined ? val : fallback;
        }
        const raw = global.localStorage.getItem('lf_' + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) {
        return fallback;
      }
    },
    async set(key, value) {
      try {
        if (global.deska && global.deska.storage && global.__DESKA_READY__) {
          await global.deska.storage.set(key, value);
          return;
        }
        global.localStorage.setItem('lf_' + key, JSON.stringify(value));
      } catch (_) {
        /* Ignorar en contextos sin almacenamiento */
      }
    },
  };

  /* ---------------- Agente 1: Inspector de Calidad (nitidez real en Canvas) ---------------- */
  function inspectImageQuality(file) {
    return new Promise((resolve) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        resolve({ ok: true, score: 100, width: 0, height: 0, reason: 'Archivo no imagen (PDF)' });
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxW = 320;
          const scale = Math.min(1, maxW / Math.max(img.width, 1));
          const w = Math.max(16, Math.round(img.width * scale));
          const h = Math.max(16, Math.round(img.height * scale));
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h).data;
          const gray = new Float32Array(w * h);
          for (let i = 0, j = 0; i < data.length; i += 4, j++) {
            gray[j] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          }
          let sum = 0;
          let sumSq = 0;
          let count = 0;
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const idx = y * w + x;
              const lap = -4 * gray[idx] + gray[idx - 1] + gray[idx + 1] + gray[idx - w] + gray[idx + w];
              sum += lap;
              sumSq += lap * lap;
              count++;
            }
          }
          const mean = sum / Math.max(count, 1);
          const variance = sumSq / Math.max(count, 1) - mean * mean;
          const lowRes = img.width < 300 || img.height < 300;
          const blurry = variance < 45 || lowRes;
          resolve({
            ok: !blurry,
            score: Math.round(variance),
            width: img.width,
            height: img.height,
            reason: lowRes ? 'Resolución muy baja para leer la letra' : blurry ? 'Foto borrosa o movida' : 'Nitidez adecuada',
            previewUrl: url,
          });
        } catch (_) {
          resolve({ ok: true, score: 100, width: img.width, height: img.height, reason: 'Lista', previewUrl: url });
        }
      };
      img.onerror = () => resolve({ ok: false, score: 0, width: 0, height: 0, reason: 'No se pudo leer la imagen', previewUrl: url });
      img.src = url;
    });
  }

  /* ---------------- Agente 3: Validador determinista (Perú · MINEDU / SIAGIE) ---------------- */
  function parseNota(v) {
    const s = String(v ?? '').trim();
    if (!/^\d{1,2}$/.test(s)) return null;
    const n = Number(s);
    return n >= 0 && n <= 20 ? n : null;
  }

  function validateStudent(st, enabledGroups) {
    const out = [];
    const on = (id) => !enabledGroups || enabledGroups.has(id);

    if (on('f-identidad')) {
      const dniStr = String(st.dni ?? '').trim();
      const digits = dniStr.replace(/\D/g, '');
      if (!/^\d{8}$/.test(dniStr)) {
        out.push({
          field: 'dni',
          msg: /^\d+$/.test(dniStr)
            ? `DNI con ${digits.length} dígitos. En Perú (RENIEC / SIAGIE) debe tener 8. Compáralo con la foto.`
            : 'DNI con caracteres no válidos. Debe tener exactamente 8 dígitos numéricos.',
        });
      }
      if (!String(st.nombre ?? '').trim()) {
        out.push({ field: 'nombre', msg: 'Falta el nombre completo del estudiante.' });
      }
    }

    if (on('f-competencias')) {
      ['c1', 'c2', 'c3'].forEach((k) => {
        const isPendingDoubt = st.doubt && !st.doubtResolved && st.doubt.field === k;
        if (isPendingDoubt) return; // se maneja en bloque de duda amarilla, no como error rojo
        if (parseNota(st[k]) === null) {
          out.push({ field: k, msg: `Nota de ${k.toUpperCase()} fuera de rango vigesimal Perú (debe ser entero de 0 a 20).` });
        }
      });
      if (parseNota(st.promedio) === null) {
        out.push({ field: 'promedio', msg: 'Promedio fuera de rango (0 a 20).' });
      }
    }

    if (on('f-logro')) {
      const logro = String(st.logro ?? '').trim().toUpperCase();
      if (!NIVEL_LOGRO[logro]) {
        out.push({ field: 'logro', msg: 'Selecciona el nivel de logro oficial MINEDU: AD, A, B o C.' });
      } else if (on('f-competencias')) {
        const prom = parseNota(st.promedio);
        const expected = prom !== null ? sugerirLogroPorNota(prom) : null;
        if (expected && expected !== logro && !(st.doubt && !st.doubtResolved)) {
          out.push({
            field: 'logro',
            msg: `El promedio ${prom} corresponde a logro «${expected}» (${NIVEL_LOGRO[expected]}), pero figura «${logro}». Verifica.`,
          });
        }
      }
    }

    if (on('f-asistencia')) {
      const a = Number(st.asistencias);
      const f = Number(st.faltas);
      const t = Number(st.tardanzas);
      if (!/^\d{1,2}$/.test(String(st.asistencias ?? '')) || a > 60) {
        out.push({ field: 'asistencias', msg: 'Asistencias fuera de rango (0 a 60 días del bimestre).' });
      }
      if (!/^\d{1,2}$/.test(String(st.faltas ?? '')) || f > 60) {
        out.push({ field: 'faltas', msg: 'Faltas fuera de rango (0 a 60).' });
      }
      if (!/^\d{1,2}$/.test(String(st.tardanzas ?? '')) || t > 60) {
        out.push({ field: 'tardanzas', msg: 'Tardanzas fuera de rango (0 a 60).' });
      }
      if (Number.isFinite(a) && Number.isFinite(f) && a + f > 60) {
        out.push({ field: 'faltas', msg: `La suma de asistencias (${a}) + faltas (${f}) supera los días hábiles del bimestre.` });
      }
    }

    if (on('f-conclusion')) {
      const logro = String(st.logro ?? '').trim().toUpperCase();
      if (logro === 'C' && String(st.conclusion ?? '').trim().length < 10) {
        out.push({
          field: 'conclusion',
          msg: 'Según la RVM N.º 094-2020-MINEDU, la conclusión descriptiva es obligatoria cuando el nivel de logro es C (En inicio).',
        });
      }
    }

    return out;
  }

  function recalcAverage(st) {
    const vals = ['c1', 'c2', 'c3'].map((k) => parseNota(st[k])).filter((v) => v !== null);
    if (vals.length === 3) {
      const avg = Math.round((vals[0] + vals[1] + vals[2]) / 3);
      st.promedio = String(avg);
      st.logro = sugerirLogroPorNota(avg);
    }
  }

  /* ---------------- Adaptador de API de IA (listo para backend FastAPI / Node) ---------------- */
  let cachedApiUrl = '';

  const AIAgentClient = {
    schema: EDU_PERU_SCHEMA,
    async init() {
      const saved = await Storage.get('api_base_url', '');
      cachedApiUrl = (global.LLENAFACIL_CONFIG && global.LLENAFACIL_CONFIG.apiBaseUrl) || saved || '';
      return cachedApiUrl;
    },
    getApiUrl() {
      return cachedApiUrl;
    },
    async setApiUrl(url) {
      cachedApiUrl = String(url || '').trim().replace(/\/+$/, '');
      await Storage.set('api_base_url', cachedApiUrl);
      return cachedApiUrl;
    },
    async analyzeWithAPI({ files, docType, selectedFields }) {
      if (!cachedApiUrl) throw new Error('API_NOT_CONFIGURED');
      const form = new FormData();
      files.forEach((f, idx) => form.append('files', f.file, f.file.name || `ficha_${idx + 1}.jpg`));
      form.append('sector', 'educativo_peru');
      form.append('doc_type', docType || 'evaluacion');
      form.append('fields', JSON.stringify(Array.from(selectedFields || [])));

      const res = await fetch(`${cachedApiUrl}/api/analyze`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(`API_HTTP_${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.students) || !data.students.length) {
        throw new Error('API_EMPTY_RESPONSE');
      }
      return data.students.map((st, idx) => ({
        id: st.id || `api-${idx + 1}`,
        nombre: st.nombre || `Estudiante ${idx + 1}`,
        dni: String(st.dni || ''),
        codigo: st.codigo || `2026-03B-${String(idx + 1).padStart(2, '0')}`,
        grado: st.grado || COURSE_META.grado,
        hora: st.hora || COURSE_META.fecha,
        c1: String(st.c1 ?? ''),
        c2: String(st.c2 ?? ''),
        c3: String(st.c3 ?? ''),
        promedio: String(st.promedio ?? ''),
        logro: String(st.logro || '').toUpperCase(),
        conf: st.conf === 'media' ? 'media' : 'alta',
        asistencias: String(st.asistencias ?? '40'),
        faltas: String(st.faltas ?? '0'),
        tardanzas: String(st.tardanzas ?? '0'),
        conclusion: st.conclusion || '',
        observacion: st.observacion || '',
        apoderadoTel: st.apoderadoTel || '',
        conducta: st.conducta || 'Buena',
        previewUrl: files[idx] ? files[idx].previewUrl : null,
        doubt: st.doubt ? {
          field: st.doubt.field || 'c2',
          label: st.doubt.label || `Campo ${st.doubt.field || 'dudoso'}`,
          prompt: st.doubt.prompt || 'No pude leer bien este dato. Confírmalo.',
          cropLabel: st.doubt.cropLabel || 'Recorte de la foto subida',
          handText: st.doubt.handText || '',
          options: st.doubt.options || [
            { label: '12 (B)', value: '12' },
            { label: '14 (A)', value: '14' },
            { label: '16 (A)', value: '16' },
            { label: '18 (AD)', value: '18' },
          ],
        } : undefined,
      }));
    },
  };

  global.LlenaFacilAI = {
    Storage,
    EDU_PERU_SCHEMA,
    inspectImageQuality,
    validateStudent,
    recalcAverage,
    AIAgentClient,
  };
})(window);
