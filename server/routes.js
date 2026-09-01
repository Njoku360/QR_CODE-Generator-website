const {generateQR} = require('./qr-handler')
const { v4: uuidv4 } = require('uuid')
const { createQREntry } = require('./db-handler')
const os = require('os')

function getLocalNetworkBaseUrl() {
    const interfaces = os.networkInterfaces()
    const candidates = []

    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name] || []) {
            if (iface.family === 'IPv4' && !iface.internal) {
                candidates.push(iface.address)
            }
        }
    }

    if (candidates.length > 0) {
        return `http://${candidates[0]}:3000`
    }

    return 'http://127.0.0.1:3000'
}

function buildTrackingUrl(qrId, targetUrl) {
    const baseUrl = process.env.BASE_URL || getLocalNetworkBaseUrl()
    const encodedTarget = encodeURIComponent(targetUrl)
    return `${baseUrl}/track/${qrId}?target=${encodedTarget}`
}

async function handleGenerate(data, res) {
    try {
        const{type, content, branding, campaign} = data
        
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

        // Add tracking parameters if campaign data exists
        if (campaign && campaign.utm_source) {
            const separator = qrData.includes('?') ? '&' : '?'
            const utmParams = `utm_source=${encodeURIComponent(campaign.utm_source)}&utm_medium=${encodeURIComponent(campaign.utm_medium || 'qr')}&utm_campaign=${encodeURIComponent(campaign.utm_campaign || '')}`
            if (type === 'url' || !['email', 'phone', 'wifi', 'text'].includes(type)) {
                qrData = qrData + separator + utmParams
            }
        }

        const qrId = uuidv4()
        const shouldTrackUrl = type === 'url' && typeof qrData === 'string' && /^https?:\/\//i.test(qrData.trim())
        const finalTargetUrl = shouldTrackUrl ? qrData : null
        const qrForImage = shouldTrackUrl ? buildTrackingUrl(qrId, qrData) : qrData

        // Generate the code with the user's content and desired branding options
        const ImageBuffer = await generateQR(qrForImage, branding)
        if (res.headersSent || res.writableEnded) return
        
        // Store QR code metadata in database
        await createQREntry(qrId, finalTargetUrl || qrData, type, branding, campaign)
        
        // Give the generated QR code back to the client as a base64 string, which is the response to the API request
        res.writeHead(200, 
            {'Content-Type': 'application/json'}
        )
        res.end(JSON.stringify({
            success: true, 
            qrId: qrId,
            image: ImageBuffer.toString('base64'),
            trackingUrl: shouldTrackUrl ? buildTrackingUrl(qrId, finalTargetUrl) : null,
            destinationUrl: finalTargetUrl,
            analyticsUrl: `/api/analytics/${qrId}`
        }))
    } catch (error) {
        console.error('Error:', error)
        if (res.headersSent || res.writableEnded) return
        res.writeHead(500, {'Content-Type': 'application/json'})
        res.end(JSON.stringify({ success: false, error: error.message }))
    }

}

module.exports = {handleGenerate}