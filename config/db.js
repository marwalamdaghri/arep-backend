// config/db.js
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testConnection() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT NOW()');
    console.log('Connexion à la base de données réussie:', res.rows[0]);
  } catch (err) {
    console.error(' Erreur de connexion à la base de données:', err);
  } finally {
    client.release();
  }
}

async function query(text, params) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Requête exécutée', { text, duration, rows: res.rowCount });
    return res;
  } catch (err) {
    console.error("Erreur SQL:", err);
    throw err;
  }
}

async function Client() {
  const client = await pool.connect();
  return client;
}

module.exports = {
  pool,
  query,
  Client,
  testConnection
};