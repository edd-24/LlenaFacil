# LlenaFácil Educativo · Perú (MINEDU / SIAGIE)

> **"Evalúas en papel. Los agentes arman tu registro listo. Y solo te preguntan cuando dudan."**

Prototipo funcional del **sector educativo peruano** listo para conectar con un backend de API de IA (`POST /api/analyze`). Incluye detección real de nitidez de imágenes, validación normativa MINEDU/RENIEC, **exportación real a CSV (SIAGIE), Word (`.doc`) y PDF**, y manifiesto de **Community Panel para Deska**.

Todos los estudiantes, DNI y códigos SIAGIE del lote de demostración son **100% ficticios**.

## Cómo abrirlo en navegador

```bash
cd prototipo
python3 -m http.server 8000
```

Abre <http://localhost:8000>. También puedes cargar esta misma carpeta (`prototipo/`) directamente como **Community Panel** en Deska gracias a `panel.json`.

## Recorrido de la demo (~90 segundos)

0. **Cómo funciona (`#bienvenida`)**: baja con la rueda del mouse para ver el problema docente en Perú, el flujo de los 4 agentes coordinados y el antes/después. Clic en **Empezar con mis registros**.
1. **Inicio (`#inicio`)**: clic en **Subir registros de hoy**.
2. **Subir registros (`#subir`)**: sube fotos reales de tu equipo/cámara **o** haz clic en **Cargar 12 fichas demo (Perú)**. En la ficha 8 (borrosa), clic en **Volver a tomar**. Luego **Continuar al plan de agentes**.
3. **Plan de agentes (`#propuesta`)**: (opcional) abre **Cambiar campos** para activar/desactivar columnas reales que afectan revisión y exportación. Clic en **Ejecutar agentes**.
4. **Agentes trabajando (`#procesando`)**: muestra la coordinación paso a paso (`Agente Inspector` → `Agente Lector` → `Agente Validador` → `Agente Generador`) y avanza solo.
5. **Revisión humana (`#revision`)**:
   - **Estudiante 3 (Juan Pérez Rojas)**: nota de `C2 (Lectura)` tachada. Clic en **Saltar** (queda pendiente) o confírmala ahí mismo.
   - **Estudiante 4 (Lucía Torres Vega)**: el Agente Validador marca **"DNI con 7 dígitos (RENIEC/SIAGIE)"**. Completa a 8 dígitos (ej. `72345190`) y clic en **Confirmar registro**.
   - Clic en **Ir a entregables**.
6. **Entregables y portal (`#salida`)**:
   - Si dejaste la duda de Juan pendiente, clic en **Confirmar ahora** y elige la nota real (ej. `14 (A)`).
   - **Opción A · MVP**: descarga **archivos reales** en **Excel / CSV (SIAGIE)**, **Word (`.doc`)** y **PDF oficial**.
   - **Opción B · Beta**: prueba la captura asistida paso a paso en **SIAGIE (entorno de prueba)** con **Pausar** y **Tomar el control**.
7. **Comprobante (`#comprobante`)**: auditoría dinámica con totales reales, alertas resueltas y descarga de Comprobante PDF.
8. **Mis plantillas (`#plantillas`)**: plantillas peruanas guardadas (Evaluación EBR, Asistencia SIAGIE y Matrícula EBR).

## Atajos de presentación

- Botón **Pantallas** (abajo a la derecha) o tecla **M**: salta a cualquier pantalla.
- **← / →**: pantalla anterior / siguiente.
- **Reiniciar demo** (dentro del menú): vuelve al estado inicial.
- Botón **Modo demo / API IA** (en el encabezado): permite configurar la URL HTTPS del backend de IA sin tocar código.

## Normativa educativa peruana de referencia

- **RVM N.º 094-2020-MINEDU**: *Norma que regula la Evaluación de las Competencias de los Estudiantes de la Educación Básica* (escala literal `AD`, `A`, `B`, `C`, registro auxiliar y obligatoriedad de conclusión descriptiva en logro `C`).
- **SIAGIE (MINEDU)**: validación de DNI peruano de 8 dígitos, código de estudiante, calificaciones por competencia y control de asistencia bimestral.
- Solo se utiliza la estructura referencial de campos; no incluye logos oficiales ni datos de estudiantes reales.
