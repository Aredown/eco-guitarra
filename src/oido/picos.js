// De la probabilidad cuadro a cuadro a "se pulsó esta nota": un solo aviso por ataque.
import { P0, NP, HOP, SR } from './rasgos.js';
export const DT = HOP / SR;
/** cuadros entre el ataque real y el primer cuadro en que la red empieza a decirlo (medido con pruebas/oido.mjs) */
export const TARDE = 1;
export class Picos {
  constructor(piso = .1, ya = .55) { this.piso = piso; this.ya = ya; this.e = Array.from({ length: NP }, () => ({ on: 0, pk: 0, f: 0, d: 0, u: -99 })); this.k = 0; }
  /** pr: Float32Array(53). Devuelve [{p, x, k}] con la nota MIDI, la seguridad y el cuadro del ataque */
  paso(pr) {
    const out = [], k = this.k++;
    for (let i = 0; i < NP; i++) {
      const s = this.e[i], x = pr[i];
      if (!s.on) { if (x > this.piso && k - s.u > 2) { s.on = 1; s.pk = x; s.f = k; s.k0 = k; s.d = 0; } }
      else if (x > s.pk) { s.pk = x; s.f = k; }
      if (s.on && !s.d && (x >= this.ya || x < s.pk * .7 || k - s.k0 >= 5)) { s.d = 1; s.av = s.pk; out.push({ p: i + P0, x: s.pk, k: s.k0 - TARDE }); }
      else if (s.on && s.d === 1 && s.pk > this.ya && s.av < this.ya) { s.d = 2; out.push({ p: i + P0, x: s.pk, k: s.k0 - TARDE, sube: 1 }); }
      if (s.on && (x < s.pk * .35 || x < this.piso * .8)) { s.on = 0; s.u = k; }
    }
    return out;
  }
}
