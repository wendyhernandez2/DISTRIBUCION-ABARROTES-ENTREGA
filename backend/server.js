
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const pool = require('./src/config/database');

// Importar rutas
const authRoutes = require('./src/routes/auth.routes');
const pedidosRoutes = require('./src/routes/pedidos.routes');
const productosRoutes = require('./src/routes/productos.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors({
    origin: process.env.FRONTEND_URL || '*'
}));

app.use(express.json());

// Servir fotografías de productos
app.use(
    '/uploads',
    express.static(path.join(__dirname, 'uploads'))
);

// Ruta principal
app.get('/', (req, res) => {
    res.status(200).json({
        mensaje: 'API de Distribución de Abarrotes funcionando correctamente'
    });
});

// Rutas de autenticación
app.use('/api/v1/auth', authRoutes);

// Rutas de pedidos
app.use('/api/v1/pedidos', pedidosRoutes);

// Rutas de productos
app.use('/productos', productosRoutes);

// Ruta no encontrada
app.use((req, res) => {
    res.status(404).json({
        mensaje: 'La ruta solicitada no existe'
    });
});

// Manejo general de errores
app.use((error, req, res, next) => {
    console.error('Error del servidor:', error.message);

    if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            mensaje: 'La fotografía no debe superar los 5 MB.'
        });
    }

    if (error.message.startsWith('Formato no permitido')) {
        return res.status(400).json({
            mensaje: error.message
        });
    }

    res.status(500).json({
        mensaje: 'Error interno del servidor'
    });
});

// Iniciar servidor
app.listen(PORT, '0.0.0.0', async () => {
    console.log(`Servidor iniciado en el puerto ${PORT}`);

    try {
        const connection = await pool.getConnection();
        console.log('Conexión a MySQL exitosa');
        connection.release();
    } catch (error) {
        console.error('Error al conectar con MySQL:', error.message);
    }
});
