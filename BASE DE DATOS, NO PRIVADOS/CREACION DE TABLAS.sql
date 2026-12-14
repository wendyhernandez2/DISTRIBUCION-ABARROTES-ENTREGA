CREATE DATABASE distribucion_abarrotes;

USE distribucion_abarrotes;

SELECT DATABASE();


USE distribucion_abarrotes;

-- 1. Tabla de usuarios
CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol ENUM('admin', 'cliente') NOT NULL DEFAULT 'cliente',
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabla de clientes
CREATE TABLE clientes (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL UNIQUE,
    telefono VARCHAR(20),
    direccion VARCHAR(255),
    FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario)
);

-- 3. Tabla de categorías
CREATE TABLE categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE
);


SHOW TABLES;



-- 4. Tabla de productos
CREATE TABLE productos (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    id_categoria INT NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    marca VARCHAR(100),
    descripcion TEXT,
    presentacion VARCHAR(100),
    precio DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    imagen VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_categoria)
        REFERENCES categorias(id_categoria),

    CHECK (precio >= 0),
    CHECK (stock >= 0)
);



-- 5. Tabla de pedidos
CREATE TABLE pedidos (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    estado ENUM(
        'pendiente',
        'en_preparacion',
        'en_reparto',
        'entregado',
        'cancelado'
    ) NOT NULL DEFAULT 'pendiente',
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    observaciones TEXT,

    FOREIGN KEY (id_cliente)
        REFERENCES clientes(id_cliente),

    CHECK (total >= 0)
);



-- 6. Tabla de detalle de pedidos
CREATE TABLE detalle_pedido (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,

    FOREIGN KEY (id_pedido)
        REFERENCES pedidos(id_pedido),

    FOREIGN KEY (id_producto)
        REFERENCES productos(id_producto),

    UNIQUE (id_pedido, id_producto),

    CHECK (cantidad > 0),
    CHECK (precio_unitario >= 0),
    CHECK (subtotal >= 0)
);


SHOW TABLES;



INSERT INTO categorias (nombre, descripcion) VALUES
('Alimentos Empacados', 'Productos alimenticios envasados y empaquetados'),
('Bebidas', 'Refrescos, agua y otras bebidas'),
('Lácteos', 'Leche y productos derivados'),
('Artículos de Limpieza', 'Productos para limpieza del hogar');


SELECT * FROM categorias;



INSERT INTO productos
(id_categoria, nombre, marca, descripcion, presentacion, precio, stock, imagen)
VALUES
(1, 'Aceite Vegetal Comestible', 'Nutrioli',
 'Aceite vegetal comestible',
 'Botella 946 ml', 44.50, 120, NULL),

(2, 'Refresco Cola Original', 'Coca-Cola',
 'Refresco sabor cola',
 'Reja 24 pzas 600 ml', 384.00, 60, NULL),

(3, 'Leche Entera Ultrapasteurizada', 'Alpura',
 'Leche entera ultrapasteurizada',
 'Caja 12 litros', 298.00, 45, NULL),

(4, 'Detergente Multiusos Polvo', 'Roma',
 'Detergente en polvo para limpieza',
 'Bolsa 1 kg', 36.00, 90, NULL);



SELECT * FROM productos;


