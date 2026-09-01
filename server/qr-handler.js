const QRcode = require('qrcode')
const sharp = require('sharp')

async function generateQR(qrData, branding) {
    const {
        colorDark = '#000000',
        bgColor = '#FFFFFF',
        size = 300,
        logo = null,
    } = branding || {}

    // Generate the QR code as a buffer
    const qrBuffer = await QRcode.toBuffer(qrData, {
        color: {
            dark: colorDark,
            light: bgColor
        },
        width: size,
        errorCorrectionLevel: 'H'
    })

    // If there's no logo, return the QR code buffer directly
    if (!logo) {
        return qrBuffer.toString('base64')
    }

    // If there's a logo, overlay it on the QR code
    try {
        const qrImage = sharp(qrBuffer)
        // Get the information about the QR code image to determine the size or dimensions for the logo
        const metadata = await qrImage.metadata()

        // Resize the logo to fit within the QR code, typically around 20% of the QR code size
        const logoSize = Math.floor(metadata.width * 0.2)

        // Create a buffer from the logo image, resize it, and composite it onto the QR code
        const logoBuffer = Buffer.from(logo, 'base64')

        // Composite the logo onto the QR code and return the final image as a base64 string
        const composited = await sharp(qrBuffer).composite([
                {
                    input: await sharp(logoBuffer)
                        .resize(logoSize, logoSize, { fit: 'contain' })
                        .toBuffer(),
                    gravity: 'center'
                }
            ])
            .png()
            .toBuffer()
        // Return the final composited image as a base64 string
        return composited.toString('base64')
    }catch(error){
        throw new Error('Error generating QR code with logo: ' + error.message)
        return qrBuffer.toString('base64') // Fallback to QR code without logo if there's an error
    }
}

module.exports = {generateQR}