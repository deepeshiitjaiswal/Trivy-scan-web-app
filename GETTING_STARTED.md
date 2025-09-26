# Getting Started with Trivy GUI App

## Prerequisites

Before running the Trivy GUI application, you need to have the following installed:

1. **Node.js** (v14 or higher)
2. **Docker** (for scanning local images)
3. **Trivy** (the security scanner engine - standalone installation required)

## Installing Prerequisites

### 1. Install Node.js

Download and install Node.js from [nodejs.org](https://nodejs.org/)

### 2. Install Docker

- **Windows/macOS**: Download Docker Desktop from [docker.com](https://www.docker.com/products/docker-desktop)
- **Linux**: Follow the installation guide for your distribution at [docs.docker.com](https://docs.docker.com/engine/install/)

### 3. Install Trivy

> ⚠️ **Important**: Trivy is NOT an npm package. It must be installed as a standalone application.

#### Windows:
Run the provided PowerShell script:
```powershell
.\install-trivy.ps1
```

Or manually install using Chocolatey:
```powershell
choco install trivy
```

#### macOS:
```bash
brew install trivy
```

#### Linux:
```bash
# Debian/Ubuntu
wget -qO - https://aquasecurity.github.io/trivy-repo/deb/public.key | sudo apt-key add -
echo deb https://aquasecurity.github.io/trivy-repo/deb $(lsb_release -sc) main | sudo tee -a /etc/apt/sources.list.d/trivy.list
sudo apt update
sudo apt install trivy

# RHEL/CentOS/Fedora
sudo rpm -ivh https://github.com/aquasecurity/trivy/releases/download/v0.15.0/trivy_0.15.0_Linux-64bit.rpm
```

Verify Trivy installation:
```bash
trivy --version
```

## Installing the Application

1. Clone or download this repository
2. Navigate to the project directory:
   ```bash
   cd trivy-gui-app
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

## Running the Application

Start the application with:
```bash
npm start
```

## Using the Application

1. **Local Images**: The app will automatically show your local Docker images
2. **GCP Artifact Registry**: 
   - Install and authenticate with Google Cloud SDK
   - Click "GCP Artifact Registry" in the sidebar
   - Enter your Project ID
3. **Amazon ECR**:
   - Install and configure AWS CLI
   - Click "Amazon ECR" in the sidebar
   - Enter your region and optional Registry ID
4. **Scanning Images**:
   - Select one or more images using checkboxes
   - Click "Scan Selected"
   - View results in the report section
5. **Export Reports**: Click "Export Report" to save scan results as JSON
6. **View Dashboard**: Click "View Dashboard" for visual analysis of vulnerabilities

## Building for Production

To create a distributable package:
```bash
npm run make
```

The packaged application will be in the `out` directory.

## Troubleshooting

### Trivy Not Found
If you get an error that Trivy is not found:
1. Ensure Trivy is installed and in your PATH
2. Restart your terminal/command prompt
3. Try running `trivy --version` to verify installation

### Docker Connection Issues
If local images don't appear:
1. Ensure Docker is running
2. Verify Docker is accessible from the command line with `docker images`

### GCP Connection Issues
1. Ensure you're authenticated with `gcloud auth list`
2. Verify your project is set with `gcloud config list`

### ECR Connection Issues
1. Ensure AWS credentials are configured with `aws configure`
2. Verify credentials with `aws sts get-caller-identity`