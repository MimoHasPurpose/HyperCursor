# HyperCursor

A lightweight VS Code extension that connects your editor to a local LLM server (Ollama, LM Studio, llama.cpp, vLLM) as an open-source Cursor alternative.

## Features

- **Sidebar Chat**: Interactive Webview chat panel with real-time streaming, model selection, and code snippet insertion.
- **Inline Completions**: Ghost text autocompletion as you type using fast local models.
- **Inline Edit (`Ctrl+K` / `Cmd+K`)**: Transform or generate code in-place from custom prompts.
- **Context Menu Actions**: Quick commands to explain, refactor, debug, or generate unit tests for selected code.
- **Custom Model Training**: Python scripts to extract your codebase into JSONL datasets and fine-tune small LLMs on Kaggle.

## Requirements

- VS Code 1.85.0+
- Node.js 18+ and `npm`
- A local LLM runner: [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai)

## Setup

### Development / Extension Host

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/MimoHasPurpose/smol-cursor.git
   cd smol-cursor
   npm install
   ```

2. Compile the TypeScript source:
   ```bash
   npm run compile
   ```

3. Press `F5` in VS Code to launch the Extension Development Host.

### Building `.vsix` for VS Code

To install the extension globally in VS Code:

```bash
npm install -g @vscode/vsce
npx @vscode/vsce package --no-dependencies
code --install-extension hyper-cursor-0.2.0.vsix
```

## Local LLM Setup

### Ollama (Recommended)

Start Ollama and pull a coding model:

```bash
ollama run qwen2.5-coder
```

Ollama runs at `http://localhost:11434` by default.

### LM Studio / OpenAI-Compatible Servers

Start the local inference server in LM Studio (default: `http://localhost:1234/v1`). Update `hyperCursor.provider` and `hyperCursor.baseUrl` in VS Code settings.

## Training Custom Models

The `scripts/` directory contains helper scripts for fine-tuning small LLMs on Kaggle GPUs:

1. **Extract Codebase Dataset**:
   ```bash
   python scripts/extract_codebase_dataset.py --dir /path/to/codebase --out my_codebase_dataset.jsonl
   ```
2. **Train Personal Coder**: Fine-tunes `Qwen2.5-Coder-1.5B` on your dataset using Unsloth (4-bit QLoRA) and exports a GGUF model:
   ```bash
   python scripts/train_personal_coder.py
   ```
3. **Train Security Model**: Fine-tunes a small model on vulnerability detection and patch generation:
   ```bash
   python scripts/train_security_model.py
   ```

Import the generated GGUF file into Ollama with a `Modelfile`:

```dockerfile
FROM ./hyper-personal-coder-unsloth.Q4_K_M.gguf
PARAMETER temperature 0.2
SYSTEM "You are a personal coding assistant."
```

```bash
ollama create hyper-personal-coder -f Modelfile
```

## Settings

| Setting | Default | Description |
| :--- | :--- | :--- |
| `hyperCursor.provider` | `Ollama Native` | `Ollama Native` or `OpenAI Compatible` |
| `hyperCursor.baseUrl` | `http://localhost:11434` | Local LLM server URL |
| `hyperCursor.model` | `qwen2.5-coder` | Target LLM model name |
| `hyperCursor.temperature` | `0.2` | Generation temperature |
| `hyperCursor.enableInlineCompletions` | `true` | Enable inline ghost text completion |
| `hyperCursor.inlineCompletionModel` | `""` | Optional model dedicated for inline completions |
| `hyperCursor.systemPrompt` | `"You are HyperCursor..."` | System prompt sent to LLM |

## Commands & Shortcuts

| Command | Shortcut | Action |
| :--- | :--- | :--- |
| `HyperCursor: Focus Chat` | — | Focus sidebar chat |
| `HyperCursor: Inline Edit Code` | `Ctrl+K` / `Cmd+K` | Open inline prompt box |
| `HyperCursor: Explain Selected Code` | Context Menu | Explain selection |
| `HyperCursor: Refactor Selected Code` | Context Menu | Refactor selection |
| `HyperCursor: Fix / Debug Selected Code` | Context Menu | Debug selection |
| `HyperCursor: Generate Unit Tests` | Context Menu | Generate unit tests |

## License

MIT
