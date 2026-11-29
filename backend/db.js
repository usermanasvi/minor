import mysql from "mysql2/promise";

const db = mysql.createPool({
  host: "127.0.0.1",
  user: "root",
  password: "",
  database: "minor_project",
  waitForConnections: true,
  connectionLimit: 10,
});

export default db;