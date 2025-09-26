// Dashboard functionality
document.addEventListener('DOMContentLoaded', () => {
    // Listen for data from the main process
    window.apiReceive.onDashboardData((event, data) => {
        initializeDashboard(data);
    });
    
    // Mock data for demonstration if no data is received
    setTimeout(() => {
        if (!window.dashboardInitialized) {
            const mockData = {
                imageName: "nginx:latest",
                scanDate: "October 10, 2023",
                vulnerabilities: [
                    { severity: "HIGH", id: "CVE-2021-1234", pkgName: "openssl", installedVersion: "1.0.2", fixedVersion: "1.0.5" },
                    { severity: "HIGH", id: "CVE-2021-5678", pkgName: "curl", installedVersion: "7.68.0", fixedVersion: "7.70.0" },
                    { severity: "MEDIUM", id: "CVE-2021-9012", pkgName: "libxml2", installedVersion: "2.9.4", fixedVersion: "2.9.10" },
                    { severity: "MEDIUM", id: "CVE-2021-1111", pkgName: "openssl", installedVersion: "1.0.2", fixedVersion: "1.0.8" },
                    { severity: "MEDIUM", id: "CVE-2021-2222", pkgName: "zlib", installedVersion: "1.2.11", fixedVersion: "1.2.12" },
                    { severity: "MEDIUM", id: "CVE-2021-3333", pkgName: "nginx", installedVersion: "1.20.0", fixedVersion: "1.21.0" },
                    { severity: "MEDIUM", id: "CVE-2021-4444", pkgName: "pcre", installedVersion: "8.44", fixedVersion: "8.45" },
                    { severity: "LOW", id: "CVE-2021-5555", pkgName: "libxml2", installedVersion: "2.9.4", fixedVersion: null },
                    { severity: "LOW", id: "CVE-2021-6666", pkgName: "zlib", installedVersion: "1.2.11", fixedVersion: null },
                    { severity: "LOW", id: "CVE-2021-7777", pkgName: "openssl", installedVersion: "1.0.2", fixedVersion: null },
                    { severity: "LOW", id: "CVE-2021-8888", pkgName: "curl", installedVersion: "7.68.0", fixedVersion: null },
                    { severity: "LOW", id: "CVE-2021-9999", pkgName: "nginx", installedVersion: "1.20.0", fixedVersion: null },
                    { severity: "UNKNOWN", id: "CVE-2021-0000", pkgName: "libxml2", installedVersion: "2.9.4", fixedVersion: null },
                    { severity: "UNKNOWN", id: "CVE-2021-1110", pkgName: "pcre", installedVersion: "8.44", fixedVersion: null },
                    { severity: "UNKNOWN", id: "CVE-2021-2220", pkgName: "zlib", installedVersion: "1.2.11", fixedVersion: null },
                    { severity: "CRITICAL", id: "CVE-2021-3330", pkgName: "openssl", installedVersion: "1.0.2", fixedVersion: "1.1.0" },
                    { severity: "CRITICAL", id: "CVE-2021-4440", pkgName: "nginx", installedVersion: "1.20.0", fixedVersion: "1.21.1" },
                ]
            };
            initializeDashboard(mockData);
        }
    }, 1000);
});

function initializeDashboard(data) {
    window.dashboardInitialized = true;
    
    // Update header information
    document.getElementById('image-name').textContent = data.imageName;
    document.getElementById('scan-date').textContent = `Scanned on: ${new Date().toLocaleDateString()}`;
    
    // Count vulnerabilities by severity
    const severityCounts = {
        CRITICAL: 0,
        HIGH: 0,
        MEDIUM: 0,
        LOW: 0,
        UNKNOWN: 0
    };
    
    data.vulnerabilities.forEach(vuln => {
        severityCounts[vuln.severity]++;
    });
    
    // Update count cards
    document.getElementById('critical-count').textContent = severityCounts.CRITICAL;
    document.getElementById('high-count').textContent = severityCounts.HIGH;
    document.getElementById('medium-count').textContent = severityCounts.MEDIUM;
    document.getElementById('low-count').textContent = severityCounts.LOW;
    document.getElementById('unknown-count').textContent = severityCounts.UNKNOWN;
    
    // Populate vulnerabilities table
    const tableBody = document.getElementById('vulns-table-body');
    tableBody.innerHTML = '';
    
    data.vulnerabilities.forEach(vuln => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="severity ${vuln.severity}">${vuln.severity}</td>
            <td>${vuln.id}</td>
            <td>${vuln.pkgName}</td>
            <td>${vuln.installedVersion}</td>
            <td>${vuln.fixedVersion || 'None'}</td>
        `;
        tableBody.appendChild(row);
    });
    
    // Create charts using Chart.js
    createSeverityChart(severityCounts);
    createPackageChart(data.vulnerabilities);
}

function createSeverityChart(severityCounts) {
    const ctx = document.getElementById('severity-chart').getContext('2d');
    
    // Filter out zero counts for cleaner display
    const labels = Object.keys(severityCounts).filter(key => severityCounts[key] > 0);
    const data = labels.map(label => severityCounts[label]);
    const backgroundColors = labels.map(label => getSeverityColor(label));
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Number of Vulnerabilities',
                data: data,
                backgroundColor: backgroundColors,
                borderColor: backgroundColors.map(color => color + '80'),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                },
                title: {
                    display: true,
                    text: 'Vulnerabilities by Severity'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}

function createPackageChart(vulnerabilities) {
    const ctx = document.getElementById('package-chart').getContext('2d');
    
    // Count vulnerabilities by package
    const packageCounts = {};
    vulnerabilities.forEach(vuln => {
        if (!packageCounts[vuln.pkgName]) {
            packageCounts[vuln.pkgName] = 0;
        }
        packageCounts[vuln.pkgName]++;
    });
    
    // Sort packages by vulnerability count (descending)
    const sortedPackages = Object.keys(packageCounts).sort((a, b) => packageCounts[b] - packageCounts[a]);
    const topPackages = sortedPackages.slice(0, 10); // Top 10 packages
    
    const labels = topPackages;
    const data = topPackages.map(pkg => packageCounts[pkg]);
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
                    '#FF9F40', '#8AC926', '#1982C4', '#6A4C93', '#F15BB5'
                ],
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right',
                },
                title: {
                    display: true,
                    text: 'Vulnerabilities by Package (Top 10)'
                }
            }
        }
    });
}

function getSeverityColor(severity) {
    const colors = {
        'CRITICAL': '#800000',
        'HIGH': '#e74c3c',
        'MEDIUM': '#f39c12',
        'LOW': '#3498db',
        'UNKNOWN': '#95a5a6'
    };
    return colors[severity] || '#3498db';
}