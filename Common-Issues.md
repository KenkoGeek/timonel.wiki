# Common Issues

Solutions to frequently encountered problems when using Timonel.

## Installation Issues

### 1. CLI Not Found After Installation

**Problem:**

```bash
$ tl --version
command not found: tl
```

**Solution:**

```bash
# Install globally
npm install -g timonel

# Verify installation
tl --version

# If still not found, check PATH
echo $PATH
npm config get prefix

# Add npm global bin to PATH if needed
export PATH="$(npm config get prefix)/bin:$PATH"
```

### 2. Permission Denied on Global Install

**Problem:**

```bash
$ npm install -g timonel
EACCES: permission denied
```

**Solution:**

```bash
# Option 1: Use npx (no global install needed)
tl --version

# Option 2: Fix npm permissions
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.bashrc
source ~/.bashrc

# Option 3: Use sudo (not recommended)
sudo npm install -g timonel
```

### 3. Node.js Version Compatibility

**Problem:**

```bash
$ tl init my-app
Error: Requires Node.js 20 or higher
```

**Solution:**

```bash
# Check current version
node --version

# Install Node.js 20+ using nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# Or using package manager
# macOS
brew install node@20

# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

## Chart Generation Issues

### 1. TypeScript Compilation Errors

**Problem:**

```bash
$ tl synth . ./dist
Error: Cannot find module 'timonel'
```

**Solution:**

```bash
# Ensure timonel is installed in project
npm install timonel

# Check package.json
cat package.json | grep timonel

# If missing, add it
npm install timonel --save

# For development
npm install timonel --save-dev
```

### 2. Import Path Issues

**Problem:**

```typescript
// ❌ Wrong import in examples
import { Rutter } from '../../src';
```

**Solution:**

```typescript
// ✅ Correct import
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';
```

### 3. Values Reference Errors

**Problem:**

```bash
$ helm template test ./dist
Error: template: deployment.yaml:15: undefined variable "Values.nonexistent"
```

**Solution:**

```typescript
// ❌ Wrong: referencing undefined value
replicas: Number(valuesRef('nonexistent.replicas'))

// ✅ Correct: ensure value exists in defaultValues
const rutter = new Rutter({
  defaultValues: {
    replicas: 1, // Define the value
    app: {
      replicas: 1 // Or nested value
    }
  }
});

// Then reference it correctly
replicas: Number(valuesRef('replicas'))
// or
replicas: Number(valuesRef('app.replicas'))
```

## Helm Integration Issues

### 1. Helm Not Found

**Problem:**

```bash
$ tl validate .
Error: helm not found in PATH
```

**Solution:**

```bash
# Install Helm
# macOS
brew install helm

# Windows
choco install kubernetes-helm

# Linux
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# Verify installation
helm version
```

### 2. Invalid Helm Templates

**Problem:**

```bash
$ helm lint ./dist
Error: template: deployment.yaml:10: bad character U+0022 '"'
```

**Solution:**

```typescript
// ❌ Wrong: Double quotes in YAML
env: [
  { name: 'NODE_ENV', value: '"production"' } // Extra quotes
]

// ✅ Correct: Proper string values
env: [
  { name: 'NODE_ENV', value: valuesRef('app.environment') }
]

// In defaultValues
defaultValues: {
  app: {
    environment: 'production' // No extra quotes
  }
}
```

### 3. Template Syntax Errors

**Problem:**

```bash
$ helm template test ./dist
Error: template: service.yaml:8: function "include" not defined
```

**Solution:**

```typescript
// ❌ Wrong: Using undefined template function
selector: include('myapp.selectorLabels')

// ✅ Correct: Define helper first or use direct values
const rutter = new Rutter({
  helpersTpl: [
    {
      name: 'myapp.selectorLabels',
      body: `app.kubernetes.io/name: {{ include "myapp.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}`
    }
  ]
});

// Then use it
selector: include('myapp.selectorLabels')

// Or use direct values
selector: { app: 'myapp', instance: '{{ .Release.Name }}' }
```

## Kubernetes Deployment Issues

### 1. ImagePullBackOff

**Problem:**

```bash
$ kubectl get pods
NAME                     READY   STATUS             RESTARTS   AGE
myapp-7d4b8c8f9d-xyz12   0/1     ImagePullBackOff   0          2m
```

**Solution:**

```typescript
// ✅ Ensure correct image configuration
const rutter = new Rutter({
  defaultValues: {
    image: {
      repository: 'nginx', // Correct repository
      tag: '1.27', // Valid tag
      pullPolicy: 'IfNotPresent'
    }
  }
});

// For private registries
rutter.addSecret({
  name: 'registry-secret',
  type: 'kubernetes.io/dockerconfigjson',
  data: {
    '.dockerconfigjson': 'base64-encoded-docker-config'
  }
});

rutter.addDeployment({
  name: 'myapp',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  imagePullSecrets: ['registry-secret']
});
```

### 2. CrashLoopBackOff

**Problem:**

```bash
$ kubectl get pods
NAME                     READY   STATUS             RESTARTS   AGE
myapp-7d4b8c8f9d-xyz12   0/1     CrashLoopBackOff   5          5m
```

**Solution:**

```bash
# Check pod logs
kubectl logs myapp-7d4b8c8f9d-xyz12

# Check pod events
kubectl describe pod myapp-7d4b8c8f9d-xyz12

# Common fixes:
```

```typescript
// ✅ Add proper health checks
rutter.addDeployment({
  name: 'myapp',
  image: 'myapp:latest',
  livenessProbe: {
    httpGet: { path: '/health', port: 8080 },
    initialDelaySeconds: 30, // Give app time to start
    periodSeconds: 10
  },
  readinessProbe: {
    httpGet: { path: '/ready', port: 8080 },
    initialDelaySeconds: 5,
    periodSeconds: 5
  }
});

// ✅ Set proper resource limits
resources: {
  requests: { cpu: '100m', memory: '128Mi' },
  limits: { cpu: '500m', memory: '512Mi' }
}

// ✅ Fix environment variables
env: [
  { name: 'PORT', value: '8080' },
  { name: 'NODE_ENV', value: 'production' }
]
```

### 3. Service Not Accessible

**Problem:**

```bash
$ curl http://myapp.example.com
curl: (7) Failed to connect
```

**Solution:**

```bash
# Check service
kubectl get svc myapp

# Check endpoints
kubectl get endpoints myapp

# Check ingress
kubectl get ingress myapp
kubectl describe ingress myapp
```

```typescript
// ✅ Ensure service selector matches deployment labels
rutter.addDeployment({
  name: 'myapp',
  labels: { app: 'myapp', version: 'v1' }, // Labels on deployment
  selector: { app: 'myapp' } // Selector for pods
});

rutter.addService({
  name: 'myapp',
  selector: { app: 'myapp' }, // Must match deployment selector
  ports: [{ port: 80, targetPort: 8080 }]
});

// ✅ Check ingress configuration
rutter.addIngress({
  name: 'myapp',
  rules: [{
    host: 'myapp.example.com',
    paths: [{
      path: '/',
      pathType: 'Prefix',
      service: 'myapp', // Must match service name
      port: 80 // Must match service port
    }]
  }]
});
```

## Performance Issues

### 1. Slow Chart Generation

**Problem:**

```bash
$ tl synth . ./dist
# Takes very long time
```

**Solution:**

```bash
# Check for large files in project
find . -size +10M -type f

# Exclude unnecessary files
echo "node_modules/" >> .gitignore
echo "dist/" >> .gitignore
echo "*.log" >> .gitignore

# Use specific paths
tl synth ./chart.ts ./dist
```

### 2. Large Generated Charts

**Problem:**

```bash
$ ls -la dist/templates/
# Very large template files
```

**Solution:**

```typescript
// ✅ Use custom manifest naming to organize files
const rutter = new Rutter({
  manifestName: 'myapp',
  singleManifestFile: false // Separate files
});

// ✅ Or combine into single file
const rutter = new Rutter({
  manifestName: 'myapp',
  singleManifestFile: true // Single file
});
```

### 3. Memory Issues During Generation

**Problem:**

```bash
$ tl synth . ./dist
FATAL ERROR: Ineffective mark-compacts near heap limit
```

**Solution:**

```bash
# Increase Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=4096"
tl synth . ./dist

# Or run with specific memory
node --max-old-space-size=4096 $(which tl) synth . ./dist
```

## Umbrella Chart Issues

### 1. Subchart Not Found

**Problem:**

```bash
$ tl umbrella synth ./dist
Error: Cannot find subchart at ./charts/database/chart.ts
```

**Solution:**

```bash
# Ensure subchart exists
ls -la charts/database/chart.ts

# Create missing subchart
tl umbrella add database

# Check umbrella.ts imports
```

```typescript
// ✅ Correct import path
import { rutter as database } from './charts/database/chart';

// ❌ Wrong import path
import { rutter as database } from './database/chart';
```

### 2. Dependency Issues

**Problem:**

```bash
$ helm install myapp ./dist
Error: found in Chart.yaml, but missing in charts/ directory
```

**Solution:**

```bash
# Check generated Chart.yaml
cat dist/Chart.yaml

# Ensure all subcharts are included
ls -la dist/charts/

# Regenerate umbrella chart
tl umbrella synth ./dist
```

### 3. Values Not Propagating

**Problem:**
Values defined in umbrella chart not reaching subcharts.

**Solution:**

```typescript
// ✅ Correct values structure in umbrella
const umbrella = new Rutter({
  meta: { name: 'umbrella-chart', version: '1.0.0' },
  defaultValues: {
    database: { /* database values */ },
    api: { /* api values */ }
  },
  envValues: {
    prod: {
      database: { // Subchart name as key
        persistence: { size: '100Gi' }
      },
      api: { // Subchart name as key
        replicas: 5
      }
    }
  }
});

// ❌ Wrong values structure
envValues: {
  prod: {
    persistence: { size: '100Gi' }, // Missing subchart namespace
    replicas: 5
  }
}
```

## Debugging Tips

### 1. Enable Debug Mode

```bash
# Generate with debug information
tl synth . ./dist --debug

# Helm template with debug
helm template test ./dist --debug

# Dry run with debug
helm install test ./dist --dry-run --debug
```

### 2. Validate Step by Step

```bash
# 1. Validate TypeScript
tl validate .

# 2. Generate charts
tl synth . ./dist

# 3. Lint generated charts
helm lint ./dist

# 4. Template without installing
helm template test ./dist

# 5. Dry run install
helm install test ./dist --dry-run
```

### 3. Check Generated Files

```bash
# Examine generated Chart.yaml
cat dist/Chart.yaml

# Check values files
cat dist/values.yaml
cat dist/values-dev.yaml
cat dist/values-prod.yaml

# Review templates
ls -la dist/templates/
cat dist/templates/deployment-*.yaml
```

## Getting Help

### 1. Check Documentation

- **[Installation](Installation)** - Setup issues
- **[Quick Start](Quick-Start)** - Basic usage
- **[CLI Commands](CLI-Commands)** - Command reference
- **[Examples](Examples)** - Working examples

### 2. Community Support

- **GitHub Issues**: [Report bugs](https://github.com/KenkoGeek/timonel/issues)
- **Discussions**: [Ask questions](https://github.com/KenkoGeek/timonel/discussions)
- **Examples**: [Browse examples](https://github.com/KenkoGeek/timonel/tree/main/examples)

### 3. Diagnostic Information

When reporting issues, include:

```bash
# System information
tl --version
node --version
npm --version
helm version

# Project information
cat package.json
ls -la charts/

# Error output
tl synth . ./dist 2>&1 | tee error.log
```

## Next Steps

- **[FAQ](FAQ)** - Frequently asked questions
- **[Best Practices](Best-Practices)** - Avoid common pitfalls
- **[Migration Guides](Migration-Guides)** - Upgrade guidance
- **[Support](Support)** - Get additional help
