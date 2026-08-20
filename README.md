# HyperCursor

HyperCursor is a VS Code extension for working with local language models. It connects to Ollama or an OpenAI-compatible local server such as LM Studio, llama.cpp, or vLLM.

## Features

### Chat and context

- Streaming chat responses in a VS Code sidebar or editor panel
- FIFO message queue: send follow-up prompts while a response is generating; queued prompts run automatically in order
- Remove individual queued prompts or clear the whole queue
- Plan Mode and Code Mode, each with its own model and system prompt
- Model discovery from the configured local server
- Model selection directly in the chat composer
- Active-editor context, including the current selection or file
- Explicit file access through the `+` button or `@filename` mentions
- Copy the last VS Code terminal command output into the chat composer
- Removable attached-file chips
- Persistent project instructions from supported files:
  - `AGENTS.md`
  - `CLAUDE.md`
  - `GEMINI.md`
  - `.cursorrules`
  - `.cursor/rules/index.mdc`
  - `.codex/instructions.md`
  - `.kiro/steering/*.md`

### Code actions

- Inline edit with `Ctrl+K` on Windows/Linux or `Cmd+K` on macOS
- Explain selected code
- Refactor selected code
- Fix and debug selected code
- Generate unit tests
- Insert generated code at the cursor
- Replace the current selection
- Apply complete generated files after access has been granted

File writes are protected by two checks: the target must be inside the current workspace, and the file must already be granted to HyperCursor. The permission menu controls whether an edit requires confirmation.

### Local project intelligence

- Codebase indexing for text and source files
- Automatic relevant-file snippets added to prompts
- Manual rebuild through `HyperCursor: Index Codebase`
- Ignored folders include `.git`, `.hypercursor`, `node_modules`, `dist`, `build`, virtual environments, and coverage output
- Files are indexed in memory and are not uploaded or written as an index database

### Documentation lookup

`HyperCursor: Fetch Library Documentation` detects a library in the active file and can summarize official documentation through the selected model.

Supported libraries:

- NumPy
- Pandas
- React

Documentation is fetched only from an allowlisted official documentation URL and is size-limited before being sent to the model.

### Inline completions

Ghost-text completions use the configured inline-completion model, or the main model when no separate model is configured. The completion request includes a limited amount of code before the cursor.

### Local conversation history

When `hyperCursor.saveConversations` is enabled, conversations are saved inside the opened project:

```text
your-project/.hypercursor/conversations/*.md
```

New conversations use readable Markdown with metadata, user messages, and assistant responses. Older JSON conversation files remain readable for compatibility.

## Requirements

- VS Code 1.85 or later
- Node.js 18 or later
- Ollama or an OpenAI-compatible local inference server

## Development setup

Run these commands from the directory containing this README and `package.json`:

```bash
npm install
npm run typecheck
npm run compile
```

Press `F5` in VS Code to launch an Extension Development Host.

For continuous compilation:

```bash
npm run watch
```

## Local model setup

### Ollama

```bash
ollama run qwen2.5-coder
```

The default Ollama endpoint is `http://localhost:11434`.

### LM Studio and other OpenAI-compatible servers

Start the local server, then configure the provider and base URL in VS Code settings. A common LM Studio endpoint is:

```text
http://localhost:1234/v1
```

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `hyperCursor.provider` | `Ollama Native` | Select Ollama or OpenAI-compatible API format |
| `hyperCursor.baseUrl` | `http://localhost:11434` | Local model server URL |
| `hyperCursor.model` | `qwen2.5-coder` | Fallback model |
| `hyperCursor.planModeModel` | `qwen2.5-coder` | Model used in Plan Mode |
| `hyperCursor.codeModeModel` | `qwen2.5-coder` | Model used in Code Mode |
| `hyperCursor.inlineCompletionModel` | Empty | Optional faster model for completions |
| `hyperCursor.temperature` | `0.2` | Sampling temperature |
| `hyperCursor.enableInlineCompletions` | `true` | Enable ghost-text completions |
| `hyperCursor.saveConversations` | `true` | Save conversations as Markdown in the workspace |
| `hyperCursor.systemPrompt` | Built-in assistant prompt | General system prompt |
| `hyperCursor.planModeSystemPrompt` | Built-in planning prompt | Plan Mode system prompt |
| `hyperCursor.codeModeSystemPrompt` | Built-in coding prompt | Code Mode system prompt |

## Commands

| Command | Shortcut or location | Purpose |
| --- | --- | --- |
| `HyperCursor: Focus Chat` | `Ctrl+Shift+L` / `Cmd+Shift+L` | Focus the chat view |
| `HyperCursor: Open Floating Window` | `Ctrl+Alt+L` / `Cmd+Alt+L` | Open the chat in an editor panel |
| `HyperCursor: Inline Edit Code` | `Ctrl+K` / `Cmd+K` | Ask for an inline edit or generation |
| `HyperCursor: Switch to Plan Mode` | `Ctrl+Alt+P` / `Cmd+Alt+P` | Switch planning model and prompt |
| `HyperCursor: Switch to Code Mode` | `Ctrl+Alt+C` / `Cmd+Alt+C` | Switch coding model and prompt |
| `HyperCursor: Select File for Context` | `Ctrl+Alt+F` / `Cmd+Alt+F` | Grant a file by name or path |
| `HyperCursor: View Saved Conversations` | `Ctrl+Alt+H` / `Cmd+Alt+H` | Load a local conversation |
| `HyperCursor: Explain Selected Code` | Editor context menu | Explain the selection |
| `HyperCursor: Refactor Selected Code` | Editor context menu | Refactor the selection |
| `HyperCursor: Fix / Debug Selected Code` | Editor context menu | Analyze and fix problems |
| `HyperCursor: Generate Unit Tests` | Editor context menu | Generate tests |
| `HyperCursor: Fetch Library Documentation` | Command Palette | Fetch and summarize official docs |
| `HyperCursor: Index Codebase` | Command Palette | Rebuild the local code index |

## Build a VSIX

```bash
npm install
npm run typecheck
npm run package
npx @vscode/vsce package --no-dependencies
```

Install the generated package locally with:

```bash
code --install-extension hyper-cursor-0.2.0.vsix
```

## Privacy and limitations

HyperCursor sends context to the endpoint configured in `hyperCursor.baseUrl`. With a local endpoint, requests stay on your machine. The extension does not currently provide terminal execution, MCP integrations, cloud synchronization, or a voice-dictation UI.

## License

MIT
