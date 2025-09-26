#!/bin/bash

# Trivy Installation Script for Linux/macOS

echo "Installing Trivy security scanner..."

# Detect OS
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    if ! command -v brew &> /dev/null; then
        echo "Homebrew not found. Installing Homebrew first..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    fi
    
    echo "Installing Trivy using Homebrew..."
    brew install trivy
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    echo "Installing Trivy on Linux..."
    
    # Using apt (Debian/Ubuntu)
    if command -v apt &> /dev/null; then
        sudo apt update
        sudo apt install trivy -y
    # Using yum (RHEL/CentOS/Fedora)
    elif command -v yum &> /dev/null; then
        sudo yum install trivy -y
    # Using dnf (Fedora)
    elif command -v dnf &> /dev/null; then
        sudo dnf install trivy -y
    else
        echo "Unsupported package manager. Please install Trivy manually."
        echo "Visit: https://aquasecurity.github.io/trivy/latest/getting-started/installation/"
        exit 1
    fi
else
    echo "Unsupported OS. Please install Trivy manually."
    echo "Visit: https://aquasecurity.github.io/trivy/latest/getting-started/installation/"
    exit 1
fi

if command -v trivy &> /dev/null; then
    echo "Trivy installed successfully!"
    echo "You can now run the Trivy GUI application."
else
    echo "Failed to install Trivy. Please install it manually."
    echo "Visit: https://aquasecurity.github.io/trivy/latest/getting-started/installation/"
fi