# Environment Variables Configuration

Complete guide for loading and managing environment variables from external sources (JSON, YAML) in Timonel charts.

## Table of Contents

- [Overview](#overview)
- [Loading from JSON](#loading-from-json)
- [Loading from YAML](#loading-from-yaml)
- [Environment-Specific Configuration](#environment-specific-configuration)
- [Vault Integration](#vault-integration)
- [Best Practices](#best-practices)
- [Complete Examples](#complete-examples)

## Overview

Timonel supports loading environment variables from external JSON or YAML files, enabling:

- **Separation of concerns**: Keep sensitive data out of chart code
- **Environment-specific configs**: Different values for dev/staging/prod
- **CI/CD integration**: Load from Vault, AWS Secrets Manager, etc.
- **Type-safe access**: Full TypeScript support with interfaces

## Loading from JSON

### Basic JSON Structure

```json
{
  "global": {
    "env": {
      "NODE_ENV": "production",
      "LOG_LEVEL": "info",
      "API_URL": "https://api.example.com"
    }
  },
  "database": {
    "env": {
      "DB_HOST": "postgres.example.com",
      "DB_PORT": "5432",
      "DB_NAME": "myapp"
    }
  }
}
```

### Load and Use in Chart

```typescript
import fs from 'fs';
import { Rutter, loadAndGenerateEnvVars, valuesRef } from 'timonel';

interface AppValues {
  global: {
    env: Record<string, string>;
  };
  database: {
    env: Record<string, string>;
  };
}

// Load from JSON file
const envConfig = JSON.parse(fs.readFileSync('./config/env-vars.json', 'utf-8'));

const chart = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: envConfig,
});

// Generate env vars for deployment
const appEnvVars = loadAndGenerateEnvVars(chart.defaultValues, 'global.env');
const dbEnvVars = loadAndGenerateEnvVars(chart.defaultValues, 'database.env');

// Add deployment with env vars
chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: '{{ include "chart.fullname" . }}',
    },
    spec: {
      template: {
        spec: {
          containers: [
            {
              name: 'app',
              image: 'myapp:latest',
              env: appEnvVars,
            },
            {
              name: 'db-proxy',
              image: 'postgres-proxy:latest',
              env: dbEnvVars,
            },
          ],
        },
      },
    },
  },
  'deployment',
);

chart.write('./dist/my-app');
```

### Nested JSON Configuration

```json
{
  "services": {
    "frontend": {
      "env": {
        "REACT_APP_API_URL": "https://api.example.com",
        "REACT_APP_ENV": "production"
      }
    },
    "backend": {
      "env": {
        "PORT": "3000",
        "NODE_ENV": "production",
        "DATABASE_URL": "postgres://db:5432/myapp"
      }
    }
  }
}
```

```typescript
// Load specific service env vars
const frontendEnv = loadAndGenerateEnvVars(envConfig, 'services.frontend.env');
const backendEnv = loadAndGenerateEnvVars(envConfig, 'services.backend.env');
```

## Loading from YAML

### Basic YAML Structure

```yaml
# config/env-vars.yaml
global:
  env:
    NODE_ENV: production
    LOG_LEVEL: info
    API_URL: https://api.example.com

database:
  env:
    DB_HOST: postgres.example.com
    DB_PORT: "5432"
    DB_NAME: myapp

redis:
  env:
    REDIS_HOST: redis.example.com
    REDIS_PORT: "6379"
```

### Load and Use in Chart

```typescript
import fs from 'fs';
import yaml from 'yaml';
import { Rutter, loadAndGenerateEnvVars } from 'timonel';

// Load from YAML file
const yamlContent = fs.readFileSync('./config/env-vars.yaml', 'utf-8');
const envConfig = yaml.parse(yamlContent);

const chart = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: envConfig,
});

// Generate env vars
const globalEnv = loadAndGenerateEnvVars(chart.defaultValues, 'global.env');
const dbEnv = loadAndGenerateEnvVars(chart.defaultValues, 'database.env');
const redisEnv = loadAndGenerateEnvVars(chart.defaultValues, 'redis.env');

// Use in manifests
chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    spec: {
      template: {
        spec: {
          containers: [
            {
              name: 'app',
              env: [...globalEnv, ...dbEnv, ...redisEnv],
            },
          ],
        },
      },
    },
  },
  'deployment',
);
```

## Environment-Specific Configuration

### Directory Structure

```
config/
├── env-vars.dev.json
├── env-vars.staging.json
├── env-vars.prod.json
└── env-vars.yaml
```

### Load Based on Environment

```typescript
import fs from 'fs';
import { Rutter, loadAndGenerateEnvVars } from 'timonel';

// Get environment from CLI or env var
const environment = process.env.DEPLOY_ENV || 'dev';

// Load environment-specific config
const configFile = `./config/env-vars.${environment}.json`;
const envConfig = JSON.parse(fs.readFileSync(configFile, 'utf-8'));

const chart = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: envConfig,
});

const envVars = loadAndGenerateEnvVars(chart.defaultValues, 'global.env');

chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    spec: {
      template: {
        spec: {
          containers: [
            {
              name: 'app',
              env: envVars,
            },
          ],
        },
      },
    },
  },
  'deployment',
);

chart.write(`./dist/my-app-${environment}`);
```

### Environment-Specific JSON Files

**config/env-vars.dev.json**:
```json
{
  "global": {
    "env": {
      "NODE_ENV": "development",
      "LOG_LEVEL": "debug",
      "API_URL": "http://localhost:3000"
    }
  }
}
```

**config/env-vars.prod.json**:
```json
{
  "global": {
    "env": {
      "NODE_ENV": "production",
      "LOG_LEVEL": "warn",
      "API_URL": "https://api.example.com"
    }
  }
}
```

## Vault Integration

### Load from HashiCorp Vault

```typescript
import fs from 'fs';
import { Rutter, loadAndGenerateEnvVars } from 'timonel';

// In CI/CD pipeline, Vault writes secrets to file
// vault kv get -format=json secret/myapp/env > /tmp/vault-secrets.json

const vaultSecrets = JSON.parse(fs.readFileSync('/tmp/vault-secrets.json', 'utf-8'));

// Vault response structure: { data: { data: { KEY: "value" } } }
const envConfig = {
  global: {
    env: vaultSecrets.data.data,
  },
};

const chart = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: envConfig,
});

const envVars = loadAndGenerateEnvVars(chart.defaultValues, 'global.env');

chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    spec: {
      template: {
        spec: {
          containers: [
            {
              name: 'app',
              env: envVars,
            },
          ],
        },
      },
    },
  },
  'deployment',
);
```

### AWS Secrets Manager Integration

```typescript
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { Rutter, loadAndGenerateEnvVars } from 'timonel';

async function loadFromAWSSecrets() {
  const client = new SecretsManagerClient({ region: 'us-east-1' });
  const command = new GetSecretValueCommand({ SecretId: 'myapp/env' });
  const response = await client.send(command);

  const secrets = JSON.parse(response.SecretString || '{}');

  const chart = new Rutter({
    meta: {
      name: 'my-app',
      version: '1.0.0',
    },
    defaultValues: {
      global: { env: secrets },
    },
  });

  const envVars = loadAndGenerateEnvVars(chart.defaultValues, 'global.env');

  chart.addManifest(
    {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      spec: {
        template: {
          spec: {
            containers: [
              {
                name: 'app',
                env: envVars,
              },
            ],
          },
        },
      },
    },
    'deployment',
  );

  chart.write('./dist/my-app');
}

loadFromAWSSecrets();
```

## Best Practices

### 1. Separate Sensitive and Non-Sensitive Data

```json
{
  "global": {
    "env": {
      "NODE_ENV": "production",
      "LOG_LEVEL": "info"
    }
  },
  "secrets": {
    "env": {
      "DATABASE_PASSWORD": "from-vault",
      "API_KEY": "from-vault"
    }
  }
}
```

### 2. Use Environment Variable Prefixes

```json
{
  "app": {
    "env": {
      "APP_NAME": "myapp",
      "APP_VERSION": "1.0.0",
      "APP_PORT": "3000"
    }
  },
  "database": {
    "env": {
      "DB_HOST": "postgres",
      "DB_PORT": "5432",
      "DB_NAME": "myapp"
    }
  }
}
```

### 3. Validate Required Variables

```typescript
import fs from 'fs';
import { Rutter, loadAndGenerateEnvVars } from 'timonel';

const envConfig = JSON.parse(fs.readFileSync('./config/env-vars.json', 'utf-8'));

// Validate required variables
const requiredVars = ['NODE_ENV', 'API_URL', 'DATABASE_URL'];
const envVars = envConfig.global.env;

for (const varName of requiredVars) {
  if (!envVars[varName]) {
    throw new Error(`Missing required environment variable: ${varName}`);
  }
}

const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: envConfig,
});
```

### 4. Use TypeScript Interfaces

```typescript
interface EnvConfig {
  global: {
    env: {
      NODE_ENV: 'development' | 'staging' | 'production';
      LOG_LEVEL: 'debug' | 'info' | 'warn' | 'error';
      API_URL: string;
    };
  };
  database: {
    env: {
      DB_HOST: string;
      DB_PORT: string;
      DB_NAME: string;
    };
  };
}

const envConfig: EnvConfig = JSON.parse(
  fs.readFileSync('./config/env-vars.json', 'utf-8'),
);
```

### 5. Don't Commit Sensitive Files

**.gitignore**:
```
# Environment configs
config/env-vars.*.json
config/secrets.json
config/vault-*.json

# Keep templates
!config/env-vars.template.json
```

**config/env-vars.template.json**:
```json
{
  "global": {
    "env": {
      "NODE_ENV": "REPLACE_ME",
      "LOG_LEVEL": "REPLACE_ME",
      "API_URL": "REPLACE_ME"
    }
  }
}
```

## Complete Examples

### Example 1: Multi-Service Application

**config/env-vars.json**:
```json
{
  "frontend": {
    "env": {
      "REACT_APP_API_URL": "https://api.example.com",
      "REACT_APP_WS_URL": "wss://ws.example.com",
      "REACT_APP_ENV": "production"
    }
  },
  "backend": {
    "env": {
      "PORT": "3000",
      "NODE_ENV": "production",
      "DATABASE_URL": "postgres://db:5432/myapp",
      "REDIS_URL": "redis://redis:6379"
    }
  },
  "worker": {
    "env": {
      "NODE_ENV": "production",
      "QUEUE_URL": "redis://redis:6379",
      "WORKER_CONCURRENCY": "5"
    }
  }
}
```

**chart.ts**:
```typescript
import fs from 'fs';
import { Rutter, loadAndGenerateEnvVars, helmInclude } from 'timonel';

const envConfig = JSON.parse(fs.readFileSync('./config/env-vars.json', 'utf-8'));

const chart = new Rutter({
  meta: {
    name: 'fullstack-app',
    version: '1.0.0',
  },
  defaultValues: envConfig,
});

// Frontend deployment
const frontendEnv = loadAndGenerateEnvVars(chart.defaultValues, 'frontend.env');
chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: '{{ include "chart.fullname" . }}-frontend',
      labels: helmInclude('chart.labels', '.', { pipe: 'nindent 4' }),
    },
    spec: {
      replicas: 2,
      template: {
        spec: {
          containers: [
            {
              name: 'frontend',
              image: 'myapp/frontend:latest',
              env: frontendEnv,
            },
          ],
        },
      },
    },
  },
  'frontend-deployment',
);

// Backend deployment
const backendEnv = loadAndGenerateEnvVars(chart.defaultValues, 'backend.env');
chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: '{{ include "chart.fullname" . }}-backend',
      labels: helmInclude('chart.labels', '.', { pipe: 'nindent 4' }),
    },
    spec: {
      replicas: 3,
      template: {
        spec: {
          containers: [
            {
              name: 'backend',
              image: 'myapp/backend:latest',
              env: backendEnv,
            },
          ],
        },
      },
    },
  },
  'backend-deployment',
);

// Worker deployment
const workerEnv = loadAndGenerateEnvVars(chart.defaultValues, 'worker.env');
chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: '{{ include "chart.fullname" . }}-worker',
      labels: helmInclude('chart.labels', '.', { pipe: 'nindent 4' }),
    },
    spec: {
      replicas: 2,
      template: {
        spec: {
          containers: [
            {
              name: 'worker',
              image: 'myapp/worker:latest',
              env: workerEnv,
            },
          ],
        },
      },
    },
  },
  'worker-deployment',
);

chart.write('./dist/fullstack-app');
```

### Example 2: Environment-Specific with Vault

**CI/CD Pipeline (GitLab CI)**:
```yaml
# .gitlab-ci.yml
deploy:
  stage: deploy
  script:
    # Load secrets from Vault
    - vault kv get -format=json secret/myapp/${CI_ENVIRONMENT_NAME} > /tmp/vault-secrets.json
    
    # Generate chart with secrets
    - npm run synth -- --env ${CI_ENVIRONMENT_NAME}
    
    # Deploy with Helm
    - helm upgrade --install myapp ./dist/myapp
  environment:
    name: production
```

**chart.ts**:
```typescript
import fs from 'fs';
import { Rutter, loadAndGenerateEnvVars } from 'timonel';

const environment = process.env.CI_ENVIRONMENT_NAME || 'dev';

// Load base config
const baseConfig = JSON.parse(fs.readFileSync(`./config/env-vars.${environment}.json`, 'utf-8'));

// Load secrets from Vault (if available)
let secrets = {};
if (fs.existsSync('/tmp/vault-secrets.json')) {
  const vaultData = JSON.parse(fs.readFileSync('/tmp/vault-secrets.json', 'utf-8'));
  secrets = vaultData.data.data;
}

// Merge configs
const envConfig = {
  global: {
    env: {
      ...baseConfig.global.env,
      ...secrets,
    },
  },
};

const chart = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: envConfig,
});

const envVars = loadAndGenerateEnvVars(chart.defaultValues, 'global.env');

chart.addManifest(
  {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    spec: {
      template: {
        spec: {
          containers: [
            {
              name: 'app',
              env: envVars,
            },
          ],
        },
      },
    },
  },
  'deployment',
);

chart.write(`./dist/my-app-${environment}`);
```

## Related Documentation

- [API Reference](API-Reference.md) - Complete API documentation
- [Best Practices](Best-Practices.md) - Recommended patterns
- [Examples](Examples.md) - More usage examples
