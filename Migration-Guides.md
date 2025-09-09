# Migration Guides

Comprehensive guides for upgrading Timonel versions and migrating from other tools.

## Timonel Version Migrations

### Migrating from v0.x to v2.x

**Breaking Changes:**
- `ChartFactory` class renamed to `Rutter`
- Template file naming changed (removed automatic numbering)
- Some API method signatures updated

#### 1. Update Class Name

```typescript
// ❌ Old (v0.x)
import { ChartFactory } from 'timonel';
const factory = new ChartFactory({
  meta: { name: 'my-app', version: '0.1.0' }
});

// ✅ New (v2.x)
import { Rutter } from 'timonel';
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' }
});
```

#### 2. Update Method Calls

```typescript
// ❌ Old (v0.x)
factory.addDeployment({ name: 'app' });
factory.write(outDir);

// ✅ New (v2.x)
rutter.addDeployment({ name: 'app' });
rutter.write(outDir);
```

#### 3. Update CLI --set Usage

```bash
# ❌ Old (v0.x)
tl synth . ./dist --set factory.replicas=5

# ✅ New (v2.x)
tl synth . ./dist --set replicas=5
```

#### 4. Template File Names

Template files no longer include automatic numbering:

```text
❌ Old (v0.x):
templates/0000-deployment-app.yaml
templates/0001-service-app.yaml

✅ New (v2.x):
templates/deployment-app.yaml
templates/service-app.yaml
```

**Migration Script:**

```bash
#!/bin/bash
# migrate-v0-to-v2.sh

echo "Migrating Timonel v0.x to v2.x..."

# Update package.json
sed -i 's/"timonel": "^0\./"timonel": "^2./' package.json

# Update TypeScript files
find . -name "*.ts" -type f -exec sed -i 's/ChartFactory/Rutter/g' {} \;
find . -name "*.ts" -type f -exec sed -i 's/factory\./rutter./g' {} \;
find . -name "*.ts" -type f -exec sed -i 's/const factory/const rutter/g' {} \;

# Update CLI scripts
find . -name "*.sh" -type f -exec sed -i 's/--set factory\.//g' {} \;

echo "Migration complete. Please review changes and test thoroughly."
```

### Migrating from v1.x to v2.x

**Breaking Changes:**
- Template file naming system updated
- Some deprecated methods removed

#### Template File Naming

```typescript
// ✅ v2.x: Control template naming
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  manifestName: 'my-app', // Custom prefix
  singleManifestFile: false // Separate files
});

// Generates:
// templates/my-app-deployment-web.yaml
// templates/my-app-service-web.yaml
```

## Migrating from Other Tools

### From Raw Helm Charts

#### 1. Analyze Existing Chart Structure

```bash
# Examine existing Helm chart
ls -la my-helm-chart/
# Chart.yaml
# values.yaml
# templates/
#   ├── deployment.yaml
#   ├── service.yaml
#   └── ingress.yaml
```

#### 2. Convert Chart.yaml

```yaml
# Original Chart.yaml
apiVersion: v2
name: my-app
version: 0.1.0
description: My application
appVersion: "1.0"
```

```typescript
// Timonel equivalent
const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '0.1.0',
    description: 'My application',
    appVersion: '1.0'
  }
});
```

#### 3. Convert values.yaml

```yaml
# Original values.yaml
replicaCount: 1
image:
  repository: nginx
  tag: "1.27"
  pullPolicy: IfNotPresent
service:
  type: ClusterIP
  port: 80
```

```typescript
// Timonel equivalent
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  defaultValues: {
    replicaCount: 1,
    image: {
      repository: 'nginx',
      tag: '1.27',
      pullPolicy: 'IfNotPresent'
    },
    service: {
      type: 'ClusterIP',
      port: 80
    }
  }
});
```

#### 4. Convert Templates

```yaml
# Original templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "my-app.fullname" . }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      app: {{ include "my-app.name" . }}
  template:
    metadata:
      labels:
        app: {{ include "my-app.name" . }}
    spec:
      containers:
      - name: {{ .Chart.Name }}
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
        ports:
        - containerPort: 80
```

```typescript
// Timonel equivalent
rutter.addDeployment({
  name: 'my-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicaCount')),
  containerPort: 80,
  imagePullPolicy: valuesRef('image.pullPolicy')
});
```

#### 5. Complete Migration Example

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

// Migrated from traditional Helm chart
const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '0.1.0',
    description: 'My application migrated to Timonel',
    appVersion: '1.0'
  },
  defaultValues: {
    replicaCount: 1,
    image: {
      repository: 'nginx',
      tag: '1.27',
      pullPolicy: 'IfNotPresent'
    },
    service: {
      type: 'ClusterIP',
      port: 80
    },
    ingress: {
      enabled: false,
      className: '',
      annotations: {},
      hosts: [{
        host: 'chart-example.local',
        paths: [{ path: '/', pathType: 'Prefix' }]
      }],
      tls: []
    }
  }
});

// Convert deployment template
rutter.addDeployment({
  name: 'my-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicaCount')),
  containerPort: 80,
  imagePullPolicy: valuesRef('image.pullPolicy')
});

// Convert service template
rutter.addService({
  name: 'my-app',
  type: valuesRef('service.type'),
  ports: [{ port: Number(valuesRef('service.port')), targetPort: 80 }],
  selector: { app: 'my-app' }
});

// Convert ingress template (conditional)
if (valuesRef('ingress.enabled') === 'true') {
  rutter.addIngress({
    name: 'my-app',
    className: valuesRef('ingress.className'),
    annotations: valuesRef('ingress.annotations'),
    rules: valuesRef('ingress.hosts').map(host => ({
      host: host.host,
      paths: host.paths.map(path => ({
        path: path.path,
        pathType: path.pathType,
        service: 'my-app',
        port: Number(valuesRef('service.port'))
      }))
    })),
    tls: valuesRef('ingress.tls')
  });
}

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

### From Kustomize

#### 1. Analyze Kustomize Structure

```yaml
# kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
- deployment.yaml
- service.yaml
patchesStrategicMerge:
- patch-deployment.yaml
images:
- name: nginx
  newTag: 1.27
```

#### 2. Convert to Timonel

```typescript
// Convert Kustomize to Timonel with environment support
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 1
  },
  envValues: {
    dev: { 
      image: { tag: 'dev' },
      replicas: 1 
    },
    prod: { 
      image: { tag: '1.27' },
      replicas: 3 
    }
  }
});

// Base resources (equivalent to resources in kustomization.yaml)
rutter.addDeployment({
  name: 'my-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas'))
});

rutter.addService({
  name: 'my-app',
  ports: [{ port: 80, targetPort: 80 }],
  selector: { app: 'my-app' }
});
```

### From Docker Compose

#### 1. Analyze Docker Compose

```yaml
# docker-compose.yml
version: '3.8'
services:
  web:
    image: nginx:1.27
    ports:
      - "80:80"
    environment:
      - ENV=production
    volumes:
      - ./html:/usr/share/nginx/html
    depends_on:
      - db
  
  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=myapp
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
    volumes:
      - db_data:/var/lib/postgresql/data

volumes:
  db_data:
```

#### 2. Convert to Timonel Umbrella Chart

```typescript
// umbrella.ts - Main umbrella chart
import { createUmbrella } from 'timonel';
import { rutter as web } from './charts/web/chart';
import { rutter as db } from './charts/db/chart';

const umbrella = createUmbrella({
  meta: {
    name: 'my-stack',
    version: '0.1.0',
    description: 'Converted from Docker Compose'
  },
  subcharts: [
    { name: 'db', rutter: db },
    { name: 'web', rutter: web }
  ],
  globalValues: {
    environment: 'production'
  }
});

export default function run(outDir: string) {
  umbrella.write(outDir);
}
```

```typescript
// charts/web/chart.ts
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

export const rutter = new Rutter({
  meta: { name: 'web', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 1,
    env: { ENV: 'production' }
  }
});

// ConfigMap for HTML content (equivalent to volume mount)
rutter.addConfigMap({
  name: 'web-html',
  data: {
    'index.html': '<html><body><h1>Hello World</h1></body></html>'
  }
});

rutter.addDeployment({
  name: 'web',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  containerPort: 80,
  env: [
    { name: 'ENV', value: valuesRef('env.ENV') }
  ],
  volumeMounts: [
    { name: 'html', mountPath: '/usr/share/nginx/html' }
  ],
  volumes: [
    { name: 'html', configMap: { name: 'web-html' } }
  ]
});

rutter.addService({
  name: 'web',
  type: 'LoadBalancer',
  ports: [{ port: 80, targetPort: 80 }],
  selector: { app: 'web' }
});
```

```typescript
// charts/db/chart.ts
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

export const rutter = new Rutter({
  meta: { name: 'db', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'postgres', tag: '15' },
    auth: {
      database: 'myapp',
      username: 'user',
      password: 'password'
    },
    persistence: { size: '10Gi' }
  }
});

// Secret for database credentials
rutter.addSecret({
  name: 'db-secret',
  data: {
    'postgres-password': valuesRef('auth.password')
  }
});

// PVC for data persistence (equivalent to named volume)
rutter.addPersistentVolumeClaim({
  name: 'db-data',
  accessModes: ['ReadWriteOnce'],
  resources: { requests: { storage: valuesRef('persistence.size') } }
});

rutter.addDeployment({
  name: 'db',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: 1,
  containerPort: 5432,
  env: [
    { name: 'POSTGRES_DB', value: valuesRef('auth.database') },
    { name: 'POSTGRES_USER', value: valuesRef('auth.username') },
    { 
      name: 'POSTGRES_PASSWORD', 
      valueFrom: { 
        secretKeyRef: { name: 'db-secret', key: 'postgres-password' } 
      } 
    }
  ],
  volumeMounts: [
    { name: 'data', mountPath: '/var/lib/postgresql/data' }
  ],
  volumes: [
    { name: 'data', persistentVolumeClaim: { claimName: 'db-data' } }
  ]
});

rutter.addService({
  name: 'db',
  ports: [{ port: 5432, targetPort: 5432 }],
  selector: { app: 'db' }
});
```

## Migration Tools and Scripts

### Automated Migration Script

```bash
#!/bin/bash
# migrate-to-timonel.sh

set -e

CHART_DIR=${1:-"./helm-chart"}
OUTPUT_DIR=${2:-"./timonel-chart"}

echo "Migrating Helm chart from $CHART_DIR to $OUTPUT_DIR"

# Create output directory
mkdir -p "$OUTPUT_DIR"

# Initialize Timonel chart
cd "$OUTPUT_DIR"
tl init "$(basename "$CHART_DIR")"

echo "Manual migration steps required:"
echo "1. Copy values from $CHART_DIR/values.yaml to chart.ts defaultValues"
echo "2. Convert templates in $CHART_DIR/templates/ to rutter.add*() calls"
echo "3. Update Chart.yaml metadata in chart.ts meta section"
echo "4. Test with: tl synth . ./dist && helm lint ./dist"

echo "Migration scaffold complete. Please review and complete manually."
```

### Values Converter

```javascript
// convert-values.js - Helper to convert values.yaml to TypeScript
const yaml = require('js-yaml');
const fs = require('fs');

function convertValues(valuesFile) {
  const values = yaml.load(fs.readFileSync(valuesFile, 'utf8'));
  
  console.log('// Converted from values.yaml');
  console.log('defaultValues: {');
  console.log(JSON.stringify(values, null, 2).replace(/"/g, "'"));
  console.log('}');
}

// Usage: node convert-values.js values.yaml
convertValues(process.argv[2]);
```

## Testing Migration

### Validation Checklist

```bash
#!/bin/bash
# validate-migration.sh

echo "Validating Timonel migration..."

# 1. Generate charts
echo "1. Generating charts..."
tl synth . ./dist

# 2. Helm lint
echo "2. Running Helm lint..."
helm lint ./dist

# 3. Template comparison
echo "3. Comparing templates..."
helm template test ./dist > new-templates.yaml
helm template test ./old-chart > old-templates.yaml
diff -u old-templates.yaml new-templates.yaml || echo "Templates differ - review changes"

# 4. Values validation
echo "4. Validating values..."
helm template test ./dist -f ./dist/values-dev.yaml --debug
helm template test ./dist -f ./dist/values-prod.yaml --debug

# 5. Dry run deployment
echo "5. Testing dry run deployment..."
helm install test ./dist --dry-run --debug

echo "Migration validation complete!"
```

### Rollback Plan

```bash
#!/bin/bash
# rollback-plan.sh

echo "Rollback plan for Timonel migration:"
echo "1. Keep original Helm charts in ./backup/"
echo "2. Test new charts in staging environment first"
echo "3. Use Helm rollback if issues occur:"
echo "   helm rollback <release-name> <revision>"
echo "4. Switch back to original charts if needed:"
echo "   helm upgrade <release-name> ./backup/original-chart"
```

## Next Steps

- **[Chart Configuration](Chart-Configuration)** - Configure migrated charts
- **[Best Practices](Best-Practices)** - Apply production best practices
- **[Examples](Examples)** - See migration examples in action
- **[CLI Commands](CLI-Commands)** - Learn new CLI capabilities