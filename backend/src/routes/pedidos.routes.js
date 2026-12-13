
const express = require('express');
const router = express.Router();

const {
    registrarPedido,
    consultarPedidos,
    consultarPedidoPorId,
    actualizarEstadoPedido
} = require('../controllers/pedidos.controller');

const {
    verificarToken,
    verificarRol
} = require('../middleware/auth.middleware');

// Registrar un pedido: solamente clientes autenticados
router.post(
    '/',
    verificarToken,
    verificarRol('cliente'),
    registrarPedido
);

// Consultar todos los pedidos: clientes y administradores
router.get(
    '/',
    verificarToken,
    verificarRol('cliente', 'admin'),
    consultarPedidos
);

// Consultar un pedido específico
router.get(
    '/:id',
    verificarToken,
    verificarRol('cliente', 'admin'),
    consultarPedidoPorId
);

// Actualizar el estado de un pedido: solamente administradores
router.put(
    '/:id/estado',
    verificarToken,
    verificarRol('admin'),
    actualizarEstadoPedido
);

module.exports = router;
