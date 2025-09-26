// Test script to verify web application structure
const fs = require('fs');
const path = require('path');

console.log('Testing web application structure...');

const requiredFiles = [
  'package.json',
  'server.js',
  'public/index.html',
  'public/styles.css',
  'public/app.js',
  'webpack.config.js',
  'README.md'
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

// Check if package.json has the correct dependencies
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  const requiredDeps = ['express', 'dockerode', 'trivy'];
  const missingDeps = [];
  
  requiredDeps.forEach(dep => {
    // Note: trivy is not an npm package, so we won't check for it
    if (dep !== 'trivy' && (!packageJson.dependencies || !packageJson.dependencies[dep])) {
      missingDeps.push(dep);
    }
  });
  
  if (missingDeps.length === 0) {
    console.log('✅ All required npm dependencies are present');
  } else {
    console.log('❌ Missing npm dependencies:', missingDeps);
  }
  
  // Check if scripts are defined
  if (packageJson.scripts && packageJson.scripts.start) {
    console.log('✅ Start script is defined');
  } else {
    console.log('❌ Start script is missing');
  }
} catch (error) {
  console.log('❌ Error reading package.json:', error.message);
}

console.log('Web application structure verification complete.');