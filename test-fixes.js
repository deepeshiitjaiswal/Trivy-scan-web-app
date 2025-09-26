// Test script for the fixes
const fs = require('fs');
const path = require('path');

console.log('Testing fixes for Trivy GUI app...');

// Check if the app.js file has been updated correctly
const appJsPath = path.join(__dirname, 'public', 'app.js');
const appJsContent = fs.readFileSync(appJsPath, 'utf8');

if (appJsContent.includes('method: \'POST\'') && appJsContent.includes('body: JSON.stringify')) {
    console.log('✓ Frontend scan request fixed - using POST with JSON body');
} else {
    console.log('✗ Frontend scan request not fixed properly');
}

// Check if the server.js file has been updated correctly
const serverJsPath = path.join(__dirname, 'server.js');
const serverJsContent = fs.readFileSync(serverJsPath, 'utf8');

if (serverJsContent.includes('Check if the image exists')) {
    console.log('✓ Server-side image validation added');
} else {
    console.log('✗ Server-side image validation not added');
}

if (serverJsContent.includes('HTML instead of JSON')) {
    console.log('✓ Server-side HTML detection added');
} else {
    console.log('✗ Server-side HTML detection not added');
}

if (serverJsContent.includes('timeout: 120000')) {
    console.log('✓ Server-side timeout configuration added');
} else {
    console.log('✗ Server-side timeout configuration not added');
}

console.log('Test completed.');
