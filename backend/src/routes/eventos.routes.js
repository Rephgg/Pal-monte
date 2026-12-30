const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/eventos.controller');
const { verificarToken, tokenOpcional, verificarRol, soloAdmin, soloPropio, soloDueno } = require('../middlewares/authMiddleware');

router.get('/eventos', tokenOpcional, ctrl.getAll);                       
router.get('/eventos/:evento_id', tokenOpcional, ctrl.getById);           

router.post('/eventos', verificarToken, verificarRol('organizador', 'administrador'), soloPropio('query', 'organizador_id'), ctrl.create); 
router.post('/eventos/:evento_id/inscribir', verificarToken, soloPropio('body', 'usuario_id'), ctrl.inscribir);  
router.delete('/eventos/:evento_id/cancelar-inscripcion', verificarToken, soloPropio('body', 'usuario_id'), ctrl.cancelarInscripcion); 
router.put('/eventos/:evento_id/cancelar', verificarToken, verificarRol('organizador', 'administrador'), soloDueno('evento', 'evento_id', 'id_organizador'), ctrl.cancelarEvento); 
router.put('/eventos/:evento_id/confirmar', verificarToken, soloPropio('body', 'usuario_id'), ctrl.confirmar);     
router.put('/eventos/:evento_id/asistio', verificarToken, verificarRol('organizador', 'administrador'), soloDueno('evento', 'evento_id', 'id_organizador'), ctrl.asistio);          

router.get('/admin/eventos', ...soloAdmin, ctrl.getAllAdmin);            
router.put('/admin/eventos/:evento_id', ...soloAdmin, ctrl.update);      
router.delete('/admin/eventos/:evento_id', ...soloAdmin, ctrl.remove);   

module.exports = router;
