const { recordScan, getQRAnalytics, getQRScans, getAllQRCodes, getDeviceBreakdown, getGeoBreakdown, getScanTrends, getQRDetails } = require('./db-handler')
const geoip = require('geoip-lite')

// Helper function to detect device type from user agent
function detectDeviceType(userAgent) {
    if (!userAgent) return 'unknown'
    
    if (/mobile|android|iphone|ipad|ipod|opera mini|blackberry|webos/i.test(userAgent)) {
        if (/iphone|ipod|ipad/i.test(userAgent)) return 'iOS'
        if (/android/i.test(userAgent)) return 'Android'
        return 'Mobile'
    }
    if (/windows|mac|linux/i.test(userAgent)) return 'Desktop'
    return 'Other'
}

function detectDeviceName(userAgent) {
    if (!userAgent) return 'Unknown device'

    if (/ipad/i.test(userAgent)) return 'iPad'
    if (/iphone/i.test(userAgent)) return 'iPhone'
    if (/ipod/i.test(userAgent)) return 'iPod touch'

    if (/android/i.test(userAgent)) {
        const match = userAgent.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]+)?\s*[);]/i)
        const model = match && match[1].trim()
        if (model && !/^(k|u|wv|android sdk built for .+)$/i.test(model)) {
            return model
        }
        return 'Android device'
    }

    if (/windows nt/i.test(userAgent)) return 'Windows PC'
    if (/macintosh|mac os x/i.test(userAgent)) return 'Mac'
    if (/linux/i.test(userAgent)) return 'Linux device'

    return detectDeviceType(userAgent)
}

// Helper function to get client IP from request
function getClientIp(req) {
    return (
        req.headers['x-forwarded-for']?.split(',')[0] ||
        req.headers['x-real-ip'] ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        req.connection.socket?.remoteAddress ||
        '127.0.0.1'
    ).trim()
}

async function handleTrackRedirect(req, res, qrId, targetUrl) {
    try {
        const qr = await getQRDetails(qrId)
        if (!qr) {
            res.writeHead(404, { 'Content-Type': 'text/plain' })
            res.end('QR code not found')
            return
        }

        const userAgent = req.headers['user-agent'] || ''
        const ipAddress = getClientIp(req)
        const deviceType = detectDeviceType(userAgent)
        const geo = geoip.lookup(ipAddress) || {}
        const geoLocation = {
            country: geo.country || null,
            city: geo.city || null,
            latitude: geo.ll?.[0] || null,
            longitude: geo.ll?.[1] || null
        }

        await recordScan(qrId, userAgent, ipAddress, deviceType, geoLocation)

        const destination = targetUrl || qr.content
        res.writeHead(302, { Location: destination })
        res.end(`Redirecting to ${destination}`)
    } catch (error) {
        console.error('Error redirecting tracked QR:', error)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: false, error: error.message }))
    }
}

// Track a QR code scan
async function handleTrackScan(req, res, qrId) {
    try {
        const userAgent = req.headers['user-agent'] || ''
        const ipAddress = getClientIp(req)
        const deviceType = detectDeviceType(userAgent)
        
        // Get geolocation from IP
        const geo = geoip.lookup(ipAddress) || {}
        const geoLocation = {
            country: geo.country || null,
            city: geo.city || null,
            latitude: geo.ll?.[0] || null,
            longitude: geo.ll?.[1] || null
        }

        // Record the scan in database
        const scanResult = await recordScan(qrId, userAgent, ipAddress, deviceType, geoLocation)

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
            success: true,
            message: 'Scan recorded successfully',
            scanId: scanResult.scanId
        }))
    } catch (error) {
        console.error('Error tracking scan:', error)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: false, error: error.message }))
    }
}

// Get analytics for a QR code
async function handleGetAnalytics(req, res, qrId) {
    try {
        const analytics = await getQRAnalytics(qrId)
        const deviceBreakdown = await getDeviceBreakdown(qrId)
        const geoBreakdown = await getGeoBreakdown(qrId)
        const scanTrends = await getScanTrends(qrId, 30)

        if (!analytics) {
            res.writeHead(404, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ success: false, error: 'QR code not found' }))
            return
        }

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
            success: true,
            analytics: {
                ...analytics,
                deviceBreakdown,
                geoBreakdown,
                scanTrends
            }
        }))
    } catch (error) {
        console.error('Error fetching analytics:', error)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: false, error: error.message }))
    }
}

// Get all QR codes with summary stats
async function handleGetAllQRCodes(req, res) {
    try {
        const qrCodes = await getAllQRCodes()
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
            success: true,
            qrCodes
        }))
    } catch (error) {
        console.error('Error fetching QR codes:', error)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: false, error: error.message }))
    }
}

// Get scan details for a QR code
async function handleGetScans(req, res, qrId) {
    try {
        const url = new URL(req.url, `http://${req.headers.host}`)
        const limit = parseInt(url.searchParams.get('limit')) || 100
        const offset = parseInt(url.searchParams.get('offset')) || 0

        const scans = (await getQRScans(qrId, limit, offset)).map(({ user_agent, ...scan }) => ({
            ...scan,
            device_name: detectDeviceName(user_agent)
        }))
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
            success: true,
            scans,
            limit,
            offset
        }))
    } catch (error) {
        console.error('Error fetching scans:', error)
        res.writeHead(500, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: false, error: error.message }))
    }
}

module.exports = {
    handleTrackScan,
    handleTrackRedirect,
    handleGetAnalytics,
    handleGetAllQRCodes,
    handleGetScans,
    detectDeviceType,
    detectDeviceName,
    getClientIp
}
