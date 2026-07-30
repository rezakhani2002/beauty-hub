const { Client } = require('pg');

async function testConnection() {
  const client = new Client({
    connectionString: 'postgresql://beautyhub:beautyhub_secret@localhost:5432/beautyhub?schema=public'
  });

  try {
    await client.connect();
    console.log('Connected successfully to database!');
    const res = await client.query('SELECT current_database();');
    console.log('Current DB:', res.rows[0].current_database);
  } catch (err) {
    console.error('Connection error:', err.message, err);
  } finally {
    await client.end();
  }
}

testConnection();
