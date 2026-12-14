SELECT id_usuario, nombre, correo, rol, activo
FROM usuarios;

USE distribucion_abarrotes;

UPDATE usuarios
SET rol = 'admin'
WHERE id_usuario = 2;


SELECT id_usuario, nombre, correo, rol, activo
FROM usuarios
ORDER BY id_usuario;


USE distribucion_abarrotes;

SELECT * FROM pedidos
WHERE id_pedido = 1;

SELECT * FROM detalle_pedido
WHERE id_pedido = 1;

SELECT id_producto, nombre, stock
FROM productos
WHERE id_producto IN (1, 2);



SELECT * FROM pedidos
WHERE id_pedido = 1;

SELECT * FROM detalle_pedido
WHERE id_pedido = 1;