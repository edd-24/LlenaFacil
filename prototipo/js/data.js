/* Datos de ejemplo · LlenaFácil Educativo (Perú · MINEDU / SIAGIE).
   TODOS LOS DATOS SON FICTICIOS: nombres, DNI y códigos de estudiante inventados.
   Estructura basada en el Registro Auxiliar de Evaluación de Competencias de la
   Educación Básica Regular (RVM N.º 094-2020-MINEDU) y campos de registro SIAGIE. */

const SCREENS = [
  { id: 'bienvenida',  name: 'Cómo funciona' },
  { id: 'inicio',      name: 'Inicio' },
  { id: 'subir',       name: 'Subir registros' },
  { id: 'propuesta',   name: 'Plan de agentes' },
  { id: 'procesando',  name: 'Agentes trabajando' },
  { id: 'revision',    name: 'Revisión humana' },
  { id: 'salida',      name: 'Entregables y portal' },
  { id: 'agente',      name: 'Captura en SIAGIE' },
  { id: 'comprobante', name: 'Comprobante' },
  { id: 'plantillas',  name: 'Mis plantillas' },
];

const COURSE_META = {
  institucion: 'I.E. N.º 1048 José María Arguedas (Demo)',
  ugel: 'UGEL 03 · Lima Metropolitana',
  docente: 'Prof. Ana López Quispe',
  cargo: 'Docente de Comunicación · 3.º Secundaria "B"',
  nivel: 'Secundaria · EBR',
  grado: '3.º "B"',
  area: 'Comunicación',
  bimestre: 'III Bimestre 2026',
  fecha: '12/12/2026',
  diasHabiles: 45,
  competencias: [
    { key: 'c1', code: 'C1', label: 'Se comunica oralmente' },
    { key: 'c2', code: 'C2', label: 'Lee textos escritos' },
    { key: 'c3', code: 'C3', label: 'Escribe diversos textos' },
  ],
};

/* Escala oficial de calificación literal MINEDU (RVM N.º 094-2020-MINEDU) */
const NIVEL_LOGRO = {
  AD: 'Logro destacado',
  A:  'Logro esperado',
  B:  'En proceso',
  C:  'En inicio',
};

function sugerirLogroPorNota(nota) {
  const n = Number(nota);
  if (!Number.isFinite(n)) return '';
  if (n >= 18) return 'AD';
  if (n >= 14) return 'A';
  if (n >= 11) return 'B';
  return 'C';
}

/* Grupos de campos configurables desde el panel "Cambiar algo" */
const FIELD_GROUPS = [
  { id: 'f-identidad',    label: 'Estudiante, DNI y código SIAGIE',   chips: ['Estudiante', 'DNI (8 dígitos)', 'Código SIAGIE'], defaultOn: true },
  { id: 'f-competencias', label: 'Notas por competencia (C1, C2, C3)', chips: ['C1 Oral', 'C2 Lectura', 'C3 Escritura', 'Promedio'], defaultOn: true },
  { id: 'f-logro',        label: 'Nivel de logro MINEDU (AD/A/B/C)',   chips: ['Nivel de logro (AD/A/B/C)'], defaultOn: true },
  { id: 'f-asistencia',   label: 'Asistencias, faltas y tardanzas',    chips: ['Asistencias', 'Faltas', 'Tardanzas'], defaultOn: true },
  { id: 'f-conclusion',   label: 'Conclusión descriptiva pedagógica',  chips: ['Conclusión descriptiva'], defaultOn: true },
  { id: 'f-observacion',  label: 'Observación / cita con apoderado',   chips: ['Observación / apoderado'], defaultOn: true },
  { id: 'f-apoderado',    label: 'Teléfono de apoderado (opcional)',   chips: ['Teléfono apoderado'], defaultOn: false, extra: true },
  { id: 'f-conducta',     label: 'Comportamiento en aula (opcional)',  chips: ['Comportamiento'], defaultOn: false, extra: true },
];

const DOC_TYPES = [
  { id: 'evaluacion', label: 'Registro auxiliar de evaluación (EBR · MINEDU)' },
  { id: 'asistencia', label: 'Registro de asistencia mensual (SIAGIE)' },
  { id: 'matricula',  label: 'Ficha única de matrícula (EBR)' },
];

const DEFAULT_RECIPES = [
  {
    id: 'eval-ebr',
    title: 'Registro auxiliar de evaluación (EBR)',
    uses: 8,
    fieldsText: 'Estudiante · DNI · Código SIAGIE · C1/C2/C3 · Promedio · Logro AD/A/B/C · Asistencia · Conclusión descriptiva',
    output: 'CSV SIAGIE + Word + PDF',
    lastUsed: 'hoy, 12/12/2026',
    docType: 'evaluacion',
    primary: true,
  },
  {
    id: 'asist-siagie',
    title: 'Registro de asistencia mensual',
    uses: 4,
    fieldsText: 'Estudiante · DNI · Asistencias · Faltas justificadas/injustificadas · Tardanzas · Observaciones',
    output: 'Excel / CSV (SIAGIE)',
    lastUsed: '05/12/2026',
    docType: 'asistencia',
    primary: false,
  },
  {
    id: 'matricula-ebr',
    title: 'Ficha única de matrícula escolar',
    uses: 2,
    fieldsText: 'Estudiante · DNI · Grado y sección · Apoderado · Teléfono · Dirección · Condición de matrícula',
    output: 'PDF + Word + CSV',
    lastUsed: '18/03/2026',
    docType: 'matricula',
    primary: false,
  },
];

/*
  Casos clave de la demo (Perú · MINEDU):
  - Ficha 3 (Juan Pérez Rojas): nota de C2 (Lee textos escritos) con tachón ilegible -> la IA NUNCA adivina una nota.
  - Ficha 4 (Lucía Torres Vega): DNI con 7 dígitos ('7234519') -> Agente Validador marca error RENIEC/SIAGIE.
  - Ficha 8 (Elena Chávez Paredes): foto borrosa al subir -> Agente Inspector pide volver a tomar.
*/
const STUDENTS = [
  {
    id: 'est-1',
    nombre: 'Rosa Huamán Quispe',
    dni: '74125683',
    codigo: '2026-03B-01',
    grado: '3.º "B"',
    hora: '08:10',
    c1: '18', c2: '19', c3: '18', promedio: '18',
    logro: 'AD', conf: 'alta',
    asistencias: '44', faltas: '0', tardanzas: '1',
    conclusion: 'Argumenta con claridad y produce textos críticos bien estructurados con vocabulario preciso.',
    observacion: 'Felicitación en agenda escolar',
    apoderadoTel: '987654321',
    conducta: 'Muy buena',
  },
  {
    id: 'est-2',
    nombre: 'Carlos Mendoza Ccahuana',
    dni: '70984321',
    codigo: '2026-03B-02',
    grado: '3.º "B"',
    hora: '08:22',
    c1: '15', c2: '16', c3: '15', promedio: '15',
    logro: 'A', conf: 'alta',
    asistencias: '42', faltas: '2', tardanzas: '1',
    conclusion: 'Comprende textos expositivos y redacta resúmenes coherentes cumpliendo los criterios del grado.',
    observacion: 'Sin observaciones',
    apoderadoTel: '984112233',
    conducta: 'Buena',
  },
  {
    id: 'est-3',
    nombre: 'Juan Pérez Rojas',
    dni: '74081756',
    codigo: '2026-03B-03',
    grado: '3.º "B"',
    hora: '08:40',
    c1: '14', c2: '', c3: '13', promedio: '13',
    logro: 'B', conf: 'media',
    asistencias: '40', faltas: '3', tardanzas: '2',
    conclusion: 'Participa en exposiciones orales; requiere reforzar la comprensión inferencial de textos largos.',
    observacion: 'Entregar ficha de refuerzo de lectura',
    apoderadoTel: '991223344',
    conducta: 'Buena',
    doubt: {
      field: 'c2',
      label: 'Nota de C2 (Lee textos escritos)',
      prompt: 'No pude leer bien la nota de C2 (está tachada en el registro). Confírmala.',
      cropLabel: 'Recorte del registro · Competencia C2 (Lectura)',
      handText: 'C2: ',
      options: [
        { label: '12 (B)',  value: '12' },
        { label: '14 (A)',  value: '14' },
        { label: '15 (A)',  value: '15' },
        { label: '10 (C)',  value: '10' },
      ],
    },
  },
  {
    id: 'est-4',
    nombre: 'Lucía Torres Vega',
    dni: '7234519',
    codigo: '2026-03B-04',
    grado: '3.º "B"',
    hora: '08:55',
    c1: '16', c2: '17', c3: '16', promedio: '16',
    logro: 'A', conf: 'alta',
    asistencias: '45', faltas: '0', tardanzas: '0',
    conclusion: 'Identifica ideas principales e infiere el propósito comunicativo del autor con autonomía.',
    observacion: 'Asistencia perfecta',
    apoderadoTel: '976543210',
    conducta: 'Muy buena',
    demoFixDni: '72345190',
  },
  {
    id: 'est-5',
    nombre: 'Diego Mamani Condori',
    dni: '75567340',
    codigo: '2026-03B-05',
    grado: '3.º "B"',
    hora: '09:10',
    c1: '12', c2: '11', c3: '12', promedio: '12',
    logro: 'B', conf: 'alta',
    asistencias: '39', faltas: '4', tardanzas: '2',
    conclusion: 'En proceso de organizar sus argumentos por escrito; mejora cuando trabaja con esquemas guiados.',
    observacion: 'Citar a apoderado el 18/12',
    apoderadoTel: '951234567',
    conducta: 'Regular',
  },
  {
    id: 'est-6',
    nombre: 'Camila Gutiérrez Flores',
    dni: '72390184',
    codigo: '2026-03B-06',
    grado: '3.º "B"',
    hora: '09:25',
    c1: '19', c2: '18', c3: '19', promedio: '19',
    logro: 'AD', conf: 'alta',
    asistencias: '44', faltas: '1', tardanzas: '0',
    conclusion: 'Destaca en debate oral y redacción de ensayos argumentativos con fuentes verificadas.',
    observacion: 'Propuesta para concurso de lectura',
    apoderadoTel: '982334455',
    conducta: 'Muy buena',
  },
  {
    id: 'est-7',
    nombre: 'Miguel Ramos Castro',
    dni: '73901257',
    codigo: '2026-03B-07',
    grado: '3.º "B"',
    hora: '09:45',
    c1: '10', c2: '09', c3: '10', promedio: '10',
    logro: 'C', conf: 'media',
    asistencias: '35', faltas: '8', tardanzas: '2',
    conclusion: 'Presenta dificultades para identificar ideas centrales y redactar párrafos con cohesión; requiere acompañamiento pedagógico.',
    observacion: 'Plan de recuperación pedagógica',
    apoderadoTel: '945678901',
    conducta: 'Regular',
  },
  {
    id: 'est-8',
    nombre: 'Elena Chávez Paredes',
    dni: '76128930',
    codigo: '2026-03B-08',
    grado: '3.º "B"',
    hora: '10:05',
    c1: '15', c2: '15', c3: '16', promedio: '15',
    logro: 'A', conf: 'alta',
    asistencias: '43', faltas: '1', tardanzas: '1',
    conclusion: 'Lee y analiza textos narrativos con fluidez, empleando conectores adecuados en sus producciones.',
    observacion: 'Sin observaciones',
    apoderadoTel: '965432189',
    conducta: 'Buena',
    blurry: true,
  },
  {
    id: 'est-9',
    nombre: 'Jorge Vargas Apaza',
    dni: '70473826',
    codigo: '2026-03B-09',
    grado: '3.º "B"',
    hora: '10:20',
    c1: '13', c2: '12', c3: '13', promedio: '13',
    logro: 'B', conf: 'alta',
    asistencias: '41', faltas: '2', tardanzas: '2',
    conclusion: 'Expresa sus ideas con apoyo visual; continúa fortaleciendo ortografía y puntuación.',
    observacion: 'Revisión de cuaderno semanal',
    apoderadoTel: '934567890',
    conducta: 'Buena',
  },
  {
    id: 'est-10',
    nombre: 'Sofía Medina Ortiz',
    dni: '75012348',
    codigo: '2026-03B-10',
    grado: '3.º "B"',
    hora: '10:40',
    c1: '17', c2: '17', c3: '16', promedio: '17',
    logro: 'A', conf: 'media',
    asistencias: '44', faltas: '1', tardanzas: '0',
    conclusion: 'Interpreta información implícita en textos informativos y sustenta sus opiniones con respeto.',
    observacion: 'Sin observaciones',
    apoderadoTel: '977889900',
    conducta: 'Muy buena',
  },
  {
    id: 'est-11',
    nombre: 'Raúl Castillo Díaz',
    dni: '74782109',
    codigo: '2026-03B-11',
    grado: '3.º "B"',
    hora: '11:00',
    c1: '14', c2: '15', c3: '14', promedio: '14',
    logro: 'A', conf: 'alta',
    asistencias: '42', faltas: '3', tardanzas: '0',
    conclusion: 'Cumple las metas de lectura y escritura del bimestre manteniendo buena coherencia textual.',
    observacion: 'Sin observaciones',
    apoderadoTel: '923456781',
    conducta: 'Buena',
  },
  {
    id: 'est-12',
    nombre: 'Carmen Rojas Silva',
    dni: '78261957',
    codigo: '2026-03B-12',
    grado: '3.º "B"',
    hora: '11:20',
    c1: '18', c2: '18', c3: '19', promedio: '18',
    logro: 'AD', conf: 'alta',
    asistencias: '45', faltas: '0', tardanzas: '0',
    conclusion: 'Demuestra dominio sobresaliente en las tres competencias comunicativas y liderazgo en trabajo grupal.',
    observacion: 'Cuadro de mérito bimestral',
    apoderadoTel: '912345678',
    conducta: 'Muy buena',
  },
];

/* Orden en que el agente captura en SIAGIE (prueba):
   Rosa ya aparece registrada; luego Juan, el caso cuya nota acaba de confirmar la docente. */
const AGENT_ORDER = [0, 2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11];
