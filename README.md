# Field Service · Piloto local de Sidel y Arol

Piloto para preparar visitas técnicas. Sidel confirma la planta, los contactos y el acceso. Arol confirma el equipo, el alcance y los recursos técnicos. El técnico consulta la ficha consolidada, revisa su lista de preparación y registra el cierre después de ambas confirmaciones.

## Abrir el piloto

Descomprime el ZIP y abre `index.html` con doble clic en Chrome o Edge. El archivo contiene el diseño, los formularios y los ejemplos, y el flujo funciona sin Internet.

- **Para presentar**. Abre **Guía de preparación → Abrir servicio de ejemplo**.
- **Para hacer una prueba propia**. Selecciona **Nuevo servicio** y usa las pestañas **Formulario Sidel**, **Formulario Arol** y **Reporte técnico** dentro de la misma ficha.

## Subir a GitHub

1. Abre el repositorio del piloto y selecciona **Add file → Upload files**. Si el repositorio todavía está vacío, usa la opción **uploading an existing file**.
2. Arrastra el contenido de la carpeta descomprimida. Incluye `index.html`, `README.md`, `build.py`, `.gitignore` y la carpeta `src` con todos sus archivos.
3. Pulsa **Commit changes**. Verifica que `index.html` y `src` aparezcan juntos en la raíz.

Para abrir el piloto desde una copia del repositorio, descarga `index.html` y ábrelo en tu navegador.

## Guardar y trasladar visitas

Las visitas se guardan en el navegador cuando permite almacenamiento para archivos locales. **Copias** exporta un respaldo JSON e importa las visitas en otro navegador o equipo. Si ya creaste visitas en otro archivo HTML del piloto, exporta la copia desde esa versión e impórtala en esta. Conserva los respaldos con datos reales fuera del repositorio.

La importación muestra una vista previa. Agrega visitas nuevas y actualiza registros por ficha si el respaldo trae una versión más reciente.

## Editar y reconstruir

Edita los archivos de `src/` y ejecuta `python build.py` con Python 3 para regenerar `index.html`. Sube el código fuente y el HTML actualizado en el mismo cambio. Para abrir el piloto basta un navegador.

`src/form-schema.mjs` define los campos. `src/app.js` controla las pantallas y el flujo. `src/local-store.js` valida las visitas y guarda los datos. Los recursos visuales están en `src/assets/`.

## Entrega a TI

Consulta el apartado **Para implementación de TI** dentro de **Guía de preparación**. El piloto permite probar el flujo de los tres roles en un navegador. Para trabajar en una misma visita desde varios equipos, la implementación requiere identidad corporativa, permisos por rol, almacenamiento compartido e historial de cambios.

La tipografía Inter se distribuye bajo la licencia incluida en `src/licenses/`.
