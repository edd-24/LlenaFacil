# LlenaFácil Salud · Prototipo visual

> "Escribes como siempre. El sistema se llena solo. Y solo te pregunta cuando duda."

Bosquejo navegable. **Sin backend, sin IA, sin base de datos.** Todos los pacientes, DNI y la historia clínica son **ficticios**.

## Cómo abrirlo

```bash
cd D:\LLENAFACIL
python -m http.server 8000
```

Abre <http://localhost:8000> en Chrome o Edge (pantalla de 1280 px o más). Empieza en la pantalla para elegir sector. Desde el encabezado, **Cambiar sector** vuelve a ella.

Las fuentes vienen de Google Fonts. Si no hay internet, se usan las fuentes del sistema y todo sigue funcionando.

## Recorrido de la demo (~90 segundos)

0. **Bienvenida con scroll**: baja con la rueda del mouse. Verás la portada, el problema, cómo funciona en 5 pasos (el panel de la izquierda cambia mientras bajas), por qué confiar y antes/después. Al final, en **Elegir sector**, clic en **Salud**. Finanzas y Educativo aparecen como "Próximamente" y solo muestran un aviso.
1. **Inicio**: clic en **Registrar fichas de hoy**.
2. **Subir fichas**: clic en la zona punteada (o en **Usar cámara**). Aparecen 12 miniaturas. En la ficha 8 (borrosa), clic en **Volver a tomar**. Luego clic en **Continuar**.
3. **Propuesta**: (opcional) **Cambiar algo**. Clic en **Hacerlo así**.
4. **Procesando**: espera unos 5 segundos. Avanza solo.
5. **Revisión, ficha 3 (Juan Pérez)**: muestra la dosis dudosa. Clic en **Saltar** (queda pendiente).
   **Ficha 4 (Lucía Torres)**: muestra la alerta "DNI con 7 dígitos". Escribe un dígito más (ej. `72345190`) y clic en **Confirmar ficha**.
   Luego clic en **Ir al resumen**.
6. **Elegir salida**: la opción B está bloqueada. Clic en **Confirmar ahora**, elige `c/24 h` y la opción B se activa. Clic en **Empezar registro**.
7. **Agente en vivo**: el cursor llena el formulario. Clic en **Confirmar y guardar Juan Pérez**. Puedes probar **Pausar** y **Tomar el control**. Después de 3 pacientes, clic en **Guardar los 9 restantes sin preguntar** y luego en **Ver comprobante**.
8. **Comprobante**: clic en **Volver al inicio**.
9. **Mis recetas**: desde el encabezado.

## Enlaces por pantalla

| Pantalla | Enlace |
|---|---|
| Elegir sector (pantalla de entrada) | `#sector` |
| Inicio | `#inicio` |
| Subir fichas | `#subir` |
| Propuesta del agente | `#propuesta` |
| Procesando | `#procesando` |
| Revisión ficha por ficha | `#revision` |
| Elegir salida | `#salida` |
| Agente en vivo | `#agente` |
| Comprobante | `#comprobante` |
| Mis recetas | `#recetas` |

Ejemplo: `http://localhost:8000/#revision`

`#agente` solo se abre si ya confirmaste la dosis pendiente en `#salida`. Si no, te devuelve a esa pantalla.

## Atajos para presentar

- Botón **Pantallas** (abajo a la derecha) o tecla **M**: abre el menú para saltar a cualquier pantalla.
- **← / →**: pantalla anterior / siguiente.
- **Reiniciar demo** (dentro del menú): vuelve todo al estado inicial.

## Archivos

```
index.html        las 10 pantallas
css/styles.css    estilos
js/data.js        12 pacientes ficticios
js/app.js         navegación, validador y animaciones
```

## Casos de la demo

| Ficha | Paciente | Caso |
|---|---|---|
| 3 | Juan Pérez Rojas | Dosis de sertralina sin frecuencia legible. Nunca se adivina: la profesional la confirma. |
| 4 | Lucía Torres Vega | DNI con 7 dígitos. El validador lo marca. |
| 8 | Elena Chávez Paredes | Foto borrosa al subir. |

## De dónde sale la ficha de ejemplo

La ficha manuscrita y los campos que lee el agente siguen el **contenido mínimo del formato de consulta externa** de la *Norma Técnica de la Historia Clínica de los Establecimientos del Sector Salud* del MINSA (N.T. N.º 022-MINSA/DGSP-V.02, 2005):

- Filiación: apellidos y nombres, DNI, edad, sexo, N.º de historia clínica
- Fecha y hora de la atención
- Enfermedad actual: motivo de consulta, tiempo de enfermedad
- Funciones vitales: PA, FC, FR, T°, peso, talla
- Diagnóstico con código CIE-10
- Tratamiento: medicamento, presentación, dosis, frecuencia y vía
- Próxima cita
- Firma, sello y colegiatura del profesional

El **tipo de diagnóstico P / D / R** (presuntivo, definitivo, repetitivo) se toma de la hoja de registro diario HIS MINSA.

Esa norma fue reemplazada en 2018 por la NTS N.º 139-MINSA/2018/DGAIN. No se pudo leer el texto de la NTS 139 (el PDF disponible es un escaneo), así que conviene revisarla antes de presentar.

Solo se usa la estructura de campos. No hay logos ni nombres de instituciones reales. Los pacientes, los DNI y los números de historia clínica son inventados.

Fuentes:
- Norma Técnica de la Historia Clínica (NT 022-MINSA/DGSP-V.02): https://www.cmp.org.pe/wp-content/uploads/2020/02/NTHC.pdf
- Aprobación de la NTS 139-MINSA/2018/DGAIN (El Peruano): https://busquedas.elperuano.pe/api/visor_html/1626125-1
- Guía de registro HIS MINSA: https://cdn.www.gob.pe/uploads/document/file/7500844/6380803-guia-de-registro-his.pdf
