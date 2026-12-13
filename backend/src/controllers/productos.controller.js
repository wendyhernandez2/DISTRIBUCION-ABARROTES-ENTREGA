
const pool = require('../config/database');
const cloudinary = require('cloudinary').v2;


// FUNCIONES AUXILIARES PARA IMÁGENES


// Obtener el public_id de una imagen de Cloudinary.
const obtenerPublicId = (urlImagen) => {
    try {
        const url = new URL(urlImagen);

        if (
            url.hostname !== 'res.cloudinary.com' ||
            !url.pathname.includes('/image/upload/')
        ) {
            return null;
        }

        const partes = url.pathname.split('/upload/');

        let publicId = partes[1];

        // Eliminar versión de Cloudinary.
        publicId = publicId.replace(/^v\d+\//, '');

        // Eliminar extensión.
        publicId = publicId.replace(/\.[^/.]+$/, '');

        return publicId || null;

    } catch (error) {
        return null;
    }
};

// Eliminar una imagen almacenada en Cloudinary.
// Las imágenes antiguas de uploads se conservan.
const eliminarImagen = async (imagen) => {
    if (typeof imagen !== 'string' || !imagen) {
        return;
    }

    const publicId = obtenerPublicId(imagen);

    if (!publicId) {
        return;
    }

    try {
        await cloudinary.uploader.destroy(publicId, {
            resource_type: 'image'
        });

        console.log(`Imagen eliminada de Cloudinary: ${publicId}`);

    } catch (error) {
        console.error(
            'Error al eliminar imagen de Cloudinary:',
            error.message
        );
    }
};

// Eliminar una imagen recién subida si ocurre un error.
const limpiarImagenNueva = async (req) => {
    if (req.file?.path) {
        await eliminarImagen(req.file.path);
    }
};

// =====================================
// VALIDACIONES AUXILIARES
// =====================================

const validarDatosProducto = (datos) => {
    const {
        id_categoria,
        nombre,
        marca,
        descripcion,
        presentacion,
        precio,
        stock
    } = datos;

    const categoria = Number(id_categoria);
    const precioNumerico = Number(precio);
    const stockNumerico = Number(stock);

    if (
        id_categoria === undefined ||
        id_categoria === null ||
        String(id_categoria).trim() === '' ||
        !Number.isInteger(categoria) ||
        categoria <= 0
    ) {
        return {
            valido: false,
            mensaje: 'La categoría no es válida'
        };
    }

    if (
        typeof nombre !== 'string' ||
        !nombre.trim() ||
        nombre.trim().length > 150
    ) {
        return {
            valido: false,
            mensaje: 'El nombre es obligatorio y debe tener máximo 150 caracteres'
        };
    }

    if (
        precio === undefined ||
        precio === null ||
        String(precio).trim() === '' ||
        !Number.isFinite(precioNumerico) ||
        precioNumerico < 0 ||
        !/^\d+(\.\d{1,2})?$/.test(String(precio).trim())
    ) {
        return {
            valido: false,
            mensaje: 'El precio debe ser un número válido con máximo dos decimales y no puede ser negativo'
        };
    }

    if (
        stock === undefined ||
        stock === null ||
        String(stock).trim() === '' ||
        !Number.isInteger(stockNumerico) ||
        stockNumerico < 0
    ) {
        return {
            valido: false,
            mensaje: 'El stock debe ser un número entero igual o mayor que cero'
        };
    }

    if (
        marca !== undefined &&
        marca !== null &&
        (typeof marca !== 'string' || marca.length > 100)
    ) {
        return {
            valido: false,
            mensaje: 'La marca debe tener máximo 100 caracteres'
        };
    }

    if (
        descripcion !== undefined &&
        descripcion !== null &&
        typeof descripcion !== 'string'
    ) {
        return {
            valido: false,
            mensaje: 'La descripción no es válida'
        };
    }

    if (
        presentacion !== undefined &&
        presentacion !== null &&
        (typeof presentacion !== 'string' || presentacion.length > 100)
    ) {
        return {
            valido: false,
            mensaje: 'La presentación debe tener máximo 100 caracteres'
        };
    }

    return {
        valido: true,
        valores: {
            id_categoria: categoria,
            nombre: nombre.trim(),
            marca: marca?.trim() || null,
            descripcion: descripcion?.trim() || null,
            presentacion: presentacion?.trim() || null,
            precio: precioNumerico,
            stock: stockNumerico
        }
    };
};

// Comprobar que la categoría exista.
const categoriaExiste = async (idCategoria) => {
    const [categorias] = await pool.query(
        'SELECT id_categoria FROM categorias WHERE id_categoria = ?',
        [idCategoria]
    );

    return categorias.length > 0;
};


// CONSULTAR PRODUCTOS


const consultarProductos = async (req, res) => {
    try {
        const [productos] = await pool.query(
            'SELECT * FROM productos WHERE activo = TRUE'
        );

        res.status(200).json({
            mensaje: 'Productos obtenidos correctamente',
            total: productos.length,
            productos
        });

    } catch (error) {
        console.error('Error al consultar productos:', error.message);

        res.status(500).json({
            mensaje: 'Error al consultar los productos'
        });
    }
};

// =====================================
// REGISTRAR PRODUCTO
// =====================================

const registrarProducto = async (req, res) => {
    try {
        const validacion = validarDatosProducto(req.body);

        if (!validacion.valido) {
            await limpiarImagenNueva(req);

            return res.status(400).json({
                mensaje: validacion.mensaje
            });
        }

        const datos = validacion.valores;

        const existeCategoria = await categoriaExiste(
            datos.id_categoria
        );

        if (!existeCategoria) {
            await limpiarImagenNueva(req);

            return res.status(400).json({
                mensaje: 'La categoría seleccionada no existe'
            });
        }

        // Cloudinary devuelve la URL pública en req.file.path.
        const imagen = req.file
            ? req.file.path
            : null;

        const [resultado] = await pool.query(
            `INSERT INTO productos
            (
                id_categoria,
                nombre,
                marca,
                descripcion,
                presentacion,
                precio,
                stock,
                imagen
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                datos.id_categoria,
                datos.nombre,
                datos.marca,
                datos.descripcion,
                datos.presentacion,
                datos.precio,
                datos.stock,
                imagen
            ]
        );

        res.status(201).json({
            mensaje: 'Producto registrado correctamente',
            id_producto: resultado.insertId,
            imagen
        });

    } catch (error) {
        console.error('Error al registrar producto:', error.message);

        await limpiarImagenNueva(req);

        res.status(500).json({
            mensaje: 'Error al registrar el producto'
        });
    }
};


// ACTUALIZAR PRODUCTO


const actualizarProducto = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id <= 0 ||
            String(req.params.id).trim() === ''
        ) {
            await limpiarImagenNueva(req);

            return res.status(400).json({
                mensaje: 'El ID del producto no es válido'
            });
        }

        const validacion = validarDatosProducto(req.body);

        if (!validacion.valido) {
            await limpiarImagenNueva(req);

            return res.status(400).json({
                mensaje: validacion.mensaje
            });
        }

        const datos = validacion.valores;

        const existeCategoria = await categoriaExiste(
            datos.id_categoria
        );

        if (!existeCategoria) {
            await limpiarImagenNueva(req);

            return res.status(400).json({
                mensaje: 'La categoría seleccionada no existe'
            });
        }

        const [productos] = await pool.query(
            `SELECT imagen
             FROM productos
             WHERE id_producto = ? AND activo = TRUE`,
            [id]
        );

        if (productos.length === 0) {
            await limpiarImagenNueva(req);

            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        const imagenAnterior = productos[0].imagen;

        // Si se sube una imagen nueva, guardar su URL de Cloudinary.
        // Si no, conservar la imagen anterior.
        const imagenNueva = req.file
            ? req.file.path
            : imagenAnterior;

        const [resultado] = await pool.query(
            `UPDATE productos
             SET id_categoria = ?,
                 nombre = ?,
                 marca = ?,
                 descripcion = ?,
                 presentacion = ?,
                 precio = ?,
                 stock = ?,
                 imagen = ?
             WHERE id_producto = ? AND activo = TRUE`,
            [
                datos.id_categoria,
                datos.nombre,
                datos.marca,
                datos.descripcion,
                datos.presentacion,
                datos.precio,
                datos.stock,
                imagenNueva,
                id
            ]
        );

        // Eliminar la imagen anterior solamente si se guardó
        // correctamente una fotografía nueva.
        if (
            req.file &&
            imagenAnterior &&
            imagenAnterior !== imagenNueva
        ) {
            await eliminarImagen(imagenAnterior);
        }

        res.status(200).json({
            mensaje: 'Producto actualizado correctamente',
            id_producto: id,
            imagen: imagenNueva,
            filas_afectadas: resultado.affectedRows
        });

    } catch (error) {
        console.error('Error al actualizar producto:', error.message);

        await limpiarImagenNueva(req);

        res.status(500).json({
            mensaje: 'Error al actualizar el producto'
        });
    }
};


// DAR DE BAJA PRODUCTO

const eliminarProducto = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id <= 0 ||
            String(req.params.id).trim() === ''
        ) {
            return res.status(400).json({
                mensaje: 'El ID del producto no es válido'
            });
        }

        const [resultado] = await pool.query(
            `UPDATE productos
             SET activo = FALSE
             WHERE id_producto = ? AND activo = TRUE`,
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: 'Producto no encontrado o ya dado de baja'
            });
        }

        res.status(200).json({
            mensaje: 'Producto dado de baja correctamente',
            id_producto: id
        });

    } catch (error) {
        console.error('Error al dar de baja producto:', error.message);

        res.status(500).json({
            mensaje: 'Error al dar de baja el producto'
        });
    }
};


// EXPORTAR FUNCIONES


module.exports = {
    consultarProductos,
    registrarProducto,
    actualizarProducto,
    eliminarProducto
};
