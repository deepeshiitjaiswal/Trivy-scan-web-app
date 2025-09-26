// Test script to verify Docker connection
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const Docker = require('dockerode');

async function testDocker() {
  console.log('Testing Docker installation and connection...');
  
  try {
    // Test if Docker CLI is available
    const { stdout: version } = await execPromise('docker --version');
    console.log('✅ Docker CLI is available:', version.trim());
  } catch (error) {
    console.log('❌ Docker CLI is not available:', error.message);
    return;
  }
  
  try {
    // Test if Docker daemon is running via CLI
    const { stdout: info } = await execPromise('docker info');
    console.log('✅ Docker daemon is accessible via CLI');
  } catch (error) {
    console.log('❌ Docker daemon is not accessible via CLI:', error.message);
  }
  
  try {
    // Test Dockerode connection
    const docker = new Docker();
    await docker.ping();
    console.log('✅ Dockerode can connect to Docker daemon');
  } catch (error) {
    console.log('❌ Dockerode cannot connect to Docker daemon:', error.message);
    
    // Try alternative connection methods
    const socketPaths = [
      '/var/run/docker.sock',
      '/run/docker.sock'
    ];
    
    for (const socketPath of socketPaths) {
      try {
        const docker = new Docker({ socketPath });
        await docker.ping();
        console.log(`✅ Dockerode can connect via ${socketPath}`);
        break;
      } catch (socketError) {
        console.log(`❌ Dockerode cannot connect via ${socketPath}:`, socketError.message);
      }
    }
  }
  
  try {
    // Test listing images
    const { stdout: images } = await execPromise('docker images --format "table {{.Repository}}:{{.Tag}}\t{{.ID}}\t{{.CreatedAt}}\t{{.Size}}" | head -n 5');
    console.log('✅ Docker images can be listed');
    console.log('Sample of images:');
    console.log(images);
  } catch (error) {
    console.log('❌ Unable to list Docker images:', error.message);
  }
}

testDocker();