const axios = require('axios');
const { updateServiceStatus } = require('../database');

// OpenAI's official supported countries page
const OPENAI_SUPPORT_URL = 'https://help.openai.com/en/articles/12461230-sora-app-and-sora-2-supported-countries';

// Country code mapping for common country names
const COUNTRY_NAME_TO_CODE = {
  'united states': 'US',
  'usa': 'US',
  'america': 'US',
  'canada': 'CA',
  'united kingdom': 'GB',
  'uk': 'GB',
  'britain': 'GB',
  'england': 'GB',
  'germany': 'DE',
  'france': 'FR',
  'japan': 'JP',
  'australia': 'AU',
  'brazil': 'BR',
  'india': 'IN',
  'china': 'CN',
  'russia': 'RU',
  'south korea': 'KR',
  'korea': 'KR',
  'mexico': 'MX',
  'italy': 'IT',
  'spain': 'ES',
  'netherlands': 'NL',
  'belgium': 'BE',
  'switzerland': 'CH',
  'austria': 'AT',
  'sweden': 'SE',
  'norway': 'NO',
  'denmark': 'DK',
  'finland': 'FI',
  'poland': 'PL',
  'portugal': 'PT',
  'ireland': 'IE',
  'new zealand': 'NZ',
  'singapore': 'SG',
  'hong kong': 'HK',
  'taiwan': 'TW',
  'south africa': 'ZA',
  'israel': 'IL',
  'united arab emirates': 'AE',
  'uae': 'AE',
  'saudi arabia': 'SA',
  'turkey': 'TR',
  'greece': 'GR',
  'czech republic': 'CZ',
  'hungary': 'HU',
  'romania': 'RO',
  'bulgaria': 'BG',
  'croatia': 'HR',
  'slovenia': 'SI',
  'slovakia': 'SK',
  'estonia': 'EE',
  'latvia': 'LV',
  'lithuania': 'LT',
  'luxembourg': 'LU',
  'malta': 'MT',
  'cyprus': 'CY',
  'iceland': 'IS',
  'liechtenstein': 'LI',
  'monaco': 'MC',
  'san marino': 'SM',
  'andorra': 'AD',
  'vatican': 'VA'
};

// Full country names for codes
const COUNTRY_CODE_TO_NAME = {
  'US': 'United States',
  'CA': 'Canada',
  'GB': 'United Kingdom',
  'DE': 'Germany',
  'FR': 'France',
  'JP': 'Japan',
  'AU': 'Australia',
  'BR': 'Brazil',
  'IN': 'India',
  'CN': 'China',
  'RU': 'Russia',
  'KR': 'South Korea',
  'MX': 'Mexico',
  'IT': 'Italy',
  'ES': 'Spain',
  'NL': 'Netherlands',
  'BE': 'Belgium',
  'CH': 'Switzerland',
  'AT': 'Austria',
  'SE': 'Sweden',
  'NO': 'Norway',
  'DK': 'Denmark',
  'FI': 'Finland',
  'PL': 'Poland',
  'PT': 'Portugal',
  'IE': 'Ireland',
  'NZ': 'New Zealand',
  'SG': 'Singapore',
  'HK': 'Hong Kong',
  'TW': 'Taiwan',
  'ZA': 'South Africa',
  'IL': 'Israel',
  'AE': 'United Arab Emirates',
  'SA': 'Saudi Arabia',
  'TR': 'Turkey',
  'GR': 'Greece',
  'CZ': 'Czech Republic',
  'HU': 'Hungary',
  'RO': 'Romania',
  'BG': 'Bulgaria',
  'HR': 'Croatia',
  'SI': 'Slovenia',
  'SK': 'Slovakia',
  'EE': 'Estonia',
  'LV': 'Latvia',
  'LT': 'Lithuania',
  'LU': 'Luxembourg',
  'MT': 'Malta',
  'CY': 'Cyprus',
  'IS': 'Iceland'
};

async function scrapeOpenAISupportedCountries() {
  try {
    console.log('🔍 Scraping OpenAI supported countries page...');
    
    // Try multiple approaches to get the data
    const approaches = [
      // Approach 1: Direct request with realistic headers
      async () => {
        return await axios.get(OPENAI_SUPPORT_URL, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            'Sec-Fetch-Dest': 'document',
            'Sec-Fetch-Mode': 'navigate',
            'Sec-Fetch-Site': 'none',
            'Cache-Control': 'max-age=0'
          },
          timeout: 20000
        });
      },
      
      // Approach 2: Try with different user agent
      async () => {
        return await axios.get(OPENAI_SUPPORT_URL, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive'
          },
          timeout: 20000
        });
      },
      
      // Approach 3: Try with mobile user agent
      async () => {
        return await axios.get(OPENAI_SUPPORT_URL, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9'
          },
          timeout: 20000
        });
      }
    ];

    let response = null;
    let lastError = null;

    for (let i = 0; i < approaches.length; i++) {
      try {
        console.log(`🔄 Trying approach ${i + 1}...`);
        response = await approaches[i]();
        if (response.status === 200) {
          console.log(`✅ Approach ${i + 1} successful!`);
          break;
        }
      } catch (error) {
        lastError = error;
        console.log(`❌ Approach ${i + 1} failed: ${error.message}`);
        // Wait a bit before trying next approach
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    if (!response || response.status !== 200) {
      throw lastError || new Error(`All approaches failed to access the page`);
    }

    const html = response.data.toLowerCase();
    console.log('✅ Successfully fetched OpenAI support page');

    // Extract supported countries from the HTML
    const supportedCountries = extractCountriesFromHTML(html);
    
    if (supportedCountries.length === 0) {
      console.warn('⚠️ No countries found in the support page. Using fallback method.');
      return await fallbackCountryDetection(html);
    }

    console.log(`📍 Found ${supportedCountries.length} supported countries:`, supportedCountries.map(c => c.name));
    return supportedCountries;

  } catch (error) {
    console.error('❌ Error scraping OpenAI support page:', error.message);
    
    // Fallback to known supported countries
    console.log('🔄 Using fallback supported countries list...');
    return [
      { code: 'US', name: 'United States' }
    ];
  }
}

function extractCountriesFromHTML(html) {
  const countries = [];
  
  // Common patterns to look for in the HTML
  const patterns = [
    // Look for country lists in various formats
    /(?:supported|available).*?countries?.*?:?\s*([^<]*(?:united states|usa|canada|uk|united kingdom|germany|france|japan|australia|brazil|india|spain|italy|netherlands|belgium|switzerland)[^<]*)/gi,
    // Look for bullet points or lists
    /(?:<li>|<p>|•|\*|\-)\s*([a-z\s]+(?:united states|usa|canada|uk|united kingdom|germany|france|japan|australia|brazil|india|spain|italy|netherlands|belgium|switzerland)[a-z\s]*)/gi,
    // Look for country names in general text
    /(united states|usa|canada|united kingdom|uk|germany|france|japan|australia|brazil|india|spain|italy|netherlands|belgium|switzerland|austria|sweden|norway|denmark|finland|poland|portugal|ireland|new zealand|singapore|hong kong|taiwan|south africa|israel|uae|united arab emirates|saudi arabia|turkey|greece)/gi
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(html)) !== null) {
      const text = match[1] || match[0];
      const foundCountries = parseCountriesFromText(text);
      
      for (const country of foundCountries) {
        if (!countries.find(c => c.code === country.code)) {
          countries.push(country);
        }
      }
    }
  }

  return countries;
}

function parseCountriesFromText(text) {
  const countries = [];
  const cleanText = text.toLowerCase().trim();
  
  // Split by common delimiters
  const parts = cleanText.split(/[,;|\n\r•\*\-]/);
  
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.length < 2) continue;
    
    // Check if this part contains a country name
    for (const [countryName, countryCode] of Object.entries(COUNTRY_NAME_TO_CODE)) {
      if (trimmed.includes(countryName)) {
        const fullName = COUNTRY_CODE_TO_NAME[countryCode] || countryName;
        countries.push({ code: countryCode, name: fullName });
        break;
      }
    }
  }
  
  return countries;
}

async function fallbackCountryDetection(html) {
  // If we can't parse the page properly, check for specific indicators
  const knownAvailable = [];
  
  // Check for mentions of specific countries
  if (html.includes('united states') || html.includes('usa')) {
    knownAvailable.push({ code: 'US', name: 'United States' });
  }
  
  if (html.includes('canada')) {
    knownAvailable.push({ code: 'CA', name: 'Canada' });
  }
  
  if (html.includes('united kingdom') || html.includes('uk')) {
    knownAvailable.push({ code: 'GB', name: 'United Kingdom' });
  }
  
  // Add more as needed based on what we find in the page
  
  return knownAvailable;
}

async function updateAvailabilityFromOpenAI() {
  try {
    console.log('🚀 Starting OpenAI availability update...');
    
    // Get supported countries from OpenAI
    const supportedCountries = await scrapeOpenAISupportedCountries();
    
    // Get all monitored countries
    const allMonitoredCountries = Object.entries(COUNTRY_CODE_TO_NAME);
    
    // Update database for all countries
    for (const [countryCode, countryName] of allMonitoredCountries) {
      const isSupported = supportedCountries.some(c => c.code === countryCode);
      
      try {
        await updateServiceStatus('sora-2', countryCode, countryName, isSupported);
        
        if (isSupported) {
          console.log(`✅ ${countryName} (${countryCode}) - Available`);
        } else {
          console.log(`❌ ${countryName} (${countryCode}) - Not Available`);
        }
      } catch (error) {
        console.error(`Error updating ${countryCode}:`, error.message);
      }
    }
    
    console.log('✅ OpenAI availability update completed!');
    return supportedCountries;
    
  } catch (error) {
    console.error('❌ Error in OpenAI availability update:', error.message);
    throw error;
  }
}

module.exports = {
  scrapeOpenAISupportedCountries,
  updateAvailabilityFromOpenAI,
  COUNTRY_CODE_TO_NAME
};