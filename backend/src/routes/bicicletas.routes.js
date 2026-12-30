const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/bicicletas.controller');
const { verificarToken, soloPropio, soloDueno } = require('../middlewares/authMiddleware');

router.get('/bicicletas', verificarToken, soloPropio('query', 'usuario_id'), ctrl.getByUsuario);                    
router.get('/bicicletas/:bicicleta_id', verificarToken, soloDueno('bicicleta', 'bicicleta_id'), ctrl.getById);           
router.post('/bicicletas', verificarToken, soloPropio('body', 'id_usuario'), ctrl.create);                         
router.put('/bicicletas/:bicicleta_id', verificarToken, soloDueno('bicicleta', 'bicicleta_id'), ctrl.update);            
router.delete('/bicicletas/:bicicleta_id', verificarToken, soloDueno('bicicleta', 'bicicleta_id'), ctrl.remove);         

module.exports = router;