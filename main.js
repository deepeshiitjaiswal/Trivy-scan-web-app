const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const Docker = require('dockerode');
const AWS = require('aws-sdk');
const { ContainerAnalysisClient } = require('@google-cloud/containeranalysis');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const fs = require('fs').promises;

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
// Make this optional to avoid errors when the module isn't installed
let electronSquirrelStartup = null;
try {
  electronSquirrelStartup = require('electron-squirrel-startup');
} catch (error) {
  console.log('electron-squirrel-startup not found, skipping Windows installer shortcuts');
}

if (electronSquirrelStartup) {
  if (electronSquirrelStartup) {
    app.quit();
  }
}

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false
    },
  });

  // and load the index.html of the app.
  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Open the DevTools.
  mainWindow.webContents.openDevTools();
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', createWindow);

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.

// IPC handlers for communication between main and renderer processes
ipcMain.handle('get-local-images', async () => {
  try {
    const docker = new Docker();
    const images = await docker.listImages();
    return images.map(image => ({
      id: image.Id,
      name: image.RepoTags ? image.RepoTags[0] : '<none>',
      created: new Date(image.Created * 1000).toLocaleString(),
      size: (image.Size / 1024 / 1024).toFixed(2) + ' MB'
    }));
  } catch (error) {
    console.error('Error fetching local images:', error);
    
    // Provide more specific error messages
    if (error.code === 'EACCES') {
      return { error: 'Permission denied accessing Docker. Please ensure Docker is running and you have the necessary permissions.' };
    } else if (error.code === 'ENOENT') {
      return { error: 'Docker not found. Please install Docker and ensure it\'s running.' };
    } else if (error.message && error.message.includes('connect')) {
      return { error: 'Could not connect to Docker daemon. Please ensure Docker is running.' };
    }
    
    return { error: 'Error fetching local images: ' + error.message };
  }
});

// Handler for GCP images
ipcMain.handle('get-gcp-images', async (event, projectId) => {
  try {
    // This would connect to GCP Container Registry
    // For now, returning mock data
    return [
      { id: 'gcp-image-1', name: 'gcr.io/my-project/app:v1.0', created: '2023-01-15', size: '120 MB' },
      { id: 'gcp-image-2', name: 'gcr.io/my-project/api:v2.1', created: '2023-02-20', size: '85 MB' }
    ];
  } catch (error) {
    console.error('Error fetching GCP images:', error);
    return { error: error.message };
  }
});

// Handler for ECR images
ipcMain.handle('get-ecr-images', async (event, region, registryId) => {
  try {
    // This would connect to AWS ECR
    // For now, returning mock data
    return [
      { id: 'ecr-image-1', name: '123456789012.dkr.ecr.us-east-1.amazonaws.com/my-app:latest', created: '2023-03-10', size: '150 MB' },
      { id: 'ecr-image-2', name: '123456789012.dkr.ecr.us-east-1.amazonaws.com/my-api:v1.2', created: '2023-03-15', size: '95 MB' }
    ];
  } catch (error) {
    console.error('Error fetching ECR images:', error);
    return { error: error.message };
  }
});

ipcMain.handle('scan-image', async (event, imageName) => {
  try {
    // In a real implementation, we would call Trivy here
    // For now, returning mock data
    return {
      vulnerabilities: [
        { severity: 'HIGH', id: 'CVE-2021-1234', pkgName: 'openssl', installedVersion: '1.0.2', fixedVersion: '1.0.5' },
        { severity: 'MEDIUM', id: 'CVE-2021-5678', pkgName: 'curl', installedVersion: '7.68.0', fixedVersion: '7.70.0' },
        { severity: 'LOW', id: 'CVE-2021-9012', pkgName: 'libxml2', installedVersion: '2.9.4', fixedVersion: '2.9.10' }
      ],
      imageName: imageName
    };
  } catch (error) {
    console.error('Error scanning image:', error);
    return { error: error.message };
  }
});

// Handler to run actual Trivy scan
ipcMain.handle('run-trivy-scan', async (event, imageName) => {
  try {
    // Check if Trivy is installed
    await execPromise('trivy --version');
    
    // Run Trivy scan and get JSON output
    const { stdout } = await execPromise(`trivy image --format json --quiet ${imageName}`);
    const scanResults = JSON.parse(stdout);
    
    // Process results for our UI
    const vulnerabilities = [];
    if (scanResults.Results) {
      scanResults.Results.forEach(result => {
        if (result.Vulnerabilities) {
          result.Vulnerabilities.forEach(vuln => {
            vulnerabilities.push({
              severity: vuln.Severity,
              id: vuln.VulnerabilityID,
              pkgName: vuln.PkgName,
              installedVersion: vuln.InstalledVersion,
              fixedVersion: vuln.FixedVersion || 'None'
            });
          });
        }
      });
    }
    
    return {
      vulnerabilities: vulnerabilities,
      imageName: imageName,
      rawResults: scanResults
    };
  } catch (error) {
    console.error('Error running Trivy scan:', error);
    
    // Check if the error is due to Trivy not being installed
    if (error.message.includes('not found') || error.message.includes('not recognized')) {
      return { 
        error: 'Trivy is not installed or not in PATH. Please install Trivy from https://aquasecurity.github.io/trivy/ and ensure it\'s in your system PATH.' 
      };
    }
    
    // Check if the error is due to Docker not running
    if (error.message.includes('connect') || error.message.includes('daemon')) {
      return { 
        error: 'Could not connect to Docker daemon. Please ensure Docker is running.' 
      };
    }
    
    return { error: error.message };
  }
});

// Handler to export report
ipcMain.handle('export-report', async (event, reportData) => {
  try {
    // Show save dialog
    const { filePath } = await dialog.showSaveDialog({
      title: 'Save Vulnerability Report',
      defaultPath: `${reportData.imageName.replace(/[\/:]/g, '_')}_report.json`,
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (!filePath) return { canceled: true };
    
    // Write report to file
    await fs.writeFile(filePath, JSON.stringify(reportData, null, 2));
    
    return { success: true, filePath };
  } catch (error) {
    console.error('Error exporting report:', error);
    return { error: error.message };
  }
});

// Handler to show dashboard
ipcMain.handle('show-dashboard', async (event, reportData) => {
  try {
    // Create a new window for the dashboard
    const dashboardWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        nodeIntegration: true,
        contextIsolation: false
      }
    });
    
    // Load the dashboard HTML file
    dashboardWindow.loadFile(path.join(__dirname, 'dashboard.html'));
    
    // Send data to dashboard when it's ready
    dashboardWindow.webContents.once('dom-ready', () => {
      dashboardWindow.webContents.send('dashboard-data', reportData);
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error showing dashboard:', error);
    return { error: error.message };
  }
});