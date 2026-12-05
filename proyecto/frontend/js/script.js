async function manejarLogin(e) {
    e.preventDefault();

    const correo = document.getElementById("correo").value.trim();
    const contrasena = document.getElementById("contrasena").value;

    if (correo === "" || contrasena === "") {
        alert("Ingresa correo y contraseña");
        return;
    }

    try {
        const respuesta = await fetch("/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ correo, contrasena })
        });

        const resultado = await respuesta.json();

        if (respuesta.ok) {
            window.location.href = resultado.destino;
        } else {
            alert(resultado.mensaje || "Credenciales incorrectas");
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Error de conexión con el servidor");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const parametros = new URLSearchParams(window.location.search);

    if (parametros.get("error")) {
        document.getElementById("alerta-error").classList.remove("d-none");
    }

    if (parametros.get("registro") === "exitoso") {
        document.getElementById("alerta-exito").classList.remove("d-none");
    }

    const formulario = document.getElementById("formulario");
    if (formulario) {
        formulario.addEventListener("submit", manejarLogin);
    }
});