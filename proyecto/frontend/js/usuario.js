const parametros = new URLSearchParams(window.location.search);
const ultimoResultado = parametros.get("ultimo_resultado");
const ultimoEstado = parametros.get("ultimo_estado");

async function cargarPerfil() {
    try {
        const respuesta = await fetch("/perfil");
        const datos = await respuesta.json();

        if (respuesta.ok) {
            document.getElementById("usuario-nombre").textContent = `Trabajador: ${datos.usuario.nombre}`;
            const inputNombre = document.getElementById("editar-nombre");
            if (inputNombre) inputNombre.value = datos.usuario.nombre;
        } else {
            alert(datos.mensaje || "Debes iniciar sesión");
            window.location.href = "index.html";
        }
    } catch (error) {
        console.error("Error:", error);
        window.location.href = "index.html";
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
        console.error("Error:", error);
    }
}

async function actualizarPerfil(e) {
    e.preventDefault();
    const nombre = document.getElementById("editar-nombre").value.trim();
    const contrasena = document.getElementById("editar-contrasena").value;

    try {
        const respuesta = await fetch("/mi-perfil", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre, contrasena })
        });
        const resultado = await respuesta.json();

        if (respuesta.ok) {
            alert(resultado.mensaje);
            document.getElementById("usuario-nombre").textContent = `Trabajador: ${resultado.usuario.nombre}`;
            document.getElementById("editar-contrasena").value = "";
        } else {
            alert(resultado.mensaje || "No se pudo actualizar");
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Error de conexión");
    }
}

function pintarLCD(concentracion, resultado) {
    const lcd = document.getElementById("lcd-texto");
    const led = document.getElementById("led-luz");
    const textoAlerta = document.getElementById("texto-alerta");

    lcd.innerHTML = `
        <div>Control Ingreso:</div>
        <div>${Number(concentracion).toFixed(2)} mg/L (${resultado})</div>
    `;

    if (resultado === "No Apto") {
        led.className = "led-indicador led-rojo";
        textoAlerta.textContent = "¡ALERTA! Supera el límite laboral (0.10 mg/L). No apto para laborar; reportar a supervisión.";
        textoAlerta.className = "text-danger";
    } else {
        led.className = "led-indicador led-verde";
        textoAlerta.textContent = "LED Verde: Trabajador Apto para iniciar jornada laboral.";
        textoAlerta.className = "text-success";
    }
}

function mostrarResultadoLCD() {
    if (ultimoResultado !== null && ultimoEstado !== null) {
        pintarLCD(ultimoResultado, ultimoEstado);
    }
}

async function cargarMisPruebas() {
    try {
        const respuesta = await fetch("/mis-pruebas");
        if (!respuesta.ok) return;
        const pruebas = await respuesta.json();

        const tbody = document.getElementById("tabla-mis-pruebas");
        tbody.innerHTML = "";

        if (pruebas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">Aún no tienes controles de ingreso registrados.</td></tr>';
            return;
        }

        pintarLCD(pruebas[0].concentracion, pruebas[0].resultado);

        pruebas.forEach((p) => {
            const esDentro = p.estado === "Dentro del límite";
            const fechaFormateada = new Date(p.fecha_hora).toLocaleString("es-MX");
            const claseBadge = esDentro ? "badge-apto" : "badge-no-apto";

            const fila = document.createElement("tr");
            fila.innerHTML = `
                <td class="fw-bold">#${String(p.id_prueba).padStart(4, "0")}</td>
                <td>${fechaFormateada}</td>
                <td class="fw-bold">${Number(p.concentracion).toFixed(2)} mg/L</td>
                <td>${p.resultado}</td>
                <td><span class="${claseBadge}">${p.estado}</span></td>
            `;
            tbody.appendChild(fila);
        });
    } catch (error) {
        console.error("Error al cargar tus pruebas:", error);
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    await cargarPerfil();
    mostrarResultadoLCD();
    await cargarMisPruebas();

    setInterval(cargarMisPruebas, 3000);

    const btnLogout = document.getElementById("btn-logout") || document.querySelector('a[href="/"]');
    if (btnLogout) btnLogout.addEventListener("click", cerrarSesion);

    const formPerfil = document.getElementById("form-actualizar-perfil");
    if (formPerfil) formPerfil.addEventListener("submit", actualizarPerfil);
});