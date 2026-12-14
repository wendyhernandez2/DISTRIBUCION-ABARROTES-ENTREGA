USE distribucion_abarrotes;

SHOW COLUMNS FROM pedidos LIKE 'estado';

SELECT COLUMN_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'distribucion_abarrotes'
AND TABLE_NAME = 'pedidos'
AND COLUMN_NAME = 'estado';


SELECT id_pedido, estado
FROM pedidos
WHERE id_pedido = 1;


SELECT id_producto, nombre, activo
FROM productos
WHERE id_producto = 4;


USE distribucion_abarrotes;

SELECT id_producto, nombre, marca, precio, stock, activo
FROM productos
WHERE id_producto = 7;

SELECT
    id_producto,
    nombre,
    marca,
    precio,
    stock,
    activo
FROM productos
WHERE id_producto = 7;


SELECT id_pedido, estado
FROM pedidos
WHERE id_pedido = 1;


USE distribucion_abarrotes;

SHOW TABLES;

DESCRIBE usuarios;
DESCRIBE clientes;
DESCRIBE categorias;
DESCRIBE productos;
DESCRIBE pedidos;
DESCRIBE detalle_pedido;


SHOW CREATE TABLE clientes;
SHOW CREATE TABLE productos;
SHOW CREATE TABLE pedidos;
SHOW CREATE TABLE detalle_pedido;


USE distribucion_abarrotes;

SELECT
    TABLE_NAME AS tabla,
    COLUMN_NAME AS columna,
    CONSTRAINT_NAME AS restriccion,
    REFERENCED_TABLE_NAME AS tabla_referenciada,
    REFERENCED_COLUMN_NAME AS columna_referenciada
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'distribucion_abarrotes'
AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME;



SELECT
    id_producto,
    nombre,
    precio,
    stock,
    activo
FROM productos
WHERE id_producto = 7;



SELECT id_producto, nombre, stock
FROM productos
WHERE id_producto IN (1, 2);


SELECT id_producto, nombre, stock
FROM productos
WHERE id_producto IN (1, 2);




SELECT id_producto, nombre, stock
FROM productos
WHERE id_producto IN (1, 2, 3);



SELECT id_pedido, estado
FROM pedidos
WHERE id_pedido = 2;



SELECT 
    u.id_usuario,
    u.nombre,
    u.correo,
    u.rol,
    c.telefono,
    c.direccion
FROM usuarios u
INNER JOIN clientes c
    ON u.id_usuario = c.id_usuario
WHERE u.nombre = 'Camila';


SELECT *
FROM pedidos
WHERE id_pedido = 3;


SELECT *
FROM detalle_pedido
WHERE id_pedido = 3;


SELECT
    u.id_usuario,
    u.nombre,
    u.correo,
    c.id_cliente
FROM usuarios u
INNER JOIN clientes c
    ON u.id_usuario = c.id_usuario
WHERE u.nombre = 'Camila';



SELECT
    id_pedido,
    id_cliente,
    estado,
    total
FROM pedidos
WHERE id_pedido = 3;




SELECT
    id_producto,
    nombre,
    imagen
FROM productos
WHERE imagen IS NOT NULL;


SELECT
    id_producto,
    nombre,
    imagen
FROM productos
WHERE imagen LIKE '%6a998b18-e04a-4430-9307-b978090b9261.jpg%';





SELECT id_producto, nombre, precio, stock, activo
FROM productos
WHERE id_producto = 19;




SELECT id_producto, nombre, precio, stock
FROM productos
WHERE activo = TRUE
ORDER BY id_producto;



SELECT id_producto, nombre, stock
FROM productos
WHERE id_producto = 1;



SELECT id_producto, nombre, stock
FROM productos
WHERE id_producto = 1;


SELECT id_pedido, estado, total
FROM pedidos
WHERE id_pedido = 6;

DESCRIBE usuarios;


DESCRIBE clientes;