# Security Utilities (`security.ts`)

The `SecurityUtils` class provides a collection of static methods focused on input validation and sanitization to prevent common security vulnerabilities in CLI tools, such as path traversal and injection attacks.

## Class `SecurityUtils`

### Static Methods

- `static validatePath(inputPath: string, allowedBasePath: string): string`
    Validates and sanitizes file paths to prevent path traversal attacks. It ensures that the `inputPath` is within the `allowedBasePath`.
  - Throws an `Error` if the path is invalid or contains traversal sequences.

- `static sanitizeLogMessage(message: string): string`
    Sanitizes log messages by removing control characters and normalizing line endings to prevent log injection attacks.

- `static sanitizeEnvironmentName(env: string): string`
    Sanitizes environment names, allowing only alphanumeric characters, hyphens, and underscores. It also enforces length constraints.
  - Throws an `Error` if the environment name is invalid.

- `static isValidTypeScriptFile(filePath: string): boolean`
    Validates if a given file path has a valid TypeScript extension (`.ts` or `.tsx`).

- `static isValidHelmTemplatePath(templatePath: string): boolean`
    Validates if a path is safe for use in Helm templates, checking for valid characters, length limits, and preventing path traversal attempts and reserved words.

- `static isValidChartName(chartName: string): boolean`
    Validates chart names according to Helm conventions (RFC 1123 subdomain).

- `static isValidSubchartName(subchartName: string): boolean`
    Validates subchart names, using the same rules as `isValidChartName`.

- `static sanitizeEnvVar(name: string, value: string): { name: string; value: string }`
    Sanitizes environment variable names and values for Kubernetes security, preventing injection attacks and ensuring compliance with Kubernetes naming rules.
  - Throws an `Error` if the name or value contains dangerous patterns or exceeds length limits.

- `static validateImageTag(tag: string): boolean`
    Validates container image tags for security best practices, preventing the use of dangerous tags (e.g., `latest`) and ensuring proper versioning.
  - Throws an `Error` if the tag violates security policies.

- `static generateSecretName(baseName: string, suffix?: string): string`
    Generates secure names for Kubernetes secrets, ensuring names follow RFC 1123 and are safe for Kubernetes.
  - Throws an `Error` if the generated name is invalid.

### Private Static Methods (Internal Helpers for `generateSecretName`)

- `private static sanitizeBaseName(baseName: string): string`
    Sanitizes the base name for secret generation, allowing only lowercase alphanumeric characters and hyphens.

- `private static appendSuffix(baseName: string, suffix: string): string`
    Appends a sanitized suffix to a base name, ensuring the combined name remains valid.

- `private static truncateIfNeeded(name: string, suffix?: string): string`
    Truncates a name if it exceeds Kubernetes length limits (63 characters), attempting to preserve the suffix if possible.
