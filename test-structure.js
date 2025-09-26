// Simple test to verify application structure
const fs = require('fs');
const path = require('path');

console.log('Verifying Trivy GUI App structure...');

const requiredFiles = [
  'package.json',
  'main.js',
  'preload.js',
  'index.html',
  'renderer.js',
  'styles.css',
  'dashboard.html',
  'dashboard.js',
  'dashboard.css',
  'README.md',
  'GETTING_STARTED.md'
];

const missingFiles = [];

requiredFiles.forEach(file => {
  if (!fs.existsSync(path.join(__dirname, file))) {
    missingFiles.push(file);
  }
});

if (missingFiles.length === 0) {
  console.log('✅ All required files are present');
} else {
  console.log('❌ Missing files:', missingFiles);
}

// Check if assets directory exists
if (fs.existsSync(path.join(__dirname, 'assets'))) {
  console.log('✅ Assets directory exists');
} else {
  console.log('❌ Assets directory is missing');
}

console.log('Structure verification complete.');