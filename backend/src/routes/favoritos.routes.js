const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/favoritos.controller');
const { verificarToken, soloPropio } = require('../middlewares/authMiddleware');

router.get('/favoritos', verificarToken, soloPropio('query', 'usuario_id'), ctrl.getByUsuario);            
router.post('/favoritos', verificarToken, soloPropio('body', 'usuario_id'), ctrl.add);                    
router.delete('/favoritos', verificarToken, soloPropio('body', 'usuario_id'), ctrl.remove);               

module.exports = router;
