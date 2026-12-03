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

function isValidWebUrl(value) {
    try {
        const url = new URL(value.trim())
        return ['http:', 'https:'].includes(url.protocol) &&
            Boolean(url.hostname) &&
            !url.username &&
            !url.password
    } catch {
        return false
    }
}

function isValidEmailAddress(value) {
    const email = value.trim()
    return /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/.test(email)
}

function getValidationError(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return 'Please provide valid QR code details.'
    }

    const {type, content, branding} = data
    if (!['url', 'email', 'phone', 'wifi', 'text'].includes(type)) {
        return 'Please choose a valid QR code content type.'
    }

    if (branding !== undefined && (!branding || typeof branding !== 'object' || Array.isArray(branding))) {
        return 'Please provide valid QR code appearance settings.'
    }
    if (branding?.size !== undefined &&
        (!Number.isInteger(branding.size) || branding.size < 200 || branding.size > 600)) {
        return 'Image size must be a whole number between 200 and 600 pixels.'
    }

    if (type === 'url') {
        if (typeof content !== 'string' || !content.trim()) {
            return 'Please enter a website URL.'
        }
        if (isValidEmailAddress(content)) {
            return 'Please enter a website URL, not an email address.'
        }
        if (!isValidWebUrl(content)) {
            return 'Please enter a valid website URL starting with http:// or https://.'
        }
    } else if (type === 'email') {
        if (!content || typeof content !== 'object' || Array.isArray(content) ||
            typeof content.email !== 'string' || !content.email.trim()) {
            return 'Please enter an email address.'
        }
        if (isValidWebUrl(content.email)) {
            return 'Please enter an email address, not a website URL.'
        }
        if (!isValidEmailAddress(content.email)) {
            return 'Please enter a valid email address.'
        }
        if ((content.subject !== undefined && typeof content.subject !== 'string') ||
            (content.body !== undefined && typeof content.body !== 'string')) {
            return 'Please provide valid email subject and message text.'
        }
    } else if (type === 'phone') {
        if (!content || typeof content !== 'object' || Array.isArray(content) ||
            typeof content.phone !== 'string' || !/^\d+$/.test(content.phone.trim())) {
            return 'Please enter a valid phone number using digits only.'
        }
        if (content.smsMode && (typeof content.message !== 'string' || !content.message.trim())) {
            return 'Please enter an SMS message.'
        }
    } else if (type === 'wifi') {
        if (!content || typeof content !== 'object' || Array.isArray(content) ||
            typeof content.ssid !== 'string' || !content.ssid.trim()) {
            return 'Please enter your Wi-Fi network name.'
        }
        if ((content.password !== undefined && typeof content.password !== 'string') ||
            (content.encryption !== undefined && !['WPA', 'WEP', 'nopass'].includes(content.encryption))) {
            return 'Please provide valid Wi-Fi security settings.'
        }
    } else if (typeof content !== 'string' || !content.trim()) {
        return 'Please enter the text for your QR code.'
    }

    return ''
}

async function handleGenerate(data, res) {
    try {
        const validationError = getValidationError(data)
        if (validationError) {
            res.writeHead(400, {'Content-Type': 'application/json'})
            res.end(JSON.stringify({
                success: false,
                error: validationError
            }))
            return
        }
        const {type, content, branding, campaign} = data

        // Build QR code options based on the request data
        let qrData = content
        // If it's an email, phone, or wifi type, format the content accordingly
        if (type === 'email') {
            qrData = `mailto:${content.email.trim()}?subject=${content.subject || ''}&body=${content.body || ''}`
        }else if (type === 'phone') {
            const phonePrefix = content.smsMode ? 'sms' : 'tel'
            const message = content.smsMode ? `?body=${encodeURIComponent(content.message.trim())}` : ''
            qrData = `${phonePrefix}:${content.phone.trim()}${message}`
        }else if(type === 'wifi') {
            qrData = `WIFI:T:${content.encryption || 'WPA'};S:${content.ssid || ''};P:${content.password || ''};;`
        }else if (type === 'text'){
            qrData = content
        }else {
            // URL or raw text
            qrData = type === 'url' ? content.trim() : content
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