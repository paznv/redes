// Textos de la interfaz en español e inglés.
export const APP_NAME = 'Redes';
export const APP_NAME_EN = 'Redes';
export const INSTANCIAS_URL = 'https://paznv.github.io/instancias/';
export const VERSION = '1.0';
export const APP_URL = 'https://paznv.github.io/redes/';

export const QUIROZ_REF = 'Quiroz, B. (2016). Convenciones de notación sistémica. <i>Onomázein</i>, <i>33</i>, 412–426. <a href="https://doi.org/10.7764/onomazein.33.24" target="_blank" rel="noopener">https://doi.org/10.7764/onomazein.33.24</a>';

export const STR = {
  es: {
    appName: APP_NAME,
    appSub: 'diagramación para lingüística sistémico-funcional',
    new: 'Nueva red', open: 'Abrir…', save: 'Guardar', export: 'Exportar…', guide: 'Guía', about: 'Acerca de',
    libsTitle: 'Componentes de terceros', libsIntro: 'Redes incluye estas librerías de código abierto:', libsShow: 'Ver los textos de licencia',
    netName: 'Nombre de la red', netNamePh: 'Por ejemplo: Modo en español',
    editorLbl: 'Red (un rasgo por línea, dos espacios por nivel)',
    howTitle: 'Cómo escribir la red',
    how: [
      ['MAYÚSCULAS', 'nombre de sistema (en VERSALITAS en la red)'],
      ['minúsculas', 'rasgo'],
      ['dos sistemas bajo un rasgo', 'simultaneidad (llave)'],
      ['> al inicio', 'enunciado de realización (se convierte en ↘)'],
      ['2da > tú', 'realización en la misma línea del rasgo (el > se convierte en ↘)'],
      ['ej. al inicio', 'ejemplo (opcional; no forma parte de Quiroz, 2016)'],
      ['rasgo ^T', 'marcado condicional (superíndice)'],
      ['SISTEMA (recursivo)', 'sistema recursivo: agrega ‖ / ‘seguir’ y el lazo de vuelta'],
      ['[] (recursivo)', 'sistema recursivo sin nombre'],
      ['(a y b)', 'condición de entrada compuesta: conjuntiva (y) o disyuntiva (o)'],
      ['rasgo | glosa', 'glosa: se guarda para Instancias, no se dibuja'],
    ],
    font: 'Fuente', size: 'Tamaño', spacing: 'Separación', reals: 'Realizaciones', examples: 'Ejemplos', zoom: 'Zoom',
    localFont: 'Fuente instalada…', localFontPh: 'Nombre exacto, p. ej. Times New Roman',
    empty: 'Escribe tu red a la izquierda.',
    notation: 'Notación:',
    canOpen: 'Se puede abrir en Instancias',
    annotate: 'Anotar textos con esta red en Instancias',
    warn_indent: 'sangría impar: usa dos espacios por nivel',
    warn_orphan: 'realización o ejemplo sin rasgo arriba',
    warn_markOnSystem: 'el marcado condicional (^I, ^T) va en un rasgo, no en un sistema',
    warn_compoundMissing: 'el rasgo «{name}» no está en la red',
    warn_compoundRepeated: 'el rasgo «{name}» aparece en más de un lugar: precisa cuál con el rasgo de arriba, p. ej. «poder > {name}»',
    warn_compoundMixed: 'una condición de entrada compuesta junta los rasgos con «y» o con «o», no con ambas',
    warn_compoundOne: 'una condición de entrada compuesta necesita al menos dos rasgos',
    warn_compoundEmpty: 'falta el sistema que va debajo de la condición de entrada compuesta, con más sangría',
    realHidden: 'Hay realizaciones ocultas: marca «Realizaciones», arriba del dibujo, para verlas',
    warn_compoundSameSystem: '«{name}» y «{name2}» son opciones del mismo sistema y no se eligen juntas: la condición con «y» nunca se cumple (¿quizás «o»?)',
    warn_compoundParen: 'revisa los paréntesis de la condición de entrada compuesta: se admite un grupo dentro de otro, como (3ra o (1ra y plural)), y entre rasgos y grupos va «y» u «o»',
    warn_recursiveLeaf: '«(recursivo)» va en un rasgo que tiene opciones debajo, o en el nombre de un sistema',
    warn_recursiveMany: 'de este rasgo salen varios sistemas: escribe «(recursivo)» junto al nombre del sistema que se repite',
    autosaveFail: 'No se pudo guardar automáticamente en este navegador. Usa «Guardar» para no perder la red.',
    otherTab: 'Esta red se está editando en otra pestaña: el guardado automático conserva solo la última. Usa «Guardar» para no perder trabajo.',
    exBigPng: 'La red es muy grande: el PNG se exportó a {dpi} ppp. Para máxima calidad, usa SVG o PDF.',
    line: 'Línea',
    invalid: 'Archivo no válido: no es una red ni un esquema de Instancias.',
    opened: 'Red abierta.', saved: 'Red guardada.', newDone: 'Red nueva.', undo: 'Deshacer',
    close: 'Cerrar', resize: 'Arrastra para cambiar el ancho; doble clic para restablecer',
    exTitle: 'Exportar la red',
    ex_png: 'PNG', ex_png_d: 'Imagen de alta resolución (300 ppp) para Word, Google Docs o Canva.',
    ex_svg: 'SVG', ex_svg_d: 'Imagen vectorial: nítida a cualquier tamaño. El texto va en trazos para que se vea igual en cualquier programa.',
    ex_pdf: 'PDF', ex_pdf_d: 'Para revistas, imprenta o LaTeX.',
    ex_pptx: 'PowerPoint (.pptx)', ex_pptx_d: 'Cada rasgo es un cuadro de texto editable. Si cambias a una fuente más ancha, el texto puede tocar las líneas: conviene elegir la fuente aquí y volver a exportar.',
    exReal: 'Mostrar realizaciones', exEx: 'Mostrar ejemplos', exTransp: 'Fondo transparente',
    exFontsIncluded: 'Las fuentes vienen incluidas en la app, con licencia libre: no se descargan de internet al exportar.',
    exFontBtn: 'Descargar la fuente', exFontHint: 'PowerPoint solo muestra fuentes instaladas en el computador. Si la fuente no está instalada, descárgala, abre cada archivo .ttf y elige «Instalar».',
    exLocalNote: 'Fuente instalada: el SVG usará el nombre de la fuente (se verá bien solo donde esté instalada) y el PDF se guardará como imagen de 300 ppp.',
    warnGlyph: 'Estos caracteres no se verán en las exportaciones (ninguna fuente incluida los tiene):',
    drawFail: 'No se pudo dibujar la red. Revisa la última línea escrita.',
    exGo: 'Exportar', exFail: 'No se pudo exportar. Intenta con otro formato.',
    guideBody: `<h2>Guía</h2>
<p>La red se escribe a la izquierda, un elemento por línea, y se dibuja sola a la derecha. Cada nivel de delicadeza lleva dos espacios más de sangría (la tecla Tab inserta dos espacios; para salir del editor con el teclado, presiona Esc y luego Tab). La condición de entrada es opcional.</p>
<h3>Cómo escribir la red</h3>
<table class="gt"><tr><th>Escribe</th><th>Significa</th></tr>
<tr><td><code>cláusula</code> (primera línea, en minúsculas)</td><td>condición de entrada</td></tr>
<tr><td><code>MODO</code> (en MAYÚSCULAS)</td><td>nombre de sistema; se dibuja en VERSALITAS sobre la flecha</td></tr>
<tr><td><code>mayor</code> (en minúsculas)</td><td>rasgo; los rasgos bajo un rasgo forman un sistema más delicado</td></tr>
<tr><td>dos sistemas en MAYÚSCULAS bajo un mismo rasgo</td><td>simultaneidad (llave)</td></tr>
<tr><td><code>&gt; +P: finito</code></td><td>enunciado de realización; el signo &gt; se convierte en ↘. También se puede escribir en la misma línea del rasgo: <code>2da &gt; tú</code> (queda <code>2da ↘ tú</code>)</td></tr>
<tr><td><code>ej. pocos estudios</code></td><td>ejemplo, en cursiva entre paréntesis (se muestra con «Ejemplos»)</td></tr>
<tr><td><code>monoglosia ^T</code></td><td>marcado condicional: la letra se dibuja como superíndice (también ^I)</td></tr>
<tr><td><code>TAXIS (recursivo)</code></td><td>sistema recursivo: se agrega el sistema simultáneo ‖ / ‘seguir’ con el lazo que vuelve a la entrada</td></tr>
<tr><td><code>[] (recursivo)</code></td><td>lo mismo, para un sistema recursivo sin nombre: los rasgos van debajo, con más sangría</td></tr>
<tr><td><code>señalizar (recursivo)</code></td><td>lo mismo, escrito en el rasgo del que sale el sistema que se repite; el lazo vuelve a ese rasgo</td></tr>
<tr><td><code>rasgo | glosa</code></td><td>glosa: no se dibuja, pero se conserva para Instancias</td></tr></table>
<p>Ejemplo:</p>
<pre>cláusula
  MODO
    mayor
      ↘ +P: finito
      indicativo
      imperativo
    menor</pre>
<p>Los enunciados de realización usan los símbolos de Quiroz (2016, tabla 2): + (insertar), ^ (secuenciar), / (conflar), # (posición inicial o final), · (sin orden), ; (separar operaciones) y : (preseleccionar).</p>
<h3>Condición de entrada compuesta</h3>
<p>Cuando un sistema depende de dos o más rasgos que están en ramas distintas, hay una condición de entrada compuesta (Quiroz, 2016, tabla 1). Se escribe al final de la red, sin sangría, una línea entre paréntesis con esos rasgos y, debajo, el sistema:</p>
<pre>pronombre
  PERSONA
    1ra
    2da
    3ra
  NÚMERO
    singular
    plural
(3ra y singular)
  GÉNERO
    fem
    masc</pre>
<p><code>(3ra y singular)</code> es la condición conjuntiva («si 3ra y singular»): las líneas llegan a una llave. <code>(3ra o singular)</code> es la disyuntiva («si 3ra o singular»): las líneas llegan a un corchete. Pueden ser más de dos rasgos, siempre unidos por «y» o por «o», no por ambos. El sistema se dibuja a la derecha, a media altura entre los rasgos.</p>
<p>Una condición puede llevar un grupo entre paréntesis, que se dibuja con su propia llave o corchete: <code>(3ra o (1ra y plural))</code> se lee «si 3ra, o bien si 1ra y plural». Se admite un grupo dentro de otro, no más.</p>
<p>Si un rasgo aparece en más de un lugar de la red, se precisa cuál con el rasgo de arriba: <code>(poder &gt; alto y singular)</code> es el «alto» que está bajo «poder».</p>
<h3>Ajustes</h3>
<p>Fuente, tamaño y separación cambian el dibujo al instante. «Realizaciones» y «Ejemplos» muestran u ocultan esos elementos. Con «Fuente instalada…» se puede usar una fuente del propio computador escribiendo su nombre exacto.</p>
<h3>Guardar y abrir</h3>
<p>«Guardar» descarga la red como archivo .json; «Abrir…» la recupera. El trabajo en curso también se guarda automáticamente en este navegador. Los archivos .json son esquemas compatibles con Instancias: se pueden abrir aquí los esquemas exportados desde Instancias y usar en Instancias las redes hechas aquí.</p>
<h3>Exportar</h3>
<p>PNG (300 ppp) para Word, Google Docs o Canva; SVG para una imagen nítida a cualquier tamaño; PDF para revistas o imprenta; PowerPoint (.pptx) para retocar el texto. Para PowerPoint conviene instalar la fuente elegida: la ventana Exportar permite descargarla.</p>`,
    aboutBody: `<h2>Acerca de</h2>
<p><b>Redes: diagramación para lingüística sistémico-funcional</b>, versión ${VERSION}. Una herramienta para dibujar redes sistémicas de la lingüística sistémico-funcional escribiéndolas como texto.</p>
<p>Autora: Paz Navia Vidal. Herramienta desarrollada con asistencia de Claude (Anthropic).</p>
<h3>Notación</h3>
<p>Las redes siguen las convenciones de notación de:</p>
<p class="ref">${QUIROZ_REF}</p>
<p>Los ejemplos junto a los rasgos no forman parte de las convenciones de Quiroz (2016), pero son una práctica habitual en las redes sistémicas publicadas.</p>
<h3>Instancias</h3>
<p>Para anotar textos con estas redes: <a href="https://paznv.github.io/instancias/" target="_blank" rel="noopener">Instancias: anotación para estudios del discurso</a>. Los archivos .json de ambas herramientas son compatibles.</p>
<h3>Cómo citar</h3>
<p>Navia Vidal, P. (2026). <i>Redes: diagramación para lingüística sistémico-funcional</i> (versión ${VERSION}) [Software]. <a href="${APP_URL}" target="_blank" rel="noopener">${APP_URL}</a></p>
<h3>Licencias</h3>
<p>Libre y abierta. Software: <a href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noopener">GPL-3.0</a>. Guía y textos: <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY 4.0</a>. Fuentes incluidas (Crimson Text, Liberation Serif, Literata, EB Garamond, Noto Serif, Open Sans e Inter): <a href="https://openfontlicense.org" target="_blank" rel="noopener">SIL Open Font License 1.1</a>. Liberation Serif va sin modificar; las demás, reducidas a los caracteres latinos. Liberation Serif tiene las mismas medidas que Times New Roman, que no se puede incluir porque no es libre.</p>
<h3>Privacidad</h3>
<p>La app funciona sin conexión: no envía datos a ningún servidor. Las redes se guardan en este navegador y en los archivos que descargues.</p>`,
  },
  en: {
    appName: 'Redes',
    appSub: 'diagramming for systemic functional linguistics',
    new: 'New network', open: 'Open…', save: 'Save', export: 'Export…', guide: 'Guide', about: 'About',
    libsTitle: 'Third-party components', libsIntro: 'Redes includes these open-source libraries:', libsShow: 'Show the licence texts',
    netName: 'Network name', netNamePh: 'For example: Spanish mood',
    editorLbl: 'Network (one feature per line, two spaces per level)',
    howTitle: 'How to write the network',
    how: [
      ['CAPITALS', 'system name (in SMALL CAPS in the network)'],
      ['lower case', 'feature'],
      ['two systems under a feature', 'simultaneity (brace)'],
      ['> at the start', 'realisation statement (becomes ↘)'],
      ['2nd > you', 'realisation on the feature’s own line (the > becomes ↘)'],
      ['ej. at the start', 'example (optional; not part of Quiroz, 2016)'],
      ['feature ^T', 'conditional marking (superscript)'],
      ['SYSTEM (recursive)', 'recursive system: adds ‖ / ‘go’ and the loop back'],
      ['[] (recursive)', 'unnamed recursive system'],
      ['(a and b)', 'compound entry condition: conjunctive (and) or disjunctive (or)'],
      ['feature | gloss', 'gloss: kept for Instancias, not drawn'],
    ],
    font: 'Font', size: 'Size', spacing: 'Spacing', reals: 'Realisations', examples: 'Examples', zoom: 'Zoom',
    localFont: 'Installed font…', localFontPh: 'Exact name, e.g. Times New Roman',
    empty: 'Write your network on the left.',
    notation: 'Notation:',
    canOpen: 'Can be opened in Instancias',
    annotate: 'Annotate texts with this network in Instancias',
    warn_indent: 'odd indentation: use two spaces per level',
    warn_orphan: 'realisation or example with no feature above',
    warn_markOnSystem: 'conditional marking (^I, ^T) goes on a feature, not on a system',
    warn_compoundMissing: 'the feature “{name}” is not in the network',
    warn_compoundRepeated: 'the feature “{name}” appears in more than one place: say which with the feature above it, e.g. “power > {name}”',
    warn_compoundMixed: 'a compound entry condition joins its features with “and” or with “or”, not both',
    warn_compoundOne: 'a compound entry condition needs at least two features',
    warn_compoundEmpty: 'the system that goes below the compound entry condition is missing (indented further)',
    realHidden: 'Some realisations are hidden: tick “Realisations”, above the drawing, to show them',
    warn_compoundSameSystem: '“{name}” and “{name2}” are options of the same system and are not chosen together: the condition with “and” is never met (perhaps “or”?)',
    warn_compoundParen: 'check the brackets of the compound entry condition: one group inside another is allowed, as in (3rd or (1st and plural)), with “and” or “or” between features and groups',
    warn_recursiveLeaf: '“(recursive)” goes on a feature with options below it, or on a system name',
    warn_recursiveMany: 'several systems come out of this feature: write “(recursive)” next to the name of the system that repeats',
    autosaveFail: 'Could not save automatically in this browser. Use “Save” so you don’t lose the network.',
    otherTab: 'This network is being edited in another tab: autosave keeps only the latest. Use “Save” so you don’t lose work.',
    exBigPng: 'The network is very large: the PNG was exported at {dpi} ppi. For best quality, use SVG or PDF.',
    line: 'Line',
    invalid: 'Invalid file: it is not a network or an Instancias scheme.',
    opened: 'Network opened.', saved: 'Network saved.', newDone: 'New network.', undo: 'Undo',
    close: 'Close', resize: 'Drag to change the width; double-click to reset',
    exTitle: 'Export the network',
    ex_png: 'PNG', ex_png_d: 'High-resolution image (300 ppi) for Word, Google Docs or Canva.',
    ex_svg: 'SVG', ex_svg_d: 'Vector image: sharp at any size. Text is converted to outlines so it looks the same in any program.',
    ex_pdf: 'PDF', ex_pdf_d: 'For journals, printing or LaTeX.',
    ex_pptx: 'PowerPoint (.pptx)', ex_pptx_d: 'Each feature is an editable text box. If you switch to a wider font, the text may touch the lines: better choose the font here and export again.',
    exReal: 'Show realisations', exEx: 'Show examples', exTransp: 'Transparent background',
    exFontsIncluded: 'Fonts are included in the app under a free licence: nothing is downloaded from the internet when exporting.',
    exFontBtn: 'Download the font', exFontHint: 'PowerPoint only shows fonts installed on the computer. If the font is not installed, download it, open each .ttf file and choose “Install”.',
    exLocalNote: 'Installed font: the SVG will use the font name (it will only look right where the font is installed) and the PDF will be saved as a 300 ppi image.',
    warnGlyph: 'These characters will not appear in exports (no included font has them):',
    drawFail: 'The network could not be drawn. Check the last line you typed.',
    exGo: 'Export', exFail: 'Could not export. Try another format.',
    guideBody: `<h2>Guide</h2>
<p>Write the network on the left, one item per line, and it is drawn automatically on the right. Each level of delicacy is indented two more spaces (the Tab key inserts two spaces; to leave the editor with the keyboard, press Esc and then Tab). The entry condition is optional.</p>
<h3>How to write the network</h3>
<table class="gt"><tr><th>Type</th><th>Meaning</th></tr>
<tr><td><code>clause</code> (first line, lower case)</td><td>entry condition</td></tr>
<tr><td><code>MOOD</code> (in CAPITALS)</td><td>system name; drawn in SMALL CAPS above the arrow</td></tr>
<tr><td><code>major</code> (lower case)</td><td>feature; features under a feature form a more delicate system</td></tr>
<tr><td>two CAPITALISED systems under the same feature</td><td>simultaneity (brace)</td></tr>
<tr><td><code>&gt; +P: finite</code></td><td>realisation statement; the &gt; sign becomes ↘. It can also go on the feature’s own line: <code>2nd &gt; you</code> (becomes <code>2nd ↘ you</code>)</td></tr>
<tr><td><code>ej. few studies</code></td><td>example, in italics within brackets (shown with “Examples”)</td></tr>
<tr><td><code>monogloss ^T</code></td><td>conditional marking: the letter is drawn as a superscript (also ^I)</td></tr>
<tr><td><code>TAXIS (recursive)</code></td><td>recursive system: adds the simultaneous system ‖ / ‘go’ with the loop back to the entry</td></tr>
<tr><td><code>[] (recursive)</code></td><td>the same, for an unnamed recursive system: its features go below, further indented</td></tr>
<tr><td><code>signal (recursive)</code></td><td>the same, written on the feature that leads to the repeating system; the loop goes back to that feature</td></tr>
<tr><td><code>feature | gloss</code></td><td>gloss: not drawn, but kept for Instancias</td></tr></table>
<p>Example:</p>
<pre>clause
  MOOD
    major
      ↘ +P: finite
      indicative
      imperative
    minor</pre>
<p>Realisation statements use the symbols in Quiroz (2016, table 2): + (insert), ^ (sequence), / (conflate), # (initial or final position), · (unordered), ; (separate operations) and : (preselect).</p>
<h3>Compound entry condition</h3>
<p>When a system depends on two or more features in different branches, there is a compound entry condition (Quiroz, 2016, table 1). Write at the end of the network, with no indentation, a line in parentheses with those features and, below it, the system:</p>
<pre>pronoun
  PERSON
    1st
    2nd
    3rd
  NUMBER
    singular
    plural
(3rd and singular)
  GENDER
    fem
    masc</pre>
<p><code>(3rd and singular)</code> is the conjunctive condition (“if 3rd and singular”): the lines meet at a brace. <code>(3rd or singular)</code> is the disjunctive one (“if 3rd or singular”): the lines meet at a bracket. There can be more than two features, always joined by “and” or by “or”, not both. The system is drawn to the right, halfway between the features.</p>
<p>A condition can include a group in brackets, drawn with its own brace or bracket: <code>(3rd or (1st and plural))</code> reads “if 3rd, or else if 1st and plural”. One group inside another is allowed, no deeper.</p>
<p>If a feature appears in more than one place in the network, say which with the feature above it: <code>(power &gt; high and singular)</code> is the “high” under “power”.</p>
<h3>Settings</h3>
<p>Font, size and spacing update the drawing immediately. “Realisations” and “Examples” show or hide those elements. “Installed font…” lets you use a font on your own computer by typing its exact name.</p>
<h3>Save and open</h3>
<p>“Save” downloads the network as a .json file; “Open…” loads it again. Work in progress is also saved automatically in this browser. The .json files are schemes compatible with Instancias: schemes exported from Instancias can be opened here, and networks made here can be used in Instancias.</p>
<h3>Export</h3>
<p>PNG (300 ppi) for Word, Google Docs or Canva; SVG for an image that stays sharp at any size; PDF for journals or printing; PowerPoint (.pptx) to edit the text. For PowerPoint, install the chosen font: the Export window lets you download it.</p>`,
    aboutBody: `<h2>About</h2>
<p><b>Redes: diagramming for systemic functional linguistics</b>, version ${VERSION}. A tool for drawing system networks in systemic functional linguistics by writing them as text.</p>
<p>Author: Paz Navia Vidal. Developed with assistance from Claude (Anthropic).</p>
<h3>Notation</h3>
<p>The networks follow the notation conventions in:</p>
<p class="ref">${QUIROZ_REF}</p>
<p>Examples next to features are not part of the conventions in Quiroz (2016), but they are common practice in published system networks.</p>
<h3>Instancias</h3>
<p>To annotate texts with these networks: <a href="https://paznv.github.io/instancias/" target="_blank" rel="noopener">Instancias: annotation for discourse studies</a>. The .json files of both tools are compatible.</p>
<h3>How to cite</h3>
<p>Navia Vidal, P. (2026). <i>Redes: diagramación para lingüística sistémico-funcional</i> (version ${VERSION}) [Software]. <a href="${APP_URL}" target="_blank" rel="noopener">${APP_URL}</a></p>
<h3>Licences</h3>
<p>Free and open. Software: <a href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noopener">GPL-3.0</a>. Guide and texts: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Included fonts (Crimson Text, Liberation Serif, Literata, EB Garamond, Noto Serif, Open Sans and Inter): <a href="https://openfontlicense.org" target="_blank" rel="noopener">SIL Open Font License 1.1</a>. Liberation Serif is unmodified; the others are subset to Latin characters. Liberation Serif has the same metrics as Times New Roman, which cannot be included because it is not free.</p>
<h3>Privacy</h3>
<p>The app works offline: it sends no data to any server. Networks are saved in this browser and in the files you download.</p>`,
  },
};
