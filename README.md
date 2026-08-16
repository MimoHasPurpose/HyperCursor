# ✨ Smol Cursor - Local LLM Visual Studio Code Extension

**Smol Cursor** is a lightweight, privacy-focused Cursor alternative VS Code extension powered entirely by your **local LLM** (Ollama, LM Studio, llama.cpp, vLLM, etc.).

---

## 🌟 Key Features

1. **🤖 Local LLM Chat Panel**:
   - Webview sidebar chat (`Smol Cursor AI Chat`).
   - Real-time streaming responses.
   - Dynamic local model selector dropdown (automatically detects models installed in Ollama / LM Studio).
   - Instant **"Insert at Cursor"** and **"Replace Selection"** buttons for generated code snippets.

2. **⚡ Ghost Text Inline Code Completion**:
   - AI code completion as you type.
   - Powered by your local model with low latency.

3. **⌨️ Inline Code Editing (Cmd/Ctrl + K)**:
   - Highlight any code block and press `Ctrl+K` (or `Cmd+K` on macOS) to prompt the local AI to edit or generate code inline.

4. **🖱️ Context Menu Actions**:
   - Right-click any code selection to access:
     - 🔍 **Explain Selected Code**
     - 🛠️ **Refactor Selected Code**
     - 🐛 **Fix / Debug Selected Code**
     - 🧪 **Generate Unit Tests**

5. **🔒 100% Private & Offline**:
   - Zero data leaves your machine. Connects directly to `http://localhost:11434` or `http://localhost:1234`.

---

## 🚀 Quick Start Guide

### Step 1: Start your Local LLM Backend

#### Option A: Ollama (Recommended)
1. Install Ollama from [ollama.com](https://ollama.com).
2. Run your preferred code model in terminal:
   ```bash
   ollama run qwen2.5-coder
   ```
   *(Or `ollama run llama3.2`, `ollama run mistral`, `ollama run deepseek-r1`)*
3. Ollama will start listening at `http://localhost:11434`.

#### Option B: LM Studio / llama.cpp / vLLM
1. Launch **LM Studio** and start the Local Inference Server at `http://localhost:1234`.
2. Enable CORS in server settings if prompted.

---

### Step 2: Run & Test Extension in VS Code

1. Open this repository (`smol-cursor`) in VS Code.
2. Ensure dependencies are installed:
   ```bash
   npm install
   ```
3. Press **`F5`** (or go to **Run and Debug** -> click **Run Smol Cursor Extension**).
4. A new **Extension Development Host** VS Code window will open with Smol Cursor activated!
5. Click on the **Sparkle (✨)** icon on the left Activity Bar to open Smol Cursor AI Chat.

---

## ⚙️ Extension Settings

Access settings via VS Code Settings -> search for `Smol Cursor`:

| Setting | Default | Description |
| :--- | :--- | :--- |
| `smolCursor.provider` | `Ollama Native` | `Ollama Native` or `OpenAI Compatible (LM Studio / vLLM)` |
| `smolCursor.baseUrl` | `http://localhost:11434` | URL of local LLM server |
| `smolCursor.model` | `qwen2.5-coder` | Active LLM model name |
| `smolCursor.temperature` | `0.2` | Generation temperature |
| `smolCursor.enableInlineCompletions` | `true` | Toggle ghost text completions as you type |

---

## 📂 Project Structure

```
smol-cursor/
├── src/
│   ├── extension.ts                     # Extension activation & command registry
│   ├── services/
│   │   └── llmService.ts                # Ollama & OpenAI local HTTP API client
│   ├── providers/
│   │   ├── chatViewProvider.ts          # Webview sidebar chat provider & HTML UI
│   │   ├── inlineCompletionProvider.ts  # Ghost text inline code completion
│   │   └── diffEditProvider.ts          # Ctrl+K inline prompt & context actions
│   └── utils/
│       └── editorUtils.ts               # Active editor context & code insertion helpers
├── package.json                         # Extension manifest
└── .vscode/
    └── launch.json                      # F5 Debug launcher configuration
```
