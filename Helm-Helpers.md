# Helm Helpers

The `helm.ts` module provides a collection of helper functions to generate Helm template expressions in a type-safe manner within TypeScript. These helpers ensure that your Kubernetes manifests are both dynamic and secure.

## Value References

These functions create references to values in your `values.yaml` file.

- `valuesRef(path)`: Creates a standard reference to a value (e.g., `{{ .Values.image.tag }}`).
- `requiredValuesRef(path, message)`: Creates a reference that fails if the value is missing.
- `defaultRef(path, defaultValue)`: Provides a fallback value if the path is not set.
- `conditionalRef(path, condition)`: Renders a value only if a given condition is true.

## Typed References

These functions cast Helm values to specific types.

- `numberRef(path)`: Casts a value to an integer (`| int`).
- `boolRef(path)`: Casts a value to a boolean (`| toBool`).
- `stringRef(path)`: Casts a value to a string (`| toString`).
- `floatRef(path)`: Casts a value to a float (`| float64`).

## Built-in Variables

The `helm` object provides access to common Helm built-in variables:

- `helm.releaseName`: `{{ .Release.Name }}`
- `helm.chartName`: `{{ .Chart.Name }}`
- `helm.chartVersion`: `{{ .Chart.Version }}`
- `helm.namespace`: `{{ .Release.Namespace }}`

## Template Functions

These functions mimic Helm's own templating functions.

- `quote(expr)`: Quotes a Helm expression to prevent YAML parsing issues.
- `indent(n, expr)`: Indents a block of text by `n` spaces.
- `template(name, context)`: Calls a named template.
- `include(name, context)`: Includes a named template, allowing for piping.

## Encoding Functions

- `base64Ref(path)`: Encodes a value using Base64 (`| b64enc`).
- `jsonRef(path)`: Serializes a value to a JSON string (`| toJson`).

## Security

All functions that accept a path use an internal `isValidHelmPath` validator to prevent template injection vulnerabilities.
