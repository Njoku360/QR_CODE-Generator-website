let isGenerating = false

document.addEventListener('DOMContentLoaded', () => {
    const generateButton = document.getElementById('generateBtn')
    const qrType = document.getElementById('qrType')

    qrType.addEventListener('change', (event) => {
        renderForm(event.target.value)
        clearQRcode()
        resetGenerateButton()
        clearRequiredMessage()
    })

    document.addEventListener('input', (event) => {
        if (!event.target.matches('input, textarea, select') || isGenerating) return
        resetGenerateButton()
        clearRequiredMessage()
    })

    document.addEventListener('change', (event) => {
        if (event.target.id === 'smsMode') {
            document.getElementById('smsMessageGroup').hidden = !event.target.checked
        }
    })

    generateButton.addEventListener('click', async () => {
        const type = qrType.value
        const formData = getFormData(type)
        const branding = {
            colorDark: document.getElementById('qrColor').value,
            bgColor: document.getElementById('bgColor').value,
            size: Number(document.getElementById('qrSize').value)
        }

        await generateQR(formData, branding, document.getElementById('logoUpload').files[0])
    })

    document.getElementById('qrSize').addEventListener('input', (event) => {
        document.getElementById('sizeDisplay').textContent = `${event.target.value} px`
    })

    document.getElementById('logoUpload').addEventListener('change', (event) => {
        const file = event.target.files[0]
        const preview = document.getElementById('logoPreview')
        preview.replaceChildren()
        if (!file) return

        const reader = new FileReader()
        reader.onload = () => {
            if (typeof reader.result !== 'string') return
            const image = document.createElement('img')
            image.src = reader.result
            image.alt = 'Selected logo preview'
            preview.replaceChildren(image)
        }
        reader.readAsDataURL(file)
    })
})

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

function validateForm(formData, branding) {
    if (!formData || !['url', 'email', 'phone', 'wifi', 'text'].includes(formData.type)) {
        return 'Please choose a valid QR code content type.'
    }

    const content = formData.content
    if (!content || (typeof content === 'string' && !content.trim())) {
        return 'Please fill in the required field.'
    }

    if (formData.type === 'url') {
        if (typeof content !== 'string') return 'Please enter a website URL.'
        if (isValidEmailAddress(content)) return 'Please enter a website URL, not an email address.'
        if (!isValidWebUrl(content)) return 'Please enter a valid website URL starting with http:// or https://.'
    }

    if (formData.type === 'email') {
        const emailInput = document.getElementById('emailInput')
        if (!content || typeof content !== 'object' || Array.isArray(content) || typeof content.email !== 'string') {
            return 'Please enter an email address.'
        }
        if (isValidWebUrl(content.email)) return 'Please enter an email address, not a website URL.'
        if (!content.email.trim()) return 'Please enter an email address.'
        if (!isValidEmailAddress(content.email)) return 'Please enter a valid email address.'
        if (!emailInput.checkValidity()) return 'Please enter a valid email address.'
    }

    if (formData.type === 'phone') {
        if (!content || typeof content !== 'object' || Array.isArray(content) || typeof content.phone !== 'string' ||
            !/^\d+$/.test(content.phone.trim())) {
            return 'Please enter a valid phone number using digits only.'
        }
        if (content.smsMode && (typeof content.message !== 'string' || !content.message.trim())) {
            return 'Please enter an SMS message.'
        }
    }

    if (formData.type === 'wifi' && (!content || typeof content !== 'object' || Array.isArray(content) ||
        typeof content.ssid !== 'string' || !content.ssid.trim())) {
        return 'Please enter your Wi-Fi network name.'
    }

    if (formData.type === 'text' && (typeof content !== 'string' || !content.trim())) {
        return 'Please enter the text for your QR code.'
    }

    if (!branding || !Number.isInteger(branding.size) || branding.size < 200 || branding.size > 600) {
        return 'Image size must be a whole number between 200 and 600 pixels.'
    }

    return ''
}

function setFormControlsDisabled(disabled) {
    document.querySelectorAll('#qrType, #dynamicFields input, #dynamicFields select, #dynamicFields textarea, #brandingPanel input')
        .forEach((control) => {
            control.disabled = disabled
        })
}

function resetGenerateButton() {
    const button = document.getElementById('generateBtn')
    if (isGenerating) return
    button.textContent = 'Generate QR code'
    button.disabled = false
    button.classList.remove('is-loading')
}

function showRequiredMessage(message) {
    const error = document.getElementById('required')
    error.textContent = message
    error.hidden = false
}

function clearRequiredMessage() {
    const error = document.getElementById('required')
    error.textContent = ''
    error.hidden = true
}

function readLogoAsBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
            if (typeof reader.result !== 'string') {
                reject(new Error('The selected logo could not be read.'))
                return
            }
            resolve(reader.result.split(',')[1])
        }
        reader.onerror = () => reject(reader.error || new Error('The selected logo could not be read.'))
        reader.readAsDataURL(file)
    })
}

function showResultMessage(result) {
    const status = document.getElementById('resultStatus')
    status.classList.remove('is-error')
    status.replaceChildren()

    const summary = document.createElement('div')
    summary.className = 'result-info'

    const message = document.createElement('span')
    message.textContent = 'QR code generated.'
    summary.appendChild(message)

    if (result.qrId) {
        const id = document.createElement('code')
        id.textContent = `ID: ${result.qrId}`
        summary.appendChild(id)

        const analyticsLink = document.createElement('a')
        analyticsLink.href = '/analytics.html'
        analyticsLink.textContent = 'View analytics'
        summary.appendChild(analyticsLink)
    }

    status.appendChild(summary)
}

function showGenerationError(message) {
    const status = document.getElementById('resultStatus')
    status.textContent = message
    status.classList.add('is-error')
}

async function generateQR(formData, branding, logoFile) {
    const validationError = validateForm(formData, branding)
    if (validationError) {
        showRequiredMessage(validationError)
        return
    }

    clearRequiredMessage()
    const button = document.getElementById('generateBtn')
    const status = document.getElementById('resultStatus')
    const startedAt = Date.now()
    const minimumDisplayTime = new Promise((resolve) => setTimeout(resolve, 2000))
    isGenerating = true
    button.disabled = true
    button.classList.add('is-loading')
    button.setAttribute('aria-busy', 'true')
    button.textContent = 'Generating...'
    setFormControlsDisabled(true)
    status.textContent = ''
    status.classList.remove('is-error')
    showQRLoading()

    try {
        if (logoFile) {
            branding.logo = await readLogoAsBase64(logoFile)
        }

        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({...formData, branding})
        })
        const result = await response.json()
        if (!response.ok || !result.success) {
            throw new Error(result.error || 'The QR code could not be generated.')
        }

        await minimumDisplayTime
        displayQR(result.image)
        showResultMessage(result)
        button.textContent = 'Generated'
    } catch (error) {
        await minimumDisplayTime
        clearQRcode()
        showGenerationError(error.message || 'QR code could not be generated. Please try again.')
        button.textContent = 'Try again'
        button.disabled = false
        console.error('Error generating QR code:', error)
    } finally {
        isGenerating = false
        setFormControlsDisabled(false)
        button.classList.remove('is-loading')
        button.removeAttribute('aria-busy')
        if (Date.now() - startedAt < 2000) {
            await new Promise((resolve) => setTimeout(resolve, 2000 - (Date.now() - startedAt)))
        }
    }
}
