# QR Code Generator Pro

A modern QR code generator for creating branded QR codes for URLs, email, phone numbers, WiFi networks, and plain text. The app includes live preview, file downloads, tracking, and analytics for QR campaigns.

![QR Code Generator Demo](./Qr_code7s-ezgif.com-effects.gif)

## Features

- Generate QR codes for multiple content types
  - URL links
  - Email addresses
  - Phone numbers
  - WiFi credentials
  - Plain text
- Customize the QR design
  - QR color
  - Background color
  - Adjustable size
  - Optional logo upload
- Download the final QR image
- Track QR scans by device, IP address, and location
- Store analytics in a local database
- Add campaign data with UTM parameters
- View activity through the analytics dashboard

## Tech Stack

- Node.js
- HTML, CSS, and JavaScript
- `qrcode` package for QR generation
- `sharp` for image handling
- Node.js built-in SQLite database for storing QR and scan data
- `geoip-lite` for location lookups

## Project Overview

This project is a full-stack QR code generator built around a lightweight Node server and a browser-based interface. Users enter data, adjust design settings, and generate a QR code in real time. When the QR points to a URL, the app can create a tracked redirect to collect scan analytics without altering the original destination.

The app is useful for:

- marketing campaigns
- product links
- event check-ins
- business contact sharing
- WiFi access codes

## How to Run

1. Install dependencies:

   ```bash
   npm install
   ```

   Node.js 22.13.0 or newer is required.

2. Start the application:

   ```bash
   npm start
   ```

3. Open the app in the browser:

   ```text
   http://localhost:3000
   ```

By default, QR codes and scan analytics are stored in `qr_tracking.db` in the project
folder. Set `SQLITE_DB_PATH` to use a different local database file.

For a hosted Turso/libSQL database, set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`
in the hosting provider's environment settings. The app creates its tables at startup.
When `TURSO_DATABASE_URL` is unset, it uses the local SQLite file instead. Keep the
authentication token secret and do not commit it to source control.

## Project Structure

```text
QR_CODE/
├── public_files/                           # Frontend app files
├── server/                                 # Backend routes and tracking logic
├── package.json                            # Dependencies and scripts
├── Procfile                                # Deployment file
├── TRACKING_GUIDE.md                       # QR analytics documentation
├── qr_tracking.db                          # SQLite database
├── uploads/                                # Uploaded logo files
├── Qr_code7s-ezgif.com-effects.gif         # App demo GIF
└── README.md                               # Project documentation
```

## Main Functionality

### QR Generation

The backend validates the input, formats the QR content based on the selected type, and generates an image with the requested colors and optional logo branding.

### Tracking and Analytics

For URL-based QR codes, the app creates a tracking redirect that records:

- timestamp
- device type
- IP address
- geographic information
- browser and device details

These scan records are saved and exposed through the analytics endpoints and dashboard.

### Campaign Tracking

If campaign fields are provided, the app adds UTM tracking parameters such as:

- `utm_source`
- `utm_medium`
- `utm_campaign`

This helps measure traffic from different channels.

## Available Scripts

```bash
npm start
```

Runs the server.

```bash
npm run dev
```

Starts the app in development mode.

```bash
npm run build:css
```

Builds the frontend CSS bundle.

```bash
npm run watch:css
```

Watches CSS files and rebuilds on changes.

## Notes

- This app is optimized for local development and straightforward deployment.
- Tracking is handled in the backend and stored in the SQLite database.
- Additional details about analytics are available in [TRACKING_GUIDE.md](./TRACKING_GUIDE.md).

## License

This project is intended for learning, development, and personal use within the current workspace.
