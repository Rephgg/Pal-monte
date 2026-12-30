const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/notificaciones.controller');
const { verificarToken, soloAdmin, soloPropio, soloDueno } = require('../middlewares/authMiddleware');

router.get('/notificaciones', verificarToken, soloPropio('query', 'usuario_id'), ctrl.getByUsuario);                       
router.get('/notificaciones/no-leidas', verificarToken, soloPropio('query', 'usuario_id'), ctrl.getNoLeidas);              
router.post('/notificaciones', ...soloAdmin, ctrl.create);                            
router.put('/notificaciones/:notificacion_id/leida', verificarToken, soloDueno('notificacion', 'notificacion_id'), ctrl.marcarLeida); 
router.put('/notificaciones/leidas', verificarToken, soloPropio('query', 'usuario_id'), ctrl.marcarTodasLeidas);           
router.delete('/notificaciones/:notificacion_id', verificarToken, soloDueno('notificacion', 'notificacion_id'), ctrl.remove);         

module.exports = router;