const {generateQR} = require('./qr-handler')

async function handleGenerate(data, res) {
    try {
        const{type, content, branding} = data

        const hasContent = typeof content === 'string'
            ? content.trim().length > 0
            : content && typeof content === 'object'
        const hasRequiredContent = type === 'email'
            ? hasContent && typeof content.email === 'string' && content.email.trim().length > 0
            : type === 'phone'
                ? hasContent && typeof content.phone === 'string' && /^\d+$/.test(content.phone.trim()) && (!content.smsMode || (typeof content.message === 'string' && content.message.trim().length > 0))
                : type === 'wifi'
                    ? hasContent && typeof content.ssid === 'string' && content.ssid.trim().length > 0
                    : type === 'text'
                        ? typeof content === 'string' && content.trim().length > 0
                        : hasContent

        if (!hasRequiredContent) {
            res.writeHead(400, {'Content-Type': 'application/json'})
            res.end(JSON.stringify({
                success: false,
                error: 'Please provide valid required content'
            }))
            return
        }

        // Build QR code options based on the request data
        let qrData = content
        // If it's an email, phone, or wifi type, format the content accordingly
        if (type === 'email') {
            qrData = `mailto:${content.email}?subject=${content.subject || ''}&body=${content.body || ''}`
        }else if (type === 'phone') {
            const phonePrefix = content.smsMode ? 'sms' : 'tel'
            const message = content.smsMode ? `?body=${encodeURIComponent(content.message)}` : ''
            qrData = `${phonePrefix}:${content.phone}${message}`
        }else if(type === 'wifi') {
            qrData = `WIFI:T:${content.encryption || 'WPA'};S:${content.ssid || ''};P:${content.password || ''};;`
        }else if (type === 'text'){
            qrData = content
        }else {
            // URL or raw text
            qrData = content || '' 
        }

        // Generate the code with the user's content and desired branding options
        const ImageBuffer = await generateQR(qrData, branding)
        if (res.headersSent || res.writableEnded) return
        // Give the generated QR code back to the client as a base64 string, which is the response to the API request
        res.writeHead(200, 
            {'Content-Type': 'application/json'}
        )
        res.end(JSON.stringify({
            success: true, 
            image: ImageBuffer.toString('base64') 
        }))
    } catch (error) {
        console.error('Error:', error)
        if (res.headersSent || res.writableEnded) return
        res.writeHead(500, {'Content-Type': 'application/json'})
        res.end(JSON.stringify({ success: false, error: error.message }))
    }

}

module.exports = {handleGenerate}