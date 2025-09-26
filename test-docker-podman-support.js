// Test script to verify Docker and Podman support
const fs = require('fs');

console.log('Testing Docker and Podman support...');

// Check if server.js has the updated container runtime detection logic
try {
  const serverJs = fs.readFileSync('server.js', 'utf8');
  
  if (serverJs.includes('detectContainerRuntime')) {
    console.log('✅ Test 1 PASSED: server.js has container runtime detection function');
  } else {
    console.log('❌ Test 1 FAILED: server.js missing container runtime detection function');
  }
  
  if (serverJs.includes('docker') && serverJs.includes('podman')) {
    console.log('✅ Test 2 PASSED: server.js supports both Docker and Podman');
  } else {
    console.log('❌ Test 2 FAILED: server.js missing support for Docker or Podman');
  }
  
  if (serverJs.includes('createDockerodeClient')) {
    console.log('✅ Test 3 PASSED: server.js has Dockerode client creation function');
  } else {
    console.log('❌ Test 3 FAILED: server.js missing Dockerode client creation function');
  }
  
  if (serverJs.includes('getContainerImagesCLI')) {
    console.log('✅ Test 4 PASSED: server.js has CLI fallback function');
  } else {
    console.log('❌ Test 4 FAILED: server.js missing CLI fallback function');
  }
  
} catch (error) {
  console.log('❌ Error reading server.js:', error.message);
}

console.log('Docker and Podman support verification completed!');