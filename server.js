const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const Docker = require('dockerode');
const { exec, spawn } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const fs = require('fs').promises;
const os = require('os');
const { createWriteStream, createReadStream } = require('fs');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = process.env.PORT || 3000;

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve the dashboard page
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});



// Function to detect available container runtime
async function detectContainerRuntime() {
  try {
    // Check if Docker is available with explicit socket
    const dockerEnv = { ...process.env, DOCKER_HOST: 'unix:///var/run/docker.sock' };
    await execPromise('docker --version', { env: dockerEnv });
    console.log('Docker is available');
    return 'docker';
  } catch (dockerError) {
    try {
      // Check if Podman is available
      const podmanEnv = { ...process.env };
      if (process.env.XDG_RUNTIME_DIR) {
        podmanEnv.CONTAINER_HOST = `unix://${process.env.XDG_RUNTIME_DIR}/podman/podman.sock`;
      }
      await execPromise('podman --version', { env: podmanEnv });
      console.log('Podman is available');
      return 'podman';
    } catch (podmanError) {
      throw new Error('Neither Docker nor Podman is available. Please install Docker or Podman.');
    }
  }
}

// Function to get container images using CLI
async function getContainerImagesCLI(runtime) {
  try {
    let command;
    let env = { ...process.env };
    
    if (runtime === 'docker') {
      command = 'docker images --format "table {{.Repository}}:{{.Tag}}\t{{.ID}}\t{{.CreatedAt}}\t{{.Size}}"';
      // Force Docker to use its native socket
      env.DOCKER_HOST = 'unix:///var/run/docker.sock';
      delete env.CONTAINER_HOST;
    } else if (runtime === 'podman') {
      command = 'podman images --format "table {{.Repository}}:{{.Tag}}\t{{.ID}}\t{{.CreatedAt}}\t{{.Size}}"';
      // Set Podman socket if available
      if (process.env.XDG_RUNTIME_DIR) {
        env.CONTAINER_HOST = `unix://${process.env.XDG_RUNTIME_DIR}/podman/podman.sock`;
      }
    } else {
      throw new Error('Unsupported container runtime');
    }
    
    const { stdout } = await execPromise(command, { env });
    const lines = stdout.trim().split('\n');
    
    // Skip header line
    const images = lines.slice(1).map(line => {
      const [name, id, created, size] = line.split('\t');
      return {
        id: id,
        name: name !== '<none>' ? name : '<none>',
        created: created,
        size: size
      };
    });
    
    return images;
  } catch (error) {
    throw new Error(`Failed to get images from ${runtime}: ${error.message}`);
  }
}

// Function to create Dockerode client for the available runtime
function createDockerodeClient(runtime) {
  if (runtime === 'docker') {
    // Try common Docker socket paths
    const dockerSocketPaths = [
      '/var/run/docker.sock',
      '/run/docker.sock'
    ];
    
    for (const socketPath of dockerSocketPaths) {
      try {
        const docker = new Docker({ socketPath });
        console.log(`Attempting to connect to Docker via ${socketPath}`);
        return docker;
      } catch (error) {
        console.log(`Failed to create Docker client for ${socketPath}:`, error.message);
      }
    }
    
    // Fallback to TCP for Docker
    try {
      const docker = new Docker({
        host: process.env.DOCKER_HOST || '127.0.0.1',
        port: process.env.DOCKER_PORT || 2375
      });
      console.log('Attempting to connect to Docker via TCP');
      return docker;
    } catch (error) {
      console.log('Failed to create Docker TCP client:', error.message);
    }
  } else if (runtime === 'podman') {
    // Try common Podman socket paths only if runtime is podman
    const podmanSocketPaths = [
      process.env.XDG_RUNTIME_DIR ? `${process.env.XDG_RUNTIME_DIR}/podman/podman.sock` : '/run/user/1000/podman/podman.sock',
      '/run/podman/podman.sock'
    ];
    
    for (const socketPath of podmanSocketPaths) {
      if (!socketPath) continue;
      try {
        const podman = new Docker({ socketPath });
        console.log(`Attempting to connect to Podman via ${socketPath}`);
        return podman;
      } catch (error) {
        console.log(`Failed to create Podman client for ${socketPath}:`, error.message);
      }
    }
  }
  
  return null;
}

// API endpoint to get local images
app.get('/api/local-images', async (req, res) => {
  try {
    // Detect available container runtime
    const runtime = await detectContainerRuntime();
    console.log(`Using container runtime: ${runtime}`);
    
    // Try to use Dockerode first
    let dockerClient = createDockerodeClient(runtime);
    
    if (dockerClient) {
      // Use Dockerode API
      const images = await dockerClient.listImages();
      const formattedImages = images.map(image => ({
        id: image.Id,
        name: image.RepoTags ? image.RepoTags[0] : '<none>',
        created: new Date(image.Created * 1000).toLocaleString(),
        size: (image.Size / 1024 / 1024).toFixed(2) + ' MB'
      }));
      res.json(formattedImages);
    } else {
      // Fallback to CLI with proper environment variables
      console.log(`Falling back to ${runtime} CLI`);
      const images = await getContainerImagesCLI(runtime);
      res.json(images);
    }
  } catch (error) {
    console.error('Error fetching local images:', error);
    
    // Provide more specific error messages
    if (error.code === 'EACCES') {
      res.status(500).json({ error: 'Permission denied accessing container runtime. Please ensure the runtime is running and you have the necessary permissions. You may need to run: sudo usermod -aG docker $USER (for Docker)' });
    } else if (error.code === 'ENOENT') {
      res.status(500).json({ error: 'Container runtime not found. Please install Docker or Podman and ensure it\'s running.' });
    } else if (error.message && error.message.includes('connect')) {
      res.status(500).json({ error: 'Could not connect to container runtime daemon. Please ensure the runtime is installed and running. Error: ' + error.message });
    } else {
      res.status(500).json({ error: 'Error fetching local images: ' + error.message });
    }
  }
});

// API endpoint to get GCP Artifact Registry images
app.post('/api/gcp-images', async (req, res) => {
  try {
    const { projectId, location, repository } = req.body;
    
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }
    
    // Use default values if not provided
    const gcpLocation = location || 'us-central1';
    const gcpRepository = repository || '';
    
    console.log(`Fetching GCP images for project: ${projectId}, location: ${gcpLocation}, repository: ${gcpRepository}`);
    
    // Try to list repositories first if no specific repository provided
    let gcloudCommand;
    if (gcpRepository) {
      // List images in specific repository - Use the correct gcloud artifacts command
      // First, let's try the newer command format
      gcloudCommand = `gcloud artifacts docker images list --repository=${gcpRepository} --location=${gcpLocation} --project=${projectId} --format="value(package,version,createTime,sizeBytes)" --limit=50`;
      console.log(`Executing GCP command: ${gcloudCommand}`);
    } else {
      // List all repositories in the location
      gcloudCommand = `gcloud artifacts repositories list --project=${projectId} --location=${gcpLocation} --format="value(name,format,createTime)" --filter="format=DOCKER"`;
      console.log(`Executing GCP command: ${gcloudCommand}`);
    }
    
    const { stdout, stderr } = await execPromise(gcloudCommand, { timeout: 30000 });
    
    if (stderr && !stderr.includes('WARNING')) {
      // If the command failed, try alternative command format
      if (gcpRepository && stderr.includes('unrecognized arguments')) {
        console.log('Trying alternative gcloud command format...');
        const alternativeCommand = `gcloud artifacts docker tags list ${gcpLocation}-docker.pkg.dev/${projectId}/${gcpRepository} --format="value(tag,timestamp)" --limit=50`;
        
        try {
          const { stdout: altStdout, stderr: altStderr } = await execPromise(alternativeCommand, { timeout: 30000 });
          
          if (altStderr && !altStderr.includes('WARNING')) {
            throw new Error(`GCloud alternative command failed: ${altStderr}`);
          }
          
          // Parse alternative output format
          const altLines = altStdout.trim().split('\n').filter(line => line.trim());
          
          if (altLines.length === 0 || (altLines.length === 1 && altLines[0] === '')) {
            return res.json({ images: [], message: `No images found in repository '${gcpRepository}'. Make sure the repository exists and contains Docker images.` });
          }
          
          const images = altLines.map(line => {
            const parts = line.split('\t');
            const [tag, timestamp] = parts;
            
            return {
              id: `${gcpRepository}:${tag}`,
              name: `${gcpLocation}-docker.pkg.dev/${projectId}/${gcpRepository}:${tag}`,
              created: timestamp ? new Date(timestamp).toLocaleString() : 'Unknown',
              size: 'Unknown',
              source: 'gcp'
            };
          });
          
          return res.json({ images });
        } catch (altError) {
          throw new Error(`Both gcloud commands failed. Original: ${stderr}, Alternative: ${altError.message}`);
        }
      } else {
        throw new Error(`GCloud command failed: ${stderr}`);
      }
    }
    
    const lines = stdout.trim().split('\n').filter(line => line.trim());
    
    if (lines.length === 0 || (lines.length === 1 && lines[0] === '')) {
      if (gcpRepository) {
        return res.json({ images: [], message: `No images found in repository '${gcpRepository}'. Make sure the repository exists and contains Docker images.` });
      } else {
        return res.json({ repositories: [], message: `No Docker repositories found in project '${projectId}' at location '${gcpLocation}'. Create a repository first or check your project ID and location.` });
      }
    }
    
    if (gcpRepository) {
      // Parse image list
      const images = lines.map(line => {
        const parts = line.split('\t');
        const [packageName, version, createTime, sizeBytes] = parts;
        
        return {
          id: `${packageName}:${version}`,
          name: `${gcpLocation}-docker.pkg.dev/${projectId}/${gcpRepository}/${packageName}:${version}`,
          created: createTime ? new Date(createTime).toLocaleString() : 'Unknown',
          size: sizeBytes ? (parseInt(sizeBytes) / 1024 / 1024).toFixed(2) + ' MB' : 'Unknown',
          source: 'gcp'
        };
      });
      
      res.json({ images });
    } else {
      // Parse repository list
      const repositories = lines.map(line => {
        const parts = line.split('\t');
        const [name, format, createTime] = parts;
        const repoName = name.split('/').pop(); // Extract just the repository name
        
        return {
          name: repoName,
          fullName: name,
          format: format,
          created: createTime ? new Date(createTime).toLocaleString() : 'Unknown'
        };
      });
      
      res.json({ repositories });
    }
  } catch (error) {
    console.error('Error fetching GCP images:', error);
    
    // Provide specific error messages
    if (error.message.includes('gcloud: command not found')) {
      res.status(500).json({ 
        error: 'Google Cloud SDK (gcloud) is not installed or not in PATH. Please install it from https://cloud.google.com/sdk/docs/install' 
      });
    } else if (error.message.includes('not authenticated')) {
      res.status(500).json({ 
        error: 'Not authenticated with Google Cloud. Please run: gcloud auth login' 
      });
    } else if (error.message.includes('does not exist') || error.message.includes('permission denied')) {
      res.status(500).json({ 
        error: `Access denied or project not found. Please check your project ID and ensure you have the necessary permissions. You may need to run: gcloud config set project ${req.body.projectId}` 
      });
    } else if (error.message.includes('timeout')) {
      res.status(500).json({ 
        error: 'Request timed out. Please check your internet connection and try again.' 
      });
    } else {
      res.status(500).json({ error: `Failed to fetch GCP images: ${error.message}` });
    }
  }
});

// API endpoint to run Trivy scan
app.post('/api/scan', async (req, res) => {
  try {
    const { imageName } = req.body;
    
    if (!imageName) {
      return res.status(400).json({ error: 'Image name is required' });
    }
    
    // Check if Trivy is installed
    await execPromise('trivy --version');
    
    // Notify clients that scan is starting
    io.emit('scanStatus', { 
      imageName, 
      status: 'started',
      message: `Starting scan for ${imageName}` 
    });
    
    // Run Trivy scan with comprehensive error handling
    const scanResults = await runTrivyScan(imageName);
    
    // Process results for our UI - Enhanced to include all types of findings
    const vulnerabilities = [];
    const secrets = [];
    const misconfigurations = [];
    const licenses = [];
    let totalVulnerabilities = 0;
    let totalSecrets = 0;
    let totalMisconfigurations = 0;
    let totalLicenses = 0;
    
    if (scanResults.Results) {
      scanResults.Results.forEach(result => {
        // Process vulnerabilities
        if (result.Vulnerabilities) {
          totalVulnerabilities += result.Vulnerabilities.length;
          result.Vulnerabilities.forEach(vuln => {
            vulnerabilities.push({
              type: 'vulnerability',
              severity: vuln.Severity,
              id: vuln.VulnerabilityID,
              pkgName: vuln.PkgName,
              installedVersion: vuln.InstalledVersion,
              fixedVersion: vuln.FixedVersion || 'None',
              title: vuln.Title || 'No title available',
              description: vuln.Description || 'No description available',
              references: vuln.References || [],
              cvss: vuln.CVSS || {}
            });
          });
        }
        
        // Process secrets
        if (result.Secrets) {
          totalSecrets += result.Secrets.length;
          result.Secrets.forEach(secret => {
            secrets.push({
              type: 'secret',
              severity: secret.Severity || 'UNKNOWN',
              id: secret.RuleID || 'Unknown Secret',
              title: secret.Title || 'Secret detected',
              description: secret.Description || 'A secret was detected in the image',
              category: secret.Category || 'Unknown',
              match: secret.Match || ''
            });
          });
        }
        
        // Process misconfigurations
        if (result.Misconfigurations) {
          totalMisconfigurations += result.Misconfigurations.length;
          result.Misconfigurations.forEach(misconfig => {
            misconfigurations.push({
              type: 'misconfiguration',
              severity: misconfig.Severity,
              id: misconfig.ID,
              title: misconfig.Title || 'Misconfiguration detected',
              description: misconfig.Description || 'A misconfiguration was detected',
              msg: misconfig.Message || '',
              resolution: misconfig.Resolution || 'No resolution provided'
            });
          });
        }
        
        // Process licenses
        if (result.Licenses) {
          totalLicenses += result.Licenses.length;
          result.Licenses.forEach(license => {
            licenses.push({
              type: 'license',
              severity: license.Severity || 'UNKNOWN',
              id: license.Category || 'License Issue',
              pkgName: license.PkgName,
              installedVersion: license.InstalledVersion,
              title: license.Name || 'License issue detected',
              description: license.Description || 'A license issue was detected'
            });
          });
        }
      });
    }
    
    // Combine all findings into a single vulnerabilities array for backward compatibility
    const allFindings = [
      ...vulnerabilities,
      ...secrets,
      ...misconfigurations,
      ...licenses
    ];
    
    const scanData = {
      vulnerabilities: allFindings,
      vulnerabilityDetails: {
        vulnerabilities: vulnerabilities,
        secrets: secrets,
        misconfigurations: misconfigurations,
        licenses: licenses
      },
      imageName: imageName,
      totalVulnerabilities: totalVulnerabilities,
      totalSecrets: totalSecrets,
      totalMisconfigurations: totalMisconfigurations,
      totalLicenses: totalLicenses,
      totals: {
        vulnerabilities: totalVulnerabilities,
        secrets: totalSecrets,
        misconfigurations: totalMisconfigurations,
        licenses: totalLicenses
      },
      rawResults: scanResults,
      timestamp: new Date().toISOString()
    };
    
    // Notify clients that scan is complete
    io.emit('scanStatus', { 
      imageName, 
      status: 'completed',
      message: `Scan completed for ${imageName}. Found ${totalVulnerabilities} vulnerabilities` 
    });
    
    // Emit real-time scan results
    io.emit('scanResults', scanData);
    
    // Check if headers have already been sent
    if (res.headersSent) {
      console.error('Headers already sent, cannot send response');
      return;
    }
    
    res.json(scanData);
  } catch (error) {
    console.error('Error running Trivy scan:', error);
    
    // Check if headers have already been sent
    if (res.headersSent) {
      console.error('Headers already sent, cannot send error response');
      return;
    }
    
    // Handle specific error types
    if (error.message.includes('Trivy is not installed')) {
      return res.status(500).json({ 
        error: 'Trivy is not installed or not in PATH. Please install Trivy from https://aquasecurity.github.io/trivy/ and ensure it\'s in your system PATH.' 
      });
    }
    
    if (error.message.includes('Permission denied')) {
      return res.status(500).json({ 
        error: error.message 
      });
    }
    
    if (error.message.includes('Failed to find or pull image')) {
      return res.status(500).json({ 
        error: `Image not found or accessible: ${error.message}` 
      });
    }
    
    if (error.message.includes('Trivy scan failed')) {
      return res.status(500).json({ 
        error: `Trivy scan failed: ${error.message}` 
      });
    }
    
    if (error.message.includes('Trivy exited successfully but failed to create output file')) {
      return res.status(500).json({ 
        error: `${error.message} This could mean the image has no vulnerabilities, or there's an issue with file permissions. The system has attempted a fallback method. Try running Trivy directly from the command line to verify: trivy image --format json ${imageName.split(' ')[0]}` 
      });
    }
    
    if (error.message.includes('connect') || error.message.includes('daemon')) {
      return res.status(500).json({ 
        error: 'Could not connect to container runtime daemon. Please ensure Docker or Podman is running and you have the necessary permissions. You may need to run: sudo usermod -aG docker $USER (for Docker) or check Podman socket permissions.' 
      });
    }
    
    if (error.message.includes('timed out')) {
      return res.status(500).json({ 
        error: 'Scan timed out. The image might be large or there might be network issues.' 
      });
    }
    
    if (error.message.includes('stdout maxBuffer') || error.message.includes('stderr maxBuffer')) {
      return res.status(500).json({ 
        error: 'Scan output is extremely large and exceeds memory limits. This image has many vulnerabilities. For very large images, consider using Trivy directly from the command line with output redirection to a file.' 
      });
    }
    
    if (error.message.includes('ENOSPC')) {
      return res.status(500).json({ 
        error: 'Not enough disk space to store scan results. Please free up disk space and try again.' 
      });
    }
    
    if (error.message.includes('ENOENT') && error.message.includes('trivy-output')) {
      return res.status(500).json({ 
        error: 'Trivy failed to create output file. This could be due to permissions issues with the temporary directory or Trivy encountering an error before creating the file. Please check that you have write permissions to the temporary directory and that Trivy is working correctly.' 
      });
    }
    
    // Generic error handler
    res.status(500).json({ error: error.message });
  }
});

// Function to run Trivy scan with comprehensive error handling
async function runTrivyScan(imageName) {
  return new Promise(async (resolve, reject) => {
    // Create a temporary file for the output
    const tempOutputFile = path.join(os.tmpdir(), `trivy-output-${Date.now()}-${Math.random().toString(36).substring(7)}.json`);
    
    try {
      // Detect the available container runtime first
      const runtime = await detectContainerRuntime();
      console.log(`Using container runtime: ${runtime} for image operations`);
      
      // Set up environment variables to ensure we use the correct runtime socket
      const env = { ...process.env };
      if (runtime === 'docker') {
        // Force Docker to use its native socket, not Podman's
        env.DOCKER_HOST = 'unix:///var/run/docker.sock';
        delete env.CONTAINER_HOST; // Remove any Podman-related env vars
      } else if (runtime === 'podman') {
        // For Podman, ensure we use Podman's socket
        env.CONTAINER_HOST = env.XDG_RUNTIME_DIR ? `unix://${env.XDG_RUNTIME_DIR}/podman/podman.sock` : 'unix:///run/user/1000/podman/podman.sock';
      }
      
      // Check if the image exists using the detected runtime
      const inspectCommand = `${runtime} image inspect ${imageName}`;
      
      exec(inspectCommand, { timeout: 10000, env }, (inspectError, inspectStdout, inspectStderr) => {
        if (inspectError) {
          // Image doesn't exist locally, try to pull it using the same runtime
          io.emit('scanStatus', { 
            imageName, 
            status: 'pulling',
            message: `Pulling image ${imageName} using ${runtime}...` 
          });
          
          const pullCommand = `${runtime} pull ${imageName}`;
          exec(pullCommand, { timeout: 120000, env }, (pullError, pullStdout, pullStderr) => {
            if (pullError) {
              const errorMsg = `Failed to find or pull image '${imageName}' using ${runtime}. Inspect error: ${inspectError.message}, Pull error: ${pullError.message}`;
              reject(new Error(errorMsg));
              return;
            }
            // Proceed with Trivy scan after successful pull
            runTrivyScanProcess(imageName, tempOutputFile, resolve, reject, env);
          });
          return;
        }
        // Proceed with Trivy scan - image exists
        runTrivyScanProcess(imageName, tempOutputFile, resolve, reject, env);
      });
    } catch (runtimeError) {
      reject(new Error(`Failed to detect container runtime: ${runtimeError.message}`));
    }
  });
}

// Helper function to run the actual Trivy scan process
function runTrivyScanProcess(imageName, tempOutputFile, resolve, reject, env) {
  let stderr = '';
  let stdout = '';
  
  // Set up proper environment for Trivy to use the correct container runtime
  const trivyEnv = env || process.env;
  
  // Use spawn with output redirected to a file to handle extremely large outputs
  const trivyProcess = spawn('trivy', ['image', '--format', 'json', '--quiet', '-o', tempOutputFile, imageName], {
    env: trivyEnv
  });
  
  trivyProcess.stdout.on('data', (data) => {
    stdout += data.toString();
  });
  
  trivyProcess.stderr.on('data', (data) => {
    stderr += data.toString();
  });
  
  trivyProcess.on('close', async (code) => {
    try {
      // Handle non-zero exit codes
      if (code !== 0) {
        // Clean up the temporary file
        await fs.unlink(tempOutputFile).catch(() => {});
        
        // Create a detailed error message
        let errorMsg = `Trivy scan failed with exit code ${code}.`;
        if (stderr) errorMsg += ` stderr: ${stderr}`;
        if (stdout) errorMsg += ` stdout: ${stdout}`;
        
        reject(new Error(errorMsg));
        return;
      }
      
      // Check if the output file was created
      try {
        await fs.access(tempOutputFile);
      } catch (accessError) {
        // File doesn't exist - this might be because the image has no vulnerabilities
        // Let's try running Trivy without the -o flag to see what it outputs
        runTrivyScanFallback(imageName, resolve, reject, stderr, stdout, trivyEnv);
        return;
      }
      
      // Check file size
      const stats = await fs.stat(tempOutputFile);
      if (stats.size === 0) {
        // Clean up the temporary file
        await fs.unlink(tempOutputFile).catch(() => {});
        
        // Try fallback method
        runTrivyScanFallback(imageName, resolve, reject, stderr, stdout, trivyEnv);
        return;
      }
      
      // Read the output file
      const fileContent = await fs.readFile(tempOutputFile, 'utf8');
      
      // Clean up the temporary file
      await fs.unlink(tempOutputFile).catch(() => {});
      
      // Check if the output is HTML (indicating an error page)
      if (fileContent.trim().startsWith('<')) {
        let errorMsg = `Trivy returned HTML instead of JSON. This usually means the image was not found or there was a network error.`;
        if (stderr) errorMsg += ` stderr: ${stderr}`;
        if (stdout) errorMsg += ` stdout: ${stdout}`;
        
        reject(new Error(errorMsg));
        return;
      }
      
      // Parse the JSON
      let scanResults;
      try {
        scanResults = JSON.parse(fileContent);
      } catch (parseError) {
        reject(new Error(`Failed to parse Trivy JSON output: ${parseError.message}. Output: ${fileContent.substring(0, 200)}...`));
        return;
      }
      
      resolve(scanResults);
    } catch (error) {
      // Clean up the temporary file if it exists
      await fs.unlink(tempOutputFile).catch(() => {});
      reject(new Error(`Failed to process Trivy output: ${error.message}`));
    }
  });
  
  trivyProcess.on('error', (error) => {
    // Clean up the temporary file if it exists
    fs.unlink(tempOutputFile).catch(() => {});
    reject(new Error(`Failed to start Trivy process: ${error.message}`));
  });
}

// Fallback function to run Trivy scan with stdout capture
function runTrivyScanFallback(imageName, resolve, reject, previousStderr, previousStdout, env) {
  let stderr = previousStderr || '';
  let stdout = previousStdout || '';
  
  // Set up proper environment for Trivy to use the correct container runtime
  const trivyEnv = env || process.env;
  
  // Run Trivy without -o flag to capture output directly
  const trivyProcess = spawn('trivy', ['image', '--format', 'json', '--quiet', imageName], {
    env: trivyEnv
  });
  
  trivyProcess.stdout.on('data', (data) => {
    stdout += data.toString();
  });
  
  trivyProcess.stderr.on('data', (data) => {
    stderr += data.toString();
  });
  
  trivyProcess.on('close', (code) => {
    try {
      // Handle non-zero exit codes
      if (code !== 0) {
        let errorMsg = `Trivy scan failed with exit code ${code} (fallback method).`;
        if (stderr) errorMsg += ` stderr: ${stderr}`;
        if (stdout) errorMsg += ` stdout: ${stdout}`;
        
        reject(new Error(errorMsg));
        return;
      }
      
      // Check if we have any output
      if (!stdout || stdout.trim() === '') {
        // Image likely has no vulnerabilities
        const scanResults = {
          Results: []
        };
        resolve(scanResults);
        return;
      }
      
      // Check if the output is HTML (indicating an error page)
      if (stdout.trim().startsWith('<')) {
        let errorMsg = `Trivy returned HTML instead of JSON (fallback method). This usually means the image was not found or there was a network error.`;
        if (stderr) errorMsg += ` stderr: ${stderr}`;
        
        reject(new Error(errorMsg));
        return;
      }
      
      // Parse the JSON
      let scanResults;
      try {
        scanResults = JSON.parse(stdout);
      } catch (parseError) {
        // If parsing fails but we have output, it might be a special case
        if (stdout.includes('"Results":[]') || stdout.includes('"Vulnerabilities":null')) {
          // This is a valid Trivy response indicating no vulnerabilities
          scanResults = {
            Results: []
          };
          resolve(scanResults);
          return;
        }
        
        reject(new Error(`Failed to parse Trivy JSON output (fallback method): ${parseError.message}. Output: ${stdout.substring(0, 200)}...`));
        return;
      }
      
      resolve(scanResults);
    } catch (error) {
      reject(new Error(`Failed to process Trivy output (fallback method): ${error.message}`));
    }
  });
  
  trivyProcess.on('error', (error) => {
    reject(new Error(`Failed to start Trivy process (fallback method): ${error.message}`));
  });
}

// API endpoint to get scan results by image name
app.get('/api/scan-results/:imageName', async (req, res) => {
  try {
    const { imageName } = req.params;
    
    // In a real implementation, we would retrieve results from a database
    // For now, we'll return a mock response
    res.json({
      imageName: imageName,
      vulnerabilities: [],
      totalVulnerabilities: 0,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API endpoint to send report to Slack
app.post('/api/slack/report', async (req, res) => {
  try {
    const { webhookUrl, scanData } = req.body;
    
    if (!webhookUrl || !scanData) {
      return res.status(400).json({ error: 'Webhook URL and scan data are required' });
    }
    
    // Group vulnerabilities by severity
    const severityCounts = {};
    scanData.vulnerabilities.forEach(vuln => {
      if (!severityCounts[vuln.severity]) {
        severityCounts[vuln.severity] = 0;
      }
      severityCounts[vuln.severity]++;
    });
    
    // Create Slack message payload
    const slackMessage = {
      text: `*Trivy Security Scan Report* for \`${scanData.imageName}\``,
      attachments: [
        {
          color: "danger",
          fields: [
            {
              title: "Scan Summary",
              value: `Total Vulnerabilities: ${scanData.totalVulnerabilities}`,
              short: true
            },
            {
              title: "Severity Breakdown",
              value: Object.entries(severityCounts).map(([severity, count]) => 
                `${severity}: ${count}`).join('\n'),
              short: true
            },
            {
              title: "Scan Timestamp",
              value: new Date(scanData.timestamp).toLocaleString(),
              short: true
            }
          ]
        }
      ]
    };
    
    // Add top vulnerabilities if any
    if (scanData.vulnerabilities.length > 0) {
      const topVulns = scanData.vulnerabilities.slice(0, 5);
      slackMessage.attachments.push({
        color: "warning",
        title: "Top Vulnerabilities",
        fields: topVulns.map(vuln => ({
          title: `${vuln.severity}: ${vuln.id}`,
          value: `${vuln.pkgName} (${vuln.installedVersion}) - ${vuln.title || 'No title'}`,
          short: false
        }))
      });
    }
    
    // Send to Slack
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(slackMessage)
    });
    
    if (!response.ok) {
      throw new Error(`Slack API error: ${response.status} ${response.statusText}`);
    }
    
    res.json({ success: true, message: 'Report sent to Slack successfully' });
  } catch (error) {
    console.error('Error sending report to Slack:', error);
    res.status(500).json({ error: `Failed to send report to Slack: ${error.message}` });
  }
});

// API endpoint to export PDF report
app.post('/api/export/pdf', async (req, res) => {
  try {
    const reportData = req.body;
    
    if (!reportData || !reportData.imageName) {
      return res.status(400).json({ error: 'Report data with image name is required' });
    }
    
    // Generate HTML content for the PDF report
    const htmlContent = generatePdfHtmlContent(reportData);
    
    // Set response headers for HTML download that can be printed to PDF
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `inline; filename="trivy-report-${reportData.imageName.replace(/[\/:]/g, '_')}-${Date.now()}.html"`);
    
    res.send(htmlContent);
  } catch (error) {
    console.error('Error exporting report:', error);
    res.status(500).json({ error: `Failed to export report: ${error.message}` });
  }
});

// Generate HTML content for PDF report
function generatePdfHtmlContent(reportData) {
  const { imageName, timestamp, summary, vulnerabilities } = reportData;
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Trivy Security Report - ${imageName}</title>
        <style>
            @media print {
                body { margin: 0; }
                .no-print { display: none; }
                .page-break { page-break-before: always; }
            }
            body { 
                font-family: Arial, sans-serif; 
                margin: 20px; 
                line-height: 1.6;
                color: #333;
            }
            .header { 
                text-align: center; 
                margin-bottom: 30px; 
                padding: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border-radius: 8px;
            }
            .header h1 {
                margin: 0 0 10px 0;
                font-size: 2rem;
            }
            .header h2 {
                margin: 0 0 10px 0;
                font-size: 1.5rem;
                opacity: 0.9;
            }
            .summary { 
                background: #f8f9fa; 
                padding: 20px; 
                margin-bottom: 30px;
                border-radius: 8px;
                border-left: 5px solid #3498db;
            }
            .summary h3 {
                margin-top: 0;
                color: #2c3e50;
            }
            .summary-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 15px;
                margin-top: 15px;
            }
            .summary-item {
                background: white;
                padding: 15px;
                border-radius: 6px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                text-align: center;
            }
            .summary-count {
                font-size: 2rem;
                font-weight: bold;
                color: #3498db;
                display: block;
            }
            .summary-label {
                color: #7f8c8d;
                font-size: 0.9rem;
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            .vulnerabilities-section {
                margin-top: 30px;
            }
            .vulnerability { 
                border: 1px solid #ddd; 
                margin: 15px 0; 
                padding: 20px;
                border-radius: 8px;
                background: white;
            }
            .vulnerability h4 {
                margin-top: 0;
                font-size: 1.2rem;
            }
            .severity-critical { border-left: 5px solid #800000; }
            .severity-high { border-left: 5px solid #e74c3c; }
            .severity-medium { border-left: 5px solid #f39c12; }
            .severity-low { border-left: 5px solid #3498db; }
            .severity-unknown { border-left: 5px solid #95a5a6; }
            .severity-badge {
                padding: 4px 8px;
                border-radius: 4px;
                color: white;
                font-size: 0.8rem;
                font-weight: bold;
                text-transform: uppercase;
            }
            .severity-critical .severity-badge { background: #800000; }
            .severity-high .severity-badge { background: #e74c3c; }
            .severity-medium .severity-badge { background: #f39c12; }
            .severity-low .severity-badge { background: #3498db; }
            .severity-unknown .severity-badge { background: #95a5a6; }
            .vuln-details {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                gap: 15px;
                margin: 15px 0;
            }
            .vuln-detail {
                background: #f8f9fa;
                padding: 10px;
                border-radius: 4px;
            }
            .vuln-detail strong {
                color: #2c3e50;
            }
            .print-instructions {
                background: #e8f4fd;
                border: 1px solid #bee5eb;
                border-radius: 8px;
                padding: 20px;
                margin-bottom: 30px;
                text-align: center;
            }
            .print-btn {
                background: #3498db;
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 6px;
                cursor: pointer;
                font-size: 1rem;
                margin: 0 10px;
            }
            .print-btn:hover {
                background: #2980b9;
            }
            .footer {
                margin-top: 40px;
                padding: 20px;
                background: #2c3e50;
                color: white;
                text-align: center;
                border-radius: 8px;
            }
        </style>
        <script>
            function printReport() {
                window.print();
            }
            function savePDF() {
                if (window.chrome) {
                    window.print();
                } else {
                    alert('For best PDF results, please use Chrome browser and select "Save as PDF" in the print dialog.');
                    window.print();
                }
            }
        </script>
    </head>
    <body>
        <div class="print-instructions no-print">
            <h3>📄 Generate PDF Report</h3>
            <p>Click the button below to save this report as a PDF file:</p>
            <button class="print-btn" onclick="savePDF()">💾 Save as PDF</button>
            <button class="print-btn" onclick="printReport()">🖨️ Print Report</button>
            <p><small>In the print dialog, select "Save as PDF" as the destination.</small></p>
        </div>
        
        <div class="header">
            <h1>🔐 Trivy Security Scan Report</h1>
            <h2>${imageName}</h2>
            <p>Generated on: ${timestamp}</p>
        </div>
        
        <div class="summary">
            <h3>📊 Executive Summary</h3>
            <div class="summary-grid">
                <div class="summary-item">
                    <span class="summary-count">${summary.vulnerabilities || 0}</span>
                    <span class="summary-label">Vulnerabilities</span>
                </div>
                <div class="summary-item">
                    <span class="summary-count">${summary.secrets || 0}</span>
                    <span class="summary-label">Secrets</span>
                </div>
                <div class="summary-item">
                    <span class="summary-count">${summary.misconfigurations || 0}</span>
                    <span class="summary-label">Misconfigurations</span>
                </div>
                <div class="summary-item">
                    <span class="summary-count">${summary.licenses || 0}</span>
                    <span class="summary-label">License Issues</span>
                </div>
            </div>
        </div>
        
        <div class="vulnerabilities-section">
            <h3>🔍 Detailed Security Findings</h3>
            ${vulnerabilities && vulnerabilities.length > 0 ? 
                vulnerabilities.map((vuln, index) => `
                    <div class="vulnerability severity-${vuln.severity.toLowerCase()}">
                        <h4>
                            ${index + 1}. ${vuln.id} 
                            <span class="severity-badge">${vuln.severity}</span>
                        </h4>
                        <div class="vuln-details">
                            <div class="vuln-detail">
                                <strong>📦 Package:</strong> ${vuln.pkgName || 'N/A'}
                            </div>
                            <div class="vuln-detail">
                                <strong>📋 Status:</strong> ${vuln.status || 'Unknown'}
                            </div>
                            <div class="vuln-detail">
                                <strong>🔧 Installed Version:</strong> ${vuln.installedVersion || 'N/A'}
                            </div>
                            <div class="vuln-detail">
                                <strong>✅ Fixed Version:</strong> ${vuln.fixedVersion || 'None'}
                            </div>
                        </div>
                        <div class="vuln-detail">
                            <strong>📝 Description:</strong> ${vuln.title || vuln.description || 'No description available'}
                        </div>
                    </div>
                `).join('') 
                : '<div class="vulnerability"><h4>✅ No security vulnerabilities found!</h4><p>This image appears to be secure with no known vulnerabilities detected.</p></div>'
            }
        </div>
        
        <div class="footer">
            <p>🛡️ Report generated by Trivy GUI Application</p>
            <p>Generated at: ${new Date().toISOString()}</p>
            <p>For more information about Trivy, visit: <a href="https://trivy.dev" style="color: #3498db;">https://trivy.dev</a></p>
        </div>
    </body>
    </html>
  `;
}

// Helper function to generate HTML content for PDF
function generatePdfHtmlContent(reportData) {
  const { imageName, timestamp, summary, vulnerabilities } = reportData;
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Trivy Security Report - ${imageName}</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { background: #f5f5f5; padding: 15px; margin-bottom: 20px; }
            .vulnerability { border: 1px solid #ddd; margin: 10px 0; padding: 10px; }
            .severity-high { border-left: 5px solid #e74c3c; }
            .severity-medium { border-left: 5px solid #f39c12; }
            .severity-low { border-left: 5px solid #3498db; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Trivy Security Scan Report</h1>
            <h2>${imageName}</h2>
            <p>Generated on: ${timestamp}</p>
        </div>
        
        <div class="summary">
            <h3>Summary</h3>
            <p>Vulnerabilities: ${summary.vulnerabilities || 0}</p>
            <p>Secrets: ${summary.secrets || 0}</p>
            <p>Misconfigurations: ${summary.misconfigurations || 0}</p>
            <p>License Issues: ${summary.licenses || 0}</p>
        </div>
        
        <div class="vulnerabilities">
            <h3>Vulnerabilities</h3>
            ${vulnerabilities.map(vuln => `
                <div class="vulnerability severity-${vuln.severity.toLowerCase()}">
                    <h4>${vuln.id} (${vuln.severity})</h4>
                    <p><strong>Package:</strong> ${vuln.pkgName}</p>
                    <p><strong>Installed Version:</strong> ${vuln.installedVersion}</p>
                    <p><strong>Fixed Version:</strong> ${vuln.fixedVersion}</p>
                    <p><strong>Description:</strong> ${vuln.description}</p>
                </div>
            `).join('')}
        </div>
    </body>
    </html>
  `;
}

// New endpoint to get real-time dashboard data
app.get('/api/dashboard/:imageName', async (req, res) => {
  try {
    const { imageName } = req.params;
    
    // In a real implementation, we would retrieve results from a database
    // For now, we'll return a mock response
    res.json({
      imageName: imageName,
      vulnerabilities: [],
      totalVulnerabilities: 0,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// WebSocket connection for real-time updates
io.on('connection', (socket) => {
  console.log('User connected');
  
  // Send initial connection message
  socket.emit('connectionStatus', { 
    status: 'connected', 
    message: 'Connected to Trivy Web App' 
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});