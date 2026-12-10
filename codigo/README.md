# Código fuente de Redes

Este es el código de *Redes: diagramación para lingüística sistémico-funcional*. La aplicación publicada (`index.html`, en la raíz del repositorio) se arma a partir de estos archivos.

## Estructura

- `src/`: la aplicación. `parse.js` lee el texto de la red, `layout.js` calcula el dibujo, `svg.js` lo convierte en SVG y `export.js` exporta a PNG, SVG, PDF y PowerPoint. La interfaz está en `ui.html`, `style.css`, `app.js` e `i18n.js` (textos en español e inglés).
- `vendor/fonts/`: fuentes incluidas, con su licencia SIL Open Font License 1.1 (`OFL-*.txt`).
- `test/`: pruebas de los módulos. `e2e/`: pruebas en el navegador.
- `fixtures/`: redes de ejemplo usadas en las pruebas.
- `scripts/`: descarga de fuentes (`fonts.sh`), avisos de licencia de las librerías (`licenses.mjs`) y utilidades de revisión visual.

## Para desarrollar

Se necesita Node.js 20 o posterior.

```
npm install
npm test                # pruebas de los módulos
npm run build           # arma dist/index.html y dist/licencias-terceros.txt
npx playwright install chromium
npm run e2e             # pruebas en el navegador
```

`scripts/fonts.sh` vuelve a descargar las fuentes, que ya están incluidas en `vendor/fonts/`. Liberation Serif se copia sin modificar desde el paquete `fonts-liberation` (2.1.5) de Debian o Ubuntu, o desde la carpeta indicada en `LIBERATION_DIR`.

Para usar un Chrome o Chromium ya instalado en las pruebas, se indica su ruta en la variable `CHROME_PATH`.

## Licencias

Código: GNU GPL 3.0 (`LICENSE`). Guía y textos: CC BY 4.0 (`LICENCIA-CONTENIDOS.md`). Fuentes: SIL OFL 1.1. Las librerías de terceros conservan sus licencias; sus avisos completos se generan en `dist/licencias-terceros.txt` y se muestran en «Acerca de».

Autora: Paz Navia Vidal. Desarrollada con asistencia de Claude (Anthropic).
