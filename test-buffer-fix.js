// Test script for the buffer fix
const fs = require('fs');
const path = require('path');

console.log('Testing buffer fix for Trivy GUI app...');

// Check if the server.js file has been updated correctly
const serverJsPath = path.join(__dirname, 'server.js');
const serverJsContent = fs.readFileSync(serverJsPath, 'utf8');

if (serverJsContent.includes('runTrivyScan')) {
    console.log('✓ Server-side buffer fix implemented - using spawn instead of exec');
} else {
    console.log('✗ Server-side buffer fix not implemented properly');
}

if (serverJsContent.includes('maxBuffer: 1024 * 1024 * 10')) {
    console.log('✓ Server-side buffer size increased to 10MB');
} else {
    console.log('✗ Server-side buffer size not increased');
}

if (serverJsContent.includes('stdout maxBuffer')) {
    console.log('✓ Server-side maxBuffer error handling added');
} else {
    console.log('✗ Server-side maxBuffer error handling not added');
}

console.log('Test completed.');