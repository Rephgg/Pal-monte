
const pool = require('../config/db');
const { conPuntos } = require('../utils/puntos');

const getByUsuario = async (req, res) => {
  try {
    const { usuario_id } = req.query;

    if (!usuario_id) return res.status(400).json({ ok: false, msg: 'usuario_id es requerido' });

    const [rows] = await pool.query(
      `SELECT r.id, r.nombre, r.distancia_km, r.dificultad, r.elevacion, r.zona,
              rr.fecha, rr.tiempo_real, rr.observaciones
       FROM ruta_realizada rr JOIN ruta r ON rr.id_ruta = r.id
       WHERE rr.id_usuario = ? ORDER BY rr.fecha DESC`,
      [usuario_id]
    );

    res.json({ ok: true, data: await conPuntos(rows) });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

const create = async (req, res) => {
  try {
    const { usuario_id, ruta_id, tiempo_real, observaciones = null } = req.body;

    if (!usuario_id || !ruta_id || tiempo_real === undefined) {
      return res.status(400).json({ ok: false, msg: 'usuario_id, ruta_id y tiempo_real son requeridos' });
    }

    const [usuarioExiste] = await pool.query('SELECT id FROM usuario WHERE id = ?', [usuario_id]);
    if (usuarioExiste.length === 0) {
      return res.status(400).json({ ok: false, msg: 'El usuario no existe' });
    }

    const [rutaExiste] = await pool.query('SELECT id FROM ruta WHERE id = ?', [ruta_id]);
    if (rutaExiste.length === 0) {
      return res.status(400).json({ ok: false, msg: 'La ruta no existe' });
    }

    const [yaHoy] = await pool.query(
      'SELECT * FROM ruta_realizada WHERE id_usuario = ? AND id_ruta = ? AND fecha = CURDATE()',
      [usuario_id, ruta_id]
    );
    if (yaHoy.length > 0) return res.status(400).json({ ok: false, msg: 'Ya registraste esta ruta hoy' });

    await pool.query(
      'INSERT INTO ruta_realizada (id_usuario, id_ruta, fecha, tiempo_real, observaciones) VALUES (?, ?, CURDATE(), ?, ?)',
      [usuario_id, ruta_id, tiempo_real, observaciones]
    );

    const [rutas] = await pool.query('SELECT distancia_km FROM ruta WHERE id = ?', [ruta_id]);
    const distancia_km = rutas.length > 0 ? rutas[0].distancia_km : 0;

    await pool.query('UPDATE perfil SET km_recorridos = km_recorridos + ? WHERE id_usuario = ?', [distancia_km, usuario_id]);

    res.status(201).json({ ok: true, msg: 'Ruta registrada como completada', km_agregados: distancia_km });
  } catch (err) {
    res.status(500).json({ ok: false, msg: 'Error de conexión', error: err.message });
  }
};

module.exports = { getByUsuario, create };
