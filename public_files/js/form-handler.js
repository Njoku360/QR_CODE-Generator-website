const formConfigs = {
    url: () => `
        <div class="form-stack">
            <div class="form-field">
                <label class="field-label" for="urlInput">Website URL</label>
                <input class="control" type="url" id="urlInput" placeholder="https://example.com" required>
            </div>
        </div>`,

    email: () => `
        <div class="form-stack">
            <div class="form-field">
                <label class="field-label" for="emailInput">Email address</label>
                <input class="control" type="email" id="emailInput" placeholder="name@example.com" required>
            </div>
            <div class="form-field">
                <label class="field-label" for="emailSubject">Subject <span class="optional-label">Optional</span></label>
                <input class="control" type="text" id="emailSubject" placeholder="Message subject">
            </div>
            <div class="form-field">
                <label class="field-label" for="emailBody">Message <span class="optional-label">Optional</span></label>
                <textarea class="control" id="emailBody" placeholder="Write a message" rows="3"></textarea>
            </div>
        </div>`,

    phone: () => `
        <div class="form-stack">
            <div class="form-field">
                <label class="field-label" for="phoneInput">Phone number</label>
                <input class="control" type="tel" id="phoneInput" inputmode="numeric" pattern="[0-9]+" placeholder="1234567890" required>
            </div>
            <div class="checkbox-field">
                <input type="checkbox" id="smsMode">
                <label for="smsMode">Include an SMS message</label>
            </div>
            <div class="form-field" id="smsMessageGroup" hidden>
                <label class="field-label" for="smsMessage">SMS message</label>
                <textarea class="control" id="smsMessage" placeholder="Write a message" rows="3"></textarea>
            </div>
        </div>`,

    wifi: () => `
        <div class="form-stack">
            <div class="form-field">
                <label class="field-label" for="wifiSSID">Network name</label>
                <input class="control" type="text" id="wifiSSID" placeholder="Your Wi-Fi network" required>
            </div>
            <div class="form-field">
                <label class="field-label" for="wifiPassword">Password <span class="optional-label">Optional for open networks</span></label>
                <input class="control" type="text" id="wifiPassword" placeholder="Network password">
            </div>
            <div class="form-field">
                <label class="field-label" for="wifiEncryption">Security</label>
                <select class="control" id="wifiEncryption">
                    <option value="WPA">WPA / WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">No password</option>
                </select>
            </div>
        </div>`,

    text: () => `
        <div class="form-stack">
            <div class="form-field">
                <label class="field-label" for="textInput">Text</label>
                <textarea class="control" id="textInput" placeholder="Enter the text for your QR code" rows="4" required></textarea>
            </div>
        </div>`
}

const campaignFields = `
    <section class="campaign-panel" aria-labelledby="campaignTitle">
        <h3 id="campaignTitle">Campaign tracking <span class="optional-label">Optional</span></h3>
        <div class="form-stack">
            <div class="form-field">
                <label class="field-label" for="campaignName">Campaign name</label>
                <input class="control" type="text" id="campaignName" placeholder="Spring launch">
            </div>
            <div class="form-field">
                <label class="field-label" for="utmSource">Source</label>
                <input class="control" type="text" id="utmSource" placeholder="Newsletter, social, print">
            </div>
            <div class="form-field">
                <label class="field-label" for="utmMedium">Medium</label>
                <input class="control" type="text" id="utmMedium" value="qr" placeholder="qr">
            </div>
            <div class="form-field">
                <label class="field-label" for="utmCampaign">Campaign identifier</label>
                <input class="control" type="text" id="utmCampaign" placeholder="spring-launch">
            </div>
            <p class="field-hint">Add campaign details to help understand where visits come from.</p>
        </div>
    </section>
`

const getFormData = (type) => {
    const data = {type}

    if (type === 'url') {
        data.content = document.querySelector('#urlInput').value
    } else if (type === 'email') {
        data.content = {
            email: document.querySelector('#emailInput').value,
            subject: document.querySelector('#emailSubject').value,
            body: document.querySelector('#emailBody').value
        }
    } else if (type === 'phone') {
        data.content = {
            phone: document.querySelector('#phoneInput').value,
            smsMode: document.querySelector('#smsMode').checked,
            message: document.querySelector('#smsMessage').value
        }
    } else if (type === 'wifi') {
        data.content = {
            ssid: document.querySelector('#wifiSSID').value,
            password: document.querySelector('#wifiPassword').value,
            encryption: document.querySelector('#wifiEncryption').value
        }
    } else if (type === 'text') {
        data.content = document.querySelector('#textInput').value
    }

    const campaignName = document.querySelector('#campaignName')?.value || ''
    const utmSource = document.querySelector('#utmSource')?.value || ''
    const utmMedium = document.querySelector('#utmMedium')?.value || 'qr'
    const utmCampaign = document.querySelector('#utmCampaign')?.value || ''

    if (campaignName || utmSource || utmCampaign) {
        data.campaign = {
            name: campaignName,
            utm_source: utmSource,
            utm_medium: utmMedium,
            utm_campaign: utmCampaign
        }
    }

    return data
}

const renderForm = (type) => {
    const container = document.querySelector('#dynamicFields')
    container.innerHTML = formConfigs[type]() + campaignFields
}

document.addEventListener('DOMContentLoaded', () => {
    renderForm('url')
})
