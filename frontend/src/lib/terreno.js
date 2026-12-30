// Forma de la montana de cada ruta: capas de altura, recorrido y arboles.
// Todo va en un circulo de radio 1. Si la ruta trae puntos con altitud (como
// los de un GPX), la montana sale de ellos; si no, es una forma aproximada.

export const NIVELES = 12;
const N = 80;
const BORDE = 0.985;

const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

const azar = (k) => {
  const v = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Ondulacion suave y siempre igual para la misma semilla. */
function ondas(m, semilla) {
  const g = Array.from({ length: m * m }, (_, k) => azar(k + semilla));
  const s = (u) => u * u * (3 - 2 * u);
  return (x, y) => {
    const p = limitar((x + 1) / 2, 0, 1) * (m - 1.001);
    const r = limitar((y + 1) / 2, 0, 1) * (m - 1.001);
    const a = Math.floor(p);
    const b = Math.floor(r);
    const u = s(p - a);
    const v = s(r - b);
    const q = (i, j) => g[j * m + i];
    return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - v) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * v;
  };
}

/** Curva suave que pasa por todos los puntos. */
function suavizar(puntos, pasos) {
  const salida = [];
  for (let k = 0; k < puntos.length - 1; k++) {
    const p = [puntos[Math.max(0, k - 1)], puntos[k], puntos[k + 1], puntos[Math.min(puntos.length - 1, k + 2)]];
    for (let i = 0; i < pasos; i++) {
      const u = i / pasos;
      salida.push([0, 1].map((n) => 0.5 * (2 * p[1][n] + (p[2][n] - p[0][n]) * u
        + (2 * p[0][n] - 5 * p[1][n] + 4 * p[2][n] - p[3][n]) * u * u
        + (3 * p[1][n] - p[0][n] - 3 * p[2][n] + p[3][n]) * u ** 3)));
    }
  }
  salida.push(puntos[puntos.length - 1]);
  return salida;
}

// Lineas que cruzan cada cuadro de la malla, segun que esquinas quedan dentro.
const CASOS = {
  1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]],
  8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]],
};

/** Contornos cerrados donde `valores` pasa de negativo a positivo. */
function contornos(valores) {
  const lado = N + 1;
  const lugar = (v) => (v / N) * 2.1 - 1.05;
  const clave = (p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;
  const tramos = new Map();
  for (let j = 0; j < N; j++) {
    for (let k = 0; k < N; k++) {
      const v = [valores[j * lado + k], valores[j * lado + k + 1], valores[(j + 1) * lado + k + 1], valores[(j + 1) * lado + k]];
      const caso = v.reduce((a, z, n) => a | (z > 0 ? 1 << n : 0), 0);
      if (!CASOS[caso]) continue;
      const esquinas = [[k, j], [k + 1, j], [k + 1, j + 1], [k, j + 1]];
      const cruce = (n) => {
        const a = esquinas[n];
        const b = esquinas[(n + 1) % 4];
        const t = v[n] / (v[n] - v[(n + 1) % 4]);
        return [lugar(a[0] + (b[0] - a[0]) * t), lugar(a[1] + (b[1] - a[1]) * t)];
      };
      CASOS[caso].forEach(([a, b]) => {
        const desde = cruce(a);
        tramos.set(clave(desde), [desde, clave(cruce(b))]);
      });
    }
  }
  const lazos = [];
  while (tramos.size) {
    let k = tramos.keys().next().value;
    const lazo = [];
    while (tramos.has(k)) {
      const [p, sigue] = tramos.get(k);
      tramos.delete(k);
      lazo.push(p);
      k = sigue;
    }
    if (lazo.length > 9) lazos.push(lazo);
  }
  return lazos;
}

/** Hasta `n` puntos repartidos de forma pareja. */
const repartir = (lista, n) => (lista.length <= n ? lista : Array.from({ length: n }, (_, k) => lista[Math.round((k * (lista.length - 1)) / (n - 1))]));

/** Lleva los puntos reales al circulo, sin deformar el recorrido. */
function relieveReal(puntos, fuerza) {
  const coseno = Math.cos((puntos[0].lat * Math.PI) / 180);
  const xs = puntos.map((p) => p.lng * coseno);
  const ys = puntos.map((p) => -p.lat);
  const centro = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const radio = Math.max(...xs.map((x, i) => Math.hypot(x - centro[0], ys[i] - centro[1]))) || 1;
  const alturas = puntos.map((p) => p.altitud);
  const min = Math.min(...alturas);
  const alto = Math.max(...alturas) - min || 1;
  // Cada punto queda como [x, y, altura].
  const todos = puntos.map((_, i) => [
    ((xs[i] - centro[0]) / radio) * 0.64,
    ((ys[i] - centro[1]) / radio) * 0.64,
    0.12 + ((alturas[i] - min) / alto) * fuerza,
  ]);
  const guias = repartir(todos, 36);
  return {
    camino: repartir(todos, 90).map(([x, y]) => [x, y]),
    altura: (x, y) => {
      let suma = 0;
      let peso = 0;
      guias.forEach(([a, b, z]) => {
        const w = 1 / ((x - a) ** 2 + (y - b) ** 2 + 0.012) ** 1.7;
        suma += z * w;
        peso += w;
      });
      return suma / peso;
    },
  };
}

/** Montana aproximada segun la dificultad y los metros de subida. */
function relieveAproximado(ruta, semilla, fuerza) {
  const r = (k) => azar(semilla + k);
  const giro = -1.2 + (r(1) - 0.5) * 1.3;
  const cima = [Math.cos(giro) * 0.36, Math.sin(giro) * 0.36];
  const segundo = giro + (r(2) > 0.5 ? 1 : -1) * (1.7 + r(3) * 0.6);
  const tercero = segundo + 1.9;
  const cerros = [
    [...cima, 0.44 + r(4) * 0.08, 0.95 * fuerza],
    [Math.cos(segundo) * 0.52, Math.sin(segundo) * 0.52, 0.38 + r(5) * 0.06, (0.5 + r(6) * 0.32) * fuerza],
    [Math.cos(tercero) * 0.62, Math.sin(tercero) * 0.62, 0.3, 0.34 * fuerza],
  ];
  const altura = (x, y) => cerros.reduce((v, [a, b, g, z]) => v + z * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (g * g)), 0.08);

  if (ruta.dificultad === 'baja') {
    const inicio = 1.2 + r(7) * 1.2;
    const camino = Array.from({ length: 8 }, (_, k) => {
      const a = inicio + k * 0.66;
      const lejos = 0.5 + 0.17 * Math.sin(k * 2.1 + r(8) * 6);
      return [Math.cos(a) * lejos, Math.sin(a) * lejos];
    });
    return { altura, camino };
  }

  const salida = [(r(9) - 0.5) * 1.1, 0.66];
  const [dx, dy] = [cima[0] - salida[0], cima[1] - salida[1]];
  const largo = Math.hypot(dx, dy);
  const camino = Array.from({ length: 7 }, (_, k) => {
    const t = k / 6;
    const lado = Math.sin(t * 7.4 + r(10) * 3) * 0.17 * (1 - t);
    return [salida[0] + dx * t - (dy / largo) * lado, salida[1] + dy * t + (dx / largo) * lado];
  });
  return { altura, camino };
}

// Relieve del plano de Lugares: montanas al noroccidente y ciudad plana, como Ibague.
const CERROS = [[-0.75, -0.7, 0.55, 0.9], [0.05, -1, 0.4, 0.6], [-1, 0.25, 0.35, 0.4]];
const relievePlano = {
  camino: null,
  altura: (x, y) => CERROS.reduce((v, [a, b, g, z]) => v + z * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (g * g)), 0.08),
};

function crear(ruta, plano = false) {
  const semilla = ruta ? ruta.id * 97 + 31 : 77;
  const fuerza = ruta ? 0.3 + 0.7 * Math.sqrt(limitar((ruta.elevacion || 0) / 850, 0, 1)) : 0.22;
  const puntos = (ruta?.puntos || []).filter((p) => p.altitud != null);
  const real = puntos.length >= 3;
  const base = plano ? relievePlano : !ruta
    ? { camino: null, altura: (x, y) => 0.1 + 0.3 * Math.exp(-(x * x + y * y) / 0.22) }
    : real ? relieveReal(puntos, fuerza) : relieveAproximado(ruta, semilla, fuerza);

  const onda = ondas(5, semilla);
  const detalle = ondas(10, semilla + 200);
  // Hacia el borde la montana baja hasta la mesa, para que no quede cortada.
  const altura = (x, y) => {
    const v = base.altura(x, y) + (onda(x, y) - 0.5) * 0.24 * (0.5 + fuerza / 2) + (detalle(x, y) - 0.5) * 0.1;
    const t = plano ? 0 : limitar((Math.hypot(x, y) - 0.6) / 0.38, 0, 1);
    return 0.06 + (v - 0.06) * (1 - t * t * (3 - 2 * t) * 0.92);
  };

  const valores = [];
  const borde = [];
  for (let j = 0; j <= N; j++) {
    for (let k = 0; k <= N; k++) {
      const x = (k / N) * 2.1 - 1.05;
      const y = (j / N) * 2.1 - 1.05;
      valores.push(altura(x, y));
      borde.push(BORDE - Math.hypot(x, y));
    }
  }
  const adentro = valores.filter((_, i) => borde[i] > 0);
  const min = Math.min(...adentro);
  const max = Math.max(...adentro);

  const capas = Array.from({ length: NIVELES }, (_, l) => {
    const corte = l === 0 ? -9 : min + (max - min) * (l / NIVELES);
    return contornos(valores.map((v, i) => Math.min((v - corte) * 1.2, borde[i] - l * 0.0006)));
  });
  const nivel = (x, y) => (Math.hypot(x, y) > BORDE ? -1 : limitar(Math.floor(((altura(x, y) - min) / (max - min)) * NIVELES), 0, NIVELES - 1));

  const recorrido = base.camino ? suavizar(base.camino, Math.max(2, Math.round(110 / base.camino.length))) : [[0, 0]];
  const ruteada = recorrido.map(([x, y]) => [x, y, nivel(x, y)]);
  const alturas = ruteada.map((p) => p[2]);
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    for (let k = 1; k < alturas.length - 1; k++) alturas[k] = Math.max(ruteada[k][2], (alturas[k - 1] + alturas[k + 1]) / 2);
  }
  ruteada.forEach((p, k) => {
    p[2] = Math.min(alturas[k], NIVELES - 1);
  });

  const arboles = [];
  for (let k = 0; arboles.length < 34 && k < 400; k++) {
    const a = azar(k + semilla) * Math.PI * 2;
    const lejos = Math.sqrt(azar(k * 3 + semilla + 9)) * 0.9;
    const x = Math.cos(a) * lejos;
    const y = Math.sin(a) * lejos;
    const n = nivel(x, y);
    const cerca = (p) => Math.hypot(p[0] - x, p[1] - y) < 0.1;
    if (n < 0 || n > NIVELES * 0.55 || ruteada.some(cerca) || arboles.some(cerca)) continue;
    if ([[0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]].some(([i, j]) => nivel(x + i, y + j) !== n)) continue;
    arboles.push([x, y, n, 0.75 + azar(k + 5) * 0.5]);
  }

  // Alto de cada capa cuando el circulo mide 312 de radio.
  const paso = ruta ? 6 + 15 * Math.sqrt(limitar((ruta.elevacion || 0) / 850, 0, 1)) : 3;
  return { capas, ruta: ruteada, conRuta: !!base.camino, nivel, arboles, paso, real };
}

const guardados = new Map();

export function terrenoPlano() {
  if (!guardados.has('plano')) guardados.set('plano', crear(null, true));
  return guardados.get('plano');
}

/** Terreno de una ruta. Sin ruta devuelve una plaza con un ocobo. */
export function terrenoDe(ruta) {
  const clave = ruta ? `${ruta.id}-${ruta.puntos?.length || 0}-${ruta.elevacion}` : 'plaza';
  if (!guardados.has(clave)) guardados.set(clave, crear(ruta));
  return guardados.get(clave);
}
