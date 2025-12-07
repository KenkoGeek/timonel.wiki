# Timonel

**Timonel** (from Spanish, meaning "helmsman") is a powerful TypeScript library that programmatically generates Kubernetes manifests and Helm charts using CDK8s. Like a helmsman steers a ship, Timonel provides the tools and structure to navigate the complexities of cloud-native application development and deployment.

[![npm version](https://badge.fury.io/js/timonel.svg)](https://badge.fury.io/js/timonel)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.9+-blue.svg)](https://www.typescriptlang.org/)

## 🚀 Quick Start

```bash
# Install Timonel
npm install -g timonel

# Initialize a new chart
tl init my-app

# Navigate to your chart
cd my-app

# Synthesize the Helm chart
tl synth

# Install your chart
helm install my-app ./dist
```

## ✨ Key Features

### 🏗️ **Programmatic Chart Generation**
- **TypeScript-First**: Define your infrastructure using familiar TypeScript syntax
- **Type Safety**: Full TypeScript support with IntelliSense and compile-time validation
- **CDK8s Integration**: Built on top of CDK8s for robust Kubernetes resource management

### 🎯 **Helm Chart Management**
- **Complete Helm Charts**: Generates standard Helm charts with templates, values, and helpers
- **Type-Safe Helpers**: Modern `valuesRef()`, `v.if()`, `v.with()`, `v.range()` for 100% type-safe template generation
- **Umbrella Charts**: Create complex multi-service applications with dependency management
- **Environment Variables**: Flexible configuration with Vault integration support
- **Flexible Configuration**: Enhanced `ChartProps` with optional namespace, labels, and annotations

### ☁️ **Cloud Provider Integration**
- **AWS Resources**: Native support for AWS services (ALB, EBS, EFS, IRSA, ECR)
- **Karpenter Integration**: Advanced node provisioning and scaling with Karpenter
- **Multi-Cloud Ready**: Extensible architecture for other cloud providers

### 🛡️ **Security & Best Practices**
- **Input Validation**: Built-in security validation and sanitization
- **Path Traversal Protection**: Secure file handling and path validation
- **Security Scanning**: Integrated security checks and vulnerability scanning
- **Enhanced YAML Processing**: Advanced Helm template validation and prettification

## 📚 Documentation

### Getting Started
- [**Quick Start Guide**](Quick-Start) - Get up and running in minutes
- [**Installation Guide**](Installation) - Detailed installation instructions
- [**First Chart Tutorial**](First-Chart-Tutorial) - Step-by-step tutorial

### Core Concepts
- [**API Reference**](API-Reference) - Complete API documentation
- [**Rutter Class Guide**](Rutter-Guide) - Understanding the core Rutter class
- [**Helm Integration**](Helm-Integration) - How Timonel works with Helm

### CLI Usage
- [**CLI Simple Chart**](Cli-Simple-Chart) - Basic CLI usage
- [**CLI Umbrella Chart**](Cli-Umbrella-Chart) - Advanced umbrella charts
- [**CLI Reference**](CLI-Reference) - Complete CLI documentation

### Examples & Patterns
- [**WordPress + MySQL Example**](WP-Complete-Example) - Complete web application
- [**AWS Resources Examples**](AWS-Resources) - AWS-specific patterns
- [**Best Practices**](Best-Practices) - Recommended patterns and practices
- [**Migration Guide**](Migration-Guide) - Migrate from legacy helpers to modern type-safe helpers

### Advanced Topics
- **[Type-Safe Helm Helpers](Helm-Helpers-System)** - Modern `valuesRef()`, `v.if()`, `v.with()`, `v.range()` for 100% type-safe template generation
- [**Environment Variables**](Environment-Variables) - Flexible configuration with Vault integration
- [**Custom Helpers**](Custom-Helpers) - Creating custom Helm template helpers
- [**Environment Management**](Environment-Management) - Multi-environment deployments
- [**Testing Strategies**](Testing-Strategies) - Testing your charts

## 🎯 Use Cases

### **Type-Safe Helm Values**
```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  replicas: number;
  image: { repository: string; tag: string };
  production: boolean;
  autoscaling: { enabled: boolean };
}

const rutter = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: { repository: 'myapp', tag: 'latest' },
    production: false,
    autoscaling: { enabled: false }
  }
});

const v = valuesRef<MyValues>();

// Type-safe value references
rutter.addManifest({
  spec: {
    replicas: v.replicas,
    template: {
      spec: {
        containers: [{
          image: `{{ .Values.image.repository }}:{{ .Values.image.tag }}`
        }]
      }
    }
  }
}, 'deployment');

// Type-safe conditionals
rutter.addManifest({
  spec: {
    replicas: v.if(v.autoscaling.enabled.not(), v.replicas)
  }
}, 'deployment');
```

### **Microservices Architecture**
```typescript
// Define multiple services in a single chart
const rutter = new Rutter({
  meta: { name: 'microservices-app', version: '1.0.0' }
});

// Frontend service
rutter.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  // ... frontend configuration
}, 'frontend');

// Backend API service
rutter.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  // ... backend configuration
}, 'api');
```

### **Environment Variables with Vault**
```typescript
import { loadAndGenerateEnvVars } from 'timonel';

// Load from Vault in CI/CD
const envConfig = JSON.parse(fs.readFileSync('env-config.json', 'utf-8'));

const rutter = new Rutter({
  defaultValues: {
    global: { env: envConfig }
  }
});

const envVars = loadAndGenerateEnvVars(
  rutter.defaultValues,
  'global.env'
);
```

## 🏆 Why Choose Timonel?

### **Developer Experience**
- **Familiar Syntax**: Use TypeScript instead of YAML templating
- **IDE Support**: Full IntelliSense, autocomplete, and error checking
- **Debugging**: Step-through debugging with TypeScript tooling
- **Testing**: Unit test your infrastructure code

### **Production Ready**
- **Security First**: Built-in security validation and best practices
- **Performance**: Optimized for large-scale deployments
- **Maintainability**: Clean, modular, and well-documented code
- **Community**: Active development and community support

### **Flexibility**
- **Extensible**: Easy to add custom resources and helpers
- **Multi-Cloud**: Works with any Kubernetes cluster
- **Version Control**: Infrastructure as code with full Git integration
- **CI/CD Ready**: Integrates seamlessly with modern CI/CD pipelines

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](Contributing) for details on how to get started.

### Ways to Contribute
- 🐛 **Report Bugs**: Help us identify and fix issues
- 💡 **Feature Requests**: Suggest new features and improvements
- 📝 **Documentation**: Improve our docs and examples
- 🔧 **Code**: Submit pull requests for bug fixes and features
- 🧪 **Testing**: Help us test and validate new features

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](https://github.com/KenkoGeek/timonel/blob/main/LICENSE) file for details.

## 🙏 Acknowledgments

- [CDK8s](https://cdk8s.io/) - The foundation that makes this possible
- [Helm](https://helm.sh/) - The package manager for Kubernetes
- [Kubernetes](https://kubernetes.io/) - The container orchestration platform
- [AWS](https://aws.amazon.com/) - Cloud infrastructure and services

---

**Ready to get started?** Check out our [Quick Start Guide](Quick-Start) or explore the [API Reference](API-Reference) to dive deeper into Timonel's capabilities.