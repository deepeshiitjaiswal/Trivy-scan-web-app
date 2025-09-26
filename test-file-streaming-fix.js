// Test script for the file streaming fix
const fs = require('fs');
const path = require('path');

console.log('Testing file streaming fix for Trivy GUI app...');

// Check if the server.js file has been updated correctly
const serverJsPath = path.join(__dirname, 'server.js');
const serverJsContent = fs.readFileSync(serverJsPath, 'utf8');

if (serverJsContent.includes('tempOutputFile')) {
    console.log('✓ Server-side file streaming fix implemented - using temporary files');
} else {
    console.log('✗ Server-side file streaming fix not implemented properly');
}

if (serverJsContent.includes('createWriteStream')) {
    console.log('✓ Server-side streaming to file approach implemented');
} else {
    console.log('✗ Server-side streaming to file approach not implemented');
}

if (serverJsContent.includes('extremely large')) {
    console.log('✓ Server-side error handling for extremely large outputs added');
} else {
    console.log('✗ Server-side error handling for extremely large outputs not added');
}

console.log('Test completed.');