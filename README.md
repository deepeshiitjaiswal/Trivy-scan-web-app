# Trivy Web Application

A web-based graphical user interface for Trivy security scanner that allows you to scan container images for vulnerabilities from local Docker/Podman, GCP Artifact Registry, and Amazon ECR.

## Features

- List container images from local Docker or Podman daemon
- Connect to GCP Artifact Registry
- Connect to Amazon ECR
- Select images for security scanning
- View detailed vulnerability reports
- Beautiful dashboard for vulnerability analysis
- Real-time dashboard with live updates
- Slack integration for automated reporting

## Prerequisites

- Node.js (v14 or higher)
- Docker or Podman container runtime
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

3. Install a container runtime (Docker or Podman):
   ```
   # For Docker (Ubuntu/Debian)
   sudo apt update
   sudo apt install docker.io
   sudo usermod -aG docker $USER
   
   # For Podman (Ubuntu/Debian)
   sudo apt update
   sudo apt install podman
   ```

4. Install Trivy (standalone - NOT an npm package):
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

3. The application will automatically detect and use either Docker or Podman.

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

9. Click "Real-time Dashboard" to view live updates of the scan results.

10. Use the Slack integration to send reports to your Slack channels.

## Development

This application is built with:
- Express.js (for backend server)
- React (for UI components)
- Node.js (for backend logic)
- Trivy (for security scanning - standalone installation required)
- Socket.IO (for real-time communication)

## API Endpoints

- `GET /api/local-images` - Get list of local container images (Docker or Podman)
- `POST /api/scan` - Run Trivy scan on specified image
- `POST /api/slack/report` - Send scan report to Slack webhook
- `GET /api/dashboard/:imageName` - Get dashboard data for specific image

## WebSocket Events

- `connect` - Client connected to server
- `disconnect` - Client disconnected from server
- `scanStatus` - Status updates during scanning
- `scanResults` - Real-time scan results

## Real-time Dashboard

The application includes a real-time dashboard that provides live updates during scans:
- View vulnerabilities as they are discovered
- See severity breakdown in real-time
- Send reports directly to Slack from the dashboard
- Refresh data without reloading the page

## Slack Integration

To send reports to Slack:
1. Create a Slack webhook URL in your Slack workspace
2. From the real-time dashboard, click "Send to Slack"
3. Enter your webhook URL
4. Click "Send Report"

## Container Runtime Support

The application automatically detects and uses either Docker or Podman:

1. First checks if Docker is available
2. If Docker is not available, checks if Podman is available
3. Uses whichever runtime is available
4. Falls back to CLI commands if API connection fails

### Connection Methods:
- **Docker**: Tries `/var/run/docker.sock`, `/run/docker.sock`, and TCP connections
- **Podman**: Tries user-specific socket paths and system socket paths

## Troubleshooting

### Container Runtime Issues:
- Ensure your container runtime (Docker or Podman) is installed and running
- Make sure your user has permissions to access the container runtime
- Check that the container runtime socket files have proper permissions

### Trivy Issues:
- Ensure Trivy is installed and in your PATH
- Verify Trivy installation with `trivy --version`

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
- [Socket.IO](https://socket.io/) - Real-time bidirectional event-based communication