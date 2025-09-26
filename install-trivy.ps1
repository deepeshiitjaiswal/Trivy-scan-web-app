# Trivy Installation Script for Windows
# This script installs Trivy using Chocolatey

Write-Host "Installing Trivy security scanner..." -ForegroundColor Green

# Check if Chocolatey is installed
if (!(Get-Command choco -ErrorAction SilentlyContinue)) {
    Write-Host "Chocolatey not found. Installing Chocolatey first..." -ForegroundColor Yellow
    
    # Install Chocolatey
    Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
    
    Write-Host "Chocolatey installed successfully!" -ForegroundColor Green
}

# Install Trivy using Chocolatey
try {
    choco install trivy -y
    Write-Host "Trivy installed successfully!" -ForegroundColor Green
    Write-Host "You can now run the Trivy GUI application." -ForegroundColor Cyan
} catch {
    Write-Host "Failed to install Trivy: $_" -ForegroundColor Red
    Write-Host "Please install Trivy manually from: https://aquasecurity.github.io/trivy/latest/getting-started/installation/" -ForegroundColor Yellow
}

Write-Host "Press any key to exit..."
$Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")