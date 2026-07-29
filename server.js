const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const { initDatabase, getAvailabilityStatus, updateServiceStatus } = require('./database');
const { checkSoraAvailability } = require('./services/availability-checker');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize database
initDatabase();

// API Routes
app.get('/api/status', async (req, res) => {
  try {
    const status = await getAvailabilityStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch status' });
  }
});

app.get('/api/status/:country', async (req, res) => {
  try {
    const { country } = req.params;
    const status = await getAvailabilityStatus(country);
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch country status' });
  }
});

// Community reporting endpoint
app.post('/api/report', async (req, res) => {
  try {
    console.log('Received report request:', req.body);
    const { country, available, userAgent, notes } = req.body;
    
    console.log('Parsed values:', { country, available, availableType: typeof available, userAgent, notes });
    
    if (!country || typeof available !== 'boolean') {
      console.log('Validation failed:', { country: !!country, availableType: typeof available });
      return res.status(400).json({ error: 'Country and availability status required' });
    }

    // Load current overrides
    const fs = require('fs');
    const path = require('path');
    const overridesPath = path.join(__dirname, 'data', 'manual-overrides.json');
    
    let overrides = { overrides: {}, community_reports: { reports: [] } };
    try {
      const data = fs.readFileSync(overridesPath, 'utf8');
      overrides = JSON.parse(data);
    } catch (error) {
      // File doesn't exist, use default
    }

    // Add community report
    const report = {
      country: country.toUpperCase(),
      available,
      timestamp: new Date().toISOString(),
      userAgent: userAgent || 'Unknown',
      notes: notes || '',
      ip_hash: require('crypto').createHash('md5').update(req.ip || 'unknown').digest('hex').substring(0, 8)
    };

    overrides.community_reports.reports.push(report);
    overrides.community_reports.last_updated = new Date().toISOString();

    // Keep only last 100 reports
    if (overrides.community_reports.reports.length > 100) {
      overrides.community_reports.reports = overrides.community_reports.reports.slice(-100);
    }

    // Save updated overrides
    fs.writeFileSync(overridesPath, JSON.stringify(overrides, null, 2));

    res.json({ success: true, message: 'Report submitted successfully' });
  } catch (error) {
    console.error('Error handling community report:', error);
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

// Get community reports
app.get('/api/reports', async (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    const overridesPath = path.join(__dirname, 'data', 'manual-overrides.json');
    
    let overrides = { community_reports: { reports: [] } };
    try {
      const data = fs.readFileSync(overridesPath, 'utf8');
      overrides = JSON.parse(data);
    } catch (error) {
      // File doesn't exist, return empty
    }

    res.json(overrides.community_reports);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Trigger manual update from OpenAI official page
app.post('/api/update-official', async (req, res) => {
  try {
    console.log('🔄 Manual update triggered from API...');
    const { updateAvailabilityFromOpenAI } = require('./services/openai-scraper');
    
    const supportedCountries = await updateAvailabilityFromOpenAI();
    
    res.json({ 
      success: true, 
      message: `Updated availability for ${supportedCountries.length} supported countries`,
      supportedCountries: supportedCountries.map(c => c.name)
    });
  } catch (error) {
    console.error('Error in manual update:', error);
    res.status(500).json({ 
      error: 'Failed to update from OpenAI official page',
      details: error.message 
    });
  }
});

// Update supported countries manually
app.post('/api/update-supported-countries', async (req, res) => {
  try {
    const { countries } = req.body;
    
    if (!Array.isArray(countries)) {
      return res.status(400).json({ error: 'Countries must be an array' });
    }

    console.log('🔄 Manual supported countries update:', countries);
    
    const { COUNTRY_CODE_TO_NAME } = require('./services/openai-scraper');
    const { updateServiceStatus } = require('./database');
    
    let updated = 0;
    
    // Update all monitored countries
    for (const [countryCode, countryName] of Object.entries(COUNTRY_CODE_TO_NAME)) {
      const isSupported = countries.includes(countryCode);
      await updateServiceStatus('sora-2', countryCode, countryName, isSupported);
      updated++;
    }
    
    res.json({ 
      success: true, 
      message: `Updated ${updated} countries`,
      updated,
      supportedCountries: countries
    });
  } catch (error) {
    console.error('Error updating supported countries:', error);
    res.status(500).json({ 
      error: 'Failed to update supported countries',
      details: error.message 
    });
  }
});

// Serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve admin page
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Schedule availability checks every hour
cron.schedule('0 * * * *', async () => {
  console.log('Running scheduled availability check...');
  await checkSoraAvailability();
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Availability checks will run every hour');
});