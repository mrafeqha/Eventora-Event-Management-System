const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 5000;

// Test DB Connection before starting the server
const startServer = async () => {
  try {
    const connection = await db.getConnection();
    console.log('MySQL Database Connection: OK.');
    connection.release();

    app.listen(PORT, () => {
      console.log(`========================================`);
      console.log(`Eventora Server running on port ${PORT}`);
      console.log(`Open in browser: http://localhost:${PORT}`);
      console.log(`========================================`);
    });
  } catch (error) {
    console.error('CRITICAL ERROR: Failed to connect to MySQL database.');
    console.error(`Error details: ${error.message}`);
    console.error('\nEnsure your MySQL server is running, the database "eventora" exists,');
    console.error('and the credentials in the .env file are correct.');
    console.error('\nStarting fallback server (API endpoints will return database errors)...');
    
    // Start server anyway so that frontend files can be served and users see custom error screens
    app.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`Eventora Server running in FALLBACK Mode on port ${PORT}`);
      console.log(`Open in browser: http://localhost:${PORT}`);
      console.log(`Warning: Database features will be non-functional.`);
      console.log(`=======================================================`);
    });
  }
};

startServer();
