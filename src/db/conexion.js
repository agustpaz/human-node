import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const {
  HOST_DB,
  USER_DB_SBOX,
  PASS_DB_SBOX,
  DB_SBOX,
  DB_PORT = 3306,
  DB_CONN_LIMIT = 10,
  DB_WAIT_FOR_CONNECTIONS = true,
  DB_QUEUE_LIMIT = 0,
} = process.env;

if (!HOST_DB || !USER_DB_SBOX || !DB_SBOX) {
  console.warn('[db] Variables de entorno incompletas: HOST_DB, USER_DB_SBOX, DB_SBOX son requeridas');
}

// conexion de conexiones reutilizable
const conexion = mysql.createPool({
  host: HOST_DB,
  user: USER_DB_SBOX,
  password: PASS_DB_SBOX,
  database: DB_SBOX,
  port: Number(DB_PORT) || 3306,
  waitForConnections: DB_WAIT_FOR_CONNECTIONS === 'false' ? false : true,
  connectionLimit: Number(DB_CONN_LIMIT) || 10,
  queueLimit: Number(DB_QUEUE_LIMIT) || 0,
});

async function ping() {
  const conn = await conexion.getConnection();
  try {
    await conn.ping();
    return true;
  } finally {
    conn.release();
  }
}

export { conexion, ping };
