// Renderer process logic
document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const localImagesBtn = document.getElementById('local-images-btn');
    const gcpBtn = document.getElementById('gcp-btn');
    const ecrBtn = document.getElementById('ecr-btn');
    const refreshBtn = document.getElementById('refresh-btn');
    const scanBtn = document.getElementById('scan-btn');
    const imagesList = document.getElementById('images-list');
    const scanResults = document.getElementById('scan-results');
    const vulnerabilitiesList = document.getElementById('vulnerabilities-list');
    
    // State variables
    let selectedImages = [];
    let currentImages = [];
    let currentSource = 'local';
    
    // Initialize the app
    initApp();
    
    // Event listeners
    localImagesBtn.addEventListener('click', () => switchSource('local'));
    gcpBtn.addEventListener('click', () => switchSource('gcp'));
    ecrBtn.addEventListener('click', () => switchSource('ecr'));
    refreshBtn.addEventListener('click', refreshImages);
    scanBtn.addEventListener('click', scanSelectedImages);
    
    // Initialize the application
    async function initApp() {
        // Check if API is available, if not wait a bit and try again
        if (typeof window.api === 'undefined') {
            console.log('API not yet available, waiting...');
            imagesList.innerHTML = '<p>Initializing API... Please wait.</p>';
            
            // Wait for API to be available
            let attempts = 0;
            const maxAttempts = 10;
            
            const checkApi = setInterval(() => {
                attempts++;
                if (typeof window.api !== 'undefined') {
                    clearInterval(checkApi);
                    loadLocalImages();
                } else if (attempts >= maxAttempts) {
                    clearInterval(checkApi);
                    imagesList.innerHTML = '<p>Error: API not available. Please restart the application.</p>';
                }
            }, 500);
        } else {
            await loadLocalImages();
        }
    }
    
    // Switch between image sources
    function switchSource(source) {
        currentSource = source;
        
        // Update active button
        localImagesBtn.classList.toggle('active', source === 'local');
        gcpBtn.classList.toggle('active', source === 'gcp');
        ecrBtn.classList.toggle('active', source === 'ecr');
        
        // Load images based on source
        if (source === 'local') {
            loadLocalImages();
        } else if (source === 'gcp') {
            loadGCPImages();
        } else if (source === 'ecr') {
            loadECRImages();
        }
    }
    
    // Load local Docker images
    async function loadLocalImages() {
        try {
            // Check if API is available
            if (typeof window.api === 'undefined' || typeof window.api.getLocalImages !== 'function') {
                imagesList.innerHTML = '<p>Error: API not properly initialized. Please restart the application.</p>';
                return;
            }
            
            imagesList.innerHTML = '<p>Loading local images...</p>';
            const images = await window.api.getLocalImages();
            currentImages = images;
            renderImages(images);
        } catch (error) {
            imagesList.innerHTML = `<p>Error loading images: ${error.message}</p>`;
        }
    }
    
    // Load GCP images
    async function loadGCPImages() {
        imagesList.innerHTML = `
            <div class="setup-message">
                <h3>GCP Artifact Registry Integration</h3>
                <p>To connect to GCP Artifact Registry:</p>
                <ol>
                    <li>Ensure you have Google Cloud SDK installed</li>
                    <li>Authenticate with: <code>gcloud auth login</code></li>
                    <li>Set your project: <code>gcloud config set project YOUR_PROJECT_ID</code></li>
                </ol>
                <div class="form-group">
                    <label for="gcp-project-id">Project ID:</label>
                    <input type="text" id="gcp-project-id" placeholder="your-gcp-project-id">
                </div>
                <button id="connect-gcp-btn">Connect to GCP</button>
            </div>
        `;
        
        document.getElementById('connect-gcp-btn').addEventListener('click', async () => {
            const projectId = document.getElementById('gcp-project-id').value;
            if (!projectId) {
                alert('Please enter a Project ID');
                return;
            }
            
            try {
                // Check if API is available
                if (typeof window.api === 'undefined' || typeof window.api.getGCPImages !== 'function') {
                    imagesList.innerHTML = '<p>Error: API not properly initialized.</p>';
                    return;
                }
                
                imagesList.innerHTML = '<p>Connecting to GCP...</p>';
                const images = await window.api.getGCPImages(projectId);
                currentImages = images;
                renderImages(images);
            } catch (error) {
                imagesList.innerHTML = `<p>Error connecting to GCP: ${error.message}</p>`;
            }
        });
    }
    
    // Load ECR images
    async function loadECRImages() {
        imagesList.innerHTML = `
            <div class="setup-message">
                <h3>Amazon ECR Integration</h3>
                <p>To connect to Amazon ECR:</p>
                <ol>
                    <li>Ensure you have AWS CLI installed</li>
                    <li>Configure credentials: <code>aws configure</code></li>
                    <li>Or set environment variables: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY</li>
                </ol>
                <div class="form-group">
                    <label for="ecr-region">Region:</label>
                    <input type="text" id="ecr-region" placeholder="us-east-1">
                </div>
                <div class="form-group">
                    <label for="ecr-registry-id">Registry ID (optional):</label>
                    <input type="text" id="ecr-registry-id" placeholder="123456789012">
                </div>
                <button id="connect-ecr-btn">Connect to ECR</button>
            </div>
        `;
        
        document.getElementById('connect-ecr-btn').addEventListener('click', async () => {
            const region = document.getElementById('ecr-region').value;
            const registryId = document.getElementById('ecr-registry-id').value;
            
            if (!region) {
                alert('Please enter a region');
                return;
            }
            
            try {
                // Check if API is available
                if (typeof window.api === 'undefined' || typeof window.api.getECRImages !== 'function') {
                    imagesList.innerHTML = '<p>Error: API not properly initialized.</p>';
                    return;
                }
                
                imagesList.innerHTML = '<p>Connecting to ECR...</p>';
                const images = await window.api.getECRImages(region, registryId);
                currentImages = images;
                renderImages(images);
            } catch (error) {
                imagesList.innerHTML = `<p>Error connecting to ECR: ${error.message}</p>`;
            }
        });
    }
    
    // Render images in the UI
    function renderImages(images) {
        if (images && images.error) {
            imagesList.innerHTML = `<p>Error: ${images.error}</p>`;
            return;
        }
        
        if (!images || images.length === 0) {
            imagesList.innerHTML = '<p>No images found. Please pull some images or connect to a registry.</p>';
            return;
        }
        
        imagesList.innerHTML = '';
        images.forEach((image, index) => {
            const imageElement = document.createElement('div');
            imageElement.className = 'image-item';
            imageElement.dataset.index = index;
            
            imageElement.innerHTML = `
                <input type="checkbox" class="image-checkbox" id="img-${index}">
                <div class="image-info">
                    <div class="image-name">${image.name}</div>
                    <div class="image-details">
                        <span>ID: ${image.id.substring(0, 12) || image.id}</span>
                        <span>Created: ${image.created}</span>
                        <span>Size: ${image.size}</span>
                    </div>
                </div>
            `;
            
            imageElement.addEventListener('click', (e) => {
                if (e.target.type !== 'checkbox') {
                    const checkbox = imageElement.querySelector('.image-checkbox');
                    checkbox.checked = !checkbox.checked;
                }
                updateSelection();
            });
            
            const checkbox = imageElement.querySelector('.image-checkbox');
            checkbox.addEventListener('change', updateSelection);
            
            imagesList.appendChild(imageElement);
        });
        
        updateSelection();
    }
    
    // Update selection state
    function updateSelection() {
        const checkboxes = document.querySelectorAll('.image-checkbox');
        selectedImages = [];
        
        checkboxes.forEach((checkbox, index) => {
            if (checkbox.checked) {
                selectedImages.push(currentImages[index]);
            }
        });
        
        scanBtn.disabled = selectedImages.length === 0;
    }
    
    // Refresh images
    function refreshImages() {
        if (currentSource === 'local') {
            loadLocalImages();
        } else if (currentSource === 'gcp') {
            loadGCPImages();
        } else if (currentSource === 'ecr') {
            loadECRImages();
        }
    }
    
    // Scan selected images
    async function scanSelectedImages() {
        if (selectedImages.length === 0) return;
        
        // Show scan results section
        document.getElementById('images-container').classList.add('hidden');
        scanResults.classList.remove('hidden');
        
        // Clear previous results
        vulnerabilitiesList.innerHTML = '';
        
        // Scan each selected image
        for (const image of selectedImages) {
            try {
                // Check if API is available
                if (typeof window.api === 'undefined' || typeof window.api.runTrivyScan !== 'function') {
                    vulnerabilitiesList.innerHTML = '<p>Error: API not properly initialized.</p>';
                    return;
                }
                
                // Show scanning status
                const statusElement = document.createElement('div');
                statusElement.className = 'scan-status';
                statusElement.innerHTML = `<p>Scanning ${image.name}... <span class="loading">⏳</span></p>`;
                vulnerabilitiesList.appendChild(statusElement);
                
                // Run actual Trivy scan
                const result = await window.api.runTrivyScan(image.name);
                
                // Remove status element
                vulnerabilitiesList.removeChild(statusElement);
                
                if (result.error) {
                    renderScanError(image.name, result.error);
                } else {
                    renderScanResult(result);
                }
            } catch (error) {
                renderScanError(image.name, error.message);
            }
        }
    }
    
    // Render scan result
    function renderScanResult(result) {
        const resultContainer = document.createElement('div');
        resultContainer.className = 'scan-result-container';
        resultContainer.id = `result-${result.imageName.replace(/[\/:]/g, '_')}`;
        
        resultContainer.innerHTML = `
            <div class="report-header">
                <h3>Scan Results for ${result.imageName}</h3>
                <div class="report-actions">
                    <button class="export-btn" data-image="${result.imageName}">Export Report</button>
                    <button class="dashboard-btn" data-image="${result.imageName}">View Dashboard</button>
                </div>
            </div>
        `;
        
        if (result.vulnerabilities && result.vulnerabilities.length > 0) {
            const vulnList = document.createElement('div');
            vulnList.className = 'vulnerabilities-list';
            
            // Group vulnerabilities by severity
            const groupedVulns = {};
            result.vulnerabilities.forEach(vuln => {
                if (!groupedVulns[vuln.severity]) {
                    groupedVulns[vuln.severity] = [];
                }
                groupedVulns[vuln.severity].push(vuln);
            });
            
            // Display vulnerability counts
            const summary = document.createElement('div');
            summary.className = 'vuln-summary';
            summary.innerHTML = `
                <p>Vulnerability Summary: 
                    ${groupedVulns.CRITICAL ? `<span class="vuln-count CRITICAL">${groupedVulns.CRITICAL.length} Critical</span>` : ''}
                    ${groupedVulns.HIGH ? `<span class="vuln-count HIGH">${groupedVulns.HIGH.length} High</span>` : ''}
                    ${groupedVulns.MEDIUM ? `<span class="vuln-count MEDIUM">${groupedVulns.MEDIUM.length} Medium</span>` : ''}
                    ${groupedVulns.LOW ? `<span class="vuln-count LOW">${groupedVulns.LOW.length} Low</span>` : ''}
                    ${groupedVulns.UNKNOWN ? `<span class="vuln-count UNKNOWN">${groupedVulns.UNKNOWN.length} Unknown</span>` : ''}
                </p>
            `;
            resultContainer.appendChild(summary);
            
            // Display each vulnerability
            result.vulnerabilities.forEach(vuln => {
                const vulnElement = document.createElement('div');
                vulnElement.className = `vulnerability-item ${vuln.severity}`;
                
                vulnElement.innerHTML = `
                    <div class="vuln-header">
                        <div>${vuln.id}</div>
                        <div class="vuln-severity ${vuln.severity}">${vuln.severity}</div>
                    </div>
                    <div class="vuln-details">
                        <div class="vuln-detail-item">
                            <strong>Package</strong>
                            <span>${vuln.pkgName}</span>
                        </div>
                        <div class="vuln-detail-item">
                            <strong>Installed Version</strong>
                            <span>${vuln.installedVersion}</span>
                        </div>
                        <div class="vuln-detail-item">
                            <strong>Fixed Version</strong>
                            <span>${vuln.fixedVersion || 'Not Available'}</span>
                        </div>
                    </div>
                `;
                
                vulnList.appendChild(vulnElement);
            });
            
            resultContainer.appendChild(vulnList);
        } else {
            const noVulns = document.createElement('div');
            noVulns.className = 'no-vulnerabilities';
            noVulns.innerHTML = '<p>No vulnerabilities found!</p>';
            resultContainer.appendChild(noVulns);
        }
        
        vulnerabilitiesList.appendChild(resultContainer);
        
        // Add event listeners for export and dashboard buttons
        document.querySelectorAll('.export-btn').forEach(btn => {
            btn.addEventListener('click', exportReport);
        });
        
        document.querySelectorAll('.dashboard-btn').forEach(btn => {
            btn.addEventListener('click', showDashboard);
        });
    }
    
    // Render scan error
    function renderScanError(imageName, error) {
        const errorElement = document.createElement('div');
        errorElement.className = 'scan-error';
        errorElement.innerHTML = `
            <h3>Error scanning ${imageName}</h3>
            <p>${error}</p>
        `;
        vulnerabilitiesList.appendChild(errorElement);
    }
    
    // Export report function
    async function exportReport(event) {
        // Check if API is available
        if (typeof window.api === 'undefined' || typeof window.api.exportReport !== 'function') {
            alert('Error: API not properly initialized.');
            return;
        }
        
        const imageName = event.target.dataset.image;
        // In a real implementation, we would get the full scan results for this image
        // For now, we'll create mock data
        const reportData = {
            imageName: imageName,
            scanDate: new Date().toISOString(),
            vulnerabilities: [
                { severity: 'HIGH', id: 'CVE-2021-1234', pkgName: 'openssl', installedVersion: '1.0.2', fixedVersion: '1.0.5' },
                { severity: 'MEDIUM', id: 'CVE-2021-5678', pkgName: 'curl', installedVersion: '7.68.0', fixedVersion: '7.70.0' },
                { severity: 'LOW', id: 'CVE-2021-9012', pkgName: 'libxml2', installedVersion: '2.9.4', fixedVersion: '2.9.10' }
            ]
        };
        
        try {
            const result = await window.api.exportReport(reportData);
            if (result.success) {
                alert(`Report exported successfully to: ${result.filePath}`);
            } else if (!result.canceled) {
                alert(`Error exporting report: ${result.error}`);
            }
        } catch (error) {
            alert(`Error exporting report: ${error.message}`);
        }
    }
    
    // Show dashboard function
    async function showDashboard(event) {
        // Check if API is available
        if (typeof window.api === 'undefined' || typeof window.api.showDashboard !== 'function') {
            alert('Error: API not properly initialized.');
            return;
        }
        
        const imageName = event.target.dataset.image;
        // In a real implementation, we would get the full scan results for this image
        // For now, we'll create mock data
        const reportData = {
            imageName: imageName,
            scanDate: new Date().toISOString(),
            vulnerabilities: [
                { severity: 'HIGH', id: 'CVE-2021-1234', pkgName: 'openssl', installedVersion: '1.0.2', fixedVersion: '1.0.5' },
                { severity: 'HIGH', id: 'CVE-2021-5678', pkgName: 'curl', installedVersion: '7.68.0', fixedVersion: '7.70.0' },
                { severity: 'MEDIUM', id: 'CVE-2021-9012', pkgName: 'libxml2', installedVersion: '2.9.4', fixedVersion: '2.9.10' },
                { severity: 'MEDIUM', id: 'CVE-2021-1111', pkgName: 'openssl', installedVersion: '1.0.2', fixedVersion: '1.0.8' },
                { severity: 'MEDIUM', id: 'CVE-2021-2222', pkgName: 'zlib', installedVersion: '1.2.11', fixedVersion: '1.2.12' },
                { severity: 'MEDIUM', id: 'CVE-2021-3333', pkgName: 'nginx', installedVersion: '1.20.0', fixedVersion: '1.21.0' },
                { severity: 'MEDIUM', id: 'CVE-2021-4444', pkgName: 'pcre', installedVersion: '8.44', fixedVersion: '8.45' },
                { severity: 'LOW', id: 'CVE-2021-5555', pkgName: 'libxml2', installedVersion: '2.9.4', fixedVersion: null },
                { severity: 'LOW', id: 'CVE-2021-6666', pkgName: 'zlib', installedVersion: '1.2.11', fixedVersion: null },
                { severity: 'LOW', id: 'CVE-2021-7777', pkgName: 'openssl', installedVersion: '1.0.2', fixedVersion: null },
                { severity: 'LOW', id: 'CVE-2021-8888', pkgName: 'curl', installedVersion: '7.68.0', fixedVersion: null },
                { severity: 'LOW', id: 'CVE-2021-9999', pkgName: 'nginx', installedVersion: '1.20.0', fixedVersion: null },
                { severity: 'UNKNOWN', id: 'CVE-2021-0000', pkgName: 'libxml2', installedVersion: '2.9.4', fixedVersion: null },
                { severity: 'UNKNOWN', id: 'CVE-2021-1110', pkgName: 'pcre', installedVersion: '8.44', fixedVersion: null },
                { severity: 'UNKNOWN', id: 'CVE-2021-2220', pkgName: 'zlib', installedVersion: '1.2.11', fixedVersion: null },
                { severity: 'CRITICAL', id: 'CVE-2021-3330', pkgName: 'openssl', installedVersion: '1.0.2', fixedVersion: '1.1.0' },
                { severity: 'CRITICAL', id: 'CVE-2021-4440', pkgName: 'nginx', installedVersion: '1.20.0', fixedVersion: '1.21.1' },
            ]
        };
        
        try {
            const result = await window.api.showDashboard(reportData);
            if (result.error) {
                alert(`Error showing dashboard: ${result.error}`);
            }
        } catch (error) {
            alert(`Error showing dashboard: ${error.message}`);
        }
    }
});