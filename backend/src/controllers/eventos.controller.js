
const pool = require('../config/db');
const { conPuntos } = require('../utils/puntos');

// Agrupa filas por una columna: { valor: [filas] }
const COLUMNAS = `e.id, e.titulo, e.descripcion, e.fecha, DATE_FORMAT(e.fecha, '%Y-%m-%d') AS dia,
              e.hora_inicio, e.lugar, e.cupo_max, e.cupo_actual, e.cancelado, e.id_ruta,
              r.nombre AS ruta_nombre, r.distancia_km, r.dificultad, r.elevacion`;

/** Pasa los datos de la ruta a un objeto aparte, con sus puntos. */
const conRuta = async (eventos) => {
  const rutas = await conPuntos(
    eventos.filter((e) => e.id_ruta).map((e) => ({
      id: e.id_ruta,
      nombre: e.ruta_nombre,
      distancia_km: Number(e.distancia_km),
      dificultad: e.dificultad,
      elevacion: e.elevacion,
    }))
  );
  const porId = new Map(rutas.map((r) => [r.id, r]));
  return eventos.map(({ id_ruta, ruta_nombre, distancia_km, dificultad, elevacion, ...evento }) => ({
    ...evento,
    ruta: porId.get(id_ruta) || null,
  }));
};

// Proximas rodadas, con su ruta, el perfil de altura y si la persona ya esta inscrita.
const getAll = async (req, res) => {
  try {
    const [eventos] = await pool.query(
      `SELECT ${COLUMNAS}
       FROM evento e LEFT JOIN ruta r ON r.id = e.id_ruta
       WHERE e.fecha >= CURDATE() AND e.cancelado = 0
       ORDER BY e.fecha ASC, e.hora_inicio ASC`
    );
    if (eventos.length === 0) return res.json({ ok: true, data: [] });

    const [inscripciones] = req.usuario
      ? await pool.query('SELECT id_evento FROM asistencia_evento WHERE id_usuario = ? AND id_evento IN (?)', [
          req.usuario.id,
          eventos.map((e) => e.id),
        ])
      : [[]];
    const inscrito = new Set(inscripciones.map((i) => i.id_evento));

    const data = (await conRuta(eventos)).map((e) => ({ ...e, inscrito: inscrito.has(e.id) }));
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const getById = async (req, res) => {
  try {
    const { evento_id } = req.params;

    const [rows] = await pool.query(
      `SELECT ${COLUMNAS}, u.nombre AS organizador
       FROM evento e
       LEFT JOIN ruta r ON r.id = e.id_ruta
       LEFT JOIN usuario u ON e.id_organizador = u.id
       WHERE e.id = ?`,
      [evento_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, msg: 'Evento no encontrado' });
    }

    const [asistentes] = await pool.query(
      `SELECT u.id, u.nombre FROM asistencia_evento a JOIN usuario u ON a.id_usuario = u.id
       WHERE a.id_evento = ?`,
      [evento_id]
    );

    // Los nombres de quienes van solo los ve quien tiene cuenta.
    const [evento] = await conRuta(rows);
    res.json({
      ok: true,
      data: {
        ...evento,
        inscrito: asistentes.some((a) => a.id === req.usuario?.id),
        asistentes: req.usuario ? asistentes : [],
      },
    });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const create = async (req, res) => {
  try {
    const { organizador_id } = req.query;
    const { titulo, descripcion, fecha, hora_inicio, lugar, cupo_max } = req.body || {};

    if (!titulo || !fecha || !hora_inicio || !lugar || cupo_max === undefined) {
      return res.status(400).json({ ok: false, msg: 'titulo, fecha, hora_inicio, lugar y cupo_max son requeridos' });
    }
    if (!organizador_id) {
      return res.status(400).json({ ok: false, msg: 'organizador_id es requerido (query)' });
    }

    const [result] = await pool.query(
      `INSERT INTO evento (titulo, descripcion, fecha, hora_inicio, lugar, cupo_max, id_organizador)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [titulo, descripcion, fecha, hora_inicio, lugar, cupo_max, organizador_id]
    );

    res.status(201).json({ ok: true, msg: 'Evento creado exitosamente', id: result.insertId });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const inscribir = async (req, res) => {
  try {
    const { evento_id } = req.params;
    const { usuario_id } = req.body || {};

    if (!usuario_id) {
      return res.status(400).json({ ok: false, msg: 'usuario_id es requerido' });
    }

    const [ev] = await pool.query('SELECT cupo_actual, cupo_max, cancelado FROM evento WHERE id = ?', [evento_id]);
    if (ev.length === 0) return res.status(404).json({ ok: false, msg: 'Evento no encontrado' });
    if (ev[0].cancelado) return res.status(400).json({ ok: false, msg: 'Evento cancelado' });
    if (ev[0].cupo_actual >= ev[0].cupo_max) return res.status(400).json({ ok: false, msg: 'No hay cupos disponibles' });

    const [ya] = await pool.query('SELECT * FROM asistencia_evento WHERE id_usuario = ? AND id_evento = ?', [usuario_id, evento_id]);
    if (ya.length > 0) return res.status(400).json({ ok: false, msg: 'Ya estás inscrito' });

    await pool.query('INSERT INTO asistencia_evento (id_usuario, id_evento) VALUES (?, ?)', [usuario_id, evento_id]);
    await pool.query('UPDATE evento SET cupo_actual = cupo_actual + 1 WHERE id = ?', [evento_id]);

    res.status(201).json({ ok: true, msg: 'Inscripción exitosa' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const cancelarInscripcion = async (req, res) => {
  try {
    const { evento_id } = req.params;
    const { usuario_id } = req.body || {};

    if (!usuario_id) return res.status(400).json({ ok: false, msg: 'usuario_id es requerido' });

    const [existe] = await pool.query('SELECT * FROM asistencia_evento WHERE id_usuario = ? AND id_evento = ?', [usuario_id, evento_id]);
    if (existe.length === 0) return res.status(400).json({ ok: false, msg: 'No estás inscrito a este evento' });

    await pool.query('DELETE FROM asistencia_evento WHERE id_usuario = ? AND id_evento = ?', [usuario_id, evento_id]);
    await pool.query('UPDATE evento SET cupo_actual = cupo_actual - 1 WHERE id = ?', [evento_id]);

    res.json({ ok: true, msg: 'Inscripción cancelada exitosamente' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const cancelarEvento = async (req, res) => {
  try {
    const { evento_id } = req.params;
    await pool.query('UPDATE evento SET cancelado = 1 WHERE id = ?', [evento_id]);
    res.json({ ok: true, msg: 'Evento cancelado' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const confirmar = async (req, res) => {
  try {
    const { evento_id } = req.params;
    const { usuario_id } = req.body || {};

    if (!usuario_id) return res.status(400).json({ ok: false, msg: 'usuario_id es requerido' });

    const [existe] = await pool.query('SELECT * FROM asistencia_evento WHERE id_usuario = ? AND id_evento = ?', [usuario_id, evento_id]);
    if (existe.length === 0) return res.status(400).json({ ok: false, msg: 'No estás inscrito a este evento' });

    await pool.query('UPDATE asistencia_evento SET confirmado = 1 WHERE id_usuario = ? AND id_evento = ?', [usuario_id, evento_id]);
    res.json({ ok: true, msg: 'Asistencia confirmada' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const asistio = async (req, res) => {
  try {
    const { evento_id } = req.params;
    const { usuario_id } = req.body || {};

    if (!usuario_id) return res.status(400).json({ ok: false, msg: 'usuario_id es requerido' });

    const [existe] = await pool.query('SELECT * FROM asistencia_evento WHERE id_usuario = ? AND id_evento = ?', [usuario_id, evento_id]);
    if (existe.length === 0) return res.status(400).json({ ok: false, msg: 'No estás inscrito a este evento' });

    await pool.query('UPDATE asistencia_evento SET confirmado = 1, asistio = 1 WHERE id_usuario = ? AND id_evento = ?', [usuario_id, evento_id]);
    res.json({ ok: true, msg: 'Asistencia registrada' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const getAllAdmin = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.id, e.titulo, e.descripcion, e.fecha, e.hora_inicio, e.lugar,
              e.cupo_max, e.cupo_actual, e.cancelado, u.nombre as organizador
       FROM evento e LEFT JOIN usuario u ON e.id_organizador = u.id
       ORDER BY e.fecha DESC`
    );
    res.json({ ok: true, data: rows });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const update = async (req, res) => {
  try {
    const { evento_id } = req.params;
    const { titulo, descripcion, fecha, hora_inicio, lugar, cupo_max } = req.body || {};

    const [result] = await pool.query(
      `UPDATE evento SET titulo=?, descripcion=?, fecha=?, hora_inicio=?, lugar=?, cupo_max=?
       WHERE id=?`,
      [titulo, descripcion, fecha, hora_inicio, lugar, cupo_max, evento_id]
    );

    if (result.affectedRows === 0) return res.status(404).json({ ok: false, msg: 'Evento no encontrado' });

    res.json({ ok: true, msg: 'Evento actualizado exitosamente' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const remove = async (req, res) => {
  try {
    const { evento_id } = req.params;
    const [result] = await pool.query('DELETE FROM evento WHERE id = ?', [evento_id]);

    if (result.affectedRows === 0) return res.status(404).json({ ok: false, msg: 'Evento no encontrado' });

    res.json({ ok: true, msg: 'Evento eliminado exitosamente' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

module.exports = { getAll, getById, create, inscribir, cancelarInscripcion, cancelarEvento, confirmar, asistio, getAllAdmin, update, remove };
