
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// REGISTRO DE CLIENTES

const registrarCliente = async (req, res) => {
    const {
        nombre,
        correo,
        password,
        telefono,
        direccion
    } = req.body || {};

    // Validar nombre.
    if (
        typeof nombre !== 'string' ||
        !nombre.trim() ||
        nombre.trim().length > 100
    ) {
        return res.status(400).json({
            mensaje: 'El nombre es obligatorio y debe tener máximo 100 caracteres'
        });
    }

    // Normalizar y validar correo.
    if (typeof correo !== 'string' || !correo.trim()) {
        return res.status(400).json({
            mensaje: 'El correo es obligatorio'
        });
    }

    const correoNormalizado = correo.trim().toLowerCase();

    const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        correoNormalizado.length > 150 ||
        !formatoCorreo.test(correoNormalizado)
    ) {
        return res.status(400).json({
            mensaje: 'El formato del correo electrónico no es válido'
        });
    }

    // Validar contraseña.
    if (
        typeof password !== 'string' ||
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(400).json({
            mensaje: 'La contraseña debe tener al menos 8 caracteres y máximo 72 bytes'
        });
    }

    // Validar teléfono opcional.
    if (
        telefono !== undefined &&
        telefono !== null &&
        (
            typeof telefono !== 'string' ||
            telefono.trim().length > 20
        )
    ) {
        return res.status(400).json({
            mensaje: 'El teléfono debe tener máximo 20 caracteres'
        });
    }

    // Validar dirección opcional.
    if (
        direccion !== undefined &&
        direccion !== null &&
        (
            typeof direccion !== 'string' ||
            direccion.trim().length > 255
        )
    ) {
        return res.status(400).json({
            mensaje: 'La dirección debe tener máximo 255 caracteres'
        });
    }

    // Comprobar que exista el secreto JWT.
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET no está configurado');

        return res.status(500).json({
            mensaje: 'Error de configuración del servidor'
        });
    }

    let connection;
    let transaccionActiva = false;

    try {
        connection = await pool.getConnection();

        await connection.beginTransaction();
        transaccionActiva = true;

        // Comprobar si el correo ya existe.
        const [existente] = await connection.query(
            `SELECT id_usuario
             FROM usuarios
             WHERE correo = ?`,
            [correoNormalizado]
        );

        if (existente.length > 0) {
            await connection.rollback();
            transaccionActiva = false;

            return res.status(409).json({
                mensaje: 'Este correo ya está registrado'
            });
        }

        // Encriptar contraseña.
        const passwordHash = await bcrypt.hash(password, 10);

        // Registrar usuario.
        const [usuario] = await connection.query(
            `INSERT INTO usuarios
            (nombre, correo, password, rol, activo)
            VALUES (?, ?, ?, 'cliente', TRUE)`,
            [
                nombre.trim(),
                correoNormalizado,
                passwordHash
            ]
        );

        // Registrar perfil del cliente.
        await connection.query(
            `INSERT INTO clientes
            (id_usuario, telefono, direccion)
            VALUES (?, ?, ?)`,
            [
                usuario.insertId,
                telefono?.trim() || null,
                direccion?.trim() || null
            ]
        );

        await connection.commit();
        transaccionActiva = false;

        return res.status(201).json({
            mensaje: 'Cliente registrado correctamente',
            id_usuario: usuario.insertId,
            rol: 'cliente'
        });

    } catch (error) {

        if (connection && transaccionActiva) {
            try {
                await connection.rollback();
            } catch (errorRollback) {
                console.error(
                    'Error al revertir el registro:',
                    errorRollback.message
                );
            }
        }

        console.error(
            'Error al registrar cliente:',
            error.message
        );

        // Manejar duplicados incluso si ocurren
        // simultáneamente dos registros.
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensaje: 'Este correo o perfil de cliente ya está registrado'
            });
        }

        return res.status(500).json({
            mensaje: 'Error al registrar el cliente'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// INICIO DE SESIÓN

const iniciarSesion = async (req, res) => {
    const { correo, password } = req.body || {};

    if (
        typeof correo !== 'string' ||
        !correo.trim() ||
        typeof password !== 'string' ||
        !password
    ) {
        return res.status(400).json({
            mensaje: 'Correo y contraseña son obligatorios'
        });
    }

    if (
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(401).json({
            mensaje: 'Credenciales incorrectas'
        });
    }

    const correoNormalizado = correo.trim().toLowerCase();

    if (correoNormalizado.length > 150) {
        return res.status(401).json({
            mensaje: 'Credenciales incorrectas'
        });
    }

    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET no está configurado');

        return res.status(500).json({
            mensaje: 'Error de configuración del servidor'
        });
    }

    try {
        const [usuarios] = await pool.query(
            `SELECT
                id_usuario,
                nombre,
                correo,
                password,
                rol,
                activo
             FROM usuarios
             WHERE correo = ?`,
            [correoNormalizado]
        );

        if (
            usuarios.length === 0 ||
            usuarios[0].activo !== 1
        ) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas o cuenta inactiva'
            });
        }

        const usuario = usuarios[0];

        // Comparar contraseña con el hash almacenado.
        const passwordValida = await bcrypt.compare(
            password,
            usuario.password
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        // Generar token JWT.
        // El middleware consultará el rol actual en MySQL.
        const token = jwt.sign(
            {
                id_usuario: usuario.id_usuario
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: '2h'
            }
        );

        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario: {
                id_usuario: usuario.id_usuario,
                nombre: usuario.nombre,
                correo: usuario.correo,
                rol: usuario.rol
            }
        });

    } catch (error) {

        console.error(
            'Error al iniciar sesión:',
            error.message
        );

        return res.status(500).json({
            mensaje: 'Error al iniciar sesión'
        });
    }
};


module.exports = {
    registrarCliente,
    iniciarSesion
};
