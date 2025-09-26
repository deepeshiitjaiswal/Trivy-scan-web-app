// All of the Node.js APIs are available in the preload process.
// It has the same sandbox as a Chrome extension.
const { contextBridge, ipcRenderer } = require('electron');

// As an example, here we use the exposeInMainWorld API to expose the browsers
// and node versions to the main window.
// They'll be accessible at "window.versions".
process.once('loaded', () => {
  contextBridge.exposeInMainWorld('versions', {
    node: () => process.versions.node,
    chrome: () => process.versions.chrome,
    electron: () => process.versions.electron
  });
  
  contextBridge.exposeInMainWorld('api', {
    getLocalImages: () => ipcRenderer.invoke('get-local-images'),
    getGCPImages: (projectId) => ipcRenderer.invoke('get-gcp-images', projectId),
    getECRImages: (region, registryId) => ipcRenderer.invoke('get-ecr-images', region, registryId),
    scanImage: (imageName) => ipcRenderer.invoke('scan-image', imageName),
    runTrivyScan: (imageName) => ipcRenderer.invoke('run-trivy-scan', imageName),
    exportReport: (reportData) => ipcRenderer.invoke('export-report', reportData),
    showDashboard: (reportData) => ipcRenderer.invoke('show-dashboard', reportData)
  });
  
  // For receiving data in dashboard
  contextBridge.exposeInMainWorld('apiReceive', {
    onDashboardData: (callback) => ipcRenderer.on('dashboard-data', callback)
  });
});