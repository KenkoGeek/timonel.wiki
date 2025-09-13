# CLI Commands

**🚀 The modern way to use Timonel!** Complete reference for the Timonel CLI (`tl`).

## Why Use CLI?

The Timonel CLI transforms your Helm chart development from complex to simple:

- ✅ **Zero configuration** - No TypeScript setup required
- ✅ **Instant scaffolding** - Working charts in seconds  
- ✅ **Built-in validation** - Automatic helm lint integration
- ✅ **Multi-environment** - Easy dev/staging/prod deployments
- ✅ **One-command deploy** - Generate and deploy in one step

## 🚀 Before vs After

### Before CLI (Manual)

```bash
mkdir my-project && cd my-project
npm init -y
npm install timonel cdk8s constructs typescript
# ... 15+ setup commands
npm run build
helm lint ./dist
helm install my-app ./dist
```

### After CLI (Modern)

```bash
npm install -g timonel
tl init my-app
tl synth charts/my-app dist
tl deploy charts/my-app my-app
```

**Result: 15+ commands → 4 commands** ⚡

## 🎯 When to Use CLI vs Library

### Use CLI When

- ✅ Starting new projects
- ✅ Rapid prototyping  
- ✅ Learning Timonel
- ✅ CI/CD pipelines
- ✅ Team collaboration

### Use Library When

- 📚 Existing build systems
- 📚 Custom compilation needs
- 📚 Advanced programmatic generation

## 🚀 Get Started Now

```bash
npm install -g timonel
tl init my-awesome-app
tl deploy charts/my-awesome-app my-awesome-app
```

## Basic Commands

### `tl init <chart-name>`

Scaffold a new chart with example code.

```bash
# Create a new chart
tl init my-app

# Creates: charts/my-app/chart.ts
```

**Generated Structure:**

- Creates `charts/<chart-name>/chart.ts` with working example
- Includes Deployment, Service, and Ingress resources
- Pre-configured with values references and multi-environment support
- **NEW v2.4.0+**: Auto-generates `_helpers.tpl` with standard Helm helpers
- **NEW v2.4.0+**: Uses descriptive file names by default

### `tl synth <projectDir> [outDir]`

Generate Helm chart from TypeScript code.

```bash
# Basic synthesis
tl synth charts/my-app charts/my-app-dist

# Use current directory as output
tl synth charts/my-app .

# With flags
tl synth charts/my-app ./dist --env prod --set replicas=5
```

**Output Structure (v2.4.0+):**

```
charts/my-app-dist/
├── Chart.yaml
├── values.yaml
├── values-dev.yaml
├── values-prod.yaml
└── templates/
    ├── _helpers.tpl           # NEW: Auto-generated helpers
    ├── deployment-my-app.yaml # NEW: Descriptive names
    ├── service-my-app.yaml
    └── ingress-my-app.yaml
```

**Legacy Output (v2.3.x style):**
Configure in your chart code for backward compatibility:

```typescript
const rutter = new Rutter({
  // ... other props
  singleManifestFile: true,
  namingStrategy: 'numbered'
});
```

### `tl validate <projectDir>`

Validate chart without generating files (requires Helm).

```bash
tl validate charts/my-app
```

**Validation Process:**

1. Generates chart to temporary directory
2. Runs `helm lint` on generated chart
3. Reports validation errors
4. Cleans up temporary files

### `tl diff <projectDir> <chartDir>`

Compare generated chart with existing chart.

```bash
tl diff charts/my-app charts/my-app-dist
```

### `tl deploy <projectDir> <release>`

Generate and deploy chart with Helm.

```bash
# Deploy with default values
tl deploy charts/my-app my-release

# Deploy with environment-specific values
tl deploy charts/my-app my-release --env prod

# Deploy with overrides
tl deploy charts/my-app my-release --set image.tag=v2.0.0
```

### `tl package <chartDir> [outDir]`

Package chart into `.tgz` file (requires Helm).

```bash
# Package to same directory
tl package charts/my-app-dist

# Package to specific directory
tl package charts/my-app-dist ./packages

# Output: my-app-0.1.0.tgz
```

## Umbrella Chart Commands

### `tl umbrella init <name>`

Create umbrella chart structure.

```bash
tl umbrella init my-stack
```

**Generated Files:**

- `umbrella.ts` - Main umbrella chart definition
- `umbrella.config.json` - Configuration file
- `charts/` - Directory for subcharts

### `tl umbrella add <subchart>`

Add subchart to umbrella.

```bash
tl umbrella add database
tl umbrella add frontend
```

**Process:**

1. Creates `charts/<subchart>/chart.ts`
2. Updates `umbrella.config.json`
3. Adds subchart configuration

### `tl umbrella synth [outDir]`

Generate umbrella chart.

```bash
tl umbrella synth ./dist
```

## Command Flags

### Global Flags

#### `--dry-run`

Show what would be done without executing.

```bash
tl synth charts/my-app --dry-run
tl deploy charts/my-app my-release --dry-run
```

#### `--silent`

Suppress output (useful for CI).

```bash
tl synth charts/my-app --silent
```

#### `--env <environment>`

Use environment-specific values.

```bash
tl synth charts/my-app --env prod
tl deploy charts/my-app my-release --env staging
```

#### `--set <key=value>`

Override values (can be used multiple times).

```bash
# Single override
tl synth charts/my-app --set replicas=5

# Multiple overrides
tl synth charts/my-app --set replicas=5 --set image.tag=v2.0.0

# Nested values
tl synth charts/my-app --set service.port=8080 --set ingress.enabled=true
```

**Value Parsing:**

- JSON values: `--set config='{"debug":true}'`
- Arrays: `--set tags='["prod","web"]'`
- Booleans: `--set enabled=true`
- Numbers: `--set replicas=3`
- Strings: `--set name=my-app`

#### `--version, -v`

Show version information.

```bash
tl --version
tl -v
```

## Environment Variables

### `HELM_BIN`

Override Helm binary path.

```bash
# Use custom Helm binary
HELM_BIN=/usr/local/bin/helm tl package charts/my-app

# Use Helm from specific location
export HELM_BIN=/opt/helm/bin/helm
tl validate charts/my-app
```

## TypeScript Execution

The CLI supports direct TypeScript execution using ts-node with these configurations:

**Compiler Options:**

- `transpileOnly: true` - Fast compilation
- `module: 'CommonJS'` - Node.js compatibility
- `esModuleInterop: true` - ES module support
- `strict: true` - Type safety
- `target: 'ES2020'` - Modern JavaScript features

**Security Features:**

- Path validation prevents directory traversal
- Only `.ts` files are allowed
- Paths must be within current working directory
- Path normalization prevents bypass attempts

### Complete Workflow

```bash
# 1. Create new chart
tl init my-microservice

# 2. Customize chart.ts file
# (edit charts/my-microservice/chart.ts)

# 3. Validate chart
tl validate charts/my-microservice

# 4. Generate chart
tl synth charts/my-microservice charts/my-microservice-dist

# 5. Test with Helm
helm template my-microservice charts/my-microservice-dist

# 6. Deploy to development
tl deploy charts/my-microservice my-microservice --env dev

# 7. Package for distribution
tl package charts/my-microservice-dist ./releases
```

## 📊 Performance Comparison

| Task | Manual | CLI | Time Saved |
|------|--------|-----|------------|
| **Project Setup** | 5-10 min | 30 sec | 90% |
| **Chart Generation** | 2-3 commands | 1 command | 66% |
| **Validation** | Manual helm lint | Built-in | 100% |
| **Multi-env Deploy** | Edit files + deploy | 1 command | 80% |

### CI/CD Integration

#### GitHub Actions Example

```yaml
# .github/workflows/deploy.yml
name: Deploy Charts
on:
  push:
    branches: [main, develop]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Install Timonel CLI
        run: npm install -g timonel
        
      - name: Generate Charts
        run: |
          tl synth charts/frontend dist/frontend --silent
          tl synth charts/backend dist/backend --silent
          
      - name: Validate Charts  
        run: |
          tl validate charts/frontend --silent
          tl validate charts/backend --silent
          
      - name: Deploy to Dev
        if: github.ref == 'refs/heads/develop'
        run: |
          tl deploy charts/frontend frontend --env dev --silent
          tl deploy charts/backend backend --env dev --silent
          
      - name: Deploy to Prod
        if: github.ref == 'refs/heads/main'
        run: |
          tl deploy charts/frontend frontend --env prod --silent
          tl deploy charts/backend backend --env prod --silent
```

#### GitLab CI Example

```yaml
# .gitlab-ci.yml
stages:
  - validate
  - deploy

variables:
  TIMONEL_VERSION: "latest"

before_script:
  - npm install -g timonel@$TIMONEL_VERSION

validate:
  stage: validate
  script:
    - tl validate charts/my-app --silent
    - tl synth charts/my-app dist --silent

deploy_dev:
  stage: deploy
  script:
    - tl deploy charts/my-app my-app --env dev --silent
  only:
    - develop

deploy_prod:
  stage: deploy
  script:
    - tl deploy charts/my-app my-app --env prod --set replicas=5 --silent
  only:
    - main
```

#### Jenkins Pipeline

```groovy
pipeline {
    agent any
    
    stages {
        stage('Install CLI') {
            steps {
                sh 'npm install -g timonel'
            }
        }
        
        stage('Validate') {
            steps {
                sh 'tl validate charts/my-app --silent'
            }
        }
        
        stage('Deploy') {
            steps {
                script {
                    def env = env.BRANCH_NAME == 'main' ? 'prod' : 'dev'
                    sh "tl deploy charts/my-app my-app --env ${env} --silent"
                }
            }
        }
    }
}
```

#### Basic CI Commands

```bash
# Silent mode for CI
tl synth charts/my-app charts/my-app-dist --silent

# Validate in CI pipeline
tl validate charts/my-app --silent

# Deploy with environment from CI
tl deploy charts/my-app $RELEASE_NAME --env $ENVIRONMENT --silent
```

### Multi-Environment Deployment

```bash
# Development
tl deploy charts/my-app my-app-dev --env dev

# Staging
tl deploy charts/my-app my-app-staging --env staging

# Production with overrides
tl deploy charts/my-app my-app-prod --env prod --set replicas=10
```

## Troubleshooting

### Common Issues

#### "chart.ts not found"

- Ensure you're in the correct directory
- Verify the chart.ts file exists
- Check file permissions

#### "Helm not found"

- Install Helm: <https://helm.sh/docs/intro/install/>
- Set `HELM_BIN` environment variable
- Verify Helm is in PATH

#### TypeScript compilation errors

- Check Node.js version (requires 20+)
- Verify dependencies are installed
- Check TypeScript syntax in chart.ts

#### "Module path must be within current working directory"

- Security feature prevents path traversal
- Use relative paths from current directory
- Don't use `../` to escape project directory

## Next Steps

- **[Chart Configuration](Chart-Configuration)** - Configure chart metadata and values
- **[Kubernetes Resources](Kubernetes-Resources)** - Add resources to your charts
- **[Examples](Examples)** - See complete examples
