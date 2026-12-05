let historialCache = [];

async function verificarSesionAdmin() {
    try {
        const respuesta = await fetch("/perfil");
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            alert(datos.mensaje || "Debes iniciar sesión");
            window.location.href = "index.html";
            return false;
        }

        if (datos.usuario.tipo.toLowerCase() !== "administrador") {
            window.location.href = "usuario.html";
            return false;
        }

        document.getElementById("admin-nombre").textContent = `Supervisor: ${datos.usuario.nombre}`;
        return true;
    } catch (error) {
        console.error("Error al verificar sesión:", error);
        window.location.href = "index.html";
        return false;
    }
}

async function cerrarSesion(e) {
    if (e) e.preventDefault();
    try {
        const respuesta = await fetch("/logout", { method: "POST" });
        const resultado = await respuesta.json();
        if (respuesta.ok) {
            alert(resultado.mensaje || "Sesión cerrada");
            window.location.href = "index.html";
        }
    } catch (error) {
        console.error("Error al cerrar sesión:", error);
    }
}

function renderizarHistorial(lista) {
    const tbody = document.getElementById("tabla-historial");
    tbody.innerHTML = "";

    if (!lista || lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-3">No hay registros que coincidan.</td></tr>';
        return;
    }

    lista.forEach((p) => {
        const esDentro = p.estado === "Dentro del límite";
        const fechaFormateada = new Date(p.fecha_hora).toLocaleString("es-MX");
        const claseBadge = esDentro ? "badge-apto" : "badge-no-apto";
        const nombreTrabajador = p.usuario || p.nombre || "Trabajador";

        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td class="fw-bold">#${String(p.id_prueba).padStart(4, "0")}</td>
            <td>${fechaFormateada}</td>
            <td>${nombreTrabajador}</td>
            <td class="fw-bold">${Number(p.concentracion).toFixed(2)} mg/L</td>
            <td>${p.resultado}</td>
            <td><span class="${claseBadge}">${p.estado}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="editarPrueba(${p.id_prueba}, ${Number(p.concentracion)})">
                    Editar
                </button>
            </td>
        `;
        tbody.appendChild(fila);
    });
}

function actualizarMetricas(lista) {
    const total = lista.length;
    const aptos = lista.filter((p) => p.estado === "Dentro del límite").length;
    const noAptos = total - aptos;

    document.getElementById("total-pruebas").textContent = total;
    document.getElementById("total-aptos").textContent = aptos;
    document.getElementById("total-no-aptos").textContent = noAptos;
}

function aplicarFiltroHistorial() {
    const inputBuscador = document.getElementById("buscador");
    const termino = inputBuscador ? inputBuscador.value.trim().toLowerCase() : "";

    if (!termino) {
        renderizarHistorial(historialCache);
        return;
    }

    const filtrados = historialCache.filter((p) => {
        const folio = `#${String(p.id_prueba).padStart(4, "0")}`.toLowerCase();
        const trabajador = String(p.usuario || p.nombre || "Trabajador").toLowerCase();
        const dictamen = String(p.resultado || "").toLowerCase();
        const estado = String(p.estado || "").toLowerCase();
        const concentracion = Number(p.concentracion).toFixed(2);

        return (
            folio.includes(termino) ||
            String(p.id_prueba).includes(termino) ||
            trabajador.includes(termino) ||
            dictamen.includes(termino) ||
            estado.includes(termino) ||
            concentracion.includes(termino)
        );
    });

    renderizarHistorial(filtrados);
}

async function cargarHistorial() {
    try {
        const respuesta = await fetch("/pruebas");
        if (!respuesta.ok) return;
        const datos = await respuesta.json();
        historialCache = Array.isArray(datos) ? datos : [];
        actualizarMetricas(historialCache);
        aplicarFiltroHistorial();
    } catch (error) {
        console.error("Error al cargar historial:", error);
    }
}

async function editarPrueba(idPrueba, concentracionActual) {
    const entrada = prompt(
        `Nueva concentración en mg/L para la prueba #${idPrueba}:`,
        concentracionActual.toFixed(2)
    );
    if (entrada === null) return;

    const nuevaConcentracion = parseFloat(entrada);
    if (isNaN(nuevaConcentracion) || nuevaConcentracion < 0) {
        alert("Ingresa una concentración válida mayor o igual a 0.");
        return;
    }

    try {
        const respuesta = await fetch(`/pruebas/${idPrueba}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ concentracion: nuevaConcentracion })
        });
        const resultado = await respuesta.json();

        if (respuesta.ok) {
            alert(resultado.mensaje || "Registro actualizado");
            await cargarHistorial();
        } else {
            alert(resultado.mensaje || "No se pudo actualizar el registro");
        }
    } catch (error) {
        console.error("Error al editar prueba:", error);
        alert("Error de conexión");
    }
}

async function cargarUsuarios() {
    try {
        const respuesta = await fetch("/usuarios");
        if (!respuesta.ok) return;
        const usuarios = await respuesta.json();

        const tbody = document.getElementById("tabla-usuarios");
        const selectUsuario = document.getElementById("select-usuario-prueba");
        const valorPrevio = selectUsuario ? selectUsuario.value : "";

        tbody.innerHTML = "";
        if (selectUsuario) {
            selectUsuario.innerHTML = '<option value="">Selecciona un trabajador...</option>';
        }

        if (!usuarios || usuarios.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center py-3">No hay personal registrado.</td></tr>';
            return;
        }

        usuarios.forEach((u) => {
            const fila = document.createElement("tr");
            fila.innerHTML = `
                <td>${u.id_usuario}</td>
                <td>${u.nombre}</td>
                <td>${u.correo}</td>
                <td>${u.tipo}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarUsuario(${u.id_usuario}, '${u.nombre.replace(/'/g, "\\'")}')">
                        Eliminar
                    </button>
                </td>
            `;
            tbody.appendChild(fila);

            if (selectUsuario) {
                const opcion = document.createElement("option");
                opcion.value = u.id_usuario;
                opcion.textContent = `${u.nombre} (${u.tipo})`;
                selectUsuario.appendChild(opcion);
            }
        });

        if (selectUsuario && valorPrevio) {
            selectUsuario.value = valorPrevio;
        }
    } catch (error) {
        console.error("Error al cargar usuarios:", error);
    }
}

async function eliminarUsuario(idUsuario, nombre) {
    const confirmar = confirm(`¿Seguro que deseas eliminar a ${nombre} y sus controles asociados?`);
    if (!confirmar) return;

    try {
        const respuesta = await fetch(`/usuarios/${idUsuario}`, {
            method: "DELETE"
        });
        const resultado = await respuesta.json();

        if (respuesta.ok) {
            alert(resultado.mensaje || "Usuario eliminado");
            await cargarUsuarios();
            await cargarHistorial();
        } else {
            alert(resultado.mensaje || "No se pudo eliminar el usuario");
        }
    } catch (error) {
        console.error("Error al eliminar usuario:", error);
        alert("Error de conexión");
    }
}

async function registrarPruebaManualAdmin(e) {
    e.preventDefault();
    const id_usuario = Number(document.getElementById("select-usuario-prueba").value);
    const concentracion = parseFloat(document.getElementById("input-concentracion-admin").value);
    const id_sensor = Number(document.getElementById("select-sensor-admin").value) || 1;

    if (!id_usuario || isNaN(concentracion) || concentracion < 0) {
        alert("Selecciona un trabajador y una concentración válida");
        return;
    }

    try {
        const respuesta = await fetch("/registrar-prueba", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id_usuario, concentracion, id_sensor })
        });
        const resultado = await respuesta.json();

        if (respuesta.ok) {
            alert(resultado.mensaje || "Control guardado");
            document.getElementById("input-concentracion-admin").value = "";
            await cargarHistorial();
        } else {
            alert(resultado.mensaje || "No se pudo guardar el registro");
        }
    } catch (error) {
        console.error("Error al registrar prueba manual:", error);
        alert("Error de conexión");
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const autorizado = await verificarSesionAdmin();
    if (!autorizado) return;

    await cargarUsuarios();
    await cargarHistorial();

    setInterval(cargarHistorial, 3000);

    const buscador = document.getElementById("buscador");
    if (buscador) {
        buscador.addEventListener("input", aplicarFiltroHistorial);
    }

    const formPruebaAdmin = document.getElementById("form-prueba-admin");
    if (formPruebaAdmin) {
        formPruebaAdmin.addEventListener("submit", registrarPruebaManualAdmin);
    }

    const btnLogout = document.getElementById("btn-logout") || document.querySelector('a[href="/"]');
    if (btnLogout) {
        btnLogout.addEventListener("click", cerrarSesion);
    }
});