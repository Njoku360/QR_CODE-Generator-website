const http = require('http')
const fs = require('fs')
const path = require('path')
const {handleGenerate} = require('./routes')
const {initializeDatabase} = require('./db-handler')
const {handleTrackScan, handleTrackRedirect, handleGetAnalytics, handleGetAllQRCodes, handleGetScans} = require('./tracking-handler')

const PORT = process.env.PORT || 3000

const server = http.createServer((req, res) => {
    // Handle API route for generating QR code
    if(req.method === 'POST' && req.url === '/api/generate') {
        let body = ''
        req.on('data', chunk => {
            body += chunk.toString()
        })
        req.on('end', async () => {
            let data
            try {
                data = JSON.parse(body)
            } catch (error) {
                res.writeHead(400, {'Content-Type': 'application/json'})
                res.end(JSON.stringify({ error: 'Invalid JSON data' }))
                return
            }

            return await handleGenerate(data, res)
        })
        return
    }

    // Redirect-based QR tracking
    const redirectMatch = req.url.match(/^\/track\/([a-f0-9-]+)(?:\?.*)?$/)
    if (redirectMatch) {
        const qrId = redirectMatch[1]
        const url = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`)
        const targetUrl = url.searchParams.get('target') || ''
        return handleTrackRedirect(req, res, qrId, targetUrl)
    }

    // Track QR code scan
    const trackMatch = req.url.match(/^\/api\/track\/([a-f0-9-]+)$/)
    if (trackMatch) {
        const qrId = trackMatch[1]
        return handleTrackScan(req, res, qrId)
    }

    // Get analytics for specific QR code
    const analyticsMatch = req.url.match(/^\/api\/analytics\/([a-f0-9-]+)$/)
    if (analyticsMatch) {
        const qrId = analyticsMatch[1]
        return handleGetAnalytics(req, res, qrId)
    }

    // Get all QR codes
    if (req.url === '/api/qr-codes' && req.method === 'GET') {
        return handleGetAllQRCodes(req, res)
    }

    // Get scans for a specific QR code
    const scansMatch = req.url.match(/^\/api\/scans\/([a-f0-9-]+)/)
    if (scansMatch) {
        const qrId = scansMatch[1]
        return handleGetScans(req, res, qrId)
    }

    // Serve static files (HTML, CSS, JS)
    let filePath = path.join(__dirname, '..', 'public_files', req.url === '/' ? 'index.html' : req.url)
    const extname = path.extname(filePath)
    const types = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'application/javascript',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.svg': 'image/svg+xml',
        '.gif': 'image/gif'
    }

    fs.readFile(filePath, (err, data) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404, {'Content-Type': 'text/html'})
                res.end('<h1>404 Not Found</h1>')
            } else {
                res.writeHead(500, {'Content-Type': 'text/html'})
                res.end('<h1>500 Internal Server Error</h1>')
            }
        } else {
            const contentType = types[extname] || 'text/plain'
            res.writeHead(200, {'Content-Type': contentType})
            res.end(data)
        }
    })
})

initializeDatabase().then(() => {
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`Server is running on http://localhost:${PORT}`)
    })
}).catch((error) => {
    console.error('Error initializing database:', error)
    process.exitCode = 1
})