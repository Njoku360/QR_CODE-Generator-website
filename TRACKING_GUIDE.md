# QR Code Generator Pro - Tracking & Analytics Guide

## 🎯 New Features

Your QR code generator now includes **complete tracking and analytics** capabilities to monitor QR code performance!

## ✨ Features

### 1. **Unique QR Code IDs**
- Every QR code you generate gets a unique ID
- Track individual QR code performance
- Store metadata about campaigns

### 2. **Campaign & UTM Parameters**
Add campaign information while generating:
- **Campaign Name**: Label your campaign (e.g., "Summer Sale 2024")
- **UTM Source**: Where the traffic comes from (e.g., facebook, instagram, email)
- **UTM Medium**: Type of medium (default: qr)
- **UTM Campaign**: Campaign identifier for Google Analytics

### 3. **Real-time Analytics Dashboard**
Access `/analytics.html` to view:
- **Total Scans**: Number of QR code scans
- **Unique Scans**: Number of unique devices that scanned
- **Last Scan Time**: Most recent scan timestamp
- **Device Breakdown**: iOS, Android, Desktop distribution
- **Geographic Distribution**: Scans by country/city
- **Scan Timeline**: Trends over 30 days
- **Detailed Scan Log**: List of all scans with timestamps, devices, and locations

### 4. **Tracking Endpoints**

#### Track a Scan
```
GET /api/track/{qrId}
```
Automatically records:
- Timestamp
- Device type (iOS/Android/Desktop)
- IP address
- Geographic location (country/city)
- User agent

#### Get Analytics
```
GET /api/analytics/{qrId}
```
Returns:
```json
{
  "success": true,
  "analytics": {
    "id": "qr-id",
    "total_scans": 42,
    "unique_scans": 28,
    "last_scan": "2024-09-01T14:23:00Z",
    "deviceBreakdown": [
      {"device_type": "Android", "count": 20},
      {"device_type": "iOS", "count": 15}
    ],
    "geoBreakdown": [
      {"country": "US", "city": "New York", "count": 12}
    ]
  }
}
```

#### Get All QR Codes
```
GET /api/qr-codes
```
Lists all generated QR codes with scan statistics

#### Get Scans for QR Code
```
GET /api/scans/{qrId}?limit=100&offset=0
```
Paginated list of all scans

## 🚀 How to Use

### Generate QR Code with Tracking

1. **Fill in QR Content** (URL, Email, Phone, WiFi, or Text)
2. **Customize Design** (Colors, Size, Logo)
3. **Add Tracking Info** (New section!):
   - Enter campaign name
   - Set UTM source
   - Optionally set UTM campaign
4. **Generate** - You'll get a unique QR ID
5. **View Analytics** - Click "View Analytics" link or go to `/analytics.html`

### Generate Tracking URL

When you generate a URL QR code with campaign data:
```
Original: https://mysite.com/product
Generated: https://mysite.com/product?utm_source=facebook&utm_medium=qr&utm_campaign=summer-sale
```

This allows Google Analytics to track:
- **Source**: facebook, instagram, email, etc.
- **Medium**: qr, print, billboard, etc.
- **Campaign**: Specific campaign name

## 📊 Analytics Dashboard

Visit `/analytics.html` to see:

1. **QR Code List**: All generated QR codes with scan counts
2. **Detailed View**: Click any QR code to see:
   - Key metrics (total/unique scans, creation date)
   - Device breakdown
   - Geographic distribution
   - Recent scan activity

## 🗄️ Database

The system uses SQLite3 to store:

### Tables

**qr_codes** - Stores QR metadata
```sql
CREATE TABLE qr_codes (
  id TEXT PRIMARY KEY,
  content TEXT,
  type TEXT,
  colorDark TEXT,
  bgColor TEXT,
  campaign_name TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  created_at DATETIME
)
```

**scans** - Tracks each scan event
```sql
CREATE TABLE scans (
  id INTEGER PRIMARY KEY,
  qr_id TEXT,
  timestamp DATETIME,
  user_agent TEXT,
  ip_address TEXT,
  device_type TEXT,
  country TEXT,
  city TEXT,
  latitude REAL,
  longitude REAL
)
```

**analytics_cache** - Fast lookup for statistics
```sql
CREATE TABLE analytics_cache (
  qr_id TEXT PRIMARY KEY,
  total_scans INTEGER,
  unique_scans INTEGER,
  last_scan DATETIME,
  updated_at DATETIME
)
```

## 🔍 What Data is Collected

When someone scans your QR code, we collect:
- ✅ **When** it was scanned (timestamp)
- ✅ **What device** scanned it (iOS/Android/Desktop)
- ✅ **Where** it was scanned (geographic location via IP)
- ✅ **User Agent** (browser/device info)

We do **NOT** collect:
- ❌ Personal identifying information
- ❌ User location if blocked by browser
- ❌ Cookies or tracking pixels
- ❌ Screen time or behavior data

## 🎓 Common Use Cases

### Marketing Campaign Tracking
1. Generate separate QR codes for each channel
2. Use UTM parameters to track source
3. Compare performance across channels
4. Identify best-performing campaigns

### Event Check-ins
1. Print QR codes for event entrances
2. Track attendance
3. See geographic distribution of attendees
4. Monitor peak scanning times

### Product Promotion
1. Create QR codes for different product variants
2. Track which products get most interest
3. Monitor geographic demand
4. A/B test different placements

### Link Shortening
1. Replace URLs with trackable QR codes
2. Combine with Google Analytics
3. Get device and location insights
4. Monitor traffic sources

## 🛠️ Technical Stack

- **Backend**: Node.js + HTTP
- **Database**: SQLite3
- **Geolocation**: geoip-lite
- **Frontend**: HTML5 + Vanilla JavaScript
- **Analytics**: Real-time web dashboard

## 📈 Future Enhancements

Possible features to add:
- Custom short URLs for redirects
- QR code expiration dates
- Webhook notifications on scans
- API key authentication
- Custom branding in analytics
- Export data to CSV
- Scheduled reports
- Integration with Google Analytics 4
- A/B testing interface

## ⚠️ Privacy Notice

All tracking data is stored locally on your server. You own and control all data.
Users scanning QR codes should be aware tracking occurs (recommended in privacy policy).

---

**Happy tracking! 📊**
