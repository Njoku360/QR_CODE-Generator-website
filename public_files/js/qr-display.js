function showQRLoading() {
    const preview = document.getElementById('qrPreview')
    const loading = document.createElement('div')
    loading.className = 'loading-state'

    const spinner = document.createElement('span')
    spinner.className = 'spinner'
    spinner.setAttribute('aria-hidden', 'true')

    const message = document.createElement('span')
    message.textContent = 'Preparing your QR code...'

    loading.append(spinner, message)
    preview.replaceChildren(loading)
}

function displayQR(base64Image) {
    const preview = document.getElementById('qrPreview')
    const image = document.createElement('img')
    image.src = `data:image/png;base64,${base64Image}`
    image.alt = 'Generated QR code'
    image.className = 'qr-image'
    preview.replaceChildren(image)

    document.getElementById('downloadBtn').hidden = false
    window._currentQR = base64Image
}

function clearQRcode() {
    const preview = document.getElementById('qrPreview')
    const placeholder = document.createElement('p')
    placeholder.id = 'paragraph'
    placeholder.className = 'qr-placeholder'
    placeholder.textContent = 'Your QR code will appear here'
    preview.replaceChildren(placeholder)

    document.getElementById('downloadBtn').hidden = true
    document.getElementById('resultStatus').replaceChildren()
    window._currentQR = null
}

function downloadQR() {
    if (!window._currentQR) return

    const link = document.createElement('a')
    link.download = `qr-${Date.now()}.png`
    link.href = `data:image/png;base64,${window._currentQR}`
    link.click()
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('downloadBtn').addEventListener('click', downloadQR)
})
