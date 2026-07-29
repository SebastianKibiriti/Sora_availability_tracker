#!/usr/bin/env node

const { updateAvailabilityFromOpenAI } = require('../services/openai-scraper');
const { initDatabase } = require('../database');

async function main() {
  console.log('🚀 Starting OpenAI official availability update...');
  console.log('📋 Source: https://help.openai.com/en/articles/12461230-sora-app-and-sora-2-supported-countries');
  console.log('');
  
  // Initialize database
  initDatabase();
  
  try {
    // Update from OpenAI's official page
    const supportedCountries = await updateAvailabilityFromOpenAI();
    
    console.log('');
    console.log('📊 Summary:');
    console.log(`✅ ${supportedCountries.length} countries found as supported`);
    console.log('🔄 Database updated with latest official information');
    console.log('');
    console.log('💡 Tip: Run "npm start" and visit http://localhost:3000 to see the updated status');
    
  } catch (error) {
    console.error('❌ Error during update:', error.message);
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('- Check your internet connection');
    console.log('- The OpenAI support page might be temporarily unavailable');
    console.log('- Try running the command again in a few minutes');
    process.exit(1);
  }
  
  console.log('✅ Update completed successfully!');
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});