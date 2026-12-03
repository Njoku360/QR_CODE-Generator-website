const path = require('path')
const { pathToFileURL } = require('url')
const { createClient } = require('@libsql/client')

const remoteUrl = process.env.TURSO_DATABASE_URL
if (remoteUrl && !process.env.TURSO_AUTH_TOKEN) {
    throw new Error('TURSO_AUTH_TOKEN is required when TURSO_DATABASE_URL is set')
}

const databasePath = process.env.SQLITE_DB_PATH || path.join(__dirname, '..', 'qr_tracking.db')
const db = createClient({
    url: remoteUrl || pathToFileURL(databasePath).href,
    authToken: process.env.TURSO_AUTH_TOKEN
})

const schema = [
    `CREATE TABLE IF NOT EXISTS qr_codes (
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
    )`,
    `CREATE TABLE IF NOT EXISTS scans (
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
    )`,
    `CREATE TABLE IF NOT EXISTS analytics_cache (
        qr_id TEXT PRIMARY KEY,
        total_scans INTEGER DEFAULT 0,
        unique_scans INTEGER DEFAULT 0,
        last_scan DATETIME,
        device_breakdown TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE
    )`
]

let initialization

function initializeDatabase() {
    if (!initialization) {
        initialization = db.batch(schema, 'write')
    }
    return initialization
}

async function withWriteTransaction(operation) {
    await initializeDatabase()
    const transaction = await db.transaction('write')
    try {
        const result = await operation(transaction)
        await transaction.commit()
        return result
    } catch (error) {
        try {
            await transaction.rollback()
        } catch (rollbackError) {
            throw new AggregateError(
                [error, rollbackError],
                'Database operation failed and its transaction could not be rolled back'
            )
        }
        throw error
    }
}

async function createQREntry(id, content, type, branding, campaign) {
    const { colorDark, bgColor, size } = branding || {}
    const { name, description, utm_source, utm_medium, utm_campaign } = campaign || {}

    return withWriteTransaction(async (transaction) => {
        await transaction.execute({
            sql: `INSERT INTO qr_codes
                (id, content, type, colorDark, bgColor, size, campaign_name, description, utm_source, utm_medium, utm_campaign)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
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
            ]
        })
        await transaction.execute({
            sql: 'INSERT INTO analytics_cache (qr_id, total_scans, unique_scans) VALUES (?, 0, 0)',
            args: [id]
        })
        return id
    })
}

async function recordScan(qrId, userAgent, ipAddress, deviceType, geoLocation) {
    const { country, city, latitude, longitude } = geoLocation || {}

    return withWriteTransaction(async (transaction) => {
        const result = await transaction.execute({
            sql: `INSERT INTO scans (qr_id, user_agent, ip_address, device_type, country, city, latitude, longitude)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
                qrId,
                userAgent ?? null,
                ipAddress ?? null,
                deviceType ?? null,
                country ?? null,
                city ?? null,
                latitude ?? null,
                longitude ?? null
            ]
        })

        await transaction.execute({
            sql: `UPDATE analytics_cache
                SET total_scans = (SELECT COUNT(*) FROM scans WHERE qr_id = ?),
                    unique_scans = (SELECT COUNT(DISTINCT ip_address) FROM scans WHERE qr_id = ?),
                    last_scan = (SELECT MAX(timestamp) FROM scans WHERE qr_id = ?),
                    updated_at = CURRENT_TIMESTAMP
                WHERE qr_id = ?`,
            args: [qrId, qrId, qrId, qrId]
        })
        return { scanId: Number(result.lastInsertRowid) }
    })
}

async function getQRDetails(qrId) {
    await initializeDatabase()
    const result = await db.execute({
        sql: 'SELECT * FROM qr_codes WHERE id = ?',
        args: [qrId]
    })
    return result.rows[0] || null
}

async function getQRAnalytics(qrId) {
    await initializeDatabase()
    const result = await db.execute({
        sql: `SELECT ac.*, qc.content, qc.type, qc.created_at
            FROM analytics_cache ac
            LEFT JOIN qr_codes qc ON ac.qr_id = qc.id
            WHERE ac.qr_id = ?`,
        args: [qrId]
    })
    return result.rows[0] || null
}

async function getQRScans(qrId, limit = 100, offset = 0) {
    await initializeDatabase()
    const result = await db.execute({
        sql: `SELECT * FROM scans
            WHERE qr_id = ?
            ORDER BY timestamp DESC
            LIMIT ? OFFSET ?`,
        args: [qrId, limit, offset]
    })
    return result.rows
}

async function getAllQRCodes() {
    await initializeDatabase()
    const result = await db.execute(`SELECT qc.*, ac.total_scans, ac.unique_scans, ac.last_scan
        FROM qr_codes qc
        LEFT JOIN analytics_cache ac ON qc.id = ac.qr_id
        ORDER BY qc.created_at DESC`)
    return result.rows
}

async function getDeviceBreakdown(qrId) {
    await initializeDatabase()
    const result = await db.execute({
        sql: `SELECT device_type, COUNT(*) AS count
            FROM scans
            WHERE qr_id = ?
            GROUP BY device_type`,
        args: [qrId]
    })
    return result.rows
}

async function getGeoBreakdown(qrId) {
    await initializeDatabase()
    const result = await db.execute({
        sql: `SELECT country, city, COUNT(*) AS count
            FROM scans
            WHERE qr_id = ?
            GROUP BY country, city
            ORDER BY count DESC
            LIMIT 20`,
        args: [qrId]
    })
    return result.rows
}

async function getScanTrends(qrId, days = 30) {
    await initializeDatabase()
    const result = await db.execute({
        sql: `SELECT DATE(timestamp) AS date, COUNT(*) AS scans
            FROM scans
            WHERE qr_id = ? AND timestamp >= datetime('now', ?)
            GROUP BY DATE(timestamp)
            ORDER BY date ASC`,
        args: [qrId, `-${days} days`]
    })
    return result.rows
}

async function deleteQRCode(qrId) {
    return withWriteTransaction(async (transaction) => {
        await transaction.execute({ sql: 'DELETE FROM scans WHERE qr_id = ?', args: [qrId] })
        await transaction.execute({ sql: 'DELETE FROM analytics_cache WHERE qr_id = ?', args: [qrId] })
        await transaction.execute({ sql: 'DELETE FROM qr_codes WHERE id = ?', args: [qrId] })
    })
}

module.exports = {
    db,
    initializeDatabase,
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
