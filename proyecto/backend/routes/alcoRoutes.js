const express = require("express");
const router = express.Router();
const alcoController = require("../controllers/alcoControlador");

router.post("/login", alcoController.login);
router.get("/perfil", alcoController.obtenerPerfil);
router.post("/logout", alcoController.logout);

router.post("/registro-usuario", alcoController.registrarUsuario);
router.get("/usuarios", alcoController.listarUsuarios);
router.put("/mi-perfil", alcoController.actualizarMiPerfil);
router.delete("/usuarios/:id", alcoController.borrarUsuario);

router.get("/pruebas", alcoController.listarPruebas);
router.get("/mis-pruebas", alcoController.listarMisPruebas);
router.post("/registrar-prueba", alcoController.guardarPrueba);
router.put("/pruebas/:id", alcoController.editarPruebaAdmin);

router.post("/hardware/prueba", alcoController.guardarPruebaHardware);

module.exports = router;