# 🚀 HyperCursor - Open-Source Local AI Code Assistant

**HyperCursor** is a high-performance, 100% private Cursor alternative VS Code extension powered entirely by your **local LLMs** (Ollama, LM Studio, llama.cpp, vLLM).

---

## 🌟 Key Features

1. **🤖 Local LLM Chat Panel**:
   - Webview sidebar chat (`HyperCursor AI Chat`).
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

## 🎨 Train an LLM on Your Personal Codebase & Style

HyperCursor comes with scripts to extract your personal code style and fine-tune a custom LLM (`hyper-personal-coder`) on your own projects!

### Step 1: Extract Your Code Base into JSONL
Run the extractor script on your local repositories:
```bash
python scripts/extract_codebase_dataset.py --dir /path/to/your/projects --out my_codebase_dataset.jsonl
```

### Step 2: Fine-Tune Small LLM (Kaggle or Local GPU)
Run `scripts/train_personal_coder.py` using Unsloth (4-bit QLoRA on a 1.5B/3B model):
```bash
python scripts/train_personal_coder.py
```
This script exports `hyper-personal-coder-unsloth.Q4_K_M.gguf`.

### Step 3: Serve in Ollama & HyperCursor
1. Create a `Modelfile`:
   ```dockerfile
   FROM ./hyper-personal-coder-unsloth.Q4_K_M.gguf
   PARAMETER temperature 0.2
   SYSTEM "You are a personal coding assistant fine-tuned on the user's specific codebase patterns and style."
   ```
2. Register in Ollama:
   ```bash
   ollama create hyper-personal-coder -f Modelfile
   ```
3. Select `hyper-personal-coder` from HyperCursor's model dropdown in VS Code!

---

## 🚀 Quick Start Guide

### Step 1: Start your Local LLM Backend

#### Option A: Ollama (Recommended)
1. Install Ollama from [ollama.com](https://ollama.com).
2. Run your preferred code model in terminal:
   ```bash
   ollama run qwen2.5-coder
   ```
3. Ollama will start listening at `http://localhost:11434`.

#### Option B: LM Studio / llama.cpp / vLLM
1. Launch **LM Studio** and start the Local Inference Server at `http://localhost:1234`.

---

### Step 2: Run & Test Extension in VS Code

1. Open this repository in VS Code.
2. Ensure dependencies are installed:
   ```bash
   npm install
   ```
3. Press **`F5`** (or go to **Run and Debug** -> click **Run HyperCursor Extension**).
4. A new **Extension Development Host** VS Code window will open with HyperCursor activated!
5. Click on the **Rocket (🚀)** icon on the left Activity Bar to open HyperCursor AI Chat.

---

## ⚙️ Extension Settings

Access settings via VS Code Settings -> search for `HyperCursor`:

| Setting | Default | Description |
| :--- | :--- | :--- |
| `hyperCursor.provider` | `Ollama Native` | `Ollama Native` or `OpenAI Compatible (LM Studio / vLLM)` |
| `hyperCursor.baseUrl` | `http://localhost:11434` | URL of local LLM server |
| `hyperCursor.model` | `qwen2.5-coder` | Active LLM model name |
| `hyperCursor.temperature` | `0.2` | Generation temperature |
| `hyperCursor.enableInlineCompletions` | `true` | Toggle ghost text completions as you type |

---

## 📂 Project Structure

```
hyper-cursor/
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
├── scripts/
│   ├── extract_codebase_dataset.py     # Codebase dataset extractor
│   ├── train_personal_coder.py          # Fine-tuning script for personal code style
│   └── train_security_model.py          # Security LLM fine-tuning script
├── package.json                         # Extension manifest
└── .vscode/
    └── launch.json                      # F5 Debug launcher configuration
```
