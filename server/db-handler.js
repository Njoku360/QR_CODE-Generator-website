const sqlite3 = require('sqlite3').verbose()
const path = require('path')
const fs = require('fs')

const dbPath = path.join(__dirname, '..', 'qr_tracking.db')

// Initialize database connection
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message)
    } else {
        console.log('Connected to SQLite database')
        initializeDatabase()
    }
})

// Create tables if they don't exist
function initializeDatabase() {
    db.serialize(() => {
        // QR Codes table - stores metadata about generated QR codes
        db.run(`
            CREATE TABLE IF NOT EXISTS qr_codes (
                id TEXT PRIMARY KEY,
                content TEXT NOT NULL,
                type TEXT NOT NULL,
                colorDark TEXT,
                bgColor TEXT,
                size INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                campaign_name TEXT,
                description TEXT,
                utm_source TEXT,
                utm_medium TEXT,
                utm_campaign TEXT
            )
        `, (err) => {
            if (err) console.error('Error creating qr_codes table:', err.message)
            else console.log('✓ QR codes table ready')
        })

        // Scans table - tracks each time a QR code is scanned
        db.run(`
            CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                qr_id TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                user_agent TEXT,
                ip_address TEXT,
                device_type TEXT,
                country TEXT,
                city TEXT,
                latitude REAL,
                longitude REAL,
                referrer TEXT,
                FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE
            )
        `, (err) => {
            if (err) console.error('Error creating scans table:', err.message)
            else console.log('✓ Scans table ready')
        })

        // Analytics summary table (for faster queries)
        db.run(`
            CREATE TABLE IF NOT EXISTS analytics_cache (
                qr_id TEXT PRIMARY KEY,
                total_scans INTEGER DEFAULT 0,
                unique_scans INTEGER DEFAULT 0,
                last_scan DATETIME,
                device_breakdown TEXT,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE
            )
        `, (err) => {
            if (err) console.error('Error creating analytics_cache table:', err.message)
            else console.log('✓ Analytics cache table ready')
        })
    })
}

// Create a new QR code entry
function createQREntry(id, content, type, branding, campaign) {
    return new Promise((resolve, reject) => {
        const { colorDark, bgColor, size } = branding || {}
        const { name, description, utm_source, utm_medium, utm_campaign } = campaign || {}

        db.run(
            `INSERT INTO qr_codes (id, content, type, colorDark, bgColor, size, campaign_name, description, utm_source, utm_medium, utm_campaign)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, content, type, colorDark, bgColor, size, name, description, utm_source, utm_medium, utm_campaign],
            function(err) {
                if (err) reject(err)
                else {
                    // Initialize analytics cache for this QR code
                    db.run(
                        `INSERT INTO analytics_cache (qr_id, total_scans, unique_scans) VALUES (?, 0, 0)`,
                        [id],
                        (cacheErr) => {
                            if (cacheErr) console.error('Error creating analytics cache:', cacheErr.message)
                            resolve(id)
                        }
                    )
                }
            }
        )
    })
}

// Record a scan
function recordScan(qrId, userAgent, ipAddress, deviceType, geoLocation) {
    return new Promise((resolve, reject) => {
        const { country, city, latitude, longitude } = geoLocation || {}

        db.run(
            `INSERT INTO scans (qr_id, user_agent, ip_address, device_type, country, city, latitude, longitude)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [qrId, userAgent, ipAddress, deviceType, country, city, latitude, longitude],
            function(err) {
                if (err) {
                    reject(err)
                } else {
                    // Update analytics cache
                    updateAnalyticsCache(qrId)
                    resolve({ scanId: this.lastID })
                }
            }
        )
    })
}

// Update analytics cache (for fast queries)
function updateAnalyticsCache(qrId) {
    db.run(
        `UPDATE analytics_cache 
         SET total_scans = (SELECT COUNT(*) FROM scans WHERE qr_id = ?),
             unique_scans = (SELECT COUNT(DISTINCT ip_address) FROM scans WHERE qr_id = ?),
             last_scan = (SELECT MAX(timestamp) FROM scans WHERE qr_id = ?),
             updated_at = CURRENT_TIMESTAMP
         WHERE qr_id = ?`,
        [qrId, qrId, qrId, qrId],
        (err) => {
            if (err) console.error('Error updating analytics cache:', err.message)
        }
    )
}

// Get QR code details
function getQRDetails(qrId) {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT * FROM qr_codes WHERE id = ?`,
            [qrId],
            (err, row) => {
                if (err) reject(err)
                else resolve(row)
            }
        )
    })
}

// Get analytics for a specific QR code
function getQRAnalytics(qrId) {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT ac.*, qc.content, qc.type, qc.created_at
             FROM analytics_cache ac
             LEFT JOIN qr_codes qc ON ac.qr_id = qc.id
             WHERE ac.qr_id = ?`,
            [qrId],
            (err, row) => {
                if (err) reject(err)
                else resolve(row)
            }
        )
    })
}

// Get all scans for a QR code with details
function getQRScans(qrId, limit = 100, offset = 0) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT * FROM scans WHERE qr_id = ? ORDER BY timestamp DESC LIMIT ? OFFSET ?`,
            [qrId, limit, offset],
            (err, rows) => {
                if (err) reject(err)
                else resolve(rows)
            }
        )
    })
}

// Get all QR codes
function getAllQRCodes() {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT qc.*, ac.total_scans, ac.unique_scans, ac.last_scan
             FROM qr_codes qc
             LEFT JOIN analytics_cache ac ON qc.id = ac.qr_id
             ORDER BY qc.created_at DESC`,
            (err, rows) => {
                if (err) reject(err)
                else resolve(rows)
            }
        )
    })
}

// Get device breakdown for a QR code
function getDeviceBreakdown(qrId) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT device_type, COUNT(*) as count FROM scans WHERE qr_id = ? GROUP BY device_type`,
            [qrId],
            (err, rows) => {
                if (err) reject(err)
                else resolve(rows)
            }
        )
    })
}

// Get geographic breakdown for a QR code
function getGeoBreakdown(qrId) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT country, city, COUNT(*) as count FROM scans WHERE qr_id = ? GROUP BY country, city ORDER BY count DESC LIMIT 20`,
            [qrId],
            (err, rows) => {
                if (err) reject(err)
                else resolve(rows)
            }
        )
    })
}

// Get scan trends over time
function getScanTrends(qrId, days = 30) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT DATE(timestamp) as date, COUNT(*) as scans FROM scans 
             WHERE qr_id = ? AND timestamp >= datetime('now', '-' || ? || ' days')
             GROUP BY DATE(timestamp) ORDER BY date ASC`,
            [qrId, days],
            (err, rows) => {
                if (err) reject(err)
                else resolve(rows)
            }
        )
    })
}

// Delete a QR code and all its scans
function deleteQRCode(qrId) {
    return new Promise((resolve, reject) => {
        db.run(
            `DELETE FROM qr_codes WHERE id = ?`,
            [qrId],
            (err) => {
                if (err) reject(err)
                else resolve()
            }
        )
    })
}

// Export functions
module.exports = {
    db,
    createQREntry,
    recordScan,
    getQRDetails,
    getQRAnalytics,
    getQRScans,
    getAllQRCodes,
    getDeviceBreakdown,
    getGeoBreakdown,
    getScanTrends,
    deleteQRCode
}
