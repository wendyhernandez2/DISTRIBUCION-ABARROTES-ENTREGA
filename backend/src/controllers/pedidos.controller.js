
const pool = require('../config/database');


// FUNCIONES AUXILIARES


// Crear errores controlados para responder al cliente.
const crearError = (mensaje, statusCode = 400) => {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
};


// REGISTRAR UN PEDIDO O PREVENTA


const registrarPedido = async (req, res) => {
    let conexion;
    let transaccionActiva = false;

    try {
        const { productos, observaciones } = req.body;
        const id_usuario = req.usuario.id_usuario;

        // Validar que existan productos.
        if (!Array.isArray(productos) || productos.length === 0) {
            throw crearError(
                'El pedido debe contener al menos un producto'
            );
        }

        // Limitar la cantidad de elementos recibidos.
        if (productos.length > 50) {
            throw crearError(
                'El pedido no puede contener más de 50 elementos'
            );
        }

        // Validar observaciones.
        if (
            observaciones !== undefined &&
            observaciones !== null &&
            (
                typeof observaciones !== 'string' ||
                observaciones.length > 1000
            )
        ) {
            throw crearError(
                'Las observaciones deben ser texto y tener máximo 1000 caracteres'
            );
        }

        // Agrupar productos repetidos.
        const productosAgrupados = new Map();

        for (const item of productos) {

            if (
                !item ||
                typeof item !== 'object' ||
                Array.isArray(item)
            ) {
                throw crearError(
                    'La información de los productos no es válida'
                );
            }

            const id_producto = Number(item.id_producto);
            const cantidad = Number(item.cantidad);

            if (
                item.id_producto === undefined ||
                item.id_producto === null ||
                String(item.id_producto).trim() === '' ||
                item.cantidad === undefined ||
                item.cantidad === null ||
                String(item.cantidad).trim() === '' ||
                !Number.isInteger(id_producto) ||
                !Number.isInteger(cantidad) ||
                id_producto <= 0 ||
                cantidad <= 0
            ) {
                throw crearError(
                    'Los productos o cantidades no son válidos'
                );
            }

            const cantidadAcumulada =
                (productosAgrupados.get(id_producto) || 0) + cantidad;

            if (!Number.isSafeInteger(cantidadAcumulada)) {
                throw crearError(
                    'La cantidad solicitada es demasiado grande'
                );
            }

            productosAgrupados.set(
                id_producto,
                cantidadAcumulada
            );
        }

        conexion = await pool.getConnection();

        await conexion.beginTransaction();
        transaccionActiva = true;

        // Buscar el perfil del cliente.
        const [clientes] = await conexion.query(
            `SELECT id_cliente
             FROM clientes
             WHERE id_usuario = ?`,
            [id_usuario]
        );

        if (clientes.length === 0) {
            throw crearError(
                'No se encontró el perfil del cliente',
                404
            );
        }

        const id_cliente = clientes[0].id_cliente;

        let total = 0;
        const detalles = [];

        // Consultar y bloquear cada producto.
        for (const [id_producto, cantidad] of productosAgrupados) {

            const [resultado] = await conexion.query(
                `SELECT id_producto, nombre, precio, stock
                 FROM productos
                 WHERE id_producto = ? AND activo = TRUE
                 FOR UPDATE`,
                [id_producto]
            );

            if (resultado.length === 0) {
                throw crearError(
                    `El producto ${id_producto} no existe o no está disponible`,
                    404
                );
            }

            const producto = resultado[0];
            const stockDisponible = Number(producto.stock);
            const precio = Number(producto.precio);

            if (
                !Number.isSafeInteger(stockDisponible) ||
                stockDisponible < 0 ||
                !Number.isFinite(precio) ||
                precio < 0
            ) {
                throw crearError(
                    `Los datos del producto ${producto.nombre} no son válidos`,
                    500
                );
            }

            // Comprobar existencias.
            if (stockDisponible < cantidad) {
                throw crearError(
                    `Stock insuficiente para ${producto.nombre}. Disponible: ${stockDisponible}`,
                    409
                );
            }

            const subtotal = precio * cantidad;

            if (!Number.isFinite(subtotal)) {
                throw crearError(
                    'No fue posible calcular el total del pedido'
                );
            }

            total += subtotal;

            detalles.push({
                id_producto,
                cantidad,
                precio,
                subtotal
            });
        }

        // Evitar problemas con cantidades o totales excesivos.
        if (!Number.isFinite(total) || total > 99999999.99) {
            throw crearError(
                'El total del pedido supera el límite permitido'
            );
        }

        total = Number(total.toFixed(2));

        // Registrar el pedido.
        const [pedido] = await conexion.query(
            `INSERT INTO pedidos
             (id_cliente, total, observaciones)
             VALUES (?, ?, ?)`,
            [
                id_cliente,
                total,
                observaciones?.trim() || null
            ]
        );

        const id_pedido = pedido.insertId;

        // Registrar detalles y descontar inventario.
        for (const detalle of detalles) {

            await conexion.query(
                `INSERT INTO detalle_pedido
                 (id_pedido, id_producto, cantidad, precio_unitario, subtotal)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    id_pedido,
                    detalle.id_producto,
                    detalle.cantidad,
                    detalle.precio,
                    detalle.subtotal
                ]
            );

            const [actualizacion] = await conexion.query(
                `UPDATE productos
                 SET stock = stock - ?
                 WHERE id_producto = ?
                   AND activo = TRUE
                   AND stock >= ?`,
                [
                    detalle.cantidad,
                    detalle.id_producto,
                    detalle.cantidad
                ]
            );

            if (actualizacion.affectedRows !== 1) {
                throw crearError(
                    'No fue posible actualizar las existencias del producto',
                    409
                );
            }
        }

        await conexion.commit();
        transaccionActiva = false;

        res.status(201).json({
            mensaje: 'Pedido registrado correctamente',
            id_pedido,
            total,
            estado: 'pendiente'
        });

    } catch (error) {

        if (conexion && transaccionActiva) {
            try {
                await conexion.rollback();
                transaccionActiva = false;
            } catch (errorRollback) {
                console.error(
                    'Error al revertir la transacción:',
                    errorRollback.message
                );
            }
        }

        console.error(
            'Error al registrar pedido:',
            error.message
        );

        const statusCode = error.statusCode || 500;

        res.status(statusCode).json({
            mensaje: statusCode === 500
                ? 'No fue posible registrar el pedido'
                : error.message
        });

    } finally {
        if (conexion) {
            conexion.release();
        }
    }
};


// ==========================================
// CONSULTAR LOS PEDIDOS
// ==========================================

const consultarPedidos = async (req, res) => {
    try {
        const id_usuario = req.usuario.id_usuario;
        const esAdmin = req.usuario.rol === 'admin';

        let consulta = `
            SELECT
                p.id_pedido,
                p.id_cliente,
                p.fecha_pedido,
                p.estado,
                p.total,
                p.observaciones,
                u.nombre AS nombre_cliente,
                u.correo AS correo_cliente
            FROM pedidos p
            INNER JOIN clientes c
                ON p.id_cliente = c.id_cliente
            INNER JOIN usuarios u
                ON c.id_usuario = u.id_usuario
        `;

        const parametros = [];

        // Los clientes solamente consultan sus pedidos.
        if (!esAdmin) {
            consulta += ' WHERE c.id_usuario = ?';
            parametros.push(id_usuario);
        }

        consulta += ' ORDER BY p.fecha_pedido DESC';

        const [pedidos] = await pool.query(
            consulta,
            parametros
        );

        // Obtener detalles de cada pedido.
        for (const pedido of pedidos) {

            const [detalles] = await pool.query(
                `SELECT
                    d.id_producto,
                    pr.nombre,
                    d.cantidad,
                    d.precio_unitario,
                    d.subtotal
                 FROM detalle_pedido d
                 INNER JOIN productos pr
                    ON d.id_producto = pr.id_producto
                 WHERE d.id_pedido = ?`,
                [pedido.id_pedido]
            );

            pedido.productos = detalles;
        }

        res.status(200).json({
            mensaje: 'Pedidos obtenidos correctamente',
            total: pedidos.length,
            pedidos
        });

    } catch (error) {

        console.error(
            'Error al consultar pedidos:',
            error.message
        );

        res.status(500).json({
            mensaje: 'Error al consultar los pedidos'
        });
    }
};



// CONSULTAR UN PEDIDO ESPECÍFICO

const consultarPedidoPorId = async (req, res) => {
    try {
        const id_pedido = Number(req.params.id);
        const id_usuario = req.usuario.id_usuario;
        const esAdmin = req.usuario.rol === 'admin';

        if (
            !Number.isInteger(id_pedido) ||
            id_pedido <= 0 ||
            String(req.params.id).trim() === ''
        ) {
            return res.status(400).json({
                mensaje: 'El ID del pedido no es válido'
            });
        }

        let consulta = `
            SELECT
                p.id_pedido,
                p.id_cliente,
                p.fecha_pedido,
                p.estado,
                p.total,
                p.observaciones,
                u.nombre AS nombre_cliente,
                u.correo AS correo_cliente
            FROM pedidos p
            INNER JOIN clientes c
                ON p.id_cliente = c.id_cliente
            INNER JOIN usuarios u
                ON c.id_usuario = u.id_usuario
            WHERE p.id_pedido = ?
        `;

        const parametros = [id_pedido];

        // Comprobar que el pedido pertenezca al cliente.
        if (!esAdmin) {
            consulta += ' AND c.id_usuario = ?';
            parametros.push(id_usuario);
        }

        const [pedidos] = await pool.query(
            consulta,
            parametros
        );

        if (pedidos.length === 0) {
            return res.status(404).json({
                mensaje: 'Pedido no encontrado'
            });
        }

        const pedido = pedidos[0];

        const [detalles] = await pool.query(
            `SELECT
                d.id_producto,
                pr.nombre,
                d.cantidad,
                d.precio_unitario,
                d.subtotal
             FROM detalle_pedido d
             INNER JOIN productos pr
                ON d.id_producto = pr.id_producto
             WHERE d.id_pedido = ?`,
            [id_pedido]
        );

        pedido.productos = detalles;

        res.status(200).json({
            mensaje: 'Pedido obtenido correctamente',
            pedido
        });

    } catch (error) {

        console.error(
            'Error al consultar pedido:',
            error.message
        );

        res.status(500).json({
            mensaje: 'Error al consultar el pedido'
        });
    }
};



// ACTUALIZAR EL ESTADO DE UN PEDIDO


const actualizarEstadoPedido = async (req, res) => {
    let conexion;
    let transaccionActiva = false;

    try {
        const id_pedido = Number(req.params.id);
        const { estado } = req.body;

        if (
            !Number.isInteger(id_pedido) ||
            id_pedido <= 0 ||
            String(req.params.id).trim() === ''
        ) {
            return res.status(400).json({
                mensaje: 'El ID del pedido no es válido'
            });
        }

        const estadosPermitidos = [
            'pendiente',
            'en_preparacion',
            'en_reparto',
            'entregado',
            'cancelado'
        ];

        if (
            typeof estado !== 'string' ||
            !estadosPermitidos.includes(estado)
        ) {
            return res.status(400).json({
                mensaje: 'El estado indicado no es válido',
                estados_permitidos: estadosPermitidos
            });
        }

        conexion = await pool.getConnection();

        await conexion.beginTransaction();
        transaccionActiva = true;

        // Bloquear el pedido durante la actualización.
        const [pedidos] = await conexion.query(
            `SELECT id_pedido, estado
             FROM pedidos
             WHERE id_pedido = ?
             FOR UPDATE`,
            [id_pedido]
        );

        if (pedidos.length === 0) {
            await conexion.rollback();
            transaccionActiva = false;

            return res.status(404).json({
                mensaje: 'Pedido no encontrado'
            });
        }

        const estadoActual = pedidos[0].estado;

        // Definir transiciones permitidas.
        const transiciones = {
            pendiente: ['en_preparacion', 'cancelado'],
            en_preparacion: ['en_reparto', 'cancelado'],
            en_reparto: ['entregado'],
            entregado: [],
            cancelado: []
        };

        if (
            !transiciones[estadoActual] ||
            !transiciones[estadoActual].includes(estado)
        ) {
            await conexion.rollback();
            transaccionActiva = false;

            return res.status(400).json({
                mensaje: `No se permite cambiar de ${estadoActual} a ${estado}`
            });
        }

        // Restaurar inventario si se cancela el pedido.
        if (estado === 'cancelado') {

            const [detalles] = await conexion.query(
                `SELECT id_producto, cantidad
                 FROM detalle_pedido
                 WHERE id_pedido = ?`,
                [id_pedido]
            );

            for (const detalle of detalles) {

                await conexion.query(
                    `UPDATE productos
                     SET stock = stock + ?
                     WHERE id_producto = ?`,
                    [
                        detalle.cantidad,
                        detalle.id_producto
                    ]
                );
            }
        }

        // Actualizar el estado del pedido.
        await conexion.query(
            `UPDATE pedidos
             SET estado = ?
             WHERE id_pedido = ?`,
            [estado, id_pedido]
        );

        await conexion.commit();
        transaccionActiva = false;

        res.status(200).json({
            mensaje: estado === 'cancelado'
                ? 'Pedido cancelado e inventario restaurado correctamente'
                : 'Estado del pedido actualizado correctamente',
            id_pedido,
            estado_anterior: estadoActual,
            nuevo_estado: estado
        });

    } catch (error) {

        if (conexion && transaccionActiva) {
            try {
                await conexion.rollback();
                transaccionActiva = false;
            } catch (errorRollback) {
                console.error(
                    'Error al revertir la transacción:',
                    errorRollback.message
                );
            }
        }

        console.error(
            'Error al actualizar pedido:',
            error.message
        );

        res.status(500).json({
            mensaje: 'Error al actualizar el estado del pedido'
        });

    } finally {
        if (conexion) {
            conexion.release();
        }
    }
};



// EXPORTAR FUNCIONES


module.exports = {
    registrarPedido,
    consultarPedidos,
    consultarPedidoPorId,
    actualizarEstadoPedido
};
