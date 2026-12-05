const alcoModel = require("../Models/alcoModel");

let usuarioActivoId = 1; // Guarda el ID del usuario con sesión activa en turno

async function login(req, res) {
    try {
        const correo = req.body.correo;
        const password = req.body.password ?? req.body.contrasena;

        if (
            typeof correo !== "string" ||
            !correo.trim() ||
            typeof password !== "string" ||
            !password.trim()
        ) {
            return res.status(400).json({ mensaje: "Ingresa correo y contraseña" });
        }

        const usuario = await alcoModel.buscarUsuarioLogin(correo.trim(), password.trim());

        if (!usuario) {
            return res.status(401).json({ mensaje: "Credenciales incorrectas" });
        }

        req.session.usuario = {
            id: usuario.id_usuario,
            nombre: usuario.nombre,
            correo: usuario.correo,
            tipo: usuario.tipo
        };

        usuarioActivoId = usuario.id_usuario;

        const destino =
            usuario.tipo.toLowerCase() === "administrador" ? "admin.html" : "usuario.html";

        return res.status(200).json({
            mensaje: "Inicio de sesión exitoso",
            usuario: req.session.usuario,
            destino
        });
    } catch (error) {
        console.error("Error en login:", error);
        return res.status(500).json({ mensaje: "Error interno del servidor" });
    }
}

function obtenerPerfil(req, res) {
    if (!req.session || !req.session.usuario) {
        return res.status(401).json({ mensaje: "Debes iniciar sesión" });
    }

    usuarioActivoId = req.session.usuario.id;

    return res.status(200).json({
        usuario: req.session.usuario
    });
}

function logout(req, res) {
    if (!req.session) {
        return res.status(200).json({ mensaje: "Sesión cerrada" });
    }

    req.session.destroy((err) => {
        if (err) {
            console.error("Error al cerrar sesión:", err);
            return res.status(500).json({ mensaje: "No se pudo cerrar la sesión" });
        }

        usuarioActivoId = 1;
        res.clearCookie("session.sid");
        return res.status(200).json({ mensaje: "Sesión cerrada correctamente" });
    });
}

async function registrarUsuario(req, res) {
    try {
        const { nombre, correo, contrasena } = req.body;

        if (
            typeof nombre !== "string" || !nombre.trim() ||
            typeof correo !== "string" || !correo.trim() ||
            typeof contrasena !== "string" || !contrasena.trim()
        ) {
            return res.redirect("/registro.html?error=campos_vacios");
        }

        await alcoModel.crearUsuario(nombre.trim(), correo.trim(), contrasena.trim(), "Usuario");
        return res.redirect("/index.html?registro=exitoso");
    } catch (error) {
        console.error("Error al registrar usuario:", error);
        if (error.code === "ER_DUP_ENTRY") {
            return res.redirect("/registro.html?error=correo_duplicado");
        }
        return res.status(500).send("Error al crear la cuenta");
    }
}

async function listarUsuarios(req, res) {
    try {
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({ mensaje: "Debes iniciar sesión" });
        }
        if (req.session.usuario.tipo.toLowerCase() !== "administrador") {
            return res.status(403).json({ mensaje: "Acceso denegado" });
        }

        const usuarios = await alcoModel.obtenerUsuarios();
        return res.json(usuarios);
    } catch (error) {
        console.error("Error al listar usuarios:", error);
        return res.status(500).json({ mensaje: "Error al obtener usuarios" });
    }
}

async function actualizarMiPerfil(req, res) {
    try {
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({ mensaje: "Debes iniciar sesión" });
        }

        const { nombre, contrasena } = req.body;
        if (typeof nombre !== "string" || !nombre.trim()) {
            return res.status(400).json({ mensaje: "El nombre no puede estar vacío" });
        }

        if (contrasena && contrasena.trim().length > 0 && contrasena.trim().length < 4) {
            return res.status(400).json({ mensaje: "La contraseña debe tener al menos 4 caracteres" });
        }

        const id_usuario = req.session.usuario.id;
        await alcoModel.actualizarPerfilUsuario(id_usuario, nombre.trim(), contrasena);
        req.session.usuario.nombre = nombre.trim();

        return res.status(200).json({
            mensaje: "Datos actualizados correctamente",
            usuario: req.session.usuario
        });
    } catch (error) {
        console.error("Error al actualizar perfil:", error);
        return res.status(500).json({ mensaje: "Error al actualizar tus datos" });
    }
}

async function borrarUsuario(req, res) {
    try {
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({ mensaje: "Debes iniciar sesión" });
        }
        if (req.session.usuario.tipo.toLowerCase() !== "administrador") {
            return res.status(403).json({ mensaje: "Acceso denegado" });
        }

        const idEliminar = Number(req.params.id);
        if (!idEliminar) {
            return res.status(400).json({ mensaje: "ID de usuario no válido" });
        }

        if (idEliminar === req.session.usuario.id) {
            return res.status(400).json({ mensaje: "No puedes eliminar tu propia cuenta activa" });
        }

        const eliminados = await alcoModel.eliminarUsuario(idEliminar);
        if (!eliminados) {
            return res.status(404).json({ mensaje: "Usuario no encontrado" });
        }

        return res.status(200).json({ mensaje: "Usuario eliminado correctamente" });
    } catch (error) {
        console.error("Error al eliminar usuario:", error);
        return res.status(500).json({ mensaje: "Error al eliminar el usuario" });
    }
}

async function listarPruebas(req, res) {
    try {
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({ mensaje: "Debes iniciar sesión" });
        }
        if (req.session.usuario.tipo.toLowerCase() !== "administrador") {
            return res.status(403).json({ mensaje: "Acceso denegado" });
        }

        const historial = await alcoModel.obtenerHistorial();
        return res.json(historial);
    } catch (error) {
        console.error("Error al obtener historial:", error);
        return res.status(500).json({ mensaje: "Error al consultar las pruebas" });
    }
}

async function listarMisPruebas(req, res) {
    try {
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({ mensaje: "Debes iniciar sesión" });
        }

        const historial = await alcoModel.obtenerHistorialPorUsuario(req.session.usuario.id);
        return res.json(historial);
    } catch (error) {
        console.error("Error al obtener mis pruebas:", error);
        return res.status(500).json({ mensaje: "Error al consultar tus pruebas" });
    }
}

async function guardarPrueba(req, res) {
    try {
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({ mensaje: "Debes iniciar sesión" });
        }

        if (req.session.usuario.tipo.toLowerCase() !== "administrador") {
            return res.status(403).json({
                mensaje: "Solo supervisión puede registrar lecturas manuales"
            });
        }

        const concentracion = parseFloat(req.body.concentracion);
        const id_usuario = Number(req.body.id_usuario);
        const id_sensor = Number(req.body.id_sensor) || 1;

        if (!id_usuario || isNaN(concentracion) || concentracion < 0) {
            return res.status(400).json({
                mensaje: "Debes seleccionar un trabajador y una concentración válida"
            });
        }

        const superaLimite = concentracion >= 0.10;
        const resultado = superaLimite ? "No Apto" : "Apto";
        const estado = superaLimite ? "Fuera del límite" : "Dentro del límite";
        const fecha_hora = new Date().toISOString().slice(0, 19).replace("T", " ");

        await alcoModel.registrarPrueba(
            concentracion,
            resultado,
            estado,
            id_usuario,
            id_sensor,
            fecha_hora
        );

        if (req.is("application/json")) {
            return res.status(201).json({
                mensaje: "Control manual guardado y asignado al trabajador",
                id_usuario,
                concentracion: Number(concentracion.toFixed(2)),
                resultado,
                estado
            });
        }

        const parametros = new URLSearchParams({
            ultimo_resultado: concentracion.toFixed(2),
            ultimo_estado: resultado
        });
        return res.redirect("/admin.html?" + parametros.toString());
    } catch (error) {
        console.error("Error al registrar prueba:", error);
        return res.status(500).json({ mensaje: "Error al guardar la prueba" });
    }
}

async function guardarPruebaHardware(req, res) {
    try {
        const concentracion = parseFloat(req.body.mg_l ?? req.body.concentracion);
        const id_usuario = Number(req.body.id_usuario) || usuarioActivoId || 1;
        const id_sensor = Number(req.body.id_sensor) || 1;

        if (isNaN(concentracion) || concentracion < 0) {
            return res.status(400).json({ mensaje: "Lectura inválida desde el circuito" });
        }

        const superaLimite = concentracion >= 0.10;
        const resultado = superaLimite ? "No Apto" : "Apto";
        const estado = superaLimite ? "Fuera del límite" : "Dentro del límite";
        const fecha_hora = new Date().toISOString().slice(0, 19).replace("T", " ");

        await alcoModel.registrarPrueba(
            concentracion,
            resultado,
            estado,
            id_usuario,
            id_sensor,
            fecha_hora
        );

        return res.status(201).json({
            mensaje: "Lectura del circuito guardada en BD",
            id_usuario,
            concentracion: Number(concentracion.toFixed(2)),
            resultado,
            estado
        });
    } catch (error) {
        console.error("Error al guardar prueba de hardware:", error);
        return res.status(500).json({ mensaje: "Error al guardar lectura del circuito" });
    }
}

async function editarPruebaAdmin(req, res) {
    try {
        if (!req.session || !req.session.usuario) {
            return res.status(401).json({ mensaje: "Debes iniciar sesión" });
        }
        if (req.session.usuario.tipo.toLowerCase() !== "administrador") {
            return res.status(403).json({ mensaje: "Acceso denegado" });
        }

        const id_prueba = Number(req.params.id);
        const concentracion = parseFloat(req.body.concentracion);

        if (!id_prueba || isNaN(concentracion) || concentracion < 0) {
            return res.status(400).json({ mensaje: "Datos inválidos para actualizar la prueba" });
        }

        const superaLimite = concentracion >= 0.10;
        const resultado = superaLimite ? "No Apto" : "Apto";
        const estado = superaLimite ? "Fuera del límite" : "Dentro del límite";

        const actualizados = await alcoModel.actualizarPrueba(
            id_prueba,
            concentracion,
            resultado,
            estado
        );

        if (!actualizados) {
            return res.status(404).json({ mensaje: "Prueba no encontrada" });
        }

        return res.status(200).json({
            mensaje: "Registro actualizado correctamente",
            resultado,
            estado
        });
    } catch (error) {
        console.error("Error al editar prueba:", error);
        return res.status(500).json({ mensaje: "Error al actualizar el registro" });
    }
}

module.exports = {
    login,
    obtenerPerfil,
    logout,
    registrarUsuario,
    listarUsuarios,
    actualizarMiPerfil,
    borrarUsuario,
    listarPruebas,
    listarMisPruebas,
    guardarPrueba,
    guardarPruebaHardware,
    editarPruebaAdmin
};