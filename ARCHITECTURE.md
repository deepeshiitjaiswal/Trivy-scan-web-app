# Trivy GUI Application Architecture

## System Diagram

```mermaid
graph TD
    A[User Interface] --> B[Renderer Process]
    B --> C[Main Process]
    C --> D[Docker Daemon]
    C --> E[GCP Artifact Registry]
    C --> F[Amazon ECR]
    C --> G[Trivy Scanner]
    G --> H[Vulnerability Database]
    C --> I[File System]
    
    subgraph "Frontend"
        A
        B
    end
    
    subgraph "Backend"
        C
    end
    
    subgraph "External Services"
        D
        E
        F
        G
        H
        I
    end
```

## Component Overview

### 1. User Interface (index.html, styles.css)
The main application window that users interact with:
- Sidebar for navigation between image sources
- Main content area for displaying images and scan results
- Controls for refreshing, scanning, and exporting

### 2. Renderer Process (renderer.js)
Handles frontend logic and user interactions:
- Manages UI state and updates
- Communicates with main process via IPC
- Handles user events (clicks, selections)
- Renders scan results and dashboard views

### 3. Main Process (main.js)
The core application logic that runs in the background:
- Manages Electron windows and lifecycle
- Handles IPC communication with renderer
- Interfaces with external services
- Executes Trivy scans and processes results

### 4. Preload Script (preload.js)
Secure bridge between renderer and main processes:
- Exposes safe APIs to the renderer
- Prevents direct access to Node.js APIs from renderer
- Manages inter-process communication

### 5. External Services

#### Docker Daemon
- Provides access to locally stored container images
- Used for listing and scanning local images

#### GCP Artifact Registry
- Google Cloud's container image registry
- Requires authentication via Google Cloud SDK

#### Amazon ECR
- Amazon's container image registry
- Requires authentication via AWS CLI

#### Trivy Scanner
- Core vulnerability scanning engine
- Analyzes container images for security issues
- Uses vulnerability databases to identify issues

#### Vulnerability Database
- Source of vulnerability information
- Regularly updated with new CVEs
- Used by Trivy to identify vulnerabilities

#### File System
- Used for saving reports and application data
- Stores configuration and cache files

## Data Flow

1. **Application Startup**
   - Main process initializes
   - Renderer process loads UI
   - Preload script establishes secure communication

2. **Image Listing**
   - User selects image source (Local/GCP/ECR)
   - Renderer requests images via IPC
   - Main process queries appropriate service
   - Results sent back to renderer
   - UI updates with image list

3. **Security Scanning**
   - User selects images to scan
   - Renderer sends scan request via IPC
   - Main process executes Trivy scan
   - Results processed and formatted
   - Data sent back to renderer
   - UI updates with scan results

4. **Dashboard & Reporting**
   - User requests dashboard view
   - Renderer sends data request via IPC
   - Main process prepares data
   - Dashboard window created
   - Data sent to dashboard renderer
   - Charts and visualizations rendered

5. **Report Export**
   - User requests report export
   - Renderer sends export request via IPC
   - Main process opens file dialog
   - User selects save location
   - Report saved to file system

## Security Considerations

1. **Secure Communication**
   - Context isolation between processes
   - Preload script as secure bridge
   - No direct Node.js access from renderer

2. **Credential Management**
   - Leverages existing cloud SDK authentication
   - No credential storage in application
   - Temporary token usage where applicable

3. **Data Handling**
   - Vulnerability data processed locally
   - No external transmission of scan results
   - File system access limited to necessary operations

## Scalability Considerations

1. **Modular Design**
   - Separate components for each registry type
   - Extensible architecture for new sources
   - Plugin system potential for scanners

2. **Performance**
   - Asynchronous operations for external calls
   - Efficient data processing and rendering
   - Memory management for large scan results

3. **Maintainability**
   - Clear separation of concerns
   - Well-defined interfaces between components
   - Comprehensive error handling

This architecture provides a solid foundation for a secure, scalable, and maintainable GUI application for container security scanning.