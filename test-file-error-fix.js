// Test script for the file error fix
const fs = require('fs');
const path = require('path');

console.log('Testing file error fix for Trivy GUI app...');

// Check if the server.js file has been updated correctly
const serverJsPath = path.join(__dirname, 'server.js');
const serverJsContent = fs.readFileSync(serverJsPath, 'utf8');

if (serverJsContent.includes('fs.access')) {
    console.log('✓ Server-side file existence check implemented');
} else {
    console.log('✗ Server-side file existence check not implemented properly');
}

if (serverJsContent.includes('ENOENT') && serverJsContent.includes('trivy-output')) {
    console.log('✓ Server-side ENOENT error handling for trivy-output files added');
} else {
    console.log('✗ Server-side ENOENT error handling for trivy-output files not added');
}

if (serverJsContent.includes('fs.unlink(tempOutputFile).catch')) {
    console.log('✓ Server-side robust file cleanup with error handling implemented');
} else {
    console.log('✗ Server-side robust file cleanup with error handling not implemented');
}

console.log('Test completed.');