const mysql = require("mysql2/promise");
require("dotenv").config();

async function conexion() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: Number(process.env.DB_PORT) || 3306
    });
    return connection;
}

module.exports = { conexion };