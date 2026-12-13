
const express = require('express');
const router = express.Router();

const {
    consultarProductos,
    registrarProducto,
    actualizarProducto,
    eliminarProducto
} = require('../controllers/productos.controller');

const {
    verificarToken,
    verificarRol
} = require('../middleware/auth.middleware');

// Middleware para subir fotografías
const subirImagen = require('../middleware/upload.middleware');


// CONSULTAR PRODUCTOS


router.get(
    '/',
    verificarToken,
    consultarProductos
);


// REGISTRAR PRODUCTO


router.post(
    '/',
    verificarToken,
    verificarRol('admin'),
    subirImagen.single('imagen'),
    registrarProducto
);


// ACTUALIZAR PRODUCTO


router.put(
    '/:id',
    verificarToken,
    verificarRol('admin'),
    subirImagen.single('imagen'),
    actualizarProducto
);


// DAR DE BAJA PRODUCTO


router.delete(
    '/:id',
    verificarToken,
    verificarRol('admin'),
    eliminarProducto
);

module.exports = router;
