# CLI Design Patterns

## Command Hierarchy

```
mycli                             # Root command
├── init [options]                # Simple command
├── config
│   ├── get <key>                 # Nested subcommand
│   ├── set <key> <value>
│   └── list
├── deploy [environment]          # Command with args
│   ├── --dry-run                 # Flag
│   ├── --force
│   └── --config <file>           # Option with value
└── plugins
    ├── install <name>
    ├── list
    └── remove <name>
```

## Flag Conventions

```bash
# Boolean flags (presence = true)
mycli deploy --force --dry-run

# Short + long forms
mycli -v --verbose
mycli -c config.yml --config config.yml

# Required vs optional
mycli deploy <env>               # Positional (required)
mycli deploy --env production    # Flag (optional)

# Multiple values
mycli install pkg1 pkg2 pkg3     # Variadic args
mycli --exclude node_modules --exclude .git
```

## Configuration Layers

Priority order (highest to lowest):

1. **Command-line flags** - Explicit user intent
2. **Environment variables** - Runtime context
3. **Config files (project)** - `.myclirc`, `mycli.config.js`
4. **Config files (user)** - `~/.myclirc`, `~/.config/mycli/config.yml`
5. **Config files (system)** - `/etc/mycli/config.yml`
6. **Defaults** - Hard-coded sensible defaults

## Exit Codes

Standard POSIX exit codes:

```javascript
const EXIT_CODES = {
  SUCCESS: 0,
  GENERAL_ERROR: 1,
  MISUSE: 2,              // Invalid arguments
  PERMISSION_DENIED: 77,
  NOT_FOUND: 127,
  SIGINT: 130,            // Ctrl+C
};
```

## Interactive vs Non-Interactive

```javascript
const isCI = process.env.CI === 'true' || !process.stdout.isTTY;
```
