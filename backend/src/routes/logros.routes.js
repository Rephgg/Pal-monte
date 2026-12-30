const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/logros.controller');
const { verificarToken, soloAdmin, soloPropio } = require('../middlewares/authMiddleware');

router.get('/logros', ctrl.getAll);                              
router.post('/admin/logros', ...soloAdmin, ctrl.create);                       
router.put('/admin/logros/:logro_id', ...soloAdmin, ctrl.update);              
router.delete('/admin/logros/:logro_id', ...soloAdmin, ctrl.remove);           

router.get('/logros-usuario', verificarToken, soloPropio('query', 'usuario_id'), ctrl.getLogrosByUsuario);          
router.post('/logros-usuario', ...soloAdmin, ctrl.desbloquear);                

module.exports = router;