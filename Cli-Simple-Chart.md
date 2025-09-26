# Timonel CLI Usage Guide

This guide provides a step-by-step explanation of how to use the `timonel` CLI to initialize a new
  Helm chart project and synthesize it into a deployable Helm chart.

## 1. Initializing a New Helm Chart Project with `tl init <name>`

The `tl init <name>` command is used to scaffold a new Helm chart project. It sets up the necessary
  directory structure and initial TypeScript files for your chart.

### Step-by-step Guide

1. **Navigate to your desired project directory**:
    Open your terminal and change to the directory where you want to create your new Helm chart
    project. For example:

2. **Run the initialization command**:
    Execute the `tl init` command, replacing `<name>` with your desired chart name. For this example,
    we'll use `my-simple-chart`.

    ```bash
    tl init my-simple-chart
    ```

### Generated Files

After running the command, a new directory named `my-simple-chart` will be created, containing the
  following essential files:

* **`my-simple-chart/chart.ts`**:
    This is the main entry point for defining your Helm chart using TypeScript. You will define your
    Kubernetes resources and chart metadata within this file.

    ```typescript
    // Example content of chart.ts
    import { App } from 'cdk8s';
    import { Rutter } from 'timonel';

    /**
     * Creates a new chart with simple Rutter implementation
     * @returns Rutter instance for Helm chart generation
     * @since 2.11.0
     */
    export default function createChart() {
      const app = new App({ outdir: 'dist' });

      const rutter = new Rutter({
        meta: {
          name: 'my-simple-chart',
          version: '1.0.0',
          description: 'my-simple-chart subchart'
        },
        scope: app,
        defaultValues: {
          appName: 'my-simple-chart',
          image: 'nginx:latest',
          port: 80,
          replicas: 1,
        },
      });

      // Add simple deployment
      rutter.addManifest({
        apiVersion: 'apps/v1',
        kind: 'Deployment',
        metadata: {
          name: 'my-simple-chart',
          labels: {
            'app.kubernetes.io/name': 'my-simple-chart'
          }
        },
        spec: {
          replicas: 1,
          selector: {
            matchLabels: {
              'app.kubernetes.io/name': 'my-simple-chart'
            }
          },
          template: {
            metadata: {
              labels: {
                'app.kubernetes.io/name': 'my-simple-chart'
              }
            },
            spec: {
              containers: [{
                name: 'my-simple-chart',
                image: 'nginx:latest',
                ports: [{
                  containerPort: 80
                }],
                env: [
                  { name: 'APP_NAME', value: 'my-simple-chart' },
                  { name: 'PORT', value: '80' }
                ]
              }]
            }
          }
        }
      }, 'deployment');

      // Add Service
      rutter.addManifest({
        apiVersion: 'v1',
        kind: 'Service',
        metadata: {
          name: 'my-simple-chart',
          labels: {
            'app.kubernetes.io/name': 'my-simple-chart'
          }
        },
        spec: {
          type: 'ClusterIP',
          ports: [{
            port: 80,
            targetPort: 80,
            protocol: 'TCP',
            name: 'http'
          }],
          selector: {
            'app.kubernetes.io/name': 'my-simple-chart'
          }
        }
      }, 'service');

      return rutter;
    }

    // Auto-execute when run directly
    if (import.meta.url === new URL(import.meta.url).href) {
      const chart = createChart();
      chart.write('dist');
    }
    ```

## 2. Synthesizing the Helm Chart with `tl synth`

The `tl synth` command compiles your TypeScript-defined Helm chart into standard Helm chart YAML files.

### Step-by-step

1. **Navigate to your chart's directory**:
    Change your current directory to the root of the Helm chart you want to synthesize. Using our example:

    ```bash
    cd my-simple-chart/
    ```

2. **Run the synthesis command**:
    Execute the `tl synth` command.

    ```bash
    tl synth
    ```

### Output Directory (`dist/`)

By default, `tl synth` will create a `dist/` directory within your chart's root folder
  (e.g., `my-simple-chart/dist`). This `dist/` directory will contain the generated Helm chart,
  including `Chart.yaml`, `values.yaml`, and the Kubernetes YAML manifests in the `templates/` folder.

#### Placing `dist/` outside the source code folder

You can specify an alternative output directory for the synthesized Helm chart using the `--output`
  or `-o` flag. This is useful if you want to keep your generated Helm charts separate from your
  source code.

For example, to synthesize the chart to a `helm-dist` directory at the root of your project (e.g., `my-helm-charts/helm-dist`):

1. **Navigate to your chart's directory**:

    ```bash
    cd my-simple-chart
    ```

2. **Run the synthesis command with the `--output` flag**:

```bash
tl synth --output ../helm-dist/my-simple-chart
``
This will create the `helm-dist/my-simple-chart` directory at the same level as your
  `my-simple-chart` source folder, and place the generated Helm chart files inside it.

### Generated Helm Chart Files (inside `dist/` or your specified output directory)

The `dist/` (or specified output) directory will contain a complete Helm chart structure, ready for deployment. Key files include:

* **`Chart.yaml`**:
    Contains metadata about your Helm chart, such as its name, version, and description.

    ```yaml
    # Example content of Chart.yaml
    apiVersion: v2
    name: my-simple-chart
    version: 0.1.0
    description: A Helm chart for my simple application
    ```

* **`values.yaml`**:
    Defines default configuration values for your chart. These values can be overridden during Helm installation.

    ```yaml
    # Example content of values.yaml (initially empty or with basic values)
    # replicaCount: 1
    # image:
    #   repository: nginx
    #   tag: stable
    ```

* **`templates/` directory**:
    This directory contains the Kubernetes YAML manifests generated from your `chart.ts` definition. Each resource you define in `chart.ts` will typically result in a corresponding YAML file here. For example, in `my-simple-chart/templates/` you would find `_helpers.tpl`, `deployment.yaml`, `namespace.yaml`, and `service.yaml`.

**`_helpers.tpl`**:

```yaml
{{/* chart.name */}}
{{- define "chart.name" -}}
  {{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/* chart.fullname */}}
{{- define "chart.fullname" -}}
    {{- if .Values.fullnameOverride }}
      {{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
    {{- else }}
      {{- $name := default .Chart.Name .Values.nameOverride }}
    {{- if contains $name .Release.Name }}
      {{- .Release.Name | trunc 63 | trimSuffix "-" }}
    {{- else }}
      {{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }} 
    {{- end }}
  {{- end }}
{{- end }}

{{/*chart.chart*/}}
{{- define "chart.chart" -}}
  {{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*chart.labels*/}}
{{- define "chart.labels" -}}
  helm.sh/chart: {{ include "chart.chart" . }}
{{- include "chart.selectorLabels" . }}
  {{- if .Chart.AppVersion }}
  app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
  {{- end }}
  app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*chart.selectorLabels*/}}
{{- define "chart.selectorLabels" -}}
  app.kubernetes.io/name: {{ include "chart.name" . }}
  app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*files.configFromFile*/}}
{{- define "files.configFromFile" -}}
  {{- $path := . -}}
  {{- if $.Files.Get $path -}}
    {{- $.Files.Get $path | nindent 2 -}}
  {{- else -}}
    {{- fail (printf "File %s not found in chart" $path) -}}
  {{- end -}}
{{- end }}

{{/*files.configMapFromFiles*/}}
{{- define "files.configMapFromFiles" -}}
  {{- $root := . -}}
  {{- $pattern := .pattern -}}
  {{- $files := .files | default ($root.Files.Glob $pattern) -}}
  {{- range $path, $content := $files }}
    {{ base $path }}: |
{{ $content | indent 4 }}
  {{- end }}
{{- end }}

{{/*files.secretFromFiles*/}}
{{- define "files.secretFromFiles" -}}
  {{- $root := . -}}
  {{- $pattern := .pattern -}}
  {{- $files := .files | default ($root.Files.Glob $pattern) -}}
  {{- range $path, $content := $files }}
    {{ base $path }}: {{ $content | b64enc }}
  {{- end }}
{{- end }}

{{/*files.exists*/}}
{{- define "files.exists" -}}
{{- $path := . -}}
  {{- if $.Files.Get $path -}}
    true
  {{- else -}}
    false
  {{- end -}}
{{- end }}

{{/*template.render*/}}
{{- define "template.render" -}}
  {{- $template := .template -}}
  {{- $context := .context | default . -}}
  {{- tpl $template $context -}}
{{- end }}

{{/*template.renderWithValues*/}}
{{- define "template.renderWithValues" -}}
  {{- $template := .template -}}
  {{- $values := .values | default dict -}}
  {{- $context := merge $values . -}}
  {{- tpl $template $context -}}
{{- end }}

{{/*validation.required*/}}
{{- define "validation.required" -}}
  {{- $value := .value -}}
  {{- $message := .message | default (printf "Value %s is required" .key) -}}
  {{- required $message $value -}}
{{- end }}

{{/*validation.requireAny*/}}
{{- define "validation.requireAny" -}}
  {{- $values := .values -}}
  {{- $message := .message | default "At least one value is required" -}}
  {{- $found := false -}}
  {{- range $values -}}
    {{- if . -}}
      {{- $found = true -}}
    {{- end -}}
  {{- end -}}
  {{- if not $found -}}
    {{- fail $message -}}
  {{- end -}}
{{- end }}

{{/*string.camelCase*/}}
{{- define "string.camelCase" -}}
  {{- . | camelcase }}
{{- end }}

{{/*string.kebabCase*/}}
{{- define "string.kebabCase" -}}
  {{- . | kebabcase }}
{{- end }}

{{/*string.snakeCase*/}}
{{- define "string.snakeCase" -}}
  {{- . | snakecase }}
{{- end }}

{{/*string.randomAlphaNum*/}}
{{- define "string.randomAlphaNum" -}}
  {{- $length := . | default 8 -}}
  {{- randAlphaNum $length }}
{{- end }}

{{/*
env.getOrDefault
*/}}
{{- define "env.getOrDefault" -}}
  {{- $key := .key -}}
  {{- $default := .default | default "" -}}
  {{- $default }}
{{- end }}

{{/*list.compact*/}}
{{- define "list.compact" -}}
  {{- $list := . -}}
  {{- $result := list -}}
  {{- range $list -}}
  {{- if . -}}
  {{- $result = append $result . -}}
  {{- end -}}
  {{- end -}}
  {{- $result | toJson }}
{{- end }}

{{/*dict.merge*/}}
{{- define "dict.merge" -}}
  {{- $base := .base | default dict -}}
  {{- $override := .override | default dict -}}
  {{- merge $override $base | toJson }}
{{- end }}

{{/*date.now*/}}
{{- define "date.now" -}}
  {{- now | date "2006-01-02T15:04:05Z07:00" }}
{{- end }}

{{/*date.format*/}}
{{- define "date.format" -}}
  {{- $format := .format | default "2006-01-02" -}}
  {{- $date := .date | default now -}}
  {{- $date | date $format }}
{{- end }}

{{/*k8s.imagePullPolicy*/}}
{{- define "k8s.imagePullPolicy" -}}
  {{- $tag := .tag | default .Values.image.tag -}}
  {{- if or (eq $tag "latest") (hasSuffix "-SNAPSHOT" $tag) -}}
    Always
  {{- else -}}
    IfNotPresent
  {{- end }}
{{- end }}

{{/*k8s.resourceName*/}}
{{- define "k8s.resourceName" -}}
  {{- $root := .root | default . -}}
  {{- $name := .name | default (include "chart.fullname" $root) -}}
  {{- $suffix := .suffix | default "" -}}
  {{- if $suffix -}}
    {{- printf "%s-%s" $name $suffix | trunc 63 | trimSuffix "-" -}}
  {{- else -}}
    {{- $name | trunc 63 | trimSuffix "-" -}}
  {{- end }}
{{- end }}

{{/*k8s.annotations*/}}
{{- define "k8s.annotations" -}}
  {{- $global := .Values.global.annotations | default dict -}}
  {{- $local := .annotations | default dict -}}
  {{- $merged := merge $local $global -}}
  {{- if $merged -}}
    {{- range $key, $value := $merged }}
    {{ $key }}: {{ $value | quote }}
  {{- end -}}
  {{- end }}  
{{- end }}

{{/*k8s.labels*/}}
{{- define "k8s.labels" -}}
    {{- $global := .Values.global.labels | default dict -}}
    {{- $local := .labels | default dict -}}
    {{- $standard := include "chart.labels" . | fromYaml -}}
    {{- $merged := merge $local $global $standard -}}
    {{- range $key, $value := $merged }}
    {{ $key }}: {{ $value | quote }}
  {{- end }}
{{- end }}

{{/*k8s.probe*/}}
{{- define "k8s.probe" -}}
  {{- $probe := . -}}
  {{- if $probe.enabled | default true -}}
    {{- if $probe.httpGet }}
    httpGet:
      path: {{ $probe.httpGet.path | default "/" }}
      port: {{ $probe.httpGet.port | default "http" }}
      {{- if $probe.httpGet.scheme }}
      scheme: {{ $probe.httpGet.scheme }}
      {{- end }}
    {{- else if $probe.tcpSocket }}
      tcpSocket:
      port: {{ $probe.tcpSocket.port | default "http" }}
    {{- else if $probe.exec }}
    exec:
      command:
      {{- range $probe.exec.command }}
      - {{ . | quote }}
    {{- end }}
  {{- end }}
      initialDelaySeconds: {{ $probe.initialDelaySeconds | default 30 }}
      periodSeconds: {{ $probe.periodSeconds | default 10 }}
      timeoutSeconds: {{ $probe.timeoutSeconds | default 5 }}
      successThreshold: {{ $probe.successThreshold | default 1 }}
      failureThreshold: {{ $probe.failureThreshold | default 3 }}
  {{- end }}
{{- end }}
```

**`deployment.yaml`**:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  labels:
    app: {{ .Values.appName }}
    helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    app.kubernetes.io/instance: {{ .Release.Name }}
    app.kubernetes.io/version: {{ .Chart.Version }}
    app.kubernetes.io/managed-by: {{ .Release.Service }}
    app.kubernetes.io/part-of: {{ .Chart.Name }}
  name: {{ .Values.appName }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      app: {{ .Values.appName }}
  template:
    metadata:
      labels:
        app: {{ .Values.appName }}
    spec:
      containers:
        - image: {{ .Values.image }}
          name: app
          ports:
            - containerPort: {{ .Values.port }}
```

**`namespace.yaml`**:

```yaml
{{- if .Values.createNamespace }}
apiVersion: v1
kind: Namespace
metadata:
  name: "{{ .Values.appName }}"
{{- end }}
```

**`service.yaml`**:

```yaml
apiVersion: v1
kind: Service
metadata:
  labels:
    app: {{ .Values.appName }}
    helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    app.kubernetes.io/instance: {{ .Release.Name }}
    app.kubernetes.io/version: {{ .Chart.Version }}
    app.kubernetes.io/managed-by: {{ .Release.Service }}
    app.kubernetes.io/part-of: {{ .Chart.Name }}
  name: {{ .Values.appName }}
spec:
  ports:
    - port: {{ .Values.port }}
      targetPort: {{ .Values.port }}
  selector:
    app: {{ .Values.appName }}
```

**Note**: You can validate the template using

```bash
helm template helm-dist/my-simple-chart
```

This completes the basic usage guide for `tl init chart` and `tl synth`.
