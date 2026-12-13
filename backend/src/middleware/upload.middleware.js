
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const almacenamiento = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: 'distribucion-abarrotes',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        resource_type: 'image'
    }
});

const validarImagen = (req, file, callback) => {
    const tiposPermitidos = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (tiposPermitidos.includes(file.mimetype)) {
        callback(null, true);
    } else {
        callback(
            new Error('Formato no permitido. Utiliza JPG, PNG o WEBP.')
        );
    }
};

const subirImagen = multer({
    storage: almacenamiento,
    fileFilter: validarImagen,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = subirImagen;
