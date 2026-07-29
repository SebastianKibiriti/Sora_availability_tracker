const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'availability.db');
const db = new sqlite3.Database(dbPath);

function initDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS service_status (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        service_name TEXT NOT NULL,
        country_code TEXT NOT NULL,
        country_name TEXT NOT NULL,
        is_available BOOLEAN NOT NULL,
        last_checked DATETIME DEFAULT CURRENT_TIMESTAMP,
        first_available DATETIME,
        UNIQUE(service_name, country_code)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS status_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        service_name TEXT NOT NULL,
        country_code TEXT NOT NULL,
        is_available BOOLEAN NOT NULL,
        checked_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  });
}

function updateServiceStatus(serviceName, countryCode, countryName, isAvailable) {
  return new Promise((resolve, reject) => {
    const now = new Date().toISOString();
    
    // Insert into history
    db.run(
      'INSERT INTO status_history (service_name, country_code, is_available) VALUES (?, ?, ?)',
      [serviceName, countryCode, isAvailable]
    );

    // Update or insert current status
    db.run(`
      INSERT OR REPLACE INTO service_status 
      (service_name, country_code, country_name, is_available, last_checked, first_available)
      VALUES (?, ?, ?, ?, ?, 
        CASE 
          WHEN ? = 1 AND (SELECT first_available FROM service_status WHERE service_name = ? AND country_code = ?) IS NULL 
          THEN ? 
          ELSE (SELECT first_available FROM service_status WHERE service_name = ? AND country_code = ?)
        END
      )
    `, [serviceName, countryCode, countryName, isAvailable, now, isAvailable, serviceName, countryCode, now, serviceName, countryCode], 
    function(err) {
      if (err) reject(err);
      else resolve(this.changes);
    });
  });
}

function getAvailabilityStatus(countryCode = null) {
  return new Promise((resolve, reject) => {
    let query = 'SELECT * FROM service_status';
    let params = [];
    
    if (countryCode) {
      query += ' WHERE country_code = ?';
      params.push(countryCode.toUpperCase());
    }
    
    query += ' ORDER BY country_name';
    
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

module.exports = {
  initDatabase,
  updateServiceStatus,
  getAvailabilityStatus
};