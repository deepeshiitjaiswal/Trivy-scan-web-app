// Test script to verify forge config fix
const fs = require('fs');

console.log('Testing forge config fix...');

// Check if forge.config.js exists and doesn't reference the missing plugin
try {
  const forgeConfig = fs.readFileSync('forge.config.js', 'utf8');
  
  if (forgeConfig.includes('@electron-forge/plugin-auto-unpack-natives')) {
    console.log('❌ FAILED: forge.config.js still references the missing plugin');
    process.exit(1);
  } else {
    console.log('✅ SUCCESS: forge.config.js does not reference the missing plugin');
  }
  
  // Check if the plugins section is removed
  if (forgeConfig.includes('plugins:')) {
    console.log('❌ FAILED: forge.config.js still has a plugins section');
    process.exit(1);
  } else {
    console.log('✅ SUCCESS: forge.config.js plugins section removed');
  }
  
  console.log('🎉 Forge config fix verification passed!');
} catch (error) {
  console.error('Error reading forge.config.js:', error);
  process.exit(1);
}

// Check package.json for proper electron-forge dependencies
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  const requiredDeps = [
    '@electron-forge/cli',
    '@electron-forge/maker-deb',
    '@electron-forge/maker-rpm',
    '@electron-forge/maker-squirrel',
    '@electron-forge/maker-zip'
  ];
  
  let missingDeps = [];
  for (const dep of requiredDeps) {
    if (!packageJson.devDependencies || !packageJson.devDependencies[dep]) {
      missingDeps.push(dep);
    }
  }
  
  if (missingDeps.length > 0) {
    console.log('❌ FAILED: Missing required Electron Forge dependencies:', missingDeps);
    process.exit(1);
  } else {
    console.log('✅ SUCCESS: All required Electron Forge dependencies present');
  }
  
  console.log('🎉 All tests passed! The Electron Forge error should be fixed.');
} catch (error) {
  console.error('Error reading package.json:', error);
  process.exit(1);
}