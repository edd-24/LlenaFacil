/* Datos de ejemplo. TODOS FICTICIOS: nombres, DNI y números de historia clínica inventados.
   Estructura de la ficha basada en el contenido mínimo del formato de consulta externa de la
   Norma Técnica de la Historia Clínica del MINSA (NT 022-MINSA/DGSP-V.02) y en el tipo de
   diagnóstico P/D/R de la hoja HIS MINSA. Solo se toma la estructura de campos: sin logos ni marcas. */

const SCREENS = [
  { id: 'sector',      name: 'Elegir sector' },
  { id: 'inicio',      name: 'Inicio' },
  { id: 'subir',       name: 'Subir fichas' },
  { id: 'propuesta',   name: 'Propuesta del agente' },
  { id: 'procesando',  name: 'Procesando' },
  { id: 'revision',    name: 'Revisión ficha por ficha' },
  { id: 'salida',      name: 'Elegir salida' },
  { id: 'agente',      name: 'Agente en vivo' },
  { id: 'comprobante', name: 'Comprobante' },
  { id: 'recetas',     name: 'Mis recetas' },
];

const TIPO_DX = { P: 'Presuntivo', D: 'Definitivo', R: 'Repetitivo' };

/*
  pa, fc, fr, temp, peso, talla: funciones vitales
  tipo: tipo de diagnóstico (P presuntivo · D definitivo · R repetitivo, control del mismo episodio)
  conf: confianza del código CIE-10 sugerido ('alta' | 'media')
  doubt: campo que la IA no pudo leer (nunca se adivina)
  blurry: la foto llega borrosa en la pantalla de subida
*/
const PATIENTS = [
  { nombre: 'Rosa Huamán Quispe', dni: '41256873', edad: '34', sexo: 'F', hc: '004512', hora: '08:10',
    motivo: 'Dolor de garganta y fiebre', tiempo: '2 días', pa: '110/70', fc: '92', fr: '18', temp: '38.4', peso: '61', talla: '1.56',
    dx: 'Faringitis aguda', cie: 'J02.9', conf: 'alta', tipo: 'D',
    tto: 'Paracetamol 500 mg tab, 1 tab VO c/8 h por 3 días', cita: '19/12/2026' },
  { nombre: 'Carlos Mendoza Ríos', dni: '09843215', edad: '62', sexo: 'M', hc: '001877', hora: '08:25',
    motivo: 'Control de presión arterial', tiempo: 'Crónico', pa: '150/95', fc: '76', fr: '16', temp: '36.6', peso: '84', talla: '1.68',
    dx: 'Hipertensión esencial', cie: 'I10', conf: 'alta', tipo: 'R',
    tto: 'Enalapril 10 mg tab, 1 tab VO c/12 h por 30 días', cita: '12/01/2027' },
  { nombre: 'Juan Pérez Rojas', dni: '40817562', edad: '45', sexo: 'M', hc: '006240', hora: '08:50',
    motivo: 'Nerviosismo y falta de sueño', tiempo: '3 meses', pa: '125/80', fc: '98', fr: '18', temp: '36.7', peso: '78', talla: '1.72',
    dx: 'Trastorno de ansiedad generalizada', cie: 'F41.1', conf: 'alta', tipo: 'D',
    tto: 'Sertralina 50 mg tab, 1 tab VO', cita: '09/01/2027',
    doubt: { base: 'Sertralina 50 mg tab, 1 tab VO', options: ['c/8 h', 'c/12 h', 'c/24 h'], handText: 'Sertralina 50mg 1 tab VO c/' } },
  { nombre: 'Lucía Torres Vega', dni: '7234519', edad: '28', sexo: 'F', hc: '007315', hora: '09:05',
    motivo: 'Ardor al orinar', tiempo: '4 días', pa: '105/65', fc: '84', fr: '18', temp: '37.2', peso: '58', talla: '1.60',
    dx: 'Infección de vías urinarias', cie: 'N39.0', conf: 'alta', tipo: 'P',
    tto: 'Nitrofurantoína 100 mg cáps, 1 cáps VO c/6 h por 7 días', cita: '16/12/2026' },
  { nombre: 'Pedro Salazar Núñez', dni: '15567340', edad: '55', sexo: 'M', hc: '002981', hora: '09:20',
    motivo: 'Control de glucosa', tiempo: 'Crónico', pa: '130/85', fc: '80', fr: '16', temp: '36.5', peso: '92', talla: '1.70',
    dx: 'Diabetes mellitus tipo 2 sin complicaciones', cie: 'E11.9', conf: 'alta', tipo: 'R',
    tto: 'Metformina 850 mg tab, 1 tab VO c/12 h con alimentos por 30 días', cita: '12/01/2027' },
  { nombre: 'Ana Gutiérrez Flores', dni: '72390184', edad: '19', sexo: 'F', hc: '008102', hora: '09:40',
    motivo: 'Tos y congestión nasal', tiempo: '3 días', pa: '110/70', fc: '88', fr: '20', temp: '37.8', peso: '55', talla: '1.58',
    dx: 'Infección aguda de vías respiratorias superiores', cie: 'J06.9', conf: 'alta', tipo: 'D',
    tto: 'Paracetamol 500 mg tab, 1 tab VO c/8 h si hay fiebre, por 3 días', cita: '19/12/2026' },
  { nombre: 'Miguel Ramos Castro', dni: '43901257', edad: '40', sexo: 'M', hc: '005533', hora: '10:00',
    motivo: 'Dolor de espalda baja', tiempo: '1 semana', pa: '120/80', fc: '74', fr: '16', temp: '36.6', peso: '80', talla: '1.74',
    dx: 'Lumbago no especificado', cie: 'M54.5', conf: 'media', tipo: 'P',
    tto: 'Naproxeno 550 mg tab, 1 tab VO c/12 h por 5 días', cita: '19/12/2026' },
  { nombre: 'Elena Chávez Paredes', dni: '46128930', edad: '37', sexo: 'F', hc: '006874', hora: '10:20',
    motivo: 'Ardor en la boca del estómago', tiempo: '2 semanas', pa: '115/75', fc: '72', fr: '16', temp: '36.4', peso: '66', talla: '1.62',
    dx: 'Gastritis no especificada', cie: 'K29.7', conf: 'alta', tipo: 'P',
    tto: 'Omeprazol 20 mg cáps, 1 cáps VO c/24 h en ayunas por 14 días', cita: '26/12/2026', blurry: true },
  { nombre: 'Jorge Vargas León', dni: '10473826', edad: '71', sexo: 'M', hc: '000932', hora: '10:45',
    motivo: 'Falta de aire y silbido en el pecho', tiempo: '1 día', pa: '135/85', fc: '96', fr: '24', temp: '36.8', peso: '70', talla: '1.65',
    dx: 'Asma no especificada', cie: 'J45.9', conf: 'alta', tipo: 'R',
    tto: 'Salbutamol 100 mcg inhalador, 2 puff inhalado c/6 h si hay crisis', cita: '19/12/2026' },
  { nombre: 'Sofía Medina Ortiz', dni: '75012348', edad: '24', sexo: 'F', hc: '009210', hora: '11:10',
    motivo: 'Tristeza y desánimo', tiempo: '1 mes', pa: '105/70', fc: '70', fr: '16', temp: '36.5', peso: '52', talla: '1.55',
    dx: 'Episodio depresivo no especificado', cie: 'F32.9', conf: 'media', tipo: 'P',
    tto: 'Interconsulta a psicología', cita: '26/12/2026' },
  { nombre: 'Raúl Castillo Díaz', dni: '44782109', edad: '50', sexo: 'M', hc: '004078', hora: '11:35',
    motivo: 'Diarrea y dolor abdominal', tiempo: '2 días', pa: '110/70', fc: '90', fr: '18', temp: '37.4', peso: '77', talla: '1.69',
    dx: 'Diarrea y gastroenteritis de presunto origen infeccioso', cie: 'A09', conf: 'alta', tipo: 'D',
    tto: 'Sales de rehidratación oral, 1 sobre en 1 L de agua, VO a libre demanda por 3 días', cita: '15/12/2026' },
  { nombre: 'Carmen Rojas Silva', dni: '08261957', edad: '66', sexo: 'F', hc: '001455', hora: '12:00',
    motivo: 'Picazón y piel seca en los brazos', tiempo: '1 mes', pa: '140/85', fc: '76', fr: '16', temp: '36.6', peso: '68', talla: '1.57',
    dx: 'Dermatitis atópica', cie: 'L20.9', conf: 'alta', tipo: 'D',
    tto: 'Hidrocortisona 1% crema, aplicar vía tópica c/12 h por 7 días', cita: '26/12/2026' },
];

/* Orden en que el agente registra en la historia clínica (índices de PATIENTS).
   Rosa ya aparece guardada; luego Juan, el caso que la doctora acaba de confirmar. */
const AGENT_ORDER = [0, 2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11];
