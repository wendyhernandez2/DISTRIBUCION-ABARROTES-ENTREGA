# Distribución de Abarrotes

## Descripción del proyecto

**Distribución de Abarrotes** es una aplicación web desarrollada como parte de un proyecto integrador académico. Su objetivo es facilitar la consulta de productos y la gestión de pedidos mediante una plataforma que conecta a clientes y administradores.

El sistema permite a los clientes registrarse, iniciar sesión, consultar el catálogo de productos, buscar artículos, agregarlos al carrito y realizar pedidos. Por otra parte, cuenta con un módulo administrativo que permite gestionar productos, actualizar existencias, cargar imágenes y dar seguimiento a los pedidos recibidos.

## Tecnologías utilizadas

- **Frontend:** HTML, CSS y JavaScript.
- **Backend:** Node.js y Express.js.
- **Base de datos:** MySQL.
- **Comunicación:** API REST y formato JSON.
- **Autenticación:** JSON Web Token (JWT).
- **Almacenamiento de imágenes:** Cloudinary.
- **Alojamiento de base de datos:** Enzonic.
- **Administración de base de datos:** DBeaver.
- **Pruebas de API:** Postman.
- **Control de versiones:** Git y GitHub.
- **Despliegue:** Render.

## Funcionalidades principales

### Clientes

- Registro e inicio de sesión.
- Consulta del catálogo de productos.
- Búsqueda de productos por nombre.
- Filtrado de productos por categoría.
- Consulta de precios, existencias e imágenes.
- Agregar productos al carrito.
- Registro de pedidos.
- Consulta de pedidos realizados.

### Administrador

- Registro de nuevos productos.
- Modificación de información de productos.
- Actualización de precios y existencias.
- Carga y administración de imágenes.
- Desactivación de productos.
- Consulta de pedidos recibidos.
- Administración y actualización del estado de los pedidos.

## Base de datos y almacenamiento

El sistema utiliza **MySQL** para almacenar la información de usuarios, clientes, categorías, productos y pedidos.

La base de datos se encuentra alojada en **Enzonic**, lo que permite mantener la información disponible de manera remota. Para administrar y consultar las tablas se utilizó **DBeaver**.

Las imágenes del catálogo se almacenan mediante **Cloudinary**, conservando sus direcciones URL en la base de datos.

### Tablas principales

- `usuarios`
- `clientes`
- `categorias`
- `productos`
- `pedidos`
- `detalle_pedido`

## API REST y pruebas

El backend cuenta con una API REST desarrollada mediante Node.js y Express.js, que permite la comunicación entre el frontend y la base de datos.

Se utilizó **Postman** para realizar pruebas de las solicitudes HTTP y verificar las respuestas del servidor en operaciones como:

- Registro de usuarios.
- Inicio de sesión y generación de token JWT.
- Consulta de productos.
- Registro de pedidos.
- Consulta de pedidos.
- Verificación de acceso a rutas protegidas.

## Seguridad

La aplicación incorpora autenticación mediante JWT y autorización por roles para diferenciar las funciones de clientes y administradores.

También utiliza variables de entorno para proteger las credenciales y los datos de conexión con los servicios externos.

## Publicación de la aplicación

La aplicación se encuentra publicada mediante Render, con el frontend y el backend alojados como servicios independientes.

- **Frontend:** https://distribucion-abarrotes-web.onrender.com/
- **Backend:** https://distribucion-abarrotes-api.onrender.com/

## Repositorio

Este repositorio contiene el código fuente correspondiente a la versión de entrega del proyecto **Distribución de Abarrotes**, desarrollado como parte de las actividades académicas del proyecto integrador.
