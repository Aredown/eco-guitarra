# Eco Guitarra

**English: https://aredown.github.io/eco-guitarra/en/** · **Español: https://aredown.github.io/eco-guitarra/**

[![Eco Guitarra](src/publico/en/vista.png)](https://aredown.github.io/eco-guitarra/en/)

A free web app to learn guitar. It listens to your guitar through the microphone and teaches you songs phrase by phrase, with tab and a fretboard that shows which finger goes where.

- 200 classical guitar pieces included, from easy to hard, plus short tunes and first chords to start with.
- 30 rock, blues and Mexican songs: original riffs, power chords, traditional corridos.
- Practice menu: a short daily routine, chord tones on the fretboard, easy and jazz versions of chords, ear training, and a key finder that suggests scales and chords from the notes you play.
- Play the melody, the full arrangement or the chords.
- Add your own: Guitar Pro, MusicXML or MIDI files, a solo guitar recording or, on a computer, the sound of another browser tab.
- Tuner, metronome, chord change practice, capo, lower tunings and left-handed view.
- Everything runs on your device. What you play and the songs you add are never uploaded.
- No account, no ads. Works offline after the first visit.

**Install it.** iPhone or iPad: open it in Safari, tap Share, then “Add to Home Screen”. Android: open it in Chrome and tap “Install”. Computer: use Chrome or Edge and click the install icon in the address bar.

**How it hears you.** A small network trained on guitar sounds runs in your browser and turns the microphone signal into notes; the app compares them with the ones in the tab. It hears which note you played, not which string or finger you used. It works best with one guitar, in tune, close to the microphone and in a quiet place. It does make mistakes, mostly with fast passages, big chords and noisy rooms.

Measured on real recordings of a guitarist the network had never heard (GuitarSet), with the same code the app runs:

| | Slow notes it accepts | All notes | Wrongly marked, per 100 |
|---|---|---|---|
| Single notes | 98.5 % | 98.9 % | 2.8 |
| Chords and accompaniment | 99.7 % | 96.5 % | 1.4 |

It is lenient on purpose: it flags fewer than half of the wrong notes in red, but “Wait for me” does not move on until it hears the right one. With headset or laptop microphones (simulated on those same recordings) it accepts between 98 % and 99 % of slow notes.

Something not working, or a piece you'd like to see? [Open an issue](https://github.com/Aredown/eco-guitarra/issues).

There is one for piano too: [Eco Piano](https://github.com/Aredown/eco-piano).

---

## En español

App gratis para aprender guitarra. Oye tu guitarra por el micrófono y te enseña las canciones frase por frase, con tablatura y un diapasón que te dice qué dedo va en dónde.

- Trae 200 piezas clásicas de guitarra, de fáciles a difíciles, y melodías cortas y primeros acordes para empezar.
- 30 canciones de rock, blues y mexicanas: riffs originales, power chords y corridos tradicionales.
- Menú para practicar: rutina corta de cada día, las notas de cada acorde en el diapasón, versiones fáciles y de jazz, entrenamiento de oído y un buscador de tono que sugiere escalas y acordes según las notas que tocas.
- Toca la melodía, la pieza completa o los acordes.
- Agrega las que quieras: Guitar Pro, MusicXML o MIDI, un audio de guitarra sola o, en la compu, el sonido de otra pestaña.
- Afinador, metrónomo, práctica de cambios de acorde, cejilla, afinaciones más bajas y vista para zurdos.
- Todo pasa en tu aparato. Lo que tocas y las canciones que agregas no se suben a ningún lado.
- Sin cuenta y sin anuncios. Funciona sin internet después de abrirla la primera vez.

**Instalarla.** iPhone o iPad: ábrela en Safari, toca Compartir y luego «Agregar a inicio». Android: ábrela en Chrome y toca «Instalar». Compu: ábrela en Chrome o Edge y haz clic en el icono de instalar de la barra de direcciones.

**Cómo te oye.** Una red pequeña, entrenada con sonidos de guitarra, corre en tu navegador y convierte lo que entra por el micrófono en notas; la app las compara con las de la tablatura. Oye qué nota tocaste, no en qué cuerda ni con qué dedo. Funciona mejor con una sola guitarra, afinada, cerca del micrófono y en un lugar callado. Sí se equivoca, sobre todo en pasajes rápidos, acordes grandes y cuartos con ruido.

Medido con grabaciones reales de un guitarrista que la red nunca había oído (GuitarSet), con el mismo código de la app:

| | Golpes lentos que acepta | Todos los golpes | Errores falsos por cada 100 |
|---|---|---|---|
| Notas sueltas | 98.5 % | 98.9 % | 2.8 |
| Acordes y acompañamiento | 99.7 % | 96.5 % | 1.4 |

Es tolerante a propósito: marca en rojo menos de la mitad de las notas equivocadas, pero en «Espérame» no avanza hasta oír la correcta. Con micrófono de audífonos o de laptop (simulados sobre esas mismas grabaciones) acepta entre 98 y 99 % de los golpes lentos.

¿Algo no jala o quieres que agregue una pieza? [Escríbelo aquí](https://github.com/Aredown/eco-guitarra/issues).

También hay una para piano: [Eco Piano](https://github.com/Aredown/eco-piano).

---

## Build and test / Armarla y probarla

You need Node 22. / Se necesita Node 22.

```sh
npm ci
node tools/construye.mjs      # builds dist/ · arma dist/
node pruebas/publica.mjs      # checks dist/ · revisa dist/
node pruebas/servidor.mjs     # http://localhost:8123/eco-guitarra/
```

Every push to `main` is built, checked and published with GitHub Actions. The code is in `src/`, the songs in `canciones/`, the programs that prepare songs, sounds, images and the app's hearing in `tools/`, and the tests in `pruebas/`. Each file starts by saying what it does and how to run it (in Spanish).

Cada cambio en `main` se arma, se revisa y se publica solo con GitHub Actions. El código está en `src/`, las canciones en `canciones/`, los programas que preparan canciones, sonidos, imágenes y el oído de la app en `tools/`, y las pruebas en `pruebas/`. Cada archivo dice al principio qué hace y cómo se usa.

---

## Credits / Créditos

Scores come from [Mutopia Project](https://github.com/MutopiaProject/MutopiaProject). Who transcribed each one, and under which license, is listed in [CREDITOS.md](CREDITOS.md) and inside the app, at the end of the song list.

- Guitar sounds, all [CC0](licencias/CC0-1.0.txt): [Spanish Classical Guitar](https://github.com/freepats/spanish-classical-guitar) from FreePats, and [Shinyguitar](https://github.com/sfzinstruments/karoryfer.shinyguitar) and [Emilyguitar](https://github.com/sfzinstruments/karoryfer.emilyguitar) by D. Smolken (Karoryfer Lecolds). A few samples, compressed.
- The app's hearing was trained with those guitars plus [GuitarSet](https://zenodo.org/records/3371780) by Q. Xi, R. Bittner, J. Pauwels, X. Ye and J. P. Bello (ISMIR 2018, [CC BY 4.0](licencias/CC-BY-4.0.txt)), [NSynth](https://magenta.tensorflow.org/datasets/nsynth) and [Speech Commands](https://www.tensorflow.org/datasets/catalog/speech_commands), both by Google, [CC BY 4.0](licencias/CC-BY-4.0.txt).
- [alphaTab](https://github.com/CoderLine/alphaTab) 1.9.0 by Daniel Kuschny and contributors, to read Guitar Pro files: [MPL-2.0](licencias/MPL-2.0.txt). [What is used and where its source is](licencias/alphaTab.txt).

## Terms, privacy and copyright / Términos, privacidad y derechos de autor

[Terms, privacy and how to report something](https://aredown.github.io/eco-guitarra/en/legal.html) · [Términos, privacidad y cómo avisar si algo es tuyo](https://aredown.github.io/eco-guitarra/legal.html)

## License / Licencia

The code is [MIT](LICENSE). Each song keeps the license of its score: [CC0](licencias/CC0-1.0.txt), [CC BY 4.0](licencias/CC-BY-4.0.txt), [CC BY-SA 4.0](licencias/CC-BY-SA-4.0.txt) or [CC BY-SA 3.0](licencias/CC-BY-SA-3.0.txt). The short tunes and chord exercises are CC0.

El código es [MIT](LICENSE). Cada canción sigue con la licencia de su partitura (las de arriba). Las melodías cortas y los ejercicios de acordes son CC0.
