const { conexion } = require("../config/database");

async function buscarUsuarioLogin(correo, contrasena) {
    const db = await conexion();
    try {
        const [filas] = await db.execute(
            "SELECT id_usuario, nombre, correo, tipo FROM usuario WHERE correo = ? AND contrasena = ? LIMIT 1",
            [correo, contrasena]
        );
        return filas[0];
    } finally {
        await db.end();
    }
}

async function crearUsuario(nombre, correo, contrasena, tipo = "Usuario") {
    const db = await conexion();
    try {
        const [res] = await db.execute(
            "INSERT INTO usuario (nombre, correo, contrasena, tipo) VALUES (?, ?, ?, ?)",
            [nombre, correo, contrasena, tipo]
        );
        return res.insertId;
    } finally {
        await db.end();
    }
}

async function obtenerUsuarios() {
    const db = await conexion();
    try {
        const [filas] = await db.execute(
            "SELECT id_usuario, nombre, correo, tipo FROM usuario ORDER BY id_usuario ASC"
        );
        return filas;
    } finally {
        await db.end();
    }
}

async function actualizarPerfilUsuario(id_usuario, nombre, contrasena) {
    const db = await conexion();
    try {
        if (contrasena && contrasena.trim() !== "") {
            const [res] = await db.execute(
                "UPDATE usuario SET nombre = ?, contrasena = ? WHERE id_usuario = ?",
                [nombre, contrasena, id_usuario]
            );
            return res.affectedRows;
        }
        const [res] = await db.execute(
            "UPDATE usuario SET nombre = ? WHERE id_usuario = ?",
            [nombre, id_usuario]
        );
        return res.affectedRows;
    } finally {
        await db.end();
    }
}

async function eliminarUsuario(id_usuario) {
    const db = await conexion();
    try {
        await db.execute("DELETE FROM prueba WHERE id_usuario = ?", [id_usuario]);
        const [res] = await db.execute("DELETE FROM usuario WHERE id_usuario = ?", [id_usuario]);
        return res.affectedRows;
    } finally {
        await db.end();
    }
}

async function obtenerHistorial() {
    const db = await conexion();
    try {
        const [filas] = await db.execute(`
            SELECT p.id_prueba, p.fecha_hora, u.nombre AS usuario, p.concentracion, p.resultado, p.estado
            FROM prueba p
            LEFT JOIN usuario u ON p.id_usuario = u.id_usuario
            ORDER BY p.id_prueba DESC
        `);
        return filas;
    } finally {
        await db.end();
    }
}

async function obtenerHistorialPorUsuario(id_usuario) {
    const db = await conexion();
    try {
        const [filas] = await db.execute(
            "SELECT id_prueba, fecha_hora, concentracion, resultado, estado FROM prueba WHERE id_usuario = ? ORDER BY id_prueba DESC",
            [id_usuario]
        );
        return filas;
    } finally {
        await db.end();
    }
}

async function registrarPrueba(concentracion, resultado, estado, id_usuario, id_sensor, fecha_hora) {
    const db = await conexion();
    try {
        const [res] = await db.execute(
            "INSERT INTO prueba (fecha_hora, concentracion, resultado, estado, id_usuario, id_sensor) VALUES (?, ?, ?, ?, ?, ?)",
            [fecha_hora, concentracion, resultado, estado, id_usuario, id_sensor]
        );
        return res.insertId;
    } finally {
        await db.end();
    }
}

async function actualizarPrueba(id_prueba, concentracion, resultado, estado) {
    const db = await conexion();
    try {
        const [res] = await db.execute(
            "UPDATE prueba SET concentracion = ?, resultado = ?, estado = ? WHERE id_prueba = ?",
            [concentracion, resultado, estado, id_prueba]
        );
        return res.affectedRows;
    } finally {
        await db.end();
    }
}

module.exports = {
    buscarUsuarioLogin,
    crearUsuario,
    obtenerUsuarios,
    actualizarPerfilUsuario,
    eliminarUsuario,
    obtenerHistorial,
    obtenerHistorialPorUsuario,
    registrarPrueba,
    actualizarPrueba
};