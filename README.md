# HyperCursor (GANG)

<img src="media/spongebob.gif" align="right" width="130" style="float: right; margin-top: -15px; margin-left: 10px;" alt="SpongeBob Sticker" />

HyperCursor is a local-first VS Code extension for working with local language models. It connects to Ollama or an OpenAI-compatible local server such as LM Studio, llama.cpp, or vLLM.

## Features

### Standalone Panel View (`GANG`)

- Dedicated top-level tab container **`GANG`** in VS Code's panel bar (`Codex` | `GANG` | `Claude Code`)
- Side-by-side floating editor panel (`Ctrl+Alt+L` / `Cmd+Alt+L`) for unobstructed coding

### Multimodal Vision & Clipboard Integration

- **Clipboard Image & Text Pasting (`Ctrl+V` / `Cmd+V`)**: Paste screenshots and images directly into the chat prompt box
- **Image Preview Chips**: Automatic image preview attachment chips before sending
- **Vision Model Payloads**: Native base64 vision formatting for Ollama (`llava`, `qwen2-vl`, `llama3.2-vision`) and OpenAI-compatible endpoints (`/v1/chat/completions`)

### UI & Styling

- **Monospace Font Stack**: Editor monospace typography (`Cascadia Code`, `Consolas`, `Courier New`) applied to toolbar buttons, brand header, and prompt inputs
- **Far-Right Push Button**: Blue send/push button (`↑`) aligned neatly to the far right end of the composer bar
- **Animated GIF & Custom Hero Sticker**: Floating animated GIF sticker support with dynamic white-background removal for static images

### Chat and Context

- **Fast Local Model Discovery**: Dual-IP fallback (`127.0.0.1` and `localhost`) for instant model hydration without UI hangs
- **FIFO Message Queue**: Send follow-up prompts while a response is generating; queued prompts run automatically in order
- **Plan & Code Modes**: Dedicated models and system prompts for architecture planning vs. direct code generation
- **Context Injection**: Active editor file, selection, and terminal output attachment
- **Explicit File Access**: Grant files via `@filename` or the `+` button for direct full-file editing
- **Project Rules Ingestion**: Automatically reads `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursorrules`, and `.codex/instructions.md`

### Code Actions

- **Inline Edit (`Ctrl+K` / `Cmd+K`)**: Transform code directly at your cursor
- **Context Menu Actions**: Explain code, Refactor, Fix/Debug, and Generate Unit Tests
- **1-Click Applying**: `Insert`, `Replace Selection`, and `Apply to File` action buttons on generated code blocks

### Local Project Intelligence

- **In-Memory Codebase Indexer**: Ranks and injects relevant workspace code snippets automatically
- **Documentation Lookup**: `HyperCursor: Fetch Library Documentation` fetches and summarizes docs for NumPy, Pandas, and React

### Sequential Conversation History

- **Sequential Markdown Export**: Conversations save automatically as `conv1.md`, `conv2.md`, `conv3.md`, ... in `.hypercursor/conversations/`
- **History Viewer (`Ctrl+Alt+H` / `Cmd+Alt+H`)**: Quick Pick menu to search and reload past sessions

## Quick Installation

### Option 1: Install Pre-built VSIX

Run this command in your terminal from the repository folder:

```bash
code --install-extension hyper-cursor-0.2.2.vsix
```

### Option 2: Build & Install from Source

```bash
npm install
npm run typecheck
npm run package
npx @vscode/vsce package --no-dependencies
code --install-extension hyper-cursor-0.2.2.vsix
```

## Local Model Setup

### Ollama

```bash
ollama run qwen2.5-coder:3b
```

Default endpoint: `http://localhost:11434`

### LM Studio & OpenAI-Compatible Servers

Start your local server and configure the endpoint in VS Code settings:
```text
http://localhost:1234/v1
```

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `hyperCursor.provider` | `Ollama Native` | Select Ollama or OpenAI-compatible API format |
| `hyperCursor.baseUrl` | `http://localhost:11434` | Local model server URL |
| `hyperCursor.requestTimeoutMs` | `300000` | Maximum chat-request time in milliseconds (`0` disables the timeout) |
| `hyperCursor.model` | `qwen2.5-coder:3b` | Fallback model |
| `hyperCursor.planModeModel` | `qwen2.5-coder:3b` | Model used in Plan Mode |
| `hyperCursor.codeModeModel` | `qwen2.5-coder:3b` | Model used in Code Mode |
| `hyperCursor.inlineCompletionModel` | Empty | Optional faster model for completions |
| `hyperCursor.temperature` | `0.2` | Sampling temperature |
| `hyperCursor.enableInlineCompletions` | `true` | Enable ghost-text completions |
| `hyperCursor.saveConversations` | `true` | Save conversations as sequential Markdown in workspace |

## Commands & Shortcuts

| Command | Shortcut | Purpose |
| --- | --- | --- |
| `HyperCursor: Focus Chat` | `Ctrl+Shift+L` / `Cmd+Shift+L` | Focus the chat view |
| `HyperCursor: Open Floating Window` | `Ctrl+Alt+L` / `Cmd+Alt+L` | Open side-by-side editor panel |
| `HyperCursor: Inline Edit Code` | `Ctrl+K` / `Cmd+K` | Ask for an inline edit or generation |
| `HyperCursor: Switch to Plan Mode` | `Ctrl+Alt+P` / `Cmd+Alt+P` | Switch planning model and prompt |
| `HyperCursor: Switch to Code Mode` | `Ctrl+Alt+C` / `Cmd+Alt+C` | Switch coding model and prompt |
| `HyperCursor: Select File for Context` | `Ctrl+Alt+F` / `Cmd+Alt+F` | Grant a file by name or path |
| `HyperCursor: View Saved Conversations` | `Ctrl+Alt+H` / `Cmd+Alt+H` | Load a local conversation |

## Sharing on GitHub

To share HyperCursor on GitHub:

```bash
git init
git add .
git commit -m "Initial commit: HyperCursor v0.2.2"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/HyperCursor.git
git push -u origin main
```

## License

Licensed under the Apache License 2.0.
