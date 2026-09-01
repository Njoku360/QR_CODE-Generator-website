const { Pool } = require('pg')

if (!process.env.DATABASE_URL) {
    console.warn('DATABASE_URL is not set. PostgreSQL features will not work until it is configured in the environment.')
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
})

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL client error:', err)
})

async function initializeDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS qr_codes (
            id TEXT PRIMARY KEY,
            content TEXT NOT NULL,
            type TEXT NOT NULL,
            colorDark TEXT,
            bgColor TEXT,
            size INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            campaign_name TEXT,
            description TEXT,
            utm_source TEXT,
            utm_medium TEXT,
            utm_campaign TEXT
        )
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS scans (
            id SERIAL PRIMARY KEY,
            qr_id TEXT NOT NULL,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            user_agent TEXT,
            ip_address TEXT,
            device_type TEXT,
            country TEXT,
            city TEXT,
            latitude DOUBLE PRECISION,
            longitude DOUBLE PRECISION,
            referrer TEXT,
            FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE
        )
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS analytics_cache (
            qr_id TEXT PRIMARY KEY,
            total_scans INTEGER DEFAULT 0,
            unique_scans INTEGER DEFAULT 0,
            last_scan TIMESTAMP,
            device_breakdown TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (qr_id) REFERENCES qr_codes(id) ON DELETE CASCADE
        )
    `)

    console.log('✓ PostgreSQL tables ready')
}

initializeDatabase().catch((err) => {
    console.error('Error initializing PostgreSQL database:', err.message)
})

function createQREntry(id, content, type, branding, campaign) {
    return new Promise(async (resolve, reject) => {
        try {
            const { colorDark, bgColor, size } = branding || {}
            const { name, description, utm_source, utm_medium, utm_campaign } = campaign || {}

            await pool.query(
                `INSERT INTO qr_codes (id, content, type, colorDark, bgColor, size, campaign_name, description, utm_source, utm_medium, utm_campaign)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
                [id, content, type, colorDark, bgColor, size, name, description, utm_source, utm_medium, utm_campaign]
            )

            await pool.query(
                `INSERT INTO analytics_cache (qr_id, total_scans, unique_scans) VALUES ($1, 0, 0)`,
                [id]
            )

            resolve(id)
        } catch (error) {
            reject(error)
        }
    })
}

function recordScan(qrId, userAgent, ipAddress, deviceType, geoLocation) {
    return new Promise(async (resolve, reject) => {
        try {
            const { country, city, latitude, longitude } = geoLocation || {}

            const result = await pool.query(
                `INSERT INTO scans (qr_id, user_agent, ip_address, device_type, country, city, latitude, longitude)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                 RETURNING id`,
                [qrId, userAgent, ipAddress, deviceType, country, city, latitude, longitude]
            )

            await updateAnalyticsCache(qrId)
            resolve({ scanId: result.rows[0].id })
        } catch (error) {
            reject(error)
        }
    })
}

async function updateAnalyticsCache(qrId) {
    try {
        await pool.query(
            `UPDATE analytics_cache
             SET total_scans = (SELECT COUNT(*) FROM scans WHERE qr_id = $1),
                 unique_scans = (SELECT COUNT(DISTINCT ip_address) FROM scans WHERE qr_id = $1),
                 last_scan = (SELECT MAX(timestamp) FROM scans WHERE qr_id = $1),
                 updated_at = CURRENT_TIMESTAMP
             WHERE qr_id = $2`,
            [qrId, qrId]
        )
    } catch (error) {
        console.error('Error updating analytics cache:', error.message)
    }
}

function getQRDetails(qrId) {
    return new Promise(async (resolve, reject) => {
        try {
            const result = await pool.query(`SELECT * FROM qr_codes WHERE id = $1`, [qrId])
            resolve(result.rows[0] || null)
        } catch (error) {
            reject(error)
        }
    })
}

function getQRAnalytics(qrId) {
    return new Promise(async (resolve, reject) => {
        try {
            const result = await pool.query(
                `SELECT ac.*, qc.content, qc.type, qc.created_at
                 FROM analytics_cache ac
                 LEFT JOIN qr_codes qc ON ac.qr_id = qc.id
                 WHERE ac.qr_id = $1`,
                [qrId]
            )
            resolve(result.rows[0] || null)
        } catch (error) {
            reject(error)
        }
    })
}

function getQRScans(qrId, limit = 100, offset = 0) {
    return new Promise(async (resolve, reject) => {
        try {
            const result = await pool.query(
                `SELECT * FROM scans WHERE qr_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3`,
                [qrId, limit, offset]
            )
            resolve(result.rows)
        } catch (error) {
            reject(error)
        }
    })
}

function getAllQRCodes() {
    return new Promise(async (resolve, reject) => {
        try {
            const result = await pool.query(
                `SELECT qc.*, ac.total_scans, ac.unique_scans, ac.last_scan
                 FROM qr_codes qc
                 LEFT JOIN analytics_cache ac ON qc.id = ac.qr_id
                 ORDER BY qc.created_at DESC`
            )
            resolve(result.rows)
        } catch (error) {
            reject(error)
        }
    })
}

function getDeviceBreakdown(qrId) {
    return new Promise(async (resolve, reject) => {
        try {
            const result = await pool.query(
                `SELECT device_type, COUNT(*)::int AS count FROM scans WHERE qr_id = $1 GROUP BY device_type`,
                [qrId]
            )
            resolve(result.rows)
        } catch (error) {
            reject(error)
        }
    })
}

function getGeoBreakdown(qrId) {
    return new Promise(async (resolve, reject) => {
        try {
            const result = await pool.query(
                `SELECT country, city, COUNT(*)::int AS count FROM scans WHERE qr_id = $1 GROUP BY country, city ORDER BY count DESC LIMIT 20`,
                [qrId]
            )
            resolve(result.rows)
        } catch (error) {
            reject(error)
        }
    })
}

function getScanTrends(qrId, days = 30) {
    return new Promise(async (resolve, reject) => {
        try {
            const result = await pool.query(
                `SELECT DATE(timestamp) AS date, COUNT(*)::int AS scans
                 FROM scans
                 WHERE qr_id = $1 AND timestamp >= NOW() - ($2 * INTERVAL '1 day')
                 GROUP BY DATE(timestamp)
                 ORDER BY date ASC`,
                [qrId, days]
            )
            resolve(result.rows)
        } catch (error) {
            reject(error)
        }
    })
}

function deleteQRCode(qrId) {
    return new Promise(async (resolve, reject) => {
        try {
            await pool.query(`DELETE FROM qr_codes WHERE id = $1`, [qrId])
            resolve()
        } catch (error) {
            reject(error)
        }
    })
}

module.exports = {
    db: pool,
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
