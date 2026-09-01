const http = require('http')
const fs = require('fs')
const path = require('path')
const {handleGenerate} = require('./routes')

const PORT = 3000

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
                console.log(data)
                // const qrCodeData = handleGenerate(data, res)
                // res.writeHead(200, {'Content-Type': 'application/json'})
                // res.end(JSON.stringify({ qrCode: qrCodeData }))
            } catch (error) {
                res.writeHead(400, {'Content-Type': 'application/json'})
                res.end(JSON.stringify({ error: 'Invalid JSON data' }))
            }

            // handleGenerate sends the response itself.
            return await handleGenerate(data, res)
        })
        return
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

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`)
})