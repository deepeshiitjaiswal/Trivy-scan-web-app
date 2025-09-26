// Test script to verify API exposure
console.log('Testing API exposure...');

// This would normally run in the renderer process
// For testing purposes, we'll simulate what happens in the browser

console.log('Window object keys:', Object.keys(window || {}));
console.log('API object:', window && window.api);

if (window && window.api) {
  console.log('API methods available:', Object.keys(window.api));
  
  if (typeof window.api.getLocalImages === 'function') {
    console.log('✅ getLocalImages method is available');
  } else {
    console.log('❌ getLocalImages method is NOT available');
  }
} else {
  console.log('❌ API object is NOT available');
}

console.log('Test completed.');