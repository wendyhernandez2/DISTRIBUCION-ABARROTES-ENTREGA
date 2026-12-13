const API_URL = 'https://distribucion-abarrotes-api.onrender.com';

let productosDisponibles = [];
let carrito = [];


// SESIÓN


const obtenerToken = () => localStorage.getItem('token');

const obtenerUsuario = () => {
    const usuario = localStorage.getItem('usuario');
    return usuario ? JSON.parse(usuario) : null;
};


// PERSISTENCIA DEL CARRITO POR CLIENTE


function claveCarritoUsuario() {
    const usuario = obtenerUsuario();

    return usuario?.rol === 'cliente'
        ? `carrito_${usuario.id_usuario}`
        : null;
}

function guardarCarrito() {
    const clave = claveCarritoUsuario();

    if (!clave) return;

    localStorage.setItem(clave, JSON.stringify(carrito));
}

function cargarCarritoGuardado() {
    const clave = claveCarritoUsuario();

    if (!clave) {
        carrito = [];
        return;
    }

    try {
        const guardado = localStorage.getItem(clave);
        const datos = guardado ? JSON.parse(guardado) : [];

        carrito = Array.isArray(datos)
            ? datos.filter(item =>
                Number.isInteger(Number(item.id_producto)) &&
                Number(item.id_producto) > 0 &&
                Number.isInteger(Number(item.cantidad)) &&
                Number(item.cantidad) > 0
            ).map(item => ({
                id_producto: Number(item.id_producto),
                cantidad: Number(item.cantidad)
            }))
            : [];

    } catch (error) {
        console.error('No fue posible recuperar el carrito:', error);
        carrito = [];
    }
}

function limpiarCarritoGuardado() {
    const clave = claveCarritoUsuario();

    if (clave) {
        localStorage.removeItem(clave);
    }

    carrito = [];
}


// ACTUALIZAR SESIÓN


function actualizarSesion() {
    const token = obtenerToken();
    const usuario = obtenerUsuario();

    const esCliente = !!token && usuario?.rol === 'cliente';
    const esAdmin = !!token && usuario?.rol === 'admin';

    document.getElementById('btnLogin').hidden = !!token;
    document.getElementById('btnRegistro').hidden = !!token;
    document.getElementById('btnCerrarSesion').hidden = !token;

    document.getElementById('linkCarrito').hidden = !esCliente;
    document.getElementById('linkPedidos').hidden = !esCliente;
    document.getElementById('linkAdmin').hidden = !esAdmin;

    document.getElementById('carrito').hidden = !esCliente;
    document.getElementById('misPedidos').hidden = !esCliente;
    document.getElementById('panelAdmin').hidden = !esAdmin;
}


// IMÁGENES DE PRODUCTOS


function obtenerUrlImagen(imagen) {
    if (!imagen) return null;
    if (/^https?:\/\//i.test(imagen)) return imagen;
    return `${API_URL}${imagen.startsWith('/') ? '' : '/'}${imagen}`;
}

function crearImagenProducto(imagen, clase = 'imagen-producto') {
    if (!imagen) return null;

    const url = obtenerUrlImagen(imagen);
    if (!url) return null;

    const elemento = document.createElement('img');
    elemento.src = url;
    elemento.alt = 'Fotografía del producto';
    elemento.classList.add(clase);
    elemento.loading = 'lazy';
    elemento.onerror = () => elemento.remove();
    return elemento;
}

function actualizarVistaPreviaProducto(imagen) {
    const vistaPrevia = document.getElementById('vistaPreviaProducto');
    if (!vistaPrevia) return;

    if (!imagen) {
        vistaPrevia.removeAttribute('src');
        vistaPrevia.hidden = true;
        return;
    }

    vistaPrevia.src = imagen;
    vistaPrevia.hidden = false;
}


// CONSULTAR Y MOSTRAR PRODUCTOS


async function cargarProductos() {
    const contenedor = document.getElementById('listaProductos');
    const token = obtenerToken();

    if (!token) {
        productosDisponibles = [];
        contenedor.innerHTML =
            '<p>Inicia sesión para consultar nuestro catálogo de productos.</p>';
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL}/productos`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (respuesta.status === 401) {
            cerrarSesionPorToken();
            return;
        }

        if (!respuesta.ok) {
            throw new Error('No se pudieron obtener los productos');
        }

        const datos = await respuesta.json();
        productosDisponibles = datos.productos || [];
        renderizarProductos();

    } catch (error) {
        console.error('Error al cargar productos:', error);
        contenedor.innerHTML =
            '<p>No fue posible cargar los productos. Intenta nuevamente.</p>';
    }
}

function renderizarProductos() {
    const contenedor = document.getElementById('listaProductos');
    const campoBusqueda = document.getElementById('busquedaProducto');
    const selectorCategoria = document.getElementById('filtroCategoria');

    if (!contenedor) return;

    const busqueda = campoBusqueda
        ? campoBusqueda.value.trim().toLowerCase()
        : '';

    const categoriaSeleccionada = selectorCategoria
        ? selectorCategoria.value
        : '';

    const productosFiltrados = productosDisponibles.filter(producto => {
        const nombre = String(producto.nombre || '').toLowerCase();
        const marca = String(producto.marca || '').toLowerCase();

        const coincideBusqueda =
            nombre.includes(busqueda) || marca.includes(busqueda);

        const coincideCategoria =
            !categoriaSeleccionada ||
            String(producto.id_categoria) === categoriaSeleccionada;

        return coincideBusqueda && coincideCategoria;
    });

    contenedor.innerHTML = '';

    if (productosDisponibles.length === 0) {
        contenedor.innerHTML = '<p>No hay productos disponibles.</p>';
        return;
    }

    if (productosFiltrados.length === 0) {
        contenedor.innerHTML =
            '<p>No se encontraron productos con esos criterios.</p>';
        return;
    }

    const usuario = obtenerUsuario();
    const esCliente = usuario?.rol === 'cliente';

    productosFiltrados.forEach(producto => {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-producto');

        const imagen = crearImagenProducto(producto.imagen);

        const nombre = document.createElement('h3');
        nombre.textContent = producto.nombre;

        const marca = document.createElement('p');
        marca.textContent =
            `Marca: ${producto.marca || 'No especificada'}`;

        const presentacion = document.createElement('p');
        presentacion.textContent =
            `Presentación: ${producto.presentacion || 'No especificada'}`;

        const precio = document.createElement('p');
        precio.classList.add('precio');
        precio.textContent =
            `$${Number(producto.precio).toFixed(2)}`;

        const stock = document.createElement('p');
        stock.textContent = `Existencias: ${producto.stock}`;

        if (imagen) tarjeta.appendChild(imagen);
        tarjeta.append(nombre, marca, presentacion, precio, stock);

        if (esCliente) {
            const boton = document.createElement('button');
            boton.classList.add('boton-agregar');
            boton.textContent = 'Agregar al carrito';
            boton.disabled = Number(producto.stock) <= 0;

            if (Number(producto.stock) <= 0) {
                boton.textContent = 'Sin existencias';
            }

            boton.addEventListener('click', () => {
                agregarAlCarrito(producto.id_producto);
            });

            tarjeta.appendChild(boton);
        }

        contenedor.appendChild(tarjeta);
    });
}

// Eventos del buscador y del filtro por categoría.
const campoBusquedaProducto = document.getElementById('busquedaProducto');
if (campoBusquedaProducto) {
    campoBusquedaProducto.addEventListener('input', renderizarProductos);
}

const filtroCategoriaProducto = document.getElementById('filtroCategoria');
if (filtroCategoriaProducto) {
    filtroCategoriaProducto.addEventListener('change', renderizarProductos);
}

// CARRITO DE COMPRAS


function agregarAlCarrito(idProducto) {
    const producto = productosDisponibles.find(
        p => Number(p.id_producto) === Number(idProducto)
    );

    if (!producto) return;

    const existente = carrito.find(
        item => Number(item.id_producto) === Number(idProducto)
    );

    const cantidadActual = existente ? existente.cantidad : 0;

    if (cantidadActual >= Number(producto.stock)) {
        alert('No hay suficientes existencias disponibles.');
        return;
    }

    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({
            id_producto: Number(producto.id_producto),
            cantidad: 1
        });
    }

    guardarCarrito();
    mostrarCarrito();
}


// CAMBIAR CANTIDAD


function cambiarCantidad(idProducto, cambio) {
    const item = carrito.find(
        p => p.id_producto === Number(idProducto)
    );

    const producto = productosDisponibles.find(
        p => Number(p.id_producto) === Number(idProducto)
    );

    if (!item || !producto) return;

    const nuevaCantidad = item.cantidad + cambio;

    if (nuevaCantidad <= 0) {
        eliminarDelCarrito(idProducto);
        return;
    }

    if (nuevaCantidad > Number(producto.stock)) {
        alert('No hay suficientes existencias disponibles.');
        return;
    }

    item.cantidad = nuevaCantidad;

    guardarCarrito();
    mostrarCarrito();
}


// ELIMINAR PRODUCTO DEL CARRITO


function eliminarDelCarrito(idProducto) {
    carrito = carrito.filter(
        item => item.id_producto !== Number(idProducto)
    );

    guardarCarrito();
    mostrarCarrito();
}


// MOSTRAR CARRITO


function mostrarCarrito() {
    const contenedor = document.getElementById('listaCarrito');
    const totalElemento = document.getElementById('totalCarrito');
    const botonConfirmar = document.getElementById('btnConfirmarPedido');

    if (!contenedor || !totalElemento || !botonConfirmar) return;

    contenedor.innerHTML = '';

    if (carrito.length === 0) {
        contenedor.innerHTML = `
            <div class="carrito-vacio">
                <span>🛒</span>
                <h3>Tu carrito está vacío</h3>
                <p>Agrega algunos productos para comenzar tu compra.</p>
            </div>
        `;

        totalElemento.textContent = '$0.00';
        botonConfirmar.disabled = true;
        return;
    }

    let total = 0;

    carrito.forEach(item => {
        const producto = productosDisponibles.find(
            p => Number(p.id_producto) === Number(item.id_producto)
        );

        if (!producto) return;

        const subtotal = Number(producto.precio) * item.cantidad;
        total += subtotal;

        const fila = document.createElement('article');
        fila.classList.add('item-carrito');

        // Fotografía del producto.
        const imagen = crearImagenProducto(
            producto.imagen,
            'imagen-carrito'
        );

        const contenedorImagen = document.createElement('div');
        contenedorImagen.classList.add('contenedor-imagen-carrito');

        if (imagen) {
            contenedorImagen.appendChild(imagen);
        } else {
            contenedorImagen.textContent = '📦';
            contenedorImagen.classList.add('sin-imagen-carrito');
        }

        // Información.
        const informacion = document.createElement('div');
        informacion.classList.add('informacion-carrito');

        const nombre = document.createElement('h3');
        nombre.textContent = producto.nombre;

        const marca = document.createElement('p');
        marca.classList.add('marca-carrito');
        marca.textContent = producto.marca || 'Sin marca especificada';

        const precio = document.createElement('p');
        precio.classList.add('precio-carrito');
        precio.textContent =
            `$${Number(producto.precio).toFixed(2)} por unidad`;

        const subtotalTexto = document.createElement('p');
        subtotalTexto.classList.add('subtotal-carrito');
        subtotalTexto.textContent =
            `Subtotal: $${subtotal.toFixed(2)}`;

        informacion.append(nombre, marca, precio, subtotalTexto);

        // Controles de cantidad.
        const controles = document.createElement('div');
        controles.classList.add('controles-cantidad');

        const menos = document.createElement('button');
        menos.type = 'button';
        menos.textContent = '−';
        menos.classList.add('boton-cantidad');

        menos.addEventListener('click', () => {
            cambiarCantidad(item.id_producto, -1);
        });

        const cantidad = document.createElement('span');
        cantidad.textContent = item.cantidad;
        cantidad.classList.add('cantidad-carrito');

        const mas = document.createElement('button');
        mas.type = 'button';
        mas.textContent = '+';
        mas.classList.add('boton-cantidad');

        mas.addEventListener('click', () => {
            cambiarCantidad(item.id_producto, 1);
        });

        const eliminar = document.createElement('button');
        eliminar.type = 'button';
        eliminar.textContent = 'Eliminar';
        eliminar.classList.add('boton-eliminar');

        eliminar.addEventListener('click', () => {
            eliminarDelCarrito(item.id_producto);
        });

        controles.append(menos, cantidad, mas, eliminar);

        fila.append(contenedorImagen, informacion, controles);
        contenedor.appendChild(fila);
    });

    totalElemento.textContent = `$${total.toFixed(2)}`;
    botonConfirmar.disabled = carrito.length === 0;
}


// CONFIRMAR PEDIDO


document.getElementById('btnConfirmarPedido').addEventListener('click', async () => {
    const token = obtenerToken();

    const mensaje = document.getElementById('mensajePedido');
    const boton = document.getElementById('btnConfirmarPedido');

    if (!token) {
        mensaje.textContent = 'Inicia sesión para confirmar tu pedido.';
        return;
    }

    if (carrito.length === 0) {
        mensaje.textContent = 'Agrega productos antes de confirmar.';
        return;
    }

    const observaciones =
        document.getElementById('observacionesPedido').value.trim();

    const pedido = {
        productos: carrito.map(item => ({
            id_producto: item.id_producto,
            cantidad: item.cantidad
        })),

        observaciones
    };

    try {
        boton.disabled = true;
        boton.textContent = 'Procesando pedido...';

        mensaje.textContent = '';

        const respuesta = await fetch(`${API_URL}/api/v1/pedidos`, {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },

            body: JSON.stringify(pedido)
        });

        const datos = await respuesta.json();

        if (respuesta.status === 401) {
            cerrarSesionPorToken();
            return;
        }

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || 'No se pudo registrar el pedido'
            );
        }

        limpiarCarritoGuardado();

        document.getElementById('observacionesPedido').value = '';

        mostrarCarrito();

        mensaje.textContent =
            `¡Pedido registrado correctamente! Número de pedido: ${datos.id_pedido || ''}`;

        await cargarProductos();
        await cargarMisPedidos();

        alert('¡Tu pedido se registró correctamente!');

    } catch (error) {
        console.error('Error al confirmar pedido:', error);

        mensaje.textContent = error.message;

    } finally {
        boton.textContent = 'Confirmar pedido';
        boton.disabled = carrito.length === 0;
    }
});


// CONSULTAR MIS PEDIDOS


async function cargarMisPedidos() {
    const contenedor = document.getElementById('listaPedidos');
    const token = obtenerToken();

    if (!token || obtenerUsuario()?.rol !== 'cliente') return;

    try {
        const respuesta = await fetch(`${API_URL}/api/v1/pedidos`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (respuesta.status === 401) {
            cerrarSesionPorToken();
            return;
        }

        if (!respuesta.ok) {
            throw new Error('No fue posible consultar tus pedidos');
        }

        const datos = await respuesta.json();

        contenedor.innerHTML = '';

        if (!datos.pedidos || datos.pedidos.length === 0) {
            contenedor.innerHTML =
                '<p>Aún no tienes pedidos registrados.</p>';
            return;
        }

        datos.pedidos.forEach(pedido => {
            const tarjeta = document.createElement('article');
            tarjeta.classList.add('tarjeta-pedido');

            const titulo = document.createElement('h3');
            titulo.textContent = `Pedido #${pedido.id_pedido}`;

            const fecha = document.createElement('p');
            fecha.textContent =
                `Fecha: ${new Date(pedido.fecha_pedido).toLocaleString('es-MX')}`;

            const estado = document.createElement('p');
            estado.textContent =
                `Estado: ${pedido.estado.replaceAll('_', ' ')}`;

            const tituloDetalle = document.createElement('h4');
            tituloDetalle.textContent = 'Detalle de compra';

            const lista = document.createElement('ul');

            (pedido.productos || []).forEach(producto => {
                const elemento = document.createElement('li');

                elemento.textContent =
                    `${producto.nombre} | Cantidad: ${producto.cantidad} | Precio unitario: $${Number(producto.precio_unitario).toFixed(2)} | Subtotal: $${Number(producto.subtotal).toFixed(2)}`;

                lista.appendChild(elemento);
            });

            const observaciones = document.createElement('p');
            observaciones.textContent =
                `Observaciones: ${pedido.observaciones || 'Sin observaciones'}`;

            const total = document.createElement('h3');
            total.classList.add('precio');
            total.textContent =
                `Total del pedido: $${Number(pedido.total).toFixed(2)}`;

            tarjeta.append(
                titulo,
                fecha,
                estado,
                tituloDetalle,
                lista,
                observaciones,
                total
            );

            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        console.error('Error al consultar pedidos:', error);

        contenedor.innerHTML =
            '<p>No fue posible cargar tus pedidos. Intenta nuevamente.</p>';
    }
}



// GESTIÓN DE PRODUCTOS (SOLO ADMINISTRADOR)


function limpiarFormularioProducto() {
    const formulario = document.getElementById('formProducto');
    if (!formulario) return;

    formulario.reset();
    document.getElementById('productoId').value = '';
    actualizarVistaPreviaProducto(null);
    document.getElementById('btnGuardarProducto').textContent = 'Guardar producto';
    document.getElementById('btnCancelarEdicion').hidden = true;
    document.getElementById('mensajeProducto').textContent = '';
}

function editarProductoAdmin(idProducto) {
    const producto = productosDisponibles.find(
        item => Number(item.id_producto) === Number(idProducto)
    );

    if (!producto) {
        document.getElementById('mensajeProducto').textContent =
            'No se encontró el producto seleccionado.';
        return;
    }

    document.getElementById('productoId').value = producto.id_producto;
    document.getElementById('productoCategoria').value =
        producto.id_categoria ?? '';
    document.getElementById('productoNombre').value = producto.nombre || '';
    document.getElementById('productoMarca').value = producto.marca || '';
    document.getElementById('productoPresentacion').value =
        producto.presentacion || '';
    document.getElementById('productoPrecio').value = producto.precio;
    document.getElementById('productoStock').value = producto.stock;
    document.getElementById('productoImagen').value = '';

    actualizarVistaPreviaProducto(obtenerUrlImagen(producto.imagen));

    document.getElementById('btnGuardarProducto').textContent =
        'Guardar cambios';
    document.getElementById('btnCancelarEdicion').hidden = false;
    document.getElementById('mensajeProducto').textContent =
        `Editando: ${producto.nombre}`;

    document.getElementById('formProducto').scrollIntoView({
        behavior: 'smooth',
        block: 'center'
    });
}

// FILTROS DE PRODUCTOS DEL ADMINISTRADOR


const categoriasAdmin = [
    { id: '1', nombre: 'Alimentos Empacados' },
    { id: '2', nombre: 'Bebidas' },
    { id: '3', nombre: 'Lácteos' },
    { id: '4', nombre: 'Artículos de Limpieza' }
];

function crearFiltrosProductosAdmin() {
    const lista = document.getElementById('listaProductosAdmin');

    if (!lista) return;

    let filtros = document.getElementById('filtrosProductosAdmin');

    if (!filtros) {
        filtros = document.createElement('div');
        filtros.id = 'filtrosProductosAdmin';
        filtros.className = 'filtros-admin';

        const buscador = document.createElement('input');
        buscador.type = 'search';
        buscador.id = 'buscarProductoAdmin';
        buscador.placeholder = 'Buscar por nombre o marca...';
        buscador.autocomplete = 'off';

        const selector = document.createElement('select');
        selector.id = 'categoriaProductoAdmin';

        const todas = document.createElement('option');
        todas.value = '';
        todas.textContent = 'Todas las categorías';
        selector.appendChild(todas);

        categoriasAdmin.forEach(categoria => {
            const opcion = document.createElement('option');
            opcion.value = categoria.id;
            opcion.textContent = categoria.nombre;
            selector.appendChild(opcion);
        });

        const limpiar = document.createElement('button');
        limpiar.type = 'button';
        limpiar.textContent = 'Limpiar filtros';
        limpiar.className = 'boton-limpiar-filtros';

        limpiar.addEventListener('click', () => {
            buscador.value = '';
            selector.value = '';
            renderizarProductosAdmin();
        });

        buscador.addEventListener('input', renderizarProductosAdmin);
        selector.addEventListener('change', renderizarProductosAdmin);

        filtros.append(buscador, selector, limpiar);

        lista.parentNode.insertBefore(filtros, lista);
    }

    return filtros;
}


// MOSTRAR PRODUCTOS FILTRADOS DEL ADMIN


function renderizarProductosAdmin() {
    const contenedor = document.getElementById('listaProductosAdmin');
    if (!contenedor) return;

    const buscador = document.getElementById('buscarProductoAdmin');
    const selector = document.getElementById('categoriaProductoAdmin');

    const busqueda = buscador
        ? buscador.value.trim().toLowerCase()
        : '';

    const categoriaSeleccionada = selector
        ? selector.value
        : '';

    const filtrados = productosDisponibles.filter(producto => {
        const nombre = String(producto.nombre || '').toLowerCase();
        const marca = String(producto.marca || '').toLowerCase();

        const coincideTexto =
            nombre.includes(busqueda) ||
            marca.includes(busqueda);

        const coincideCategoria =
            !categoriaSeleccionada ||
            String(producto.id_categoria) === categoriaSeleccionada;

        return coincideTexto && coincideCategoria;
    });

    contenedor.innerHTML = '';

    if (filtrados.length === 0) {
        const mensaje = document.createElement('p');
        mensaje.className = 'sin-resultados-admin';
        mensaje.textContent =
            'No se encontraron productos con esos filtros.';
        contenedor.appendChild(mensaje);
        return;
    }

    filtrados.forEach(producto => {
        const tarjeta = document.createElement('article');
        tarjeta.classList.add('tarjeta-producto-admin');

        const imagen = crearImagenProducto(
            producto.imagen,
            'imagen-producto-admin'
        );

        const nombre = document.createElement('h4');
        nombre.textContent = producto.nombre;

        const marca = document.createElement('p');
        marca.textContent =
            `Marca: ${producto.marca || 'No especificada'}`;

        const presentacion = document.createElement('p');
        presentacion.textContent =
            `Presentación: ${producto.presentacion || 'No especificada'}`;

        const precio = document.createElement('p');
        precio.textContent =
            `Precio: $${Number(producto.precio).toFixed(2)}`;

        const stock = document.createElement('p');
        stock.textContent = `Existencias: ${producto.stock}`;

        const nombreCategoria =
            categoriasAdmin.find(
                categoria =>
                    categoria.id === String(producto.id_categoria)
            )?.nombre || 'Sin categoría';

        const categoria = document.createElement('p');
        categoria.classList.add('categoria-producto-admin');
        categoria.textContent = nombreCategoria;

        const acciones = document.createElement('div');
        acciones.classList.add('acciones-producto-admin');

        const botonEditar = document.createElement('button');
        botonEditar.type = 'button';
        botonEditar.textContent = 'Editar';

        botonEditar.addEventListener('click', () => {
            editarProductoAdmin(producto.id_producto);
        });

        const botonDesactivar = document.createElement('button');
        botonDesactivar.type = 'button';
        botonDesactivar.textContent = 'Desactivar';
        botonDesactivar.classList.add('boton-desactivar');

        botonDesactivar.addEventListener('click', async () => {
            const confirmar = confirm(
                `¿Deseas desactivar "${producto.nombre}"? Ya no aparecerá en el catálogo de clientes.`
            );

            if (!confirmar) return;

            await desactivarProductoAdmin(producto.id_producto);
        });

        acciones.append(botonEditar, botonDesactivar);

        if (imagen) {
            tarjeta.appendChild(imagen);
        }

        tarjeta.append(
            nombre,
            marca,
            presentacion,
            categoria,
            precio,
            stock,
            acciones
        );

        contenedor.appendChild(tarjeta);
    });
}

async function cargarProductosAdmin() {
    const contenedor = document.getElementById('listaProductosAdmin');

    if (!contenedor || !obtenerToken() ||
        obtenerUsuario()?.rol !== 'admin') {
        return;
    }

    crearFiltrosProductosAdmin();

    contenedor.innerHTML = '<p>Cargando productos...</p>';

    try {
        await cargarProductos();

        if (productosDisponibles.length === 0) {
            contenedor.innerHTML =
                '<p>No hay productos activos registrados.</p>';
            return;
        }

        renderizarProductosAdmin();

    } catch (error) {
        console.error('Error al cargar productos administrativos:', error);

        contenedor.innerHTML =
            '<p>No fue posible cargar los productos.</p>';
    }
}

async function guardarProductoAdmin(evento) {
    evento.preventDefault();

    const token = obtenerToken();
    const usuario = obtenerUsuario();
    const mensaje = document.getElementById('mensajeProducto');
    const boton = document.getElementById('btnGuardarProducto');

    if (!token || usuario?.rol !== 'admin') {
        mensaje.textContent =
            'No tienes permisos para realizar esta operación.';
        return;
    }

    const idProducto = document.getElementById('productoId').value;

    const producto = {
        id_categoria: Number(document.getElementById('productoCategoria').value),
        nombre: document.getElementById('productoNombre').value.trim(),
        marca: document.getElementById('productoMarca').value.trim(),
        presentacion: document.getElementById('productoPresentacion').value.trim(),
        precio: Number(document.getElementById('productoPrecio').value),
        stock: Number(document.getElementById('productoStock').value)
    };

    const archivoImagen = document.getElementById('productoImagen').files[0];

    if (
        !producto.id_categoria ||
        !producto.nombre ||
        !producto.marca ||
        !producto.presentacion ||
        !Number.isFinite(producto.precio) ||
        producto.precio <= 0 ||
        !Number.isInteger(producto.stock) ||
        producto.stock < 0
    ) {
        mensaje.textContent =
            'Verifica los datos. El precio debe ser mayor a cero y el stock un número entero igual o mayor a cero.';
        return;
    }

    if (archivoImagen) {
        const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
        if (!tiposPermitidos.includes(archivoImagen.type)) {
            mensaje.textContent = 'Selecciona una imagen JPG, PNG o WEBP.';
            return;
        }
        if (archivoImagen.size > 5 * 1024 * 1024) {
            mensaje.textContent = 'La imagen no debe superar los 5 MB.';
            return;
        }
    }

    const esEdicion = Boolean(idProducto);
    const url = esEdicion
        ? `${API_URL}/productos/${idProducto}`
        : `${API_URL}/productos`;

    try {
        boton.disabled = true;
        boton.textContent = esEdicion ? 'Guardando cambios...' : 'Registrando...';
        mensaje.textContent = '';

        const formulario = new FormData();
        Object.entries(producto).forEach(([campo, valor]) => {
            formulario.append(campo, String(valor));
        });
        if (archivoImagen) {
            formulario.append('imagen', archivoImagen);
        }

        const respuesta = await fetch(url, {
            method: esEdicion ? 'PUT' : 'POST',
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: formulario
        });

        const datos = await respuesta.json();

        if (respuesta.status === 401) {
            cerrarSesionPorToken();
            return;
        }

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || 'No fue posible guardar el producto.'
            );
        }

        mensaje.textContent = esEdicion
            ? 'Producto actualizado correctamente.'
            : 'Producto registrado correctamente.';

        limpiarFormularioProducto();

        await cargarProductos();
        await cargarProductosAdmin();
        mostrarCarrito();

    } catch (error) {
        console.error('Error al guardar producto:', error);
        mensaje.textContent = error.message;
    } finally {
        boton.disabled = false;
        boton.textContent = document.getElementById('productoId').value
            ? 'Guardar cambios'
            : 'Guardar producto';
    }
}

async function desactivarProductoAdmin(idProducto) {
    const token = obtenerToken();
    const mensaje = document.getElementById('mensajeProducto');

    try {
        mensaje.textContent = 'Desactivando producto...';

        const respuesta = await fetch(
            `${API_URL}/productos/${idProducto}`,
            {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const datos = await respuesta.json();

        if (respuesta.status === 401) {
            cerrarSesionPorToken();
            return;
        }

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || 'No fue posible desactivar el producto.'
            );
        }

        limpiarFormularioProducto();
        mensaje.textContent = 'Producto desactivado correctamente.';

        await cargarProductos();
        await cargarProductosAdmin();
        mostrarCarrito();

    } catch (error) {
        console.error('Error al desactivar producto:', error);
        mensaje.textContent = error.message;
    }
}

// Conectar formulario y botón para cancelar edición.
const formularioProducto = document.getElementById('formProducto');

if (formularioProducto) {
    formularioProducto.addEventListener('submit', guardarProductoAdmin);
}

const selectorImagenProducto = document.getElementById('productoImagen');
if (selectorImagenProducto) {
    selectorImagenProducto.addEventListener('change', () => {
        const archivo = selectorImagenProducto.files[0];
        if (!archivo) return;

        const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp'];
        const mensaje = document.getElementById('mensajeProducto');

        if (!tiposPermitidos.includes(archivo.type)) {
            selectorImagenProducto.value = '';
            actualizarVistaPreviaProducto(null);
            mensaje.textContent = 'Selecciona una imagen JPG, PNG o WEBP.';
            return;
        }

        if (archivo.size > 5 * 1024 * 1024) {
            selectorImagenProducto.value = '';
            actualizarVistaPreviaProducto(null);
            mensaje.textContent = 'La imagen no debe superar los 5 MB.';
            return;
        }

        mensaje.textContent = '';
        actualizarVistaPreviaProducto(URL.createObjectURL(archivo));
    });
}

const botonCancelarEdicion =
    document.getElementById('btnCancelarEdicion');

if (botonCancelarEdicion) {
    botonCancelarEdicion.addEventListener('click', limpiarFormularioProducto);
}



// ==========================================
// PANEL ADMINISTRATIVO: PEDIDOS
// ==========================================

async function cargarPedidosAdmin() {
    const contenedor = document.getElementById('listaPedidosAdmin');
    const mensaje = document.getElementById('mensajeAdmin');

    const token = obtenerToken();

    if (!token || obtenerUsuario()?.rol !== 'admin') return;

    contenedor.innerHTML = '<p>Cargando pedidos...</p>';
    mensaje.textContent = '';

    try {
        const respuesta = await fetch(`${API_URL}/api/v1/pedidos`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (respuesta.status === 401) {
            cerrarSesionPorToken();
            return;
        }

        if (!respuesta.ok) {
            throw new Error('No fue posible consultar los pedidos.');
        }

        const datos = await respuesta.json();

        contenedor.innerHTML = '';

        if (!datos.pedidos || datos.pedidos.length === 0) {
            contenedor.innerHTML = '<p>No hay pedidos registrados.</p>';
            return;
        }

        datos.pedidos.forEach(pedido => {
            const tarjeta = document.createElement('article');
            tarjeta.classList.add('tarjeta-pedido-admin');

            const titulo = document.createElement('h3');
            titulo.textContent = `Pedido #${pedido.id_pedido}`;

            const cliente = document.createElement('p');

            cliente.textContent =
                `Cliente: ${pedido.nombre_cliente || `Cliente #${pedido.id_cliente}`}`;

            const correo = document.createElement('p');

            correo.textContent =
                `Correo: ${pedido.correo_cliente || 'No disponible'}`;

            const fecha = document.createElement('p');

            fecha.textContent =
                `Fecha: ${new Date(pedido.fecha_pedido).toLocaleString('es-MX')}`;

            const estado = document.createElement('p');

            estado.textContent =
                `Estado actual: ${pedido.estado.replaceAll('_', ' ')}`;

            const total = document.createElement('p');
            total.classList.add('precio');

            total.textContent =
                `Total: $${Number(pedido.total).toFixed(2)}`;

            // CORRECCIÓN: mostrar las observaciones del cliente.
            const observaciones = document.createElement('p');
            observaciones.textContent =
                `Observaciones del cliente: ${pedido.observaciones || 'Sin observaciones'}`;

            const tituloProductos = document.createElement('h4');
            tituloProductos.textContent = 'Productos del pedido';

            const lista = document.createElement('ul');

            (pedido.productos || []).forEach(producto => {
                const elemento = document.createElement('li');

                elemento.textContent =
                    `${producto.nombre} — ${producto.cantidad} unidad(es) — $${Number(producto.subtotal).toFixed(2)}`;

                lista.appendChild(elemento);
            });

            const controles = document.createElement('div');
            controles.classList.add('controles-estado');

            const selector = document.createElement('select');

            const transiciones = {
                pendiente: [
                    { valor: 'en_preparacion', texto: 'En preparación' },
                    { valor: 'cancelado', texto: 'Cancelado' }
                ],

                en_preparacion: [
                    { valor: 'en_reparto', texto: 'En reparto' },
                    { valor: 'cancelado', texto: 'Cancelado' }
                ],

                en_reparto: [
                    { valor: 'entregado', texto: 'Entregado' }
                ],

                entregado: [],
                cancelado: []
            };

            const opciones = transiciones[pedido.estado] || [];

            const opcionInicial = document.createElement('option');

            opcionInicial.value = '';
            opcionInicial.textContent = 'Selecciona un nuevo estado';

            selector.appendChild(opcionInicial);

            opciones.forEach(opcion => {
                const elemento = document.createElement('option');

                elemento.value = opcion.valor;
                elemento.textContent = opcion.texto;

                selector.appendChild(elemento);
            });

            const boton = document.createElement('button');

            boton.textContent = 'Guardar estado';
            boton.disabled = opciones.length === 0;

            boton.addEventListener('click', async () => {
                if (!selector.value) {
                    mensaje.textContent =
                        'Selecciona un estado antes de continuar.';

                    return;
                }

                await actualizarEstadoPedidoAdmin(
                    pedido.id_pedido,
                    selector.value
                );
            });

            if (opciones.length === 0) {
                const finalizado = document.createElement('p');

                finalizado.textContent =
                    'Este pedido ya no admite cambios de estado.';

                controles.appendChild(finalizado);

            } else {
                controles.append(selector, boton);
            }

            // CORRECCIÓN: se agrega observaciones a la tarjeta.
            tarjeta.append(
                titulo,
                cliente,
                correo,
                fecha,
                estado,
                total,
                observaciones,
                tituloProductos,
                lista,
                controles
            );

            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        console.error('Error al cargar pedidos administrativos:', error);

        contenedor.innerHTML =
            '<p>No fue posible cargar los pedidos. Intenta nuevamente.</p>';
    }
}


// ACTUALIZAR ESTADO DESDE EL PANEL ADMIN


async function actualizarEstadoPedidoAdmin(idPedido, nuevoEstado) {
    const token = obtenerToken();

    const mensaje = document.getElementById('mensajeAdmin');

    try {
        mensaje.textContent = 'Actualizando estado...';

        const respuesta = await fetch(
            `${API_URL}/api/v1/pedidos/${idPedido}/estado`,
            {
                method: 'PUT',

                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    estado: nuevoEstado
                })
            }
        );

        const datos = await respuesta.json();

        if (respuesta.status === 401) {
            cerrarSesionPorToken();
            return;
        }

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || 'No se pudo actualizar el pedido.'
            );
        }

        mensaje.textContent = datos.mensaje;

        await cargarPedidosAdmin();
        await cargarProductos();

    } catch (error) {
        console.error('Error al actualizar estado:', error);

        mensaje.textContent = error.message;
    }
}



// ABRIR Y CERRAR VENTANAS


document.getElementById('btnLogin').addEventListener('click', () => {
    document.getElementById('modalLogin').hidden = false;
});

document.getElementById('btnRegistro').addEventListener('click', () => {
    document.getElementById('modalRegistro').hidden = false;
});

document.getElementById('cerrarLogin').addEventListener('click', () => {
    document.getElementById('modalLogin').hidden = true;
});

document.getElementById('cerrarRegistro').addEventListener('click', () => {
    document.getElementById('modalRegistro').hidden = true;
});


// INICIAR SESIÓN


document.getElementById('formLogin').addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const correo = document.getElementById('loginCorreo').value;
    const password = document.getElementById('loginPassword').value;

    const mensaje = document.getElementById('mensajeLogin');

    try {
        const respuesta = await fetch(`${API_URL}/api/v1/auth/login`, {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({ correo, password })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mensaje.textContent =
                datos.mensaje || 'No se pudo iniciar sesión';

            return;
        }

        localStorage.setItem('token', datos.token);

        localStorage.setItem(
            'usuario',
            JSON.stringify(datos.usuario)
        );

        mensaje.textContent = '¡Inicio de sesión exitoso!';

        document.getElementById('formLogin').reset();

        document.getElementById('modalLogin').hidden = true;

        actualizarSesion();

        if (datos.usuario.rol === 'cliente') {
            cargarCarritoGuardado();
        } else {
            carrito = [];
        }

        await cargarProductos();

        mostrarCarrito();

        if (datos.usuario.rol === 'cliente') {
            await cargarMisPedidos();
        }

        if (datos.usuario.rol === 'admin') {
            await cargarPedidosAdmin();
            await cargarProductosAdmin();
        }

        alert(`Bienvenido/a, ${datos.usuario.nombre}`);

    } catch (error) {
        console.error('Error al iniciar sesión:', error);

        mensaje.textContent =
            'No se pudo conectar con el servidor';
    }
});

// REGISTRAR CLIENTE


document.getElementById('formRegistro').addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const nombre = document.getElementById('registroNombre').value;
    const correo = document.getElementById('registroCorreo').value;
    const password = document.getElementById('registroPassword').value;
    const telefono = document.getElementById('registroTelefono').value;
    const direccion = document.getElementById('registroDireccion').value;

    const mensaje = document.getElementById('mensajeRegistro');

    try {
        const respuesta = await fetch(`${API_URL}/api/v1/auth/registro`, {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                nombre,
                correo,
                password,
                telefono,
                direccion
            })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mensaje.textContent =
                datos.mensaje || 'No se pudo registrar la cuenta';

            return;
        }

        mensaje.textContent =
            '¡Cuenta creada correctamente! Ahora inicia sesión.';

        document.getElementById('formRegistro').reset();

        setTimeout(() => {
            document.getElementById('modalRegistro').hidden = true;
            document.getElementById('modalLogin').hidden = false;

            document.getElementById('loginCorreo').value = correo;
        }, 1200);

    } catch (error) {
        console.error('Error al registrar:', error);

        mensaje.textContent =
            'No se pudo conectar con el servidor';
    }
});


// CERRAR SESIÓN


function cerrarSesionPorToken() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    carrito = [];

    actualizarSesion();
    mostrarCarrito();

    document.getElementById('listaProductos').innerHTML =
        '<p>Inicia sesión para consultar nuestro catálogo de productos.</p>';

    document.getElementById('listaPedidos').innerHTML =
        '<p>Inicia sesión para consultar tus pedidos.</p>';

    document.getElementById('listaPedidosAdmin').innerHTML =
        '<p>Inicia sesión como administrador para consultar los pedidos.</p>';

    document.getElementById('mensajeAdmin').textContent = '';

    const listaProductosAdmin =
        document.getElementById('listaProductosAdmin');

    if (listaProductosAdmin) {
        listaProductosAdmin.innerHTML =
            '<p>Inicia sesión como administrador para gestionar productos.</p>';
    }

    const mensajeProducto =
        document.getElementById('mensajeProducto');

    if (mensajeProducto) {
        mensajeProducto.textContent = '';
    }

    if (document.getElementById('formProducto')) {
        limpiarFormularioProducto();
    }
}

document.getElementById('btnCerrarSesion').addEventListener('click', () => {
    cerrarSesionPorToken();

    alert('Sesión cerrada correctamente');
});


// INICIAR APLICACIÓN


document.addEventListener('DOMContentLoaded', async () => {
    actualizarSesion();

    if (obtenerToken() && obtenerUsuario()?.rol === 'cliente') {
        cargarCarritoGuardado();
    } else {
        carrito = [];
    }

    mostrarCarrito();

    if (obtenerToken()) {
        await cargarProductos();

        mostrarCarrito();

        if (obtenerUsuario()?.rol === 'cliente') {
            await cargarMisPedidos();
        }

        if (obtenerUsuario()?.rol === 'admin') {
            await cargarPedidosAdmin();
            await cargarProductosAdmin();
        }
    }
});