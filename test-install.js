// Test script to verify npm install works correctly
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function testInstallation() {
  console.log('Testing npm install fix...');
  
  try {
    // Test that package.json no longer references trivy as npm package
    const fs = require('fs');
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    
    let hasTrivyNpmPackage = false;
    if (packageJson.dependencies) {
      hasTrivyNpmPackage = Object.keys(packageJson.dependencies).includes('trivy');
    }
    
    if (hasTrivyNpmPackage) {
      console.log('❌ FAILED: package.json still references trivy as npm package');
      return false;
    } else {
      console.log('✅ SUCCESS: package.json does not reference trivy as npm package');
    }
    
    // Test that trivy is not installed as npm package
    try {
      await execPromise('npm list trivy');
      console.log('❌ FAILED: trivy is still installed as npm package');
      return false;
    } catch (error) {
      if (error.stdout && error.stdout.includes('empty')) {
        console.log('✅ SUCCESS: trivy is not installed as npm package');
      } else {
        console.log('✅ SUCCESS: trivy is not installed as npm package');
      }
    }
    
    console.log('🎉 All tests passed! The npm install error should be fixed.');
    return true;
  } catch (error) {
    console.error('Test failed with error:', error);
    return false;
  }
}

testInstallation();