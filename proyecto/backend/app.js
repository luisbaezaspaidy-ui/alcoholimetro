const express = require("express");
const session = require("express-session");
const crypto = require("node:crypto");
const path = require("node:path");
require("dotenv").config();

const alcoRoutes = require("./routes/alcoRoutes");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
    session({
        name: "session.sid",
        secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 1000 * 60 * 30
        }
    })
);

// Proteger acceso directo por URL antes de servir archivos estáticos
app.get("/admin.html", (req, res, next) => {
    if (!req.session || !req.session.usuario) {
        return res.redirect("/index.html");
    }
    if (req.session.usuario.tipo.toLowerCase() !== "administrador") {
        return res.redirect("/usuario.html");
    }
    next();
});

app.get("/usuario.html", (req, res, next) => {
    if (!req.session || !req.session.usuario) {
        return res.redirect("/index.html");
    }
    next();
});

app.use(express.static(path.join(__dirname, "../frontend")));
app.use("/", alcoRoutes);

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});