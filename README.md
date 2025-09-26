# Timonel Documentation

Welcome to the comprehensive documentation for Timonel, the programmatic Helm chart generator using CDK8s.

## 🆕 Recent Updates

- **CLI Refactoring**: Removed `--version` flag, consolidated to single `flexible-subchart` template
- **Code Quality**: Fixed ESLint errors, reduced cognitive complexity, improved type safety
- **Dependency Updates**: Updated @commitlint to v20.0.0, all dependencies current
- **Enhanced Helm Helpers System**: Added comprehensive helper categories (environment, GitOps, observability, validation)
- **Advanced YAML Processing**: Enhanced Helm template validation, prettification, and syntax checking
- **Performance Optimizations**: O(1) helper lookups and cached template compilation
- **Security Improvements**: Enhanced input validation and security scanning
- **Enhanced ChartProps**: Added optional `namespace`, `labels`, and `annotations` properties for maximum flexibility
- **Improved Type Safety**: Better TypeScript support with `[key: string]: unknown` for custom properties
- **Unified Interface**: Single `ChartProps` interface for both simple and umbrella charts

## 📚 Documentation Overview

This wiki contains everything you need to know about Timonel, from basic concepts to advanced production patterns.

### 🚀 Getting Started

- **[Home](Home)** - Project overview, features, and quick start
- **[Quick Start Guide](Quick-Start)** - Step-by-step tutorial to get you running in minutes
- **[Installation](Installation)** - Detailed installation instructions

### 📖 Core Documentation

- **[API Reference](API-Reference-Enhanced)** - Complete API documentation with examples
- **[CLI Reference](CLI-Reference)** - Command-line interface documentation
- **[Rutter Guide](Rutter-Guide)** - Understanding the core Rutter class
- **[Helm Integration](Helm-Integration)** - How Timonel works with Helm

### 🎯 Usage Guides

- **[CLI Simple Chart](Cli-Simple-Chart)** - Basic CLI usage patterns
- **[CLI Umbrella Chart](Cli-Umbrella-Chart)** - Advanced umbrella chart creation
- **[AWS Resources](AWS-Resources)** - AWS-specific resource management

### 📋 Examples & Patterns

- **[Examples](Examples)** - Comprehensive real-world examples
- **[Examples Umbrella Charts](Examples-Umbrella-Charts)** - Practical umbrella chart examples
- **[How-to Umbrella Charts with cdk8s-plus-33](How-to-Umbrella-Charts-with-cdk8s-plus-33)** - Complete guide for complex umbrella charts
- **[WordPress + MySQL Example](WP-Complete-Example)** - Complete web application
- **[Best Practices](Best-Practices)** - Recommended patterns and practices

### 🔧 Advanced Topics

- **[Custom Helpers](Custom-Helpers)** - Creating custom Helm template helpers
- **[Helm Helpers System](Helm-Helpers-System)** - Environment, GitOps, observability, and validation helpers
- **[Environment Management](Environment-Management)** - Multi-environment deployments
- **[Testing Strategies](Testing-Strategies)** - Testing your charts
- **[CI/CD Integration](CI-CD-Integration)** - Continuous integration and deployment

### 🤝 Contributing

- **[Contributing](Contributing)** - How to contribute to Timonel
- **[Development Guide](Development-Guide)** - Setting up development environment
- **[Code Style](Code-Style)** - Coding standards and conventions

## 🎯 Quick Navigation

### By Use Case

**I want to...**
- **Create my first chart** → [Quick Start Guide](Quick-Start)
- **Learn the API** → [API Reference](API-Reference-Enhanced)
- **Use the CLI** → [CLI Reference](CLI-Reference)
- **See examples** → [Examples](Examples)
- **Deploy to AWS** → [AWS Resources](AWS-Resources)
- **Create umbrella charts** → [CLI Umbrella Chart](Cli-Umbrella-Chart) | [How-to Umbrella Charts with cdk8s-plus-33](How-to-Umbrella-Charts-with-cdk8s-plus-33)
- **Follow best practices** → [Best Practices](Best-Practices)

### By Experience Level

**Beginner:**
1. [Home](Home) - Start here for an overview
2. [Quick Start Guide](Quick-Start) - Follow the tutorial
3. [CLI Simple Chart](Cli-Simple-Chart) - Learn basic usage
4. [Examples](Examples) - See real-world patterns

**Intermediate:**
1. [API Reference](API-Reference-Enhanced) - Deep dive into the API
2. [Best Practices](Best-Practices) - Learn production patterns
3. [AWS Resources](AWS-Resources) - Add cloud integration
4. [CLI Umbrella Chart](Cli-Umbrella-Chart) - Create complex applications
5. [How-to Umbrella Charts with cdk8s-plus-33](How-to-Umbrella-Charts-with-cdk8s-plus-33) - Advanced umbrella chart patterns

**Advanced:**
1. [Custom Helpers](Custom-Helpers) - Extend functionality
2. [Environment Management](Environment-Management) - Multi-environment setups
3. [Testing Strategies](Testing-Strategies) - Test your infrastructure
4. [CI/CD Integration](CI-CD-Integration) - Production deployment

## 🔍 Search Tips

Looking for something specific? Try these search terms:

- **"deployment"** - Kubernetes deployment patterns
- **"service"** - Service configuration
- **"ingress"** - Ingress and load balancing
- **"AWS"** - AWS-specific resources
- **"Karpenter"** - Node management
- **"umbrella"** - Complex multi-service charts
- **"cdk8s-plus-33"** - Advanced Kubernetes constructs
- **"security"** - Security best practices
- **"monitoring"** - Observability patterns
- **"testing"** - Testing strategies
- **"CI/CD"** - Continuous integration

## 📝 Documentation Standards

This documentation follows these principles:

- **Completeness** - Every feature is documented with examples
- **Accuracy** - All code examples are tested and working
- **Clarity** - Clear explanations for all concepts
- **Practicality** - Real-world examples and use cases
- **Maintainability** - Regular updates and improvements

## 🐛 Found an Issue?

If you find any issues with the documentation:

1. **Check existing issues** on [GitHub](https://github.com/KenkoGeek/timonel/issues)
2. **Create a new issue** with:
   - Page URL
   - Description of the issue
   - Suggested improvement
3. **Submit a pull request** with your fix

## 💡 Suggestions?

Have ideas for improving the documentation?

- **New examples** you'd like to see
- **Missing topics** that should be covered
- **Better explanations** for existing content
- **Formatting improvements**

We welcome all suggestions! Please [open an issue](https://github.com/KenkoGeek/timonel/issues/new) or [submit a PR](https://github.com/KenkoGeek/timonel/compare).

## 📊 Documentation Status

| Section | Status | Last Updated |
|---------|--------|--------------|
| Home | ✅ Complete | 2024-01-19 |
| Quick Start | ✅ Complete | 2024-01-19 |
| API Reference | ✅ Complete | 2024-01-19 |
| CLI Reference | ✅ Complete | 2024-01-19 |
| Examples | ✅ Complete | 2024-01-19 |
| Best Practices | ✅ Complete | 2024-01-19 |
| AWS Resources | 🔄 In Progress | - |
| Custom Helpers | 📋 Planned | - |
| Environment Management | 📋 Planned | - |
| Testing Strategies | 📋 Planned | - |
| CI/CD Integration | 📋 Planned | - |

**Legend:**
- ✅ Complete
- 🔄 In Progress
- 📋 Planned
- ❌ Not Started

## 🎉 Getting Help

Need help? Here are your options:

1. **Documentation** - Start with the relevant guide above
2. **Examples** - Check the [Examples](Examples) section
3. **GitHub Issues** - Search existing issues or create a new one
4. **Community** - Join discussions in GitHub Discussions
5. **Stack Overflow** - Use the `timonel` tag

## 🚀 Ready to Start?

If you're new to Timonel, we recommend starting with:

1. **[Home](Home)** - Get an overview
2. **[Quick Start Guide](Quick-Start)** - Follow the tutorial
3. **[Examples](Examples)** - See what's possible

Happy charting! 🎯
