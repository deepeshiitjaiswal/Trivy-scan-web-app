// Test script to verify Docker installation
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function testDocker() {
  console.log('Testing Docker installation...');
  
  try {
    // Test if Docker is installed
    const { stdout: version } = await execPromise('docker --version');
    console.log('✅ Docker is installed:', version.trim());
  } catch (error) {
    console.log('❌ Docker is not installed or not in PATH');
    console.log('Error:', error.message);
    return;
  }
  
  try {
    // Test if Docker daemon is running
    const { stdout: info } = await execPromise('docker info');
    console.log('✅ Docker daemon is running');
  } catch (error) {
    console.log('❌ Docker daemon is not running');
    console.log('Error:', error.message);
  }
  
  try {
    // Test listing images
    const { stdout: images } = await execPromise('docker images --format "table {{.Repository}}:{{.Tag}}\t{{.ID}}\t{{.CreatedAt}}\t{{.Size}}"');
    console.log('✅ Docker images can be listed');
    console.log('Sample of images:');
    console.log(images.split('\n').slice(0, 5).join('\n'));
  } catch (error) {
    console.log('❌ Unable to list Docker images');
    console.log('Error:', error.message);
  }
}

testDocker();