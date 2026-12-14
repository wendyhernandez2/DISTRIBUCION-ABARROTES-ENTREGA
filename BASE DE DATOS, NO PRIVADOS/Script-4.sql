USE distribucion_abarrotes;

DESCRIBE clientes;

DESCRIBE pedidos;

DESCRIBE detalle_pedido;


DESCRIBE usuarios;

SHOW COLUMNS FROM usuarios LIKE 'rol';



SELECT COLUMN_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'distribucion_abarrotes'
AND TABLE_NAME = 'usuarios'
AND COLUMN_NAME = 'rol';