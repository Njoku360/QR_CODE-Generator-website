// Function used to display your qrcode in the preview section

function displayQR(base64Image){
    const preview = document.querySelector('#qrPreview')
    preview.innerHTML = `<img src="data:image/png;base64,${base64Image}" alt="QR Code" class="rounded-lg shadow-md" />`

    // After the QR code is gotten, the download button shows up
    const downloadBtn = document.getElementById('downloadBtn')
    downloadBtn.classList.remove('hidden')
    downloadBtn.classList.add('block')

    // Store for download
    window._currentQR = base64Image

    // Changed the button text once the QRcode is generated and disable it
    document.querySelector('#generateBtn').textContent = '✅ Generated'
    document.querySelector('#generateBtn').disabled = true

}

function clearQRcode(){
    const preview = document.querySelector('#qrPreview')
    preview.innerHTML = '<p id="paragraph" class="text-slate-500">Your Qr code will appear here</p>'
    const downloadBtn = document.getElementById('downloadBtn')
    downloadBtn.classList.add('hidden')
    downloadBtn.classList.remove('block')
    window._currentQR = null
}

// Function for downloading QRcode
function downloadQR(){
    // If there's no QRcode, exit or return back nothing
    if(!window._currentQR) return

    // Create a download link for the QRcode
    const link = document.createElement('a')

    // download it is as a png file with the time stamp name
    link.download = `qr-${Date.now()}.png`
    // Create a link for the download
    link.href = `data:image/png;base64,${window._currentQR}`
    // click the link to download
    link.click()
}

// Download button listener
document.addEventListener('DOMContentLoaded', ()=>{
    document.querySelector('#downloadBtn').addEventListener('click', downloadQR)
})