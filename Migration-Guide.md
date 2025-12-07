# Migration Guide: From Legacy to Modern Type-Safe System

This guide helps you migrate existing Timonel charts from legacy helpers to the modern `valuesRef<T>()` system.

## Quick Reference

| Legacy | Modern | Purpose |
|--------|--------|---------|
| `valuesRef('path')` | `v.path` | Value references |
| `helmIf()` | `v.if()` | Conditionals |
| `helmRange()` | `v.range()` | Iteration |
| `helmWith()` | `v.with()` | Context switching |
| `helmInclude()` | `helmInclude()` | ✅ Still valid (composable helper) |

## Migration Steps

### Step 1: Replace legacy valuesRef(path) with valuesRef<T>()

**Before (Legacy):**
```typescript
import { Rutter, valuesRef } from 'timonel/lib/helm';

const chart = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: { repository: 'nginx', tag: 'latest' }
  }
});

chart.addManifest({
  spec: {
    replicas: valuesRef('replicas'),
    template: {
      spec: {
        containers: [{
          image: valuesRef('image.repository', 'image.tag', (repo, tag) => `${repo}:${tag}`)
        }]
      }
    }
  }
}, 'deployment');
```

**After (Modern):**
```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  replicas: number;
  image: { repository: string; tag: string };
}

const chart = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: { repository: 'nginx', tag: 'latest' }
  }
});

const v = valuesRef<MyValues>();

chart.addManifest({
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
```

### Step 2: Replace helmIf() with v.if()

**Before (Legacy):**
```typescript
import { Rutter, helmIf, createHelmExpression as helm } from 'timonel';

chart.addManifest({
  spec: {
    replicas: helmIf('.Values.production',
      helm('{{ .Values.replicaCount | default 5 }}'),
      helm('1')
    )
  }
}, 'deployment');
```

**After (Modern):**
```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  production: boolean;
  replicaCount: number;
  autoscaling: { enabled: boolean };
}

const v = valuesRef<MyValues>();

chart.addManifest({
  spec: {
    // Conditional field inclusion
    replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount)
  }
}, 'deployment');
```

### Step 3: Replace helmRange() with v.range()

**Before (Legacy):**
```typescript
import { Rutter, helmRange, createHelmExpression as helm } from 'timonel';

chart.addManifest({
  spec: {
    containers: [{
      env: helmRange('$key, $value', '.Values.envVars',
        helm('{{ $key }}: {{ $value | quote }}')
      )
    }]
  }
}, 'deployment');
```

**After (Modern):**
```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  env: Array<{ name: string; value: string }>;
}

const v = valuesRef<MyValues>();

chart.addManifest({
  spec: {
    containers: [{
      env: v.env.range((item, index) => ({
        name: item.name,
        value: item.value
      }))
    }]
  }
}, 'deployment');
```

### Step 4: Replace helmWith() with v.with()

**Before (Legacy):**
```typescript
import { Rutter, helmWith, createHelmExpression as helm } from 'timonel';

chart.addManifest({
  spec: {
    template: {
      spec: {
        nodeSelector: helmWith('.Values.nodeSelector',
          helm('{{ toYaml . | nindent 8 }}')
        )
      }
    }
  }
}, 'deployment');
```

**After (Modern):**
```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  nodeSelector?: Record<string, string>;
  database: { host: string; port: number };
}

const v = valuesRef<MyValues>();

chart.addManifest({
  spec: {
    template: {
      spec: {
        // Context switching
        nodeSelector: v.nodeSelector.with((ns) => ns)
      }
    }
  }
}, 'deployment');

// Or for complex objects
const dbConfig = v.database.with((db) => ({
  host: db.host,
  port: db.port
}));
```

### Step 5: Use ValuesRef methods for transformations

**Before (Legacy):**
```typescript
import { Rutter, createHelmExpression as helm } from 'timonel';

chart.addManifest({
  spec: {
    containers: [{
      env: [
        { name: 'VERSION', value: helm('{{ .Values.version | quote }}') },
        { name: 'ENV', value: helm('{{ .Values.environment | upper }}') }
      ]
    }]
  }
}, 'deployment');
```

**After (Modern):**
```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  version: string;
  environment: string;
}

const v = valuesRef<MyValues>();

chart.addManifest({
  spec: {
    containers: [{
      env: [
        { name: 'VERSION', value: v.version.quote() },
        { name: 'ENV', value: v.environment.upper() }
      ]
    }]
  }
}, 'deployment');
```

## Complete Migration Example

### Before (Legacy)

```typescript
import { Rutter, helmInclude, helmIf, helmRange, createHelmExpression as helm } from 'timonel';

const chart = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: { repository: 'myapp', tag: 'latest' },
    production: false,
    env: [
      { name: 'LOG_LEVEL', value: 'info' },
      { name: 'PORT', value: '8080' }
    ]
  }
});

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('myapp.fullname', '.'),
    labels: helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    replicas: helmIf('.Values.production',
      helm('{{ .Values.replicas | default 5 }}'),
      helm('1')
    ),
    template: {
      spec: {
        containers: [{
          name: 'app',
          image: helm('{{ .Values.image.repository }}:{{ .Values.image.tag }}'),
          env: helmRange('$item', '.Values.env',
            helm('{{ $item | toYaml }}')
          )
        }]
      }
    }
  }
}, 'deployment');
```

### After (Modern)

```typescript
import { Rutter, valuesRef, helmInclude } from 'timonel';

interface MyValues {
  replicas: number;
  image: { repository: string; tag: string };
  production: boolean;
  autoscaling: { enabled: boolean };
  env: Array<{ name: string; value: string }>;
}

const chart = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: { repository: 'myapp', tag: 'latest' },
    production: false,
    autoscaling: { enabled: false },
    env: [
      { name: 'LOG_LEVEL', value: 'info' },
      { name: 'PORT', value: '8080' }
    ]
  }
});

const v = valuesRef<MyValues>();

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('myapp.fullname', '.'),
    labels: helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    // Conditional field inclusion
    replicas: v.if(v.autoscaling.enabled.not(), v.replicas),
    template: {
      spec: {
        containers: [{
          name: 'app',
          image: `{{ .Values.image.repository }}:{{ .Values.image.tag }}`,
          env: v.env.range((item, index) => ({
            name: item.name,
            value: item.value
          }))
        }]
      }
    }
  }
}, 'deployment');
```

## Benefits of Migration

### Type Safety
- ✅ **100% Type-Safe** - Full TypeScript validation at compile time
- ✅ **IDE Autocomplete** - IntelliSense for all value paths
- ✅ **Refactoring Support** - Rename values safely across your codebase
- ✅ **No Runtime Errors** - Catch typos and type mismatches before deployment

### Code Quality
- ✅ **Cleaner Code** - No raw string interpolation
- ✅ **Less Boilerplate** - Direct property access instead of string paths
- ✅ **Better Maintainability** - Clear interfaces document your values structure
- ✅ **Composable** - Chain methods naturally: `v.image.tag.quote().default('latest')`

### Developer Experience
- ✅ **Full IntelliSense** - Autocomplete at every level
- ✅ **Easier Debugging** - TypeScript errors point to exact issues
- ✅ **Better Error Messages** - Clear compile-time errors vs runtime template failures
- ✅ **Documentation** - Interfaces serve as inline documentation

## Migration Checklist

- [ ] Define TypeScript interfaces for your values
- [ ] Replace `valuesRef('path')` with `v.path` using `valuesRef<T>()`
- [ ] Replace `helmIf()` with `v.if()`
- [ ] Replace `helmRange()` with `v.range()`
- [ ] Replace `helmWith()` with `v.with()`
- [ ] Keep `helmInclude()` for template inclusion (still valid)
- [ ] Use ValuesRef methods: `v.field.quote()`, `v.field.upper()`, etc.
- [ ] Test generated Helm charts with `helm lint`
- [ ] Verify deployment with `helm template`
- [ ] Update documentation and examples

## Troubleshooting

### Issue: "Property 'field' does not exist on type 'HelmValue'"

**Solution:** Define the interface with all your value fields:
```typescript
interface MyValues {
  field: string;
  nested: { value: number };
}

const v = valuesRef<MyValues>();
v.field; // ✅ Works
v.nested.value; // ✅ Works
```

### Issue: "Cannot find module 'timonel'"

**Solution:** Ensure Timonel is installed:
```bash
npm install timonel
# or
pnpm add timonel
```

### Issue: Helm template errors after migration

**Solution:** Validate with Helm:
```bash
helm lint ./dist
helm template myapp ./dist --debug
```

## Getting Help

- Check [API Reference](API-Reference) for complete documentation
- See [Helm Helpers System](Helm-Helpers-System) for ValuesRef details
- Review [Examples](Examples) for real-world use cases
- Check [Best Practices](Best-Practices) for recommended patterns
- Open an issue on [GitHub](https://github.com/KenkoGeek/timonel/issues)

## Next Steps

After migration:
1. Review [Helm Helpers System](Helm-Helpers-System) for advanced ValuesRef usage
2. Explore [Best Practices](Best-Practices) guide
3. Check [Examples](Examples) for complete working examples
4. Consider [Umbrella Charts](Cli-Umbrella-Chart) for complex deployments
