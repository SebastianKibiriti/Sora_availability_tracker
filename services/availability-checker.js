const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { updateServiceStatus } = require('../database');
const { updateAvailabilityFromOpenAI, COUNTRY_CODE_TO_NAME } = require('./openai-scraper');

// Load manual overrides
function loadManualOverrides() {
  try {
    const overridesPath = path.join(__dirname, '..', 'data', 'manual-overrides.json');
    const data = fs.readFileSync(overridesPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.warn('Could not load manual overrides:', error.message);
    return { overrides: {}, community_reports: { reports: [] } };
  }
}

// Generate countries to monitor from the comprehensive list
const COUNTRIES_TO_MONITOR = Object.entries(COUNTRY_CODE_TO_NAME).map(([code, name]) => ({
  code,
  name
}));

async function checkSoraAvailability() {
  console.log('🔍 Checking Sora 2 availability across countries...');
  
  try {
    // Priority 1: Use OpenAI's official supported countries page
    console.log('📋 Checking OpenAI official supported countries...');
    await updateAvailabilityFromOpenAI();
    console.log('✅ OpenAI official data updated successfully');
    return;
  } catch (error) {
    console.warn('⚠️ Failed to get official OpenAI data, falling back to manual methods:', error.message);
  }

  // Fallback: Use individual country checking
  console.log('🔄 Falling back to individual country checking...');
  for (const country of COUNTRIES_TO_MONITOR) {
    try {
      const isAvailable = await checkCountryAvailability(country.code);
      await updateServiceStatus('sora-2', country.code, country.name, isAvailable);
      
      if (isAvailable) {
        console.log(`✅ Sora 2 is available in ${country.name}`);
      } else {
        console.log(`❌ Sora 2 not available in ${country.name}`);
      }
      
      // Add delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Error checking ${country.name}:`, error.message);
    }
  }
}

async function checkCountryAvailability(countryCode) {
  try {
    // Priority 1: Check manual overrides first
    const overrides = loadManualOverrides();
    if (overrides.overrides[countryCode]) {
      const override = overrides.overrides[countryCode];
      console.log(`Using manual override for ${countryCode}: ${override.available ? 'Available' : 'Not Available'} (${override.source})`);
      return override.available;
    }

    // Priority 2: Check ChatGPT login page for Sora access
    const chatGptResponse = await checkChatGPTSoraAccess(countryCode);
    if (chatGptResponse !== null) {
      return chatGptResponse;
    }

    // Priority 3: Check OpenAI API documentation for Sora endpoints
    const apiDocsResponse = await checkOpenAIAPIDocs(countryCode);
    if (apiDocsResponse !== null) {
      return apiDocsResponse;
    }

    // Priority 4: Check community reports and known availability
    const communityResponse = await checkCommunityReports(countryCode);
    if (communityResponse !== null) {
      return communityResponse;
    }

    // Priority 5: Proxy-based checking (more reliable)
    const proxyResponse = await checkViaProxy(countryCode);
    if (proxyResponse !== null) {
      return proxyResponse;
    }

    // Fallback: Use known availability data
    return checkKnownAvailability(countryCode);

  } catch (error) {
    console.warn(`Could not determine availability for ${countryCode}: ${error.message}`);
    return checkKnownAvailability(countryCode);
  }
}

async function checkChatGPTSoraAccess(countryCode) {
  try {
    // Check if ChatGPT shows Sora options
    const response = await axios.get('https://chatgpt.com/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'CF-IPCountry': countryCode
      },
      timeout: 15000,
      validateStatus: status => status < 500
    });

    if (response.status === 200) {
      const html = response.data.toLowerCase();
      // Look for Sora-related content in the page
      const hasSoraContent = html.includes('sora') || 
                            html.includes('video generation') || 
                            html.includes('create videos');
      return hasSoraContent;
    }
    return null;
  } catch (error) {
    return null;
  }
}

async function checkOpenAIAPIDocs(countryCode) {
  try {
    // Check OpenAI's API documentation
    const response = await axios.get('https://platform.openai.com/docs/models', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'CF-IPCountry': countryCode
      },
      timeout: 15000,
      validateStatus: status => status < 500
    });

    if (response.status === 200) {
      const html = response.data.toLowerCase();
      return html.includes('sora') && !html.includes('coming soon') && !html.includes('not available');
    }
    return null;
  } catch (error) {
    return null;
  }
}

async function checkCommunityReports(countryCode) {
  // This could integrate with Reddit API, Twitter API, or other sources
  // For now, we'll use a simple approach
  try {
    // Check OpenAI's status page or community forums
    const response = await axios.get('https://status.openai.com/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'CF-IPCountry': countryCode
      },
      timeout: 10000,
      validateStatus: status => status < 500
    });

    // This is a placeholder - you could enhance this with actual community data
    return null;
  } catch (error) {
    return null;
  }
}

async function checkViaProxy(countryCode) {
  // This would use proxy services to check from different locations
  // For now, we'll simulate this with different user agents and headers
  try {
    const response = await axios.get('https://openai.com/sora', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': getLanguageForCountry(countryCode),
        'CF-IPCountry': countryCode,
        'X-Forwarded-For': generateIPForCountry(countryCode)
      },
      timeout: 15000,
      validateStatus: status => status < 500
    });

    if (response.status === 200) {
      const html = response.data.toLowerCase();
      const isBlocked = html.includes('not available in your region') ||
                       html.includes('not supported in your country') ||
                       html.includes('coming soon') ||
                       html.includes('waitlist');
      return !isBlocked;
    }
    return null;
  } catch (error) {
    return null;
  }
}

function checkKnownAvailability(countryCode) {
  // Based on community reports and official announcements
  // Update this list as new countries get access
  const knownAvailable = [
    'US', // United States - confirmed available
    // Add more as they become available
  ];

  const knownUnavailable = [
    'CN', // China - typically restricted
    'RU', // Russia - typically restricted
    'IR', // Iran - typically restricted
    'KP', // North Korea - typically restricted
  ];

  if (knownAvailable.includes(countryCode)) {
    return true;
  }
  
  if (knownUnavailable.includes(countryCode)) {
    return false;
  }

  // For unknown countries, assume not available until confirmed
  return false;
}

function getLanguageForCountry(countryCode) {
  const languageMap = {
    'US': 'en-US,en;q=0.9',
    'GB': 'en-GB,en;q=0.9',
    'CA': 'en-CA,fr-CA;q=0.8,en;q=0.7',
    'FR': 'fr-FR,fr;q=0.9,en;q=0.8',
    'DE': 'de-DE,de;q=0.9,en;q=0.8',
    'ES': 'es-ES,es;q=0.9,en;q=0.8',
    'IT': 'it-IT,it;q=0.9,en;q=0.8',
    'JP': 'ja-JP,ja;q=0.9,en;q=0.8',
    'KR': 'ko-KR,ko;q=0.9,en;q=0.8',
    'CN': 'zh-CN,zh;q=0.9,en;q=0.8',
    'BR': 'pt-BR,pt;q=0.9,en;q=0.8',
    'MX': 'es-MX,es;q=0.9,en;q=0.8',
    'IN': 'en-IN,hi;q=0.8,en;q=0.7',
    'AU': 'en-AU,en;q=0.9',
    'RU': 'ru-RU,ru;q=0.9,en;q=0.8'
  };
  
  return languageMap[countryCode] || 'en-US,en;q=0.9';
}

function generateIPForCountry(countryCode) {
  // Generate realistic IP ranges for different countries
  // This is a simplified version - in production you'd use actual IP geolocation data
  const ipRanges = {
    'US': '8.8.8.',
    'GB': '81.2.69.',
    'CA': '142.103.1.',
    'FR': '80.12.81.',
    'DE': '85.214.132.',
    'JP': '126.2.1.',
    'AU': '1.128.1.',
    'BR': '200.160.1.',
    'IN': '117.239.1.',
    'CN': '223.5.5.',
    'RU': '77.88.8.',
    'KR': '168.126.1.',
    'MX': '187.174.1.',
    'IT': '151.11.1.',
    'ES': '88.26.1.'
  };
  
  const baseIP = ipRanges[countryCode] || '192.168.1.';
  return baseIP + Math.floor(Math.random() * 254 + 1);
}

module.exports = {
  checkSoraAvailability,
  checkCountryAvailability
};