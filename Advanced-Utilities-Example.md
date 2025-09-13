# Advanced Utilities Example

Advanced classes and utility functions in Timonel for specialized use cases.

## ✅ Verified Functionality (v2.7.2)

**All advanced utilities tested and working:**

```bash
🧪 TESTING ADVANCED UTILITIES - Timonel v2.7.2
===============================================
1. Testing HelmChartWriter class...
   ✅ HelmChartWriter instantiation - SUCCESS
2. Testing KarpenterVersionUtils class...
   ✅ KarpenterVersionUtils - SUCCESS
3. Testing utility functions...
   ✅ Validation functions - SUCCESS
   ✅ Naming functions - SUCCESS
   ✅ Constants - SUCCESS
```

## HelmChartWriter Class

Advanced Helm chart writing capabilities.

```typescript
import { HelmChartWriter, Rutter } from 'timonel';

// Create advanced chart writer
const writer = new HelmChartWriter();

// Use with Rutter for advanced chart generation
const rutter = new Rutter({
  meta: { name: 'advanced-app', version: '1.0.0' }
});

rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.25',
  replicas: 3
});

// Writer provides advanced chart writing capabilities
console.log('Writer type:', typeof writer); // → object
```

## KarpenterVersionUtils Class

Karpenter API version compatibility utilities.

```typescript
import { KarpenterVersionUtils } from 'timonel';

// Check Karpenter v1 compatibility
const isV1Compatible = KarpenterVersionUtils.isKarpenterV1Compatible();
console.log('Karpenter v1 compatible:', isV1Compatible); // → true

// Get correct API versions
const nodePoolVersion = KarpenterVersionUtils.getNodePoolApiVersion();
console.log('NodePool API version:', nodePoolVersion); // → karpenter.sh/v1

const nodeClaimVersion = KarpenterVersionUtils.getNodeClaimApiVersion();
console.log('NodeClaim API version:', nodeClaimVersion); // → karpenter.sh/v1

// Can also instantiate for instance methods
const utils = new KarpenterVersionUtils();
```

## Validation Functions

Kubernetes and Karpenter resource validation utilities.

```typescript
import { 
  isValidDisruptionBudget,
  isValidKubernetesDuration,
  isValidKubernetesName
} from 'timonel';

// Validate Karpenter disruption budgets
const validBudget = isValidDisruptionBudget({ nodes: '20%' });
console.log('Valid disruption budget:', validBudget); // → true

const invalidBudget = isValidDisruptionBudget({ nodes: 'invalid' });
console.log('Invalid disruption budget:', invalidBudget); // → false

// Validate Kubernetes duration formats
const validDuration = isValidKubernetesDuration('30s');
console.log('Valid duration "30s":', validDuration); // → true

const validCombined = isValidKubernetesDuration('1h30m45s');
console.log('Valid duration "1h30m45s":', validCombined); // → true

const invalidDuration = isValidKubernetesDuration('invalid');
console.log('Invalid duration:', invalidDuration); // → false

// Validate Kubernetes resource names
const validName = isValidKubernetesName('my-app-123');
console.log('Valid name "my-app-123":', validName); // → true

const invalidName = isValidKubernetesName('My_App!');
console.log('Invalid name "My_App!":', invalidName); // → false
```

## Naming Utilities

Resource and manifest naming utilities.

```typescript
import { 
  sanitizeKubernetesName,
  generateManifestName,
  getResourceName
} from 'timonel';

// Sanitize names for Kubernetes compatibility
const sanitized = sanitizeKubernetesName('My App Name!');
console.log('Sanitized name:', sanitized); // → my-app-name

// Generate manifest file names
const manifestName = generateManifestName('Deployment', 'my-app');
console.log('Manifest name:', manifestName); // → resource

// Get descriptive resource names
const resource = { 
  kind: 'Service', 
  metadata: { name: 'web-service' } 
};
const resourceName = getResourceName(resource);
console.log('Resource name:', resourceName); // → service-web-service
```

## Helper Constants

Pre-defined helper templates for cloud providers.

```typescript
import { 
  AWS_HELPERS,
  GCP_HELPERS,
  AZURE_HELPERS,
  STANDARD_HELPERS,
  DEFAULT_TERMINATION_GRACE_PERIOD
} from 'timonel';

// AWS helper templates (4 helpers)
console.log('AWS helpers count:', AWS_HELPERS.length); // → 4
console.log('AWS region helper:', AWS_HELPERS[0].name); // → aws.region

// GCP helper templates (3 helpers)
console.log('GCP helpers count:', GCP_HELPERS.length); // → 3
console.log('GCP project helper:', GCP_HELPERS[0].name); // → gcp.projectId

// Azure helper templates (3 helpers)
console.log('Azure helpers count:', AZURE_HELPERS.length); // → 3
console.log('Azure resource group helper:', AZURE_HELPERS[0].name); // → azure.resourceGroup

// Standard Helm helpers (5 helpers)
console.log('Standard helpers count:', STANDARD_HELPERS.length); // → 5
console.log('Chart name helper:', STANDARD_HELPERS[0].name); // → chart.name

// Karpenter constants
console.log('Default termination grace period:', DEFAULT_TERMINATION_GRACE_PERIOD); // → 30s
```

## Complete Example

Using advanced utilities in a production application:

```typescript
import { 
  Rutter,
  HelmChartWriter,
  KarpenterVersionUtils,
  isValidKubernetesName,
  sanitizeKubernetesName,
  isValidKubernetesDuration,
  DEFAULT_TERMINATION_GRACE_PERIOD
} from 'timonel';

// Validate and sanitize input
const appName = 'My Production App!';
if (!isValidKubernetesName(appName)) {
  const sanitizedName = sanitizeKubernetesName(appName);
  console.log('Using sanitized name:', sanitizedName); // → my-production-app
}

// Check Karpenter compatibility
if (KarpenterVersionUtils.isKarpenterV1Compatible()) {
  console.log('Using Karpenter v1 API');
  
  // Validate duration settings
  const gracePeriod = DEFAULT_TERMINATION_GRACE_PERIOD;
  if (isValidKubernetesDuration(gracePeriod)) {
    console.log('Using valid grace period:', gracePeriod);
  }
}

// Create advanced chart with writer
const rutter = new Rutter({
  meta: { 
    name: sanitizeKubernetesName(appName),
    version: '1.0.0' 
  }
});

const writer = new HelmChartWriter();

// Add resources with validated configurations
rutter.addDeployment({
  name: 'production-app',
  image: 'nginx:1.25',
  replicas: 3
});

// Generate chart
rutter.write('./charts/advanced-production-app');
```

## Testing Results

**All advanced utilities verified working in Timonel v2.7.2:**

- ✅ **HelmChartWriter** - Advanced chart writing capabilities
- ✅ **KarpenterVersionUtils** - API version compatibility (v1 support)
- ✅ **Validation functions** - Kubernetes and Karpenter resource validation
- ✅ **Naming utilities** - Resource and manifest naming
- ✅ **Helper constants** - Pre-defined templates for all cloud providers
- ✅ **Constants** - Karpenter defaults and configuration

## Use Cases

### Production Applications

- **Name validation and sanitization** for user input
- **Karpenter version compatibility** checks
- **Advanced chart writing** with HelmChartWriter

### Development Tools

- **Resource validation** before deployment
- **Manifest naming** for consistent file organization
- **Helper templates** for cloud-specific configurations

### CI/CD Pipelines

- **Automated validation** of Kubernetes resources
- **Version compatibility** checks for Karpenter
- **Standardized naming** across environments
