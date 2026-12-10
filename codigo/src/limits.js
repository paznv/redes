// Límites prácticos de exportación.
// Los navegadores no dibujan lienzos de más de ~16.000 px por lado ni de más de ~268 millones de píxeles.
export const MAX_SIDE = 16000;
export const MAX_AREA = 2.5e8;

// Resolución del PNG (ppp): 300, o menos si la red es tan grande que no cabría en el lienzo.
export function pngDpi(wPt, hPt, want = 300) {
  const bySide = MAX_SIDE * 72 / Math.max(wPt, hPt);
  const byArea = Math.sqrt(MAX_AREA / (wPt * hPt)) * 72;
  return Math.max(72, Math.min(want, Math.floor(bySide), Math.floor(byArea)));
}

// PowerPoint guarda el nombre de la fuente tal cual en su XML: se quitan los caracteres que lo dañarían.
export const safeFontName = (s) => String(s).replace(/[&<>"']/g, '').replace(/\s+/g, ' ').trim();
