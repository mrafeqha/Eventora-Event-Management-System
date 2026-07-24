const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const host = process.env.DB_HOST || 'localhost';
const user = process.env.DB_USER || 'root';
const password = process.env.DB_PASSWORD || '';
const port = parseInt(process.env.DB_PORT || '3306', 10);

async function runSQLFile(connection, filePath) {
  console.log(`Reading SQL script: ${path.basename(filePath)}`);
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Clean inline comments line by line
  const cleanContent = content
    .split('\n')
    .map(line => {
      const idx = line.indexOf('--');
      if (idx !== -1) {
        return line.substring(0, idx);
      }
      return line;
    })
    .join('\n');

  // Split on statement boundaries (semicolons)
  const statements = cleanContent
    .split(';')
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0);

  for (let statement of statements) {
    try {
      await connection.query(statement);
    } catch (err) {
      console.error(`Error executing statement: ${statement.substring(0, 100)}...`);
      throw err;
    }
  }
}

async function setup() {
  console.log('========================================');
  console.log('Starting Eventora MySQL Database Setup');
  console.log('========================================');
  console.log(`Connecting to: Host=${host}, Port=${port}, User=${user}`);

  let connection;
  try {
    connection = await mysql.createConnection({
      host,
      user,
      password,
      port
    });
    console.log('Connected to MySQL server successfully.');

    // 1. Execute schema.sql
    await runSQLFile(connection, path.join(__dirname, 'schema.sql'));
    console.log('✓ Database and tables successfully created.');

    // 2. Execute seed.sql
    await runSQLFile(connection, path.join(__dirname, 'seed.sql'));
    console.log('✓ Seeds successfully inserted.');

    console.log('\nEventora database is ready for local connections!');
    console.log('========================================');
  } catch (error) {
    console.error('\n✖ Database Setup Failed!');
    console.error(error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

setup();
