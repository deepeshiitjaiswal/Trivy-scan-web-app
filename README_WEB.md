# Trivy Web Application

A web-based graphical user interface for Trivy security scanner that allows you to scan container images for vulnerabilities from local Docker, GCP Artifact Registry, and Amazon ECR.

## Features

- List container images from local Docker daemon
- Connect to GCP Artifact Registry
- Connect to Amazon ECR
- Select images for security scanning
- View detailed vulnerability reports
- Beautiful dashboard for vulnerability analysis

## Prerequisites

- Node.js (v14 or higher)
- Docker
- Trivy security scanner (standalone installation required)
- Google Cloud SDK (for GCP integration)
- AWS CLI (for ECR integration)

## Installation

1. Clone this repository:
   ```
   git clone <repository-url>
   cd trivy-gui-app
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Install Trivy (standalone - NOT an npm package):
   ```
   # On macOS
   brew install trivy
   
   # On Windows (using Chocolatey)
   choco install trivy
   
   # On Linux
   # Refer to https://aquasecurity.github.io/trivy/latest/getting-started/installation/
   ```

## Usage

1. Start the application:
   ```
   npm start
   ```

2. Open your browser and navigate to http://localhost:3000

3. The application will show your local Docker images.

4. To connect to GCP Artifact Registry:
   - Ensure you have Google Cloud SDK installed
   - Authenticate with `gcloud auth login`
   - Set your project with `gcloud config set project YOUR_PROJECT_ID`
   - Click on "GCP Artifact Registry" in the sidebar
   - Enter your Project ID and click "Connect"

5. To connect to Amazon ECR:
   - Ensure you have AWS CLI installed
   - Configure credentials with `aws configure`
   - Or set environment variables: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
   - Click on "Amazon ECR" in the sidebar
   - Enter your region and optional Registry ID, then click "Connect"

6. Select images by checking the checkboxes next to them.

7. Click "Scan Selected" to run security scans on the selected images.

8. View the detailed vulnerability report in the results section.

## Development

This application is built with:
- Express.js (for backend server)
- React (for UI components)
- Node.js (for backend logic)
- Trivy (for security scanning - standalone installation required)
- Socket.IO (for real-time communication)

## API Endpoints

- `GET /api/local-images` - Get list of local Docker images
- `GET /api/scan/:imageName` - Run Trivy scan on specified image

## WebSocket Events

- `connect` - Client connected to server
- `disconnect` - Client disconnected from server

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a pull request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Trivy](https://github.com/aquasecurity/trivy) - Scanner for vulnerabilities in container images
- [Express.js](https://expressjs.com/) - Fast, unopinionated, minimalist web framework for Node.js
- [Dockerode](https://github.com/apocas/dockerode) - Docker remote API module for Node.js