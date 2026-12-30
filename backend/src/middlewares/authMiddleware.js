const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader?.split(' ')[1]; 

  if (!token) {
    return res.status(401).json({ ok: false, msg: 'Token requerido' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = decoded; 
    next();                 
  } catch (err) {
    return res.status(401).json({ ok: false, msg: 'Token invalido o expirado' });
  }
};

// Rutas publicas que muestran algo mas si hay sesion iniciada.
const tokenOpcional = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (token) {
    try {
      req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      req.usuario = undefined;
    }
  }
  next();
};

const verificarRol = (...rolesPermitidos) => (req, res, next) => {
  if (!req.usuario) {
    return res.status(401).json({ ok: false, msg: 'Token requerido' });
  }

  if (!rolesPermitidos.includes(req.usuario.rol)) {
    return res.status(403).json({ ok: false, msg: 'No tienes permisos para esta accion' });
  }

  next();
};

const soloAdmin = [verificarToken, verificarRol('administrador')];

const esAdmin = (usuario) => usuario.rol === 'administrador';
const mismoId = (a, b) => a != null && b != null && String(a) === String(b);
const sinPermiso = (res) =>
  res.status(403).json({ ok: false, msg: 'No tienes permisos sobre este recurso' });

// El id de usuario que llega en la peticion debe ser el del token.
// origen: 'params', 'query' o 'body'. Si falta, responde el controlador (400).
const soloPropio = (origen, campo) => (req, res, next) => {
  const id = req[origen]?.[campo];
  if (id === undefined || id === null || id === '') return next();
  if (esAdmin(req.usuario) || mismoId(id, req.usuario.id)) return next();
  return sinPermiso(res);
};

// El registro indicado en la URL debe pertenecer al usuario del token.
// tabla y columna son valores fijos del codigo, nunca datos de la peticion.
const soloDueno = (tabla, param, columna = 'id_usuario') => async (req, res, next) => {
  try {
    if (esAdmin(req.usuario)) return next();
    const [rows] = await pool.query('SELECT ?? AS dueno FROM ?? WHERE id = ?', [columna, tabla, req.params[param]]);
    if (rows.length === 0) return res.status(404).json({ ok: false, msg: 'Recurso no encontrado' });
    if (mismoId(rows[0].dueno, req.usuario.id)) return next();
    return sinPermiso(res);
  } catch (err) {
    next(err);
  }
};

module.exports = { verificarToken, tokenOpcional, verificarRol, soloAdmin, soloPropio, soloDueno };
