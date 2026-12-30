// Pone las rodadas de ejemplo en los proximos dias, con varias salidas el mismo dia.
// No toca las rodadas creadas por los usuarios.
const { ejecutar } = require('./conexion');

// Titulo y dias que faltan para la salida.
const EJEMPLOS = [
  ['Rodada dominical', 3], ['Competencia de descenso', 3], ['Ciclo paseo nocturno', 3],
  ['Rodada familiar', 8], ['Taller de mecánica básica', 8],
  ['Carrera de montaña', 15],
];

ejecutar('datos-demo', async (db) => {
  let movidas = 0;
  for (const [titulo, dias] of EJEMPLOS) {
    const [r] = await db.query(
      `UPDATE evento SET fecha = DATE_ADD(CURDATE(), INTERVAL ? DAY)
       WHERE titulo = ?`,
      [dias, titulo]
    );
    movidas += r.affectedRows;
  }
  console.log(`[datos-demo] Rodadas de ejemplo actualizadas: ${movidas}`);
});
