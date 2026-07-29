#!/usr/bin/env node

const { checkSoraAvailability } = require('../services/availability-checker');
const { initDatabase } = require('../database');

async function main() {
  console.log('🔍 Starting manual availability check...');
  
  // Initialize database
  initDatabase();
  
  // Run the check
  await checkSoraAvailability();
  
  console.log('✅ Availability check completed!');
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Error during availability check:', error);
  process.exit(1);
});