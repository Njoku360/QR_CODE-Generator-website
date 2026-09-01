// As soon as the page loads, everything should be activated

document.addEventListener('DOMContentLoaded', () => {
        // Get the qrType you want
    document.getElementById('qrType').addEventListener('change', (e) => {
        renderForm(e.target.value)
            clearQRcode()
        document.getElementById('generateBtn').textContent = '✨ Generate QRCode'
        document.getElementById('generateBtn').disabled = false
    })

    // Once any input is changed, the generate button becomes enabled
    document.addEventListener('input', (e) => {
        if(e.target.matches('input, textarea, select')){
            document.getElementById('generateBtn').textContent = '✨ Generate QRCode'
            document.getElementById('generateBtn').disabled = false
        }
    })

    document.addEventListener('change', (e) => {
        if(e.target.id === 'smsMode'){
            const smsGroup = document.getElementById('smsMessageGroup')
            if(e.target.checked){
                smsGroup.classList.remove('hidden')
            }else{
                smsGroup.classList.add('hidden')
            }
        }
    })

    // Button used to get the form data and  generate the Qr code
    document.getElementById('generateBtn').addEventListener('click', async () =>{
        const type = document.getElementById('qrType').value
        const formData = getFormData(type)

        // Collect the value of the branding
        const branding = {
            colorDark: document.getElementById('qrColor').value,
            bgColor: document.getElementById('bgColor').value,

            // Get the value of the size as an integer or a number
            size: parseInt(document.getElementById('qrSize').value)
        }

        // Handle the logo upload
        const logoFile = document.getElementById('logoUpload').files[0]
        if(logoFile){
            //  Read or know what file it is
            const reader = new FileReader()

            // After the logo finsh uploading, split the name and keep the encoded image
            reader.onload = async (e) => {
                const base64 = e.target.result.split(',')[1]

                // The branding logo changes from being nothing(null) to your logo(encoded image) 
                branding.logo = base64

                /* Generate the QRcode with the module:generateQR with the value from the fromData and 
                value from the branding */
                await generateQR(formData, branding)
            }
            // read the file as a url not as an image because it needs to be generated together with the QRcode
            reader.readAsDataURL(logoFile)
        
        // If no logo, create the QRcode that way
        }else {
            await generateQR(formData, branding)   
        }
    })

    // Get the value of the size the user choose
    document.getElementById('qrSize').addEventListener('input', (e) => {
        document.getElementById('sizeDisplay').textContent = `${e.target.value}px`
    })

    // Update color hex display
    document.getElementById('qrColor').addEventListener('input', (e) => {
        if(document.getElementById('qrColorHex')){
            document.getElementById('qrColorHex').textContent = e.target.value
        }
    })

    document.getElementById('bgColor').addEventListener('input', (e) => {
        if(document.getElementById('bgColorHex')){
            document.getElementById('bgColorHex').textContent = e.target.value
        }
    })

    // Show what the logo looks like after resizing, logo preview.
    document.getElementById('logoUpload').addEventListener('change', (e) => {

        // Get the logo file
        const file = e.target.files[0]

        /* If the file is gotten, read the file and upload the file in the div that
        has the id "logoPreview" */ 
        if(file){
            const reader = new FileReader()
            reader.onload = (e) => {
                const preview = document.getElementById('logoPreview')
                preview.innerHTML = `<img src="${e.target.result}" alt="Logo" class="mx-auto h-16 w-16 rounded-lg object-cover shadow-md" />`
            }
            reader.readAsDataURL(file)
        }
    })
})

// Function used to send request to the backend for generating the QRcode
async function generateQR(formData, branding) {

    // Check if the input to add user's detail for generating the QRcode is empty
    if(!formData.content || (typeof formData.content === 'string' && !formData.content.trim())){
        const errorEl = document.getElementById('required')
        errorEl.classList.remove('hidden')
        errorEl.textContent = 'Please fill in all required fields'
        return
    }
    
    // Check if the email input is empty
    if(formData.type === 'email' && !formData.content.email.trim()){
        const errorEl = document.getElementById('required')
        errorEl.classList.remove('hidden')
        errorEl.textContent = 'Please fill in all email fields'
        return
    }

    if(formData.type === 'wifi' && !formData.content.ssid.trim()){
        const errorEl = document.getElementById('required')
        errorEl.classList.remove('hidden')
        errorEl.textContent = 'Please enter your wifi network'
        return
    }

    if(formData.type === 'phone' && (!formData.content.phone.trim() || !/^\d+$/.test(formData.content.phone.trim()))){
        const errorEl = document.getElementById('required')
        errorEl.classList.remove('hidden')
        errorEl.textContent = 'Please enter a valid phone number using digits only'
        return
    }

    if(formData.type === 'phone' && formData.content.smsMode && !formData.content.message.trim()){
        const errorEl = document.getElementById('required')
        errorEl.classList.remove('hidden')
        errorEl.textContent = 'Please enter an SMS message'
        return
    }
  

    // Packages the data from the form as an object(JSON file) to send to the backend to genearte the code
    const payload = {...formData, branding}
    const valueOfQR = document.getElementById('paragraph')
    try {
        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            // Turn the objects as string because you need to send a request 
            body: JSON.stringify(payload)
        })

        // Get the response from your sever as json(js object)
        const result = await response.json()
        
        
        // If result is successful, display the QRcode
        if(result.success){
            displayQR(result.image)
            const errorEl = document.getElementById('required')
            errorEl.classList.add('hidden')
            errorEl.textContent = ''

            // Value of the paragraph in the display QRcode div
            valueOfQR.textContent = 'QRcode generated!'
            
            // Show tracking information
            if(result.qrId) {
                const trackingInfo = `
                    <p style="font-size: 0.9em; color: #999; margin-top: 10px;">
                        📊 QR ID: <code style="background: #f0f0f0; padding: 2px 5px; border-radius: 3px;">${result.qrId}</code><br>
                        📈 <a href="/analytics.html" style="color: #667eea; text-decoration: none;">View Analytics →</a>
                    </p>
                `
                valueOfQR.innerHTML = 'QRcode generated!' + trackingInfo
            }
        }else{
            console.log(result.error)                   
            valueOfQR.textContent = 'QRcode can\'t be generated'  
        }
    }catch(error){
        valueOfQR.textContent = 'QR code could not be generated. Please try again.'
    }

}