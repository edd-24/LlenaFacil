# LlenaFácil Educativo · Perú (Deskhaton — *Agentes para todos*)

> **"Evalúas en papel. Los agentes arman tu registro listo. Y solo te preguntan cuando dudan."**

**LlenaFácil Educativo** convierte registros auxiliares, actas de notas y fichas escolares escritas a mano del sistema educativo peruano (**EBR · MINEDU / SIAGIE**) en documentos digitales listos para entregar (**CSV para SIAGIE, Word `.doc` y PDF oficial**) sin que el docente tenga que volver a digitar todo al final del bimestre.

---

## El problema que resuelve
En miles de colegios del Perú, los docentes registran calificaciones por competencia (`C1`, `C2`, `C3`), niveles de logro (`AD`, `A`, `B`, `C`), asistencia y conclusiones descriptivas en su **registro auxiliar en papel** durante clase. Al cerrar el bimestre, deben transcribir exactamente la misma información a Excel, Word y **SIAGIE**, consumiendo horas y exponiendo los datos a errores de digitación (DNI de 7 dígitos, notas fuera de rango o conclusiones faltantes).

## Flujo multi-agente (no es otro chat)

```text
1. Entrada            → El docente sube fotos/archivos de su registro escolar (o carga el lote demo Perú).
2. Agente Inspector   → Revisa nitidez/resolución real en canvas y pide repetir fotos borrosas antes de procesar.
3. Agente Lector (IA) → Detecta el formato escolar peruano y extrae campo por campo con nivel de confianza.
4. Agente Validador   → Aplica reglas deterministas MINEDU / RENIEC (DNI 8 dígitos, escala 0–20, logro AD/A/B/C,
                        coherencia promedio↔logro y conclusión obligatoria en logro C según RVM N.º 094-2020-MINEDU).
5. Revisión humana    → Solo resalta donde hubo tachón o alerta. La IA NUNCA adivina una calificación.
6. Agente Generador   → Opción A (MVP): genera y descarga archivos reales en CSV (SIAGIE), Word (.doc) y PDF.
                        Opción B (Beta): captura asistida en SIAGIE (entorno de prueba) con pausa y control manual.
7. Comprobante        → Auditoría dinámica de lo extraído, corregido y entregado + borrado de fotos temporales.
```

## Cómo ejecutarlo localmente

```bash
cd prototipo
python3 -m http.server 8000
```

Abre <http://localhost:8000> en Chrome, Edge o Firefox. Funciona sin instalación ni build.

## Cómo cargarlo como Community Panel en Deska
La carpeta [`prototipo/`](prototipo/) incluye el manifiesto [`panel.json`](prototipo/panel.json), el ícono [`icon.svg`](prototipo/icon.svg) e integración con `/__deska/sdk.js` (`deska.files.save`, `deska.storage`, `deska.notify`):

1. Abre **Deska** en tu computadora.
2. Ve a la sección de desarrollo de paneles (**Build a panel / Cargar carpeta local**).
3. Selecciona la carpeta `prototipo/` de este repositorio.
4. El panel **LlenaFácil Educativo** se abrirá listo para usarse en tu espacio de trabajo y guardará los CSV, Word y PDF mediante el diálogo nativo de Deska.

## Conexión con API de IA (siguiente paso)
El frontend ya incluye el adaptador [`prototipo/js/ai-adapter.js`](prototipo/js/ai-adapter.js) con el esquema JSON (`EDU_PERU_SCHEMA`) y un botón **Modo demo / API IA** en el encabezado para pegar la URL HTTPS de un backend (`POST /api/analyze` con Gemini / OpenAI Structured Outputs).

## Estructura del proyecto

```text
LlenaFacil/
├── README.md
└── prototipo/
    ├── index.html          # Las 10 pantallas del flujo educativo (Perú)
    ├── panel.json          # Manifiesto de Community Panel para Deska
    ├── icon.svg            # Ícono del panel y marca
    ├── README.md           # Guía rápida de demo (90 s) y normativa MINEDU
    ├── css/styles.css      # Estilos responsivos (web + Panel Deska)
    └── js/
        ├── data.js         # 12 estudiantes ficticios (Perú · MINEDU / SIAGIE)
        ├── ai-adapter.js   # Inspector de nitidez, validador MINEDU y adaptador API IA
        ├── exporters.js    # Agente Generador real: CSV (SIAGIE), Word (.doc) y PDF 1.4
        └── app.js          # Orquestación, subida real, revisión humana y captura SIAGIE
```
