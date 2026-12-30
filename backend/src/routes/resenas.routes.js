const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/resenas.controller');
const { verificarToken, soloPropio, soloDueno } = require('../middlewares/authMiddleware');

router.post('/resenas', verificarToken, soloPropio('body', 'id_usuario'), ctrl.create);              
router.put('/resenas/:resena_id', verificarToken, soloDueno('resena', 'resena_id'), ctrl.update);    
router.delete('/resenas/:resena_id', verificarToken, soloDueno('resena', 'resena_id'), ctrl.remove); 

module.exports = router;
