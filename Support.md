# Support

Get help with Timonel through various channels and resources.

## 📚 Documentation Resources

### Primary Documentation

- **[Wiki Home](Home)** - Complete documentation hub
- **[Quick Start](Quick-Start)** - Get started in 5 minutes
- **[CLI Commands](CLI-Commands)** - Complete CLI reference
- **[Examples](Examples)** - Real-world usage patterns

### API Documentation

- **[Chart Configuration](Chart-Configuration)** - Chart setup and values
- **[Kubernetes Resources](Kubernetes-Resources)** - Available resource helpers
- **[Multi-Cloud Support](AWS-Integration)** - AWS, Azure, GCP features
- **[Network Security](Network-Security)** - NetworkPolicy patterns

## 🐛 Reporting Issues

### Bug Reports

Use our **[Bug Report Template](https://github.com/KenkoGeek/timonel/issues/new?assignees=&labels=bug&template=bug_report.md&title=%5BBUG%5D+)**

**Required Information:**

- Timonel version
- Node.js version
- Operating system
- Complete error output
- Minimal reproduction code
- Steps to reproduce

**Example Bug Report:**

```markdown
## Bug Description
CLI fails with TypeScript compilation error when using custom helpers

## Environment
- Timonel version: 2.4.0
- Node.js version: 20.10.0
- OS: macOS 14.0

## To Reproduce
1. Create chart with custom helper
2. Run `tl synth charts/my-app`
3. See TypeScript error

## Error Output
```bash
Error: Cannot find module 'my-helper'
```

### Feature Requests

Use our **[Feature Request Template](https://github.com/KenkoGeek/timonel/issues/new?assignees=&labels=enhancement&template=feature_request.md&title=%5BFEATURE%5D+)**

**Include:**

- Clear problem statement
- Proposed solution
- Use case description
- Example usage code
- Alternative solutions considered

## 💬 Community Support

### GitHub Discussions

**[GitHub Discussions](https://github.com/KenkoGeek/timonel/discussions)** - Best for:

- General questions about usage
- Design discussions
- Best practices
- Community help
- Feature brainstorming

### GitHub Issues

**[GitHub Issues](https://github.com/KenkoGeek/timonel/issues)** - Only for:

- Bug reports with reproduction steps
- Specific feature requests
- Documentation issues
- Security vulnerabilities

## 🚀 Getting Started Help

### Common Questions

#### "How do I create my first chart?"

1. Follow the **[Quick Start](Quick-Start)** guide
2. Use `tl init my-app` to scaffold
3. Customize `charts/my-app/chart.ts`
4. Generate with `tl synth charts/my-app charts/my-app-dist`

#### "How do I add AWS/Azure resources?"

See **[Multi-Cloud Support](AWS-Integration)** for:

- AWS IRSA, EBS, ALB examples
- Azure Disk, AGIC examples
- Cloud-specific best practices

#### "How do I implement Zero Trust networking?"

Check **[Network Security](Network-Security)** for:

- NetworkPolicy patterns
- Multi-tier architecture
- Cross-namespace communication

#### "How do I create umbrella charts?"

See **[Umbrella Charts](Umbrella-Charts)** section and:

- Use `tl umbrella init my-stack`
- Add subcharts with `tl umbrella add database`
- Generate with `tl umbrella synth ./dist`

### Troubleshooting

#### CLI Issues

```bash
# Verify installation
tl --version

# Check Node.js version (requires 20+)
node --version

# Reinstall if needed
npm uninstall -g timonel
npm install -g timonel
```

#### TypeScript Compilation Errors

- Ensure Node.js 20+ is installed
- Check chart.ts syntax
- Verify import statements use 'timonel' not relative paths
- Run `tl validate charts/my-app` for detailed errors

#### Helm Integration Issues

- Install Helm: <https://helm.sh/docs/intro/install/>
- Verify with `helm version`
- Set `HELM_BIN` environment variable if needed

## 🤝 Contributing Support

### For Contributors

- **[Developer Guide](Developer-Guide)** - Complete development setup
- **[Contributing](Contributing)** - Quick contribution guide
- **Code of Conduct** - Community guidelines

### Development Help

- **Setup Issues**: Follow [Developer Guide](Developer-Guide) setup section
- **Code Quality**: Use `pnpm ci:check` to verify standards
- **Testing**: Test examples with real Helm commands
- **Documentation**: Update wiki for new features

## 🔒 Security Issues

### Reporting Security Vulnerabilities

**DO NOT** create public issues for security vulnerabilities.

**Instead:**

1. Email security concerns to the maintainers
2. Use GitHub's private vulnerability reporting
3. Include detailed reproduction steps
4. Allow time for investigation and fix

### Security Best Practices

- Keep Timonel updated to latest version
- Review generated YAML before deployment
- Use proper RBAC and NetworkPolicies
- Follow cloud provider security guidelines

## 📞 Response Times

### Community Support

- **GitHub Discussions**: Community-driven, varies
- **GitHub Issues**:
  - Bugs: 1-3 business days
  - Features: 1-7 business days
  - Security: Within 24 hours

### Priority Support

Currently, Timonel is an open-source project with community support. For enterprise support needs, please reach out through GitHub Discussions.

## 🎯 Self-Help Resources

### Before Asking for Help

1. **Search existing issues** and discussions
2. **Check the wiki** for comprehensive documentation
3. **Try the examples** to understand patterns
4. **Read error messages** carefully
5. **Test with minimal reproduction** case

### Effective Help Requests

- **Be specific** about your use case
- **Include complete error messages**
- **Provide minimal reproduction code**
- **Mention what you've already tried**
- **Include environment details**

### Learning Resources

- **[Examples Directory](https://github.com/KenkoGeek/timonel/tree/main/examples)** - Production-ready examples
- **[Wiki](https://github.com/KenkoGeek/timonel/wiki)** - Comprehensive guides
- **[CHANGELOG](https://github.com/KenkoGeek/timonel/blob/main/CHANGELOG)** - Recent changes and features

## 🌟 Community Guidelines

### Be Respectful

- Use inclusive language
- Be patient with newcomers
- Provide constructive feedback
- Help others when possible

### Be Helpful

- Share your solutions
- Contribute to discussions
- Improve documentation
- Report bugs clearly

### Be Collaborative

- Follow contribution guidelines
- Respond to feedback promptly
- Test your suggestions
- Document your changes

Thank you for being part of the Timonel community! 🚀
