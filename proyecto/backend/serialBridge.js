const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");

const PUERTO_COM = "COM8";
const BAUD_RATE = 9600;
const URL_API = "http://localhost:3001/hardware/prueba";

const port = new SerialPort({ path: PUERTO_COM, baudRate: BAUD_RATE });
const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

function responderArduino(mensaje) {
    port.write(`${mensaje}\n`, (err) => {
        if (err) {
            console.error("No se pudo enviar confirmación al Arduino:", err.message);
        }
    });
}

port.on("open", () => {
    console.log(`Conectado al Arduino en ${PUERTO_COM} a ${BAUD_RATE} baudios.`);
    console.log("Esperando lecturas JSON por puerto serial...");
});

parser.on("data", async (linea) => {
    const limpia = linea.replace(/\r/g, "").trim();
    if (!limpia) return;

    try {
        const dato = JSON.parse(limpia);
        if (dato.mg_l !== undefined) {
            try {
                const respuesta = await fetch(URL_API, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        mg_l: dato.mg_l,
                        id_sensor: 1
                    })
                });

                const resultado = await respuesta.json();

                if (respuesta.ok) {
                    console.log("Guardado en BD:", resultado);
                    responderArduino("OK_BD");
                } else {
                    console.error("Error devuelto por la API:", resultado);
                    responderArduino("ERROR_BD");
                }
            } catch (errorRed) {
                console.error("Fallo de comunicación con el servidor:", errorRed.message);
                responderArduino("ERROR_BD");
            }
        }
    } catch (error) {
        console.log("Mensaje serial no-JSON:", limpia);
    }
});

port.on("error", (err) => {
    console.error("Error en el puerto serial:", err.message);
});