
const path = require('path');
const fs = require('fs');

require('dotenv').config({
    path: path.join(__dirname, '.env')
});

const pool = require('./src/config/database');
const cloudinary = require('cloudinary').v2;

// Configuración de Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Carpeta donde están las imágenes originales
const carpetaImagenes = path.join(__dirname, 'uploads');

async function migrarImagenes() {
    let connection;

    try {
        // Verificar variables necesarias sin mostrar sus valores
        const variables = [
            'CLOUDINARY_CLOUD_NAME',
            'CLOUDINARY_API_KEY',
            'CLOUDINARY_API_SECRET',
            'DB_HOST',
            'DB_USER',
            'DB_PASSWORD',
            'DB_NAME'
        ];

        const faltantes = variables.filter(
            variable => !process.env[variable]
        );

        if (faltantes.length > 0) {
            throw new Error(
                `Faltan variables de configuración: ${faltantes.join(', ')}`
            );
        }

        if (!fs.existsSync(carpetaImagenes)) {
            throw new Error('No se encontró la carpeta backend/uploads.');
        }

        connection = await pool.getConnection();

        console.log('Conexión a MySQL exitosa.');

        // Seleccionar exclusivamente imágenes locales
        const [productos] = await connection.query(`
            SELECT id_producto, imagen
            FROM productos
            WHERE imagen LIKE '/uploads/%'
            ORDER BY id_producto
        `);

        console.log(`Imágenes encontradas: ${productos.length}`);

        let migradas = 0;
        let errores = 0;

        for (const producto of productos) {
            const nombreArchivo = path.basename(producto.imagen);
            const rutaLocal = path.resolve(
                carpetaImagenes,
                nombreArchivo
            );

            // Evitar rutas fuera de backend/uploads
            if (
                path.dirname(rutaLocal) !== path.resolve(carpetaImagenes)
            ) {
                console.error('Ruta de archivo no válida.');
                errores++;
                continue;
            }

            if (!fs.existsSync(rutaLocal)) {
                console.error(
                    `No existe la imagen del producto ${producto.id_producto}: ${nombreArchivo}`
                );
                errores++;
                continue;
            }

            try {
                console.log(
                    `Subiendo imagen del producto ${producto.id_producto}...`
                );

                // Nombre único por producto para evitar sobrescrituras
                const resultado = await cloudinary.uploader.upload(
                    rutaLocal,
                    {
                        folder: 'distribucion-abarrotes/migracion',
                        public_id: `producto-${producto.id_producto}`,
                        resource_type: 'image',
                        overwrite: false
                    }
                );

                // Actualizar solamente si la ruta original no cambió
                const [actualizacion] = await connection.query(
                    `UPDATE productos
                     SET imagen = ?
                     WHERE id_producto = ?
                     AND imagen = ?`,
                    [
                        resultado.secure_url,
                        producto.id_producto,
                        producto.imagen
                    ]
                );

                if (actualizacion.affectedRows === 1) {
                    console.log(
                        `Producto ${producto.id_producto}: migrado correctamente.`
                    );
                    migradas++;
                } else {
                    console.warn(
                        `Producto ${producto.id_producto}: no se actualizó porque su ruta cambió.`
                    );
                    errores++;
                }

            } catch (error) {
                console.error(
                    `Error en producto ${producto.id_producto}:`,
                    error.message
                );
                errores++;
            }
        }

        console.log('\n--- RESUMEN DE MIGRACIÓN ---');
        console.log(`Imágenes encontradas: ${productos.length}`);
        console.log(`Migradas correctamente: ${migradas}`);
        console.log(`Con errores: ${errores}`);
        console.log('Los archivos originales se conservaron.');

    } catch (error) {
        console.error('Error general:', error.message);

    } finally {
        if (connection) {
            connection.release();
        }

        await pool.end();
    }
}

migrarImagenes();
