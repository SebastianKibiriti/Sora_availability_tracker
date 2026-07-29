#!/usr/bin/env node

const { updateServiceStatus, initDatabase } = require('../database');
const { COUNTRY_CODE_TO_NAME } = require('../services/openai-scraper');

// Based on the OpenAI support page as of December 2024
// Update this list when new countries are added
const OFFICIALLY_SUPPORTED_COUNTRIES = [
  'US', // United States - confirmed available
  // Add more countries here as they become officially supported
  // Check: https://help.openai.com/en/articles/12461230-sora-app-and-sora-2-supported-countries
];

async function updateCountriesManually() {
  console.log('🔄 Updating countries based on known official support...');
  console.log('📋 Source: https://help.openai.com/en/articles/12461230-sora-app-and-sora-2-supported-countries');
  console.log('');
  
  // Initialize database
  initDatabase();
  
  try {
    // Update all monitored countries
    const allCountries = Object.entries(COUNTRY_CODE_TO_NAME);
    
    for (const [countryCode, countryName] of allCountries) {
      const isSupported = OFFICIALLY_SUPPORTED_COUNTRIES.includes(countryCode);
      
      await updateServiceStatus('sora-2', countryCode, countryName, isSupported);
      
      if (isSupported) {
        console.log(`✅ ${countryName} (${countryCode}) - Available`);
      } else {
        console.log(`❌ ${countryName} (${countryCode}) - Not Available`);
      }
    }
    
    console.log('');
    console.log('📊 Summary:');
    console.log(`✅ ${OFFICIALLY_SUPPORTED_COUNTRIES.length} countries marked as supported`);
    console.log(`❌ ${allCountries.length - OFFICIALLY_SUPPORTED_COUNTRIES.length} countries marked as not available`);
    console.log('');
    console.log('💡 To add more supported countries:');
    console.log('   1. Check the OpenAI support page for updates');
    console.log('   2. Edit scripts/manual-country-update.js');
    console.log('   3. Add country codes to OFFICIALLY_SUPPORTED_COUNTRIES array');
    console.log('   4. Run this script again');
    
  } catch (error) {
    console.error('❌ Error during update:', error.message);
    process.exit(1);
  }
  
  console.log('✅ Manual update completed successfully!');
  process.exit(0);
}

// If run directly
if (require.main === module) {
  updateCountriesManually().catch(error => {
    console.error('❌ Unexpected error:', error);
    process.exit(1);
  });
}

module.exports = {
  updateCountriesManually,
  OFFICIALLY_SUPPORTED_COUNTRIES
};