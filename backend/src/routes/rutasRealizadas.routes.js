const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/rutasRealizadas.controller');
const { verificarToken, soloPropio } = require('../middlewares/authMiddleware');

router.get('/rutas-realizadas', verificarToken, soloPropio('query', 'usuario_id'), ctrl.getByUsuario);  
router.post('/rutas-realizadas', verificarToken, soloPropio('body', 'usuario_id'), ctrl.create);        

module.exports = router;
