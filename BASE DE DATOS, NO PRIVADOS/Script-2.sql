const express = require('express'); 
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken'); 

const app = express(); 
app.use(express.json()); 

const productos = [ 
    { id: 1, nombre: 'Camiseta', precio: 50 }, 
    { id: 2, nombre: 'Laptop', precio: 750 }, 
    { id: 3, nombre: 'Juguete', precio: 25 } 
]; 
    
const users = []; // Simula una base de datos de usuarios 

const secretKey = 'mi_secreto'; // Llave secreta para firmar los tokens JWT  

// Registro de usuarios 
app.post('/register', async (req, res) => { 
    const { username, password } = req.body; 
    const hashedPassword = await bcrypt.hash(password, 10); 
    users.push({ username, password: hashedPassword }); 
    res.status(201).send('Usuario registrado'); 
}); 

// Autenticación de usuarios
app.post('/login', async (req, res) => { 
    const { username, password } = req.body;
    const user = users.find(u => u.username === username); 
    if (!user) return res.status(400).send('Usuario no encontrado'); 
    
    const validPassword = await bcrypt.compare(password, user.password); 
    if (!validPassword) return res.status(400).send('Contraseña incorrecta'); 
    
    const token = jwt.sign({ username }, secretKey, { expiresIn: '1h' }); 
    res.json({ token }); 
}); 

// Middleware para verificar el token JWT 
const authenticateJWT = (req, res, next) => { 
    const authHeader = req.headers['authorization']; // case-insensitive
    if (!authHeader) return res.status(401).json({ error: 'Token requerido' });

    // Extrae el token: soporta "Bearer <token>" o solo "<token>"
    const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : authHeader.trim();

    if (!token) return res.status(401).json({ error: 'Token requerido' });
 
    
    try { 
        const verified = jwt.verify(token, secretKey); 
        req.user = verified; 
        next(); 
    } catch (err) { 
        res.status(400).send('Token inválido'); 
    } 
}; 

// Operación GET que requiere autenticación 
app.get('/productos', authenticateJWT, (req, res) => { 
    res.status(200).json(productos); 
});

// Definir el puerto en el que el servidor escuchará 
const PORT = 3000; 
app.listen(PORT, () => { 
    console.log(`El servidor está corriendo en http://localhost:${PORT}`); 
});