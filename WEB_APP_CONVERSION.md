# Conversion from Desktop to Web Application

## Overview

This document explains the conversion of the Trivy GUI application from an Electron desktop application to a web-based application.

## Key Changes Made

### 1. Architecture Changes

**Before (Desktop App):**
- Electron framework
- Main process / Renderer process architecture
- Direct file system access
- Native OS integrations

**After (Web App):**
- Express.js backend server
- REST API endpoints
- Client-side JavaScript
- WebSocket for real-time communication

### 2. File Structure Changes

**Removed Files:**
- `main.js` (Electron main process)
- `preload.js` (Electron preload script)
- `forge.config.js` (Electron Forge configuration)
- Electron-specific dependencies

**Added Files:**
- `server.js` (Express server)
- `webpack.config.js` (Webpack configuration)
- `public/` directory for static assets
- REST API endpoints

### 3. Communication Method Changes

**Before:**
- IPC (Inter-Process Communication) between main and renderer processes
- Direct Node.js API access from renderer through preload script

**After:**
- HTTP REST API calls from client to server
- WebSocket for real-time updates
- Standard web communication patterns

### 4. Dependency Changes

**Removed Dependencies:**
- `electron`
- `electron-squirrel-startup`
- `@electron-forge/*`

**Added Dependencies:**
- `express` (web server framework)
- `socket.io` (WebSocket library)
- `socket.io-client` (WebSocket client)
- `webpack` (module bundler)

### 5. Code Changes

#### Server-side (server.js):
- Express server setup
- REST API endpoints for Docker images and Trivy scans
- WebSocket integration for real-time updates
- Error handling for Docker and Trivy connectivity

#### Client-side (public/app.js):
- Replaced IPC calls with HTTP requests
- Added WebSocket client connection
- Maintained UI logic and user interactions
- Updated API call patterns

#### HTML (public/index.html):
- Added Socket.IO client library
- Maintained existing UI structure
- Updated script references

## API Endpoints

### GET /api/local-images
Returns a list of local container images (Docker or Podman)

### GET /api/scan/:imageName
Runs a Trivy scan on the specified image and returns results

## WebSocket Events

### connect
Emitted when a client connects to the server

### disconnect
Emitted when a client disconnects from the server

## Usage Differences

### Desktop App:
- Installed locally
- Direct access to Docker daemon
- OS-specific features (system tray, notifications, etc.)

### Web App:
- Accessed through a browser
- Server-side container runtime access
- Cross-platform compatibility
- Potential for remote access

## Benefits of Web Application

1. **Cross-platform compatibility** - Works on any device with a browser
2. **Easier deployment** - No need to install native applications
3. **Centralized updates** - Server-side updates affect all users
4. **Remote access** - Can be accessed from anywhere
5. **Lighter client** - Less resource usage on client devices

## Limitations

1. **Server dependency** - Requires a running server
2. **Network dependency** - Requires internet connectivity
3. **Security considerations** - Server-side container runtime access requires proper security measures
4. **Performance** - Network latency may affect user experience

## Running the Web Application

1. Install dependencies:
   ```
   npm install
   ```

2. Start the server:
   ```
   npm start
   ```

3. Access the application in your browser:
   ```
   http://localhost:3000
   ```

## Container Runtime Support (Docker and Podman)

The application now supports both Docker and Podman container runtimes:

### Detection Logic:
1. First checks if Docker is available
2. If Docker is not available, checks if Podman is available
3. Uses whichever runtime is available
4. Falls back to CLI commands if API connection fails

### Connection Methods:
- **Docker**: Tries `/var/run/docker.sock`, `/run/docker.sock`, and TCP connections
- **Podman**: Tries user-specific socket paths and system socket paths

### CLI Fallback:
If API connections fail, the application falls back to CLI commands:
- `docker images` for Docker
- `podman images` for Podman

## Docker/Podman Connection Troubleshooting

If you encounter container runtime connection errors:

### For Docker:
1. **Ensure Docker is installed and running**:
   ```bash
   sudo systemctl start docker
   sudo systemctl enable docker
   ```

2. **Add your user to the docker group**:
   ```bash
   sudo usermod -aG docker $USER
   # Then log out and log back in
   ```

3. **Check Docker socket permissions**:
   ```bash
   sudo chmod 666 /var/run/docker.sock
   ```

### For Podman:
1. **Ensure Podman is installed and running**:
   ```bash
   # Installation varies by OS
   # Ubuntu/Debian: sudo apt install podman
   # CentOS/RHEL: sudo yum install podman
   # Fedora: sudo dnf install podman
   ```

2. **Start Podman service**:
   ```bash
   systemctl --user start podman.socket
   systemctl --user enable podman.socket
   ```

3. **Check Podman socket permissions**:
   ```bash
   # Usually located at:
   # $XDG_RUNTIME_DIR/podman/podman.sock (typically /run/user/1000/podman/podman.sock)
   # or /run/podman/podman.sock
   ```

### Verify Container Runtime:
```bash
# Test Docker
docker --version
docker info

# Test Podman
podman --version
podman info
```

## Future Enhancements

1. **Authentication** - Add user authentication and authorization
2. **Database integration** - Store scan results and user preferences
3. **Multi-user support** - Allow multiple users to access the application
4. **Scan scheduling** - Implement scheduled scans
5. **Report generation** - Enhanced reporting capabilities
6. **Cloud deployment** - Deploy to cloud platforms (AWS, GCP, Azure)

This conversion maintains all the core functionality of the original desktop application while providing the benefits of a web-based architecture and support for both Docker and Podman container runtimes.