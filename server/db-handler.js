const path = require('path')
const { DatabaseSync } = require('node:sqlite')

const databasePath = process.env.SQLITE_DB_PATH || path.join(__dirname, '..', 'qr_tracking.db')
const db = new DatabaseSync(databasePath)

db.exec('PRAGMA foreign_keys = ON')
db.exec(`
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
`)
db.exec(`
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
`)
db.exec(`
    CREATE TABLE IF NOT EXISTS analytics_cache (
        qr_id TEXT PRIMARY KEY,
        total_scans INTEGER DEFAULT 0,
        unique_scans INTEGER DEFAULT 0,
        last_scan DATETIME,
        device_breakdown TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE
    )
`)

async function createQREntry(id, content, type, branding, campaign) {
    const { colorDark, bgColor, size } = branding || {}
    const { name, description, utm_source, utm_medium, utm_campaign } = campaign || {}

    db.exec('BEGIN')
    try {
        db.prepare(`
            INSERT INTO qr_codes
                (id, content, type, colorDark, bgColor, size, campaign_name, description, utm_source, utm_medium, utm_campaign)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            content,
            type,
            colorDark ?? null,
            bgColor ?? null,
            size ?? null,
            name ?? null,
            description ?? null,
            utm_source ?? null,
            utm_medium ?? null,
            utm_campaign ?? null
        )
        db.prepare(`
            INSERT INTO analytics_cache (qr_id, total_scans, unique_scans) VALUES (?, 0, 0)
        `).run(id)
        db.exec('COMMIT')
        return id
    } catch (error) {
        db.exec('ROLLBACK')
        throw error
    }
}

async function recordScan(qrId, userAgent, ipAddress, deviceType, geoLocation) {
    const { country, city, latitude, longitude } = geoLocation || {}

    db.exec('BEGIN')
    try {
        const result = db.prepare(`
            INSERT INTO scans (qr_id, user_agent, ip_address, device_type, country, city, latitude, longitude)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            qrId,
            userAgent ?? null,
            ipAddress ?? null,
            deviceType ?? null,
            country ?? null,
            city ?? null,
            latitude ?? null,
            longitude ?? null
        )

        db.prepare(`
            UPDATE analytics_cache
            SET total_scans = (SELECT COUNT(*) FROM scans WHERE qr_id = ?),
                unique_scans = (SELECT COUNT(DISTINCT ip_address) FROM scans WHERE qr_id = ?),
                last_scan = (SELECT MAX(timestamp) FROM scans WHERE qr_id = ?),
                updated_at = CURRENT_TIMESTAMP
            WHERE qr_id = ?
        `).run(qrId, qrId, qrId, qrId)
        db.exec('COMMIT')
        return { scanId: Number(result.lastInsertRowid) }
    } catch (error) {
        db.exec('ROLLBACK')
        throw error
    }
}

async function getQRDetails(qrId) {
    return db.prepare('SELECT * FROM qr_codes WHERE id = ?').get(qrId) || null
}

async function getQRAnalytics(qrId) {
    return db.prepare(`
        SELECT ac.*, qc.content, qc.type, qc.created_at
        FROM analytics_cache ac
        LEFT JOIN qr_codes qc ON ac.qr_id = qc.id
        WHERE ac.qr_id = ?
    `).get(qrId) || null
}

async function getQRScans(qrId, limit = 100, offset = 0) {
    return db.prepare(`
        SELECT * FROM scans
        WHERE qr_id = ?
        ORDER BY timestamp DESC
        LIMIT ? OFFSET ?
    `).all(qrId, limit, offset)
}

async function getAllQRCodes() {
    return db.prepare(`
        SELECT qc.*, ac.total_scans, ac.unique_scans, ac.last_scan
        FROM qr_codes qc
        LEFT JOIN analytics_cache ac ON qc.id = ac.qr_id
        ORDER BY qc.created_at DESC
    `).all()
}

async function getDeviceBreakdown(qrId) {
    return db.prepare(`
        SELECT device_type, COUNT(*) AS count
        FROM scans
        WHERE qr_id = ?
        GROUP BY device_type
    `).all(qrId)
}

async function getGeoBreakdown(qrId) {
    return db.prepare(`
        SELECT country, city, COUNT(*) AS count
        FROM scans
        WHERE qr_id = ?
        GROUP BY country, city
        ORDER BY count DESC
        LIMIT 20
    `).all(qrId)
}

async function getScanTrends(qrId, days = 30) {
    return db.prepare(`
        SELECT DATE(timestamp) AS date, COUNT(*) AS scans
        FROM scans
        WHERE qr_id = ? AND timestamp >= datetime('now', ?)
        GROUP BY DATE(timestamp)
        ORDER BY date ASC
    `).all(qrId, `-${days} days`)
}

async function deleteQRCode(qrId) {
    db.prepare('DELETE FROM qr_codes WHERE id = ?').run(qrId)
}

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
