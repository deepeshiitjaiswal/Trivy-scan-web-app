// Test script to verify container runtime support
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function testContainerRuntimes() {
  console.log('Testing container runtime support...');
  
  // Test Docker
  try {
    const { stdout: dockerVersion } = await execPromise('docker --version');
    console.log('✅ Docker is available:', dockerVersion.trim());
    
    try {
      const { stdout: dockerInfo } = await execPromise('docker info');
      console.log('✅ Docker daemon is running');
    } catch (error) {
      console.log('❌ Docker daemon is not running:', error.message);
    }
  } catch (error) {
    console.log('ℹ️  Docker is not available:', error.message);
  }
  
  // Test Podman
  try {
    const { stdout: podmanVersion } = await execPromise('podman --version');
    console.log('✅ Podman is available:', podmanVersion.trim());
    
    try {
      const { stdout: podmanInfo } = await execPromise('podman info');
      console.log('✅ Podman daemon is running');
    } catch (error) {
      console.log('❌ Podman daemon is not running:', error.message);
    }
  } catch (error) {
    console.log('ℹ️  Podman is not available:', error.message);
  }
  
  // Test which one is preferred
  try {
    const { stdout: dockerCheck } = await execPromise('docker --version');
    console.log('✅ Application will prefer Docker (available first)');
  } catch (error) {
    try {
      const { stdout: podmanCheck } = await execPromise('podman --version');
      console.log('✅ Application will use Podman (Docker not available)');
    } catch (error) {
      console.log('❌ Neither Docker nor Podman is available');
    }
  }
}

testContainerRuntimes();