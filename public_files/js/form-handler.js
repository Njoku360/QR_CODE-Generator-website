// Different form fields based on the QR Type the user chooses
const formConfigs = {
    url: () => `
    <div class="space-y-4"> 
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Enter URL</label>
            <input type="url" id="urlInput" placeholder="https://example.com" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300" required />
        </div>
    </div>`,

    email: () => `
    <div class="space-y-4"> 
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Email Address</label>
            <input type="email" id="emailInput" placeholder="user@example.com" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300" required />
        </div>
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Subject (optional)</label>
            <input type="text" id="emailSubject" placeholder="Hello" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300"/>
        </div>
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Body (optional)</label>
            <textarea id="emailBody" placeholder="Type in your message" rows="3" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300"></textarea>
        </div>
    </div>`,

    phone: () => `
    <div class="space-y-4"> 
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Phone Number</label>
            <input type="tel" id="phoneInput" inputmode="numeric" pattern="[0-9]+" placeholder="2349034458098" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300" required />
        </div>
        <div class="flex items-center gap-3 rounded-2xl border-2 border-purple-200 bg-white p-4 hover:border-purple-300 transition">
            <input type="checkbox" id="smsMode" class="h-5 w-5 rounded-lg border-purple-300 text-purple-600 cursor-pointer"/>
            <label for="smsMode" class="font-semibold text-slate-700 cursor-pointer">Send SMS Message</label>
        </div>
        <div class="hidden" id="smsMessageGroup">
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Message</label>
            <textarea id="smsMessage" placeholder="Type your message" rows="3" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300"></textarea>
        </div>
    </div>`,

    wifi: () => `
    <div class="space-y-4"> 
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Network Name (SSID)</label>
            <input type="text" id="wifiSSID" placeholder="My wifi network" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300" required />
        </div>
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Password</label>
            <input type="text" id="wifiPassword" placeholder="password.." class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300" required />
        </div>
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Security Type</label>
            <select id="wifiEncryption" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300">
                <option value="WPA">🔒 WPA/WPA2</option>
                <option value="WEP">🔐 WEP</option>
                <option value="nopass">🔓 No Password</option>
            </select>
        </div>
    </div>`,

    text: () => `
    <div class="space-y-4"> 
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Enter Text</label>
            <textarea id="textInput" placeholder="Enter your text here..." rows="4" class="w-full rounded-2xl border-2 border-blue-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-blue-300" required></textarea>
        </div>
    </div>`,
}

// Campaign and tracking fields
const campaignFields = `
<div class="mt-8 rounded-2xl bg-gradient-to-br from-indigo-900/40 to-purple-900/40 p-6 border-2 border-indigo-500/40 backdrop-blur-sm">
    <h3 class="mb-6 text-lg font-black text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text uppercase tracking-wider">Step 3: Tracking & Purpose of QR_code (Optional)</h3>
    <div class="space-y-4">
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">The Purpose</label>
            <input type="text" id="campaignName" placeholder="e.g., commercial, business" class="w-full rounded-2xl border-2 border-indigo-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-indigo-300"/>
        </div>
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Link to QR_Code</label>
            <input type="text" id="utmSource" placeholder="e.g., Linkedin, Friend(optional)" class="w-full rounded-2xl border-2 border-indigo-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-indigo-300"/>
        </div>
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Place to use QR_Code</label>
            <input type="text" id="utmMedium" placeholder="e.g., qr, print, billboard" class="w-full rounded-2xl border-2 border-indigo-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-indigo-300" value="qr"/>
        </div>
        <div>
            <label class="mb-3 block text-sm font-bold text-slate-700 uppercase tracking-wide">Use of QR_Code</label>
            <input type="text" id="utmCampaign" placeholder="e.g., email, website/brand links" class="w-full rounded-2xl border-2 border-indigo-200 bg-white px-4 py-3 font-medium text-slate-700 outline-none transition focus:border-purple-500 focus:ring-4 focus:ring-purple-200 hover:border-indigo-300"/>
        </div>
        <p class="text-xs text-slate-500 italic">Form to help track QR_Code performance</p>
    </div>
</div>
`

// Function to get the data out of the form based the type you choosed
const getFormData = (type) => {
    const data = {type}

    if(type === 'url'){
        data.content = document.querySelector('#urlInput').value
    }else if(type === 'email'){
        data.content = {
            email: document.querySelector('#emailInput').value,
            subject: document.querySelector('#emailSubject').value,
            body: document.querySelector('#emailBody').value
        }
    }else if(type === 'phone'){
        const phone = document.querySelector('#phoneInput').value
        const smsMode = document.querySelector('#smsMode').checked
        const message = document.querySelector('#smsMessage').value
        data.content = {
            phone,
            smsMode,
            message
        }
    }else if(type === 'wifi'){
        data.content = {
            ssid: document.querySelector('#wifiSSID').value,
            password: document.querySelector('#wifiPassword').value,
            enecryption: document.querySelector('#wifiEncryption').value
        }
    }else if(type === 'text'){
        data.content = document.querySelector('#textInput').value
    }
    
    // Get campaign data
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

// Insert the forms in the display field section (with campaign fields appended)
const renderForm = (type) => {
   const container = document.querySelector('#dynamicFields')
   container.innerHTML = formConfigs[type]() + campaignFields
}

// Intialize with URL form: First form by default without user choosing their qrtype
document.addEventListener('DOMContentLoaded', () => {
    renderForm('url')
})
