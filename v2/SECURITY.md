# Security Policy

## Reporting a vulnerability

Keep vulnerability details private. If the repository shows **Report a vulnerability**, use GitHub's [private reporting form](https://github.com/21pounder/anvil/security/advisories/new). If the form is unavailable, request a private reporting channel using the contact information on the [maintainer's GitHub profile](https://github.com/21pounder).

Include the affected Anvil version or commit, OS and Node.js version, relevant trust and permission settings, and steps that reproduce the behavior. Describe the impact and the boundary you expected Anvil to enforce. Redact API keys, session data, and private repository content.

Verify any AI-assisted findings yourself and include evidence you reproduced. Coordinate disclosure with the maintainer so users have time to update. If you receive no acknowledgement, follow up through the same private channel.

## Threat model

Anvil runs locally with your operating-system account. Its agent can read and edit files, run shell commands, and use configured integrations. Prompts and relevant tool results can be sent to your model provider or gateway. Session history and tool output may also be stored locally.

### Permissions and project trust

Tool permissions are application-level controls. Some routine actions can run without prompting, and bypass mode reduces the approvals required. Review prompts and run Anvil with only the OS access needed for the work.

Project trust controls whether Anvil loads project-level permission settings and hooks. Anvil also reads project MCP configuration and can connect to configured servers at startup. Use `--no-mcp` to start without MCP.

### Shell isolation

Anvil has an opt-in shell sandbox on macOS and Linux. Set `ANVIL_SANDBOX=1` to enable it. It uses Seatbelt on macOS or bubblewrap on Linux. Set `ANVIL_SANDBOX_NO_NET=1` to also restrict networking for sandboxed shell commands. The sandbox covers eligible shell commands. Use a container or VM with limited mounts and credentials when you need to isolate the entire CLI and its integrations.

### Third-party services and extensions

Your selected model provider or gateway handles the data you send to it under its own policies. Review MCP servers, language-server executables, plugins, and hooks before enabling them. Those integrations can run code or contact external services according to their configuration.

## What to report

Examples include approval bypasses, credential exposure caused by Anvil, and failures to enforce documented trust or enabled shell sandbox restrictions.

Expected effects of an explicitly approved command, normal data handling by a configured provider, and behavior entirely within a third-party integration should be raised with the relevant owner. If Anvil crosses a documented boundary while interacting with one of those components, report the Anvil behavior privately.
