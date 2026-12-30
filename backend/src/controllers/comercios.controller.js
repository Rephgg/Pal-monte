
const pool = require('../config/db');

const COLUMNS = `id, nombre, tipo, direccion, coordenadas, telefono, horario, foto, calificacion`;

/** Agrega a cada comercio su ubicacion ({ lat, lng }) y su horario por dia (1 = lunes). */
const conHorarios = async (comercios) => {
  if (comercios.length === 0) return comercios;
  const [filas] = await pool.query(
    `SELECT id_comercio, dia_semana AS dia, hora_apertura AS abre, hora_cierre AS cierra, cerrado
     FROM horario_comercio WHERE id_comercio IN (?) ORDER BY dia_semana, hora_apertura`,
    [comercios.map((c) => c.id)]
  );
  return comercios.map((c) => {
    const [lat, lng] = (c.coordenadas || '').split(',').map(Number);
    return {
      ...c,
      ubicacion: lat && lng ? { lat, lng } : null,
      horarios: filas
        .filter((h) => h.id_comercio === c.id && !h.cerrado && h.abre && h.cierra)
        .map(({ dia, abre, cierra }) => ({ dia, abre, cierra })),
    };
  });
};

const getAll = async (req, res) => {
  try {
    const { tipo } = req.query;
    let rows;

    if (tipo && tipo !== 'todos') {
      [rows] = await pool.query(`SELECT ${COLUMNS} FROM comercio WHERE tipo = ? ORDER BY nombre`, [tipo]);
    } else {
      [rows] = await pool.query(`SELECT ${COLUMNS} FROM comercio ORDER BY nombre`);
    }

    res.json({ ok: true, data: await conHorarios(rows) });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const getById = async (req, res) => {
  try {
    const { comercio_id } = req.params;

    const [rows] = await pool.query(`SELECT ${COLUMNS}, verificado FROM comercio WHERE id = ?`, [comercio_id]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, msg: 'Comercio no encontrado' });
    }

    const [resenas] = await pool.query(
      `SELECT r.id, r.calificacion, r.comentario, r.fecha, u.nombre as usuario
       FROM resena r JOIN usuario u ON r.id_usuario = u.id
       WHERE r.id_comercio = ? ORDER BY r.fecha DESC`,
      [comercio_id]
    );

    const [prom] = await pool.query('SELECT AVG(calificacion) as promedio FROM resena WHERE id_comercio = ?', [comercio_id]);

    const [comercio] = await conHorarios(rows);
    res.json({
      ok: true,
      data: { ...comercio, resenas, promedio_calificacion: prom[0].promedio || 0 },
    });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const create = async (req, res) => {
  try {
    const { nombre, tipo, direccion, coordenadas, telefono, horario } = req.body || {};

    if (!nombre || !tipo) {
      return res.status(400).json({ ok: false, msg: 'nombre y tipo son requeridos' });
    }

    const [result] = await pool.query(
      `INSERT INTO comercio (nombre, tipo, direccion, coordenadas, telefono, horario)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nombre, tipo, direccion, coordenadas, telefono, horario]
    );

    res.status(201).json({ ok: true, msg: 'Comercio creado exitosamente', id: result.insertId });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const update = async (req, res) => {
  try {
    const { comercio_id } = req.params;
    const { nombre, tipo, direccion, coordenadas, telefono, horario } = req.body || {};

    const [result] = await pool.query(
      `UPDATE comercio SET nombre=?, tipo=?, direccion=?, coordenadas=?, telefono=?, horario=?
       WHERE id=?`,
      [nombre, tipo, direccion, coordenadas, telefono, horario, comercio_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, msg: 'Comercio no encontrado' });
    }

    res.json({ ok: true, msg: 'Comercio actualizado exitosamente' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const remove = async (req, res) => {
  try {
    const { comercio_id } = req.params;
    const [result] = await pool.query('DELETE FROM comercio WHERE id = ?', [comercio_id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, msg: 'Comercio no encontrado' });
    }

    res.json({ ok: true, msg: 'Comercio eliminado exitosamente' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

module.exports = { getAll, getById, create, update, remove };
