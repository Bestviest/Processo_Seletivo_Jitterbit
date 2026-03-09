//configura a conexão com o banco de dados PostgreSQL usando a biblioteca pg e exporta o pool de conexões para ser usado em outras partes do aplicativo

const { Pool } = require("pg");

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "orders",
  user: "postgres",
  password: "password"
});

pool.on("connect", () => {
  console.log("Connected to PostgreSQL");
});

module.exports = pool;