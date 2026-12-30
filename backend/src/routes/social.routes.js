const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/social.controller');
const { verificarToken, soloPropio, soloDueno } = require('../middlewares/authMiddleware');

router.post('/seguidores', verificarToken, soloPropio('body', 'id_seguidor'), ctrl.seguir);                            
router.delete('/seguidores', verificarToken, soloPropio('query', 'seguidor_id'), ctrl.dejarDeSeguir);                   
router.get('/seguidores', ctrl.getSeguidores);                      

router.get('/publicaciones', ctrl.getPublicaciones);                
router.get('/publicaciones/:publicacion_id', ctrl.getPublicacionById); 
router.post('/publicaciones', verificarToken, soloPropio('body', 'id_usuario'), ctrl.createPublicacion);              
router.delete('/publicaciones/:publicacion_id', verificarToken, soloDueno('publicacion', 'publicacion_id'), ctrl.removePublicacion); 

router.get('/publicaciones/:publicacion_id/comentarios', ctrl.getComentarios); 
router.post('/comentarios', verificarToken, soloPropio('body', 'id_usuario'), ctrl.addComentario);                    
router.delete('/comentarios/:comentario_id', verificarToken, soloDueno('comentario', 'comentario_id'), ctrl.removeComentario); 

router.post('/publicaciones/:publicacion_id/me-gusta', verificarToken, soloPropio('body', 'id_usuario'), ctrl.darMeGusta); 
router.delete('/publicaciones/:publicacion_id/me-gusta', verificarToken, soloPropio('query', 'usuario_id'), ctrl.quitarMeGusta); 
router.get('/publicaciones/:publicacion_id/me-gusta', ctrl.getMeGusta); 

module.exports = router;