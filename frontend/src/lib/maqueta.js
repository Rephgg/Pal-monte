// Dibuja en un canvas la montana de papel de una ruta.
import { NIVELES } from './terreno';

const COLORES = {
  claro: {
    bajo: [139, 176, 150], medio: [196, 217, 197], alto: [252, 253, 249], lado: [0.8, 0.84, 0.82],
    luz: 'rgba(255, 255, 255, 0.6)', sombra: [40, 72, 58], fuerza: 0.07, piso: 0.3,
    ruta: 'rgb(179, 38, 95)', pista: 'rgb(246, 250, 245)', arbol: ['rgb(86, 130, 102)', 'rgb(112, 156, 126)'], tronco: '#6d3a52',
  },
  oscuro: {
    bajo: [44, 72, 60], medio: [84, 121, 103], alto: [206, 226, 213], lado: [0.68, 0.72, 0.7],
    luz: 'rgba(255, 255, 255, 0.13)', sombra: [0, 0, 0], fuerza: 0.16, piso: 0.5,
    ruta: 'rgb(255, 128, 172)', pista: 'rgb(150, 174, 161)', arbol: ['rgb(30, 58, 46)', 'rgb(52, 88, 70)'], tronco: '#a87a90',
  },
};

const FLORES = [['#b8396d', 0, 0, 1], ['#d9628f', -2, -3, 0.8], ['#efa0be', -4, -6, 0.45]];
const RAMAS = [[0, -30, 14], [-11, -23, 10], [11, -23, 10]];

const suave = (t) => 1 - (1 - t) ** 3;
const limitar = (v) => Math.max(0, Math.min(1, v));
const mezclar = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const rgba = (v, a = 1) => `rgba(${v.map(Math.round)}, ${a})`;

/** El ocobo marca la llegada. */
function dibujarOcobo(x, u, v, e, tronco) {
  x.strokeStyle = tronco;
  x.lineWidth = 4 * e;
  x.beginPath();
  x.moveTo(u, v);
  x.lineTo(u, v - 18 * e);
  x.stroke();
  FLORES.forEach(([color, a, b, r]) => {
    x.fillStyle = color;
    x.beginPath();
    RAMAS.forEach(([i, j, s]) => {
      x.moveTo(u + (i + a + s * r) * e, v + (j + b) * e);
      x.arc(u + (i + a) * e, v + (j + b) * e, s * r * e, 0, Math.PI * 2);
    });
    x.fill();
  });
}

/**
 * `radio` y `cy` van en pixeles del canvas. `giro` en radianes, `avance` es la
 * parte recorrida de la ruta y `sube` cuanto se han levantado las capas (0 a 1).
 * `vacia` deja solo la base, y `plano` dibuja el relieve sin sombra ni ocobo.
 */
export function dibujarMaqueta(x, terreno, { ancho, alto, radio, cy, giro = -0.35, avance = 1, sube = 1, punto = false, vacia = false, plano = false, inclinacion = 0.56, oscuro = false }) {
  const c = COLORES[oscuro ? 'oscuro' : 'claro'];
  const e = radio / 300;
  const cx = ancho / 2;
  const co = Math.cos(giro);
  const se = Math.sin(giro);
  const paso = (terreno.paso * radio) / 312;
  const X = (p) => cx + (p[0] * co - p[1] * se) * radio;
  const Y = (p, z) => cy + (p[0] * se + p[1] * co) * radio * inclinacion - z;
  const altoDe = (l) => l * paso * suave(limitar(sube * 1.7 - (l / NIVELES) * 0.7));

  x.clearRect(0, 0, ancho, alto);
  x.lineJoin = 'round';
  x.lineCap = 'round';

  if (!plano) {
    const fondo = x.createRadialGradient(0, 0, radio * 0.7, 0, 0, radio * 1.16);
    fondo.addColorStop(0, rgba(c.sombra, c.piso));
    fondo.addColorStop(1, rgba(c.sombra, 0));
    x.save();
    x.translate(cx, cy + 30 * e);
    x.scale(1, inclinacion * 1.02);
    x.fillStyle = fondo;
    x.beginPath();
    x.arc(0, 0, radio * 1.16, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  (vacia ? terreno.capas.slice(0, 1) : terreno.capas).forEach((lazos, l) => {
    const z = altoDe(l);
    const t = l / (NIVELES - 1);
    const color = t < 0.55 ? mezclar(c.bajo, c.medio, t / 0.55) : mezclar(c.medio, c.alto, (t - 0.55) / 0.45);
    const trazar = (dz, dx = 0) => {
      x.beginPath();
      lazos.forEach((lazo) => {
        lazo.forEach((p, k) => (k ? x.lineTo(X(p) + dx, Y(p, z + dz)) : x.moveTo(X(p) + dx, Y(p, z + dz))));
        x.closePath();
      });
    };
    if (l) {
      x.fillStyle = rgba(c.sombra, c.fuerza);
      trazar(-paso + 1, 5 * e);
      x.fill('evenodd');
      trazar(-paso - 3 * e, 10 * e);
      x.fill('evenodd');
    }
    x.fillStyle = rgba(color.map((v, k) => v * c.lado[k]));
    for (let d = l ? Math.min(paso, z - altoDe(l - 1)) : 16 * e; d > 0; d -= 2) {
      trazar(-d);
      x.fill('evenodd');
    }
    x.fillStyle = rgba(color);
    trazar(0);
    x.fill('evenodd');
    x.strokeStyle = c.luz;
    x.lineWidth = Math.max(0.8, 1.3 * e);
    x.stroke();
  });

  if (vacia || sube < 0.75) return;
  const aparece = limitar((sube - 0.75) * 4);

  // Un punto se ve si nada mas alto lo tapa del lado de quien mira.
  const seVe = (p, z) => {
    for (let d = 0.05; d < 1.2; d += 0.05) {
      const n = terreno.nivel(p[0] + se * d, p[1] + co * d);
      if (n < 0) return true;
      if (altoDe(n) > z + d * radio * inclinacion + 3 * e) return false;
    }
    return true;
  };

  const puntos = terreno.ruta.map((p) => {
    const z = altoDe(p[2]);
    return [X(p), Y(p, z + 2 * e), seVe(p, z)];
  });
  const fin = Math.round((puntos.length - 1) * avance);
  const linea = (hasta, color, grosor) => {
    x.strokeStyle = color;
    x.lineWidth = grosor;
    for (let k = 0; k < hasta; k++) {
      x.globalAlpha = aparece * (puntos[k][2] ? 1 : 0.22);
      x.beginPath();
      x.moveTo(puntos[k][0], puntos[k][1]);
      x.lineTo(puntos[k + 1][0], puntos[k + 1][1]);
      x.stroke();
    }
    x.globalAlpha = aparece;
  };
  x.globalAlpha = aparece;
  if (terreno.conRuta) {
    linea(puntos.length - 1, c.pista, 11 * e);
    linea(fin, c.ruta, 8 * e);
  }

  terreno.arboles
    .map((p) => ({ p, z: altoDe(p[2]) }))
    .filter(({ p, z }) => seVe(p, z))
    .sort((a, b) => Y(a.p, a.z) - Y(b.p, b.z))
    .forEach(({ p, z }) => {
      const r = 8.5 * e * p[3];
      const u = X(p);
      const v = Y(p, z);
      x.fillStyle = rgba(c.sombra, 0.16);
      x.beginPath();
      x.ellipse(u + r * 0.5, v, r, r * 0.5, 0, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = c.arbol[0];
      x.beginPath();
      x.arc(u, v - r * 1.05, r, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = c.arbol[1];
      x.beginPath();
      x.arc(u - r * 0.22, v - r * 1.3, r * 0.66, 0, Math.PI * 2);
      x.fill();
    });

  if (!plano) {
    const meta = puntos[puntos.length - 1];
    dibujarOcobo(x, meta[0], meta[1], (terreno.conRuta ? 1.5 : 2.6) * e, c.tronco);
  }

  if (punto && terreno.conRuta && avance < 1) {
    const [u, v] = puntos[fin];
    x.fillStyle = '#ffffff';
    x.beginPath();
    x.arc(u, v - 4 * e, 15 * e, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = c.ruta;
    x.beginPath();
    x.arc(u, v - 4 * e, 10 * e, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 1;
}
