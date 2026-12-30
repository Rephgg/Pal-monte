const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/sesiones.controller');
const { verificarToken, soloPropio } = require('../middlewares/authMiddleware');

router.post('/sesiones', verificarToken, soloPropio('body', 'id_usuario'), ctrl.create);                                  
router.get('/sesiones', verificarToken, soloPropio('query', 'usuario_id'), ctrl.getByUsuario);                             
router.get('/sesiones/validar', ctrl.validar);                          
router.delete('/sesiones/cerrar', verificarToken, ctrl.cerrar);                         

module.exports = router;