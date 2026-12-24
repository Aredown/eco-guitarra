// Escribe CREDITOS.md a partir de clasicas.json.   uso: node tools/mutopia/creditos.mjs
import fs from 'node:fs';
const R = new URL('../../', import.meta.url), C = JSON.parse(fs.readFileSync(new URL('canciones/clasicas.json', R))), REPO = 'https://github.com/MutopiaProject/MutopiaProject';
const URL_L = l => l === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/deed.es' : `https://creativecommons.org/licenses/${l.includes('SA') ? 'by-sa' : 'by'}/${l.match(/\d\.\d/)[0]}/deed.es`;
const celda = s => String(s).replace(/\|/g, '/'), NIV = ['', 'Fáciles', 'Intermedias', 'Difíciles'], cu = {}; for (const c of C) cu[c.cr[1]] = (cu[c.cr[1]] || 0) + 1;
const viejas = C.filter(c => c.cr[4]).length, fila = c => { const [q, l, r, id, pie] = c.cr; return `| ${celda(c.es)} | ${celda(c.by[0])} | ${celda(q)} | [${l}](${URL_L(l)})${pie ? ` (hoja: ${pie})` : ''} | [${id || 'carpeta'}](${REPO}/tree/master/${encodeURI(r)}) |`; };
fs.writeFileSync(new URL('CREDITOS.md', R), `# Créditos

*English: this page lists where every piece, sound and library in Eco Guitarra comes from, who made it and under which license. Tabs derived from CC BY-SA scores stay under CC BY-SA.*

Este archivo lo escribe \`tools/mutopia/creditos.mjs\` a partir de \`canciones/clasicas.json\`. No lo edites a mano.

## Las ${C.length} piezas clásicas

Todas vienen de partituras del [Proyecto Mutopia](https://www.mutopiaproject.org/) ([repositorio](${REPO})), hechas por personas voluntarias. Las obras son de dominio público: sus autores murieron hace más de cien años o son anónimas. Lo que lleva licencia es la transcripción, o el arreglo para guitarra, de cada persona.

Licencias: ${Object.entries(cu).sort((a, b) => b[1] - a[1]).map(([l, n]) => `${n} con [${l}](${URL_L(l)})`).join(', ')}.

**Qué cambiamos.** De cada partitura sacamos las notas, los compases y los dedos que traía. Tocamos las repeticiones de corrido, elegimos cuerda, traste y dedo para cada nota, y ajustamos el tempo.

**Licencia de las tablaturas.** Las versiones en tablatura que salen de una partitura CC BY-SA quedan bajo esa misma licencia, la que dice su renglón. Las que salen de una partitura CC BY piden dar crédito a quien la transcribió. Las CC0 no piden nada, pero igual damos las gracias. La licencia del programa no cambia nada de esto.
${viejas ? `
En ${viejas} partituras el pie de la hoja impresa todavía menciona una versión anterior de la misma licencia. La tabla usa la que hoy dice el encabezado del repositorio y anota la otra como «hoja».
` : ''}
${[1, 2, 3].map(k => `### ${NIV[k]}

| Pieza | Autor | Transcripción | Licencia | Original en Mutopia |
|---|---|---|---|---|
${C.filter(c => c.lv === k).map(fila).join('\n')}
`).join('\n')}
## Melodías y ejercicios de «Para empezar»

Son melodías tradicionales o de autores del siglo XIX (Beethoven, James Pierpont, Stephen Foster), ya de dominio público. Las escribimos a mano para esta app, igual que los calentamientos y las progresiones de acordes.

## Rock, blues, corridos y mexicanas

- **Hechos para esta app** ([CC0](${URL_L('CC0')})): los riffs, patrones y progresiones que dicen «Eco Guitarra» o «Práctica de acordes». «Blues rock en La» usa el acompañamiento común del blues de 12 compases.
- **Obras de dominio público, con arreglo nuestro** (CC0): Himno a la alegría, de Beethoven (murió en 1827); En la gruta del rey de la montaña, de Grieg (1907); Capricho 24, de Paganini (1840); Tocata y fuga en Re menor, de Bach (1750); Canon, de Pachelbel (1706).
- **Tradicionales, de autor desconocido**: La casa del sol naciente, La cucaracha, La Adelita, La Llorona (Oaxaca), La bamba (son jarocho de Veracruz, solo los acordes), Las mañanitas, La toma de Ciudad Juárez y los corridos de Leonardo Márquez, de Regalado y Tolentino y de Valerio Trujano. Van sin letra. Las melodías se revisaron con *El corrido mexicano*, de Vicente T. Mendoza, la Colección Essen de canciones populares y las partituras de dominio público de PDMX.

¿Algo de aquí es tuyo o le falta crédito? [Avísanos](https://aredown.github.io/eco-guitarra/legal.html#derechos).

## Sonidos de guitarra

Todas las muestras son [CC0](${URL_L('CC0')}), es decir, dominio público.

- **Spanish Classical Guitar**, de FreePats, grabada por Roberto (zenvoid.org). [Muestras](https://github.com/freepats/spanish-classical-guitar)
- **Shinyguitar** y **Emilyguitar**, de Karoryfer Lecolds, por D. Smolken. Muestras: [Shinyguitar](https://github.com/sfzinstruments/karoryfer.shinyguitar), [Emilyguitar](https://github.com/sfzinstruments/karoryfer.emilyguitar)

## Programas

- **[alphaTab](https://www.alphatab.net/)**: lee archivos de Guitar Pro, MusicXML y texto. Licencia [MPL-2.0](https://www.mozilla.org/en-US/MPL/2.0/).
- **[LilyPond](https://lilypond.org/)**: lo usamos en nuestra computadora para leer las partituras de Mutopia. No viene dentro de la app.

## Datos para entrenar el oído de la app

La red que escucha la guitarra se entrenó con estos datos. La app no los incluye.

- **GuitarSet**, de Q. Xi, R. Bittner, J. Pauwels, X. Ye y J. P. Bello (ISMIR 2018). [Página](https://zenodo.org/records/3371780). Licencia [CC BY 4.0](${URL_L('CC BY 4.0')}). Recortamos las grabaciones y les agregamos ruido, cuarto y micrófonos simulados.
- **NSynth**, de Google Magenta. [Página](https://magenta.tensorflow.org/datasets/nsynth). Licencia [CC BY 4.0](${URL_L('CC BY 4.0')}).
- **Speech Commands**, de Google. [Artículo](https://arxiv.org/abs/1804.03209). Licencia [CC BY 4.0](${URL_L('CC BY 4.0')}).
`);
console.log('CREDITOS.md:', C.length, 'piezas', cu);
