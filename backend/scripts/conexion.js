require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const pool = require('../src/config/db');

// Ejecuta una tarea sobre la base de datos y cierra la conexion al terminar.
// Si MySQL esta apagado avisa, pero no impide que el servidor arranque.
const ejecutar = async (nombre, tarea) => {
  try {
    await tarea(pool);
  } catch (err) {
    console.error(`[${nombre}] No se pudo completar: ${err.message || err.code}`);
    if (err.code !== 'ECONNREFUSED') process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

module.exports = { ejecutar };
