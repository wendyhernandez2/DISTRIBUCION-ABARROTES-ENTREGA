
const jwt = require('jsonwebtoken');
const pool = require('../config/database');


// VERIFICAR TOKEN Y ESTADO DEL USUARIO


const verificarToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !/^Bearer\s+\S+$/i.test(authHeader)) {
        return res.status(401).json({
            mensaje: 'Se requiere un token de autenticación'
        });
    }

    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET no está configurado');

        return res.status(500).json({
            mensaje: 'Error de configuración del servidor'
        });
    }

    const token = authHeader.split(/\s+/)[1];

    let contenidoToken;

    // Verificar firma, algoritmo y expiración del token.
    try {
        contenidoToken = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ['HS256']
            }
        );

    } catch (error) {
        return res.status(401).json({
            mensaje: 'Token inválido o expirado'
        });
    }

    // Comprobar que el token tenga un ID válido.
    if (
        !Number.isInteger(contenidoToken.id_usuario) ||
        contenidoToken.id_usuario <= 0
    ) {
        return res.status(401).json({
            mensaje: 'El token no contiene información válida'
        });
    }

    try {
        // Consultar el usuario directamente en MySQL.
        const [usuarios] = await pool.query(
            `SELECT id_usuario, nombre, correo, rol, activo
             FROM usuarios
             WHERE id_usuario = ?`,
            [contenidoToken.id_usuario]
        );

        if (
            usuarios.length === 0 ||
            Number(usuarios[0].activo) !== 1
        ) {
            return res.status(401).json({
                mensaje: 'La cuenta no existe o está inactiva'
            });
        }

        const usuario = usuarios[0];

        // Utilizar los datos actuales de la base de datos.
        req.usuario = {
            id_usuario: usuario.id_usuario,
            nombre: usuario.nombre,
            correo: usuario.correo,
            rol: usuario.rol
        };

        next();

    } catch (error) {
        console.error(
            'Error al verificar usuario:',
            error.message
        );

        return res.status(500).json({
            mensaje: 'Error al verificar la autenticación'
        });
    }
};


// VERIFICAR ROL DEL USUARIO


const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {

        if (!req.usuario) {
            return res.status(401).json({
                mensaje: 'Debes iniciar sesión'
            });
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                mensaje: 'No tienes permisos para realizar esta operación'
            });
        }

        next();
    };
};



// EXPORTAR FUNCIONES


module.exports = {
    verificarToken,
    verificarRol
};
