const pool = require('../config/db');

// Puntos que se envian por ruta: bastan para dibujar la montana.
const MAXIMO = 120;

const repartir = (puntos) => {
  if (puntos.length <= MAXIMO) return puntos;
  return Array.from({ length: MAXIMO }, (_, k) => puntos[Math.round((k * (puntos.length - 1)) / (MAXIMO - 1))]);
};

/** Agrega `puntos` ({ lat, lng, altitud }) a cada ruta de la lista. */
const conPuntos = async (rutas) => {
  const ids = [...new Set(rutas.map((r) => r.id))];
  if (ids.length === 0) return rutas;
  const [filas] = await pool.query(
    'SELECT id_ruta, lat, lng, altitud FROM punto_ruta WHERE id_ruta IN (?) ORDER BY id_ruta, orden',
    [ids]
  );
  const porRuta = new Map(ids.map((id) => [id, []]));
  filas.forEach((p) => porRuta.get(p.id_ruta).push({ lat: Number(p.lat), lng: Number(p.lng), altitud: p.altitud }));
  return rutas.map((r) => ({ ...r, puntos: repartir(porRuta.get(r.id)) }));
};

module.exports = { conPuntos };
