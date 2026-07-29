# Sora 2 Availability Tracker

A web application that monitors when OpenAI's Sora 2 video generation service becomes available in different countries.

## Features

- 🌍 Monitors 15+ countries for Sora 2 availability
- 📊 Real-time dashboard with availability statistics
- 🔄 Automatic hourly checks with cron scheduling
- 📱 Responsive web interface
- 💾 SQLite database for tracking history
- 👥 Community reporting system for user-submitted status updates
- 🔧 Manual override system for confirmed availability
- 📋 Admin panel for managing overrides and viewing reports
- 🎯 Multiple detection methods for improved accuracy
- 🚀 Easy to deploy and extend

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Update from OpenAI's official page (recommended):**
   ```bash
   npm run update-official
   ```
   
   If the automatic scraping fails (due to blocking), use manual update:
   ```bash
   npm run update-manual
   ```

3. **Run manual availability check:**
   ```bash
   npm run check
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **For development (with auto-restart):**
   ```bash
   npm run dev
   ```

5. **Open your browser:**
   - Main dashboard: `http://localhost:3000`
   - Admin panel: `http://localhost:3000/admin`

## How It Works

The app uses multiple methods to detect Sora 2 availability, prioritized for accuracy:

1. **OpenAI Official Page**: Scrapes https://help.openai.com/en/articles/12461230-sora-app-and-sora-2-supported-countries for the most accurate data
2. **Manual Overrides**: Confirmed availability from official sources or reliable testing
3. **Community Reports**: User-submitted availability reports
4. **ChatGPT Interface Checking**: Looks for Sora options in ChatGPT's interface
5. **API Documentation Scanning**: Checks OpenAI's documentation for Sora endpoints
6. **Proxy-based Testing**: Simulated requests from different geographic locations
7. **Known Availability Database**: Fallback to confirmed available/unavailable countries

## Community Features

### User Reporting
Users can report Sora 2 availability in their country through the web interface. Reports include:
- Country and availability status
- User agent and IP hash (for verification)
- Optional notes about testing method
- Timestamp for tracking

### Manual Overrides
Administrators can set confirmed availability status in `data/manual-overrides.json`:

```json
{
  "overrides": {
    "US": {
      "available": true,
      "confirmed": true,
      "source": "official",
      "date": "2024-12-09",
      "notes": "Officially launched"
    }
  }

## API Endpoints

- `GET /api/status` - Get availability status for all countries
- `GET /api/status/:country` - Get status for a specific country (use country code like 'US', 'CA')
- `POST /api/report` - Submit a community report about availability
- `GET /api/reports` - Get community reports
- `POST /api/update-official` - Trigger update from OpenAI's official supported countries page

## Configuration

### Adding More Supported Countries

When new countries get Sora 2 access, update the supported list:

**Method 1: Edit the manual update script**
```javascript
// Edit scripts/manual-country-update.js
const OFFICIALLY_SUPPORTED_COUNTRIES = [
  'US', // United States
  'CA', // Canada - add when available
  'GB', // United Kingdom - add when available
  // Add more country codes as they become supported
];
```

**Method 2: Use the admin panel**
1. Visit `http://localhost:3000/admin`
2. Click "Manual Country Update"
3. Enter country codes (e.g., "US, CA, GB")
4. Click "Update Countries"

**Method 3: Use the API**
```bash
curl -X POST http://localhost:3000/api/update-supported-countries \
  -H "Content-Type: application/json" \
  -d '{"countries": ["US", "CA", "GB"]}'
```

### Changing Check Frequency

Modify the cron schedule in `server.js`:

```javascript
// Current: every hour
cron.schedule('0 * * * *', async () => {
  await checkSoraAvailability();
});

// Every 30 minutes
cron.schedule('*/30 * * * *', async () => {
  await checkSoraAvailability();
});
```

## Database

The app uses SQLite with two main tables:
- `service_status`: Current availability status
- `status_history`: Historical availability data

## Deployment

### Local Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Environment Variables
- `PORT`: Server port (default: 3000)

## Extending the App

### Adding New Services
You can easily extend this to track other AI services by:

1. Creating new checker functions in `services/availability-checker.js`
2. Adding service-specific logic
3. Updating the database calls with different service names

### Adding Notifications
Consider adding:
- Email notifications when a service becomes available
- Webhook integrations
- Push notifications
- Slack/Discord bot integration

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT License - feel free to use this for your own projects.