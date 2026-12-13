
const express = require('express');
const router = express.Router();

const {
    registrarCliente,
    iniciarSesion
} = require('../controllers/auth.controller');

const {
    verificarToken
} = require('../middleware/auth.middleware');

// Registrar una cuenta de cliente
router.post('/registro', registrarCliente);

// Iniciar sesión
router.post('/login', iniciarSesion);

// Consultar perfil del usuario autenticado
router.get('/perfil', verificarToken, (req, res) => {
    res.status(200).json({
        mensaje: 'Perfil obtenido correctamente',
        usuario: req.usuario
    });
});

module.exports = router;
