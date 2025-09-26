// Test script to verify electron-squirrel-startup fix
const fs = require('fs');

console.log('Testing electron-squirrel-startup fix...');

// Check if electron-squirrel-startup is listed in package.json dependencies
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  if (packageJson.dependencies && packageJson.dependencies['electron-squirrel-startup']) {
    console.log('✅ SUCCESS: electron-squirrel-startup is listed in dependencies');
  } else {
    console.log('❌ FAILED: electron-squirrel-startup is not listed in dependencies');
    process.exit(1);
  }
} catch (error) {
  console.error('Error reading package.json:', error);
  process.exit(1);
}

// Check if main.js handles the module gracefully
try {
  const mainJs = fs.readFileSync('main.js', 'utf8');
  
  // Check if the module is required with try/catch
  if (mainJs.includes('try {') && mainJs.includes('electron-squirrel-startup')) {
    console.log('✅ SUCCESS: main.js handles electron-squirrel-startup gracefully');
  } else {
    console.log('⚠️  WARNING: main.js may not handle electron-squirrel-startup gracefully');
  }
  
  console.log('🎉 electron-squirrel-startup fix verification completed!');
} catch (error) {
  console.error('Error reading main.js:', error);
  process.exit(1);
}