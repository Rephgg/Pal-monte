// Actualiza la estructura de la base de datos sin borrar informacion.
// Se puede ejecutar las veces que haga falta: solo aplica lo que falte.
const { ejecutar } = require('./conexion');

const tieneColumna = async (db, tabla, columna) => {
  const [filas] = await db.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
    [tabla, columna]
  );
  return filas.length > 0;
};

// Cada rodada puede indicar la ruta que va a recorrer.
const eventoConRuta = async (db) => {
  if (await tieneColumna(db, 'evento', 'id_ruta')) return;

  await db.query(
    `ALTER TABLE evento
       ADD COLUMN id_ruta INT NULL AFTER id_organizador,
       ADD CONSTRAINT fk_evento_ruta FOREIGN KEY (id_ruta) REFERENCES ruta (id) ON DELETE SET NULL`
  );

  const ejemplos = [
    ['Rodada dominical', 'Bosque del Centro'],
    ['Carrera de montaña', 'Cañón del Combeima'],
    ['Rodada familiar', 'Vuelta al Lago'],
    ['Competencia de descenso', 'Ruta del Combeima'],
  ];
  for (const [titulo, ruta] of ejemplos) {
    await db.query(
      'UPDATE evento SET id_ruta = (SELECT id FROM ruta WHERE nombre = ? LIMIT 1) WHERE titulo = ?',
      [ruta, titulo]
    );
  }
  console.log('[migrar] Las rodadas ya pueden indicar su ruta');
};

ejecutar('migrar', async (db) => {
  await eventoConRuta(db);
  console.log('[migrar] Base de datos al dia');
});
