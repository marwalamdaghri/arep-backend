// 📁 config/Tables.js
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const createMarchesTable = `
CREATE TABLE IF NOT EXISTS marches (
  id SERIAL PRIMARY KEY,
  num_marche VARCHAR(50) NOT NULL,
  objet TEXT NOT NULL,
  annee INT NOT NULL,
  num_boite VARCHAR(50),
  organisme VARCHAR(255),
  type_communaute_publique VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

const createUsersTable = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  last_name VARCHAR(255),
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50),
  is_admin BOOLEAN DEFAULT false,
  phone VARCHAR(20),
  status VARCHAR(20),
  date_embauche DATE,
  place_work VARCHAR(50) DEFAULT 'siage',
  token TEXT,
  date_logout TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

async function initTables() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('Création de la table Users...');
    await client.query(createUsersTable);
    await client.query('COMMIT');
    await client.query(createUsersTable);
    await client.query(createMarchesTable);

    console.log('Tables créées avec succès.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Erreur lors de la création des tables:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

initTables().catch(err => {
  console.error('Erreur initTables():', err);
  process.exit(1);
});

