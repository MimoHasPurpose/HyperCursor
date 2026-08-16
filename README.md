# 🚀 HyperCursor - Open-Source Local AI Code Assistant (Cursor Alternative)

**HyperCursor** is a high-performance, 100% private, open-source Cursor alternative VS Code extension powered entirely by your **local LLMs** (Ollama, LM Studio, llama.cpp, vLLM).

Zero cloud subscriptions. Zero telemetry. Zero data leaves your machine.

---

## 🌟 Full Feature Breakdown

HyperCursor packs a complete suite of AI-powered developer tools into a single lightweight extension:

### 1. 🤖 Interactive Sidebar AI Chat Panel (`HyperCursor AI Chat`)
- **Real-Time Token Streaming**: Watch code and answers generate live token-by-token.
- **Dynamic Model Auto-Discovery**: Automatically queries Ollama (`/api/tags`) and LM Studio (`/v1/models`) to populate a model selector dropdown with all locally installed models.
- **1-Click "Insert at Cursor"**: Click a button on any AI-generated code block to paste it into your active editor at your cursor position.
- **1-Click "Replace Selection"**: Instantly replace highlighted editor code with the AI's refactored version.
- **Automatic Code Context Attachment**: Checkbox toggle automatically attaches your highlighted editor selection or active document content to your chat prompts.
- **Session History Controls**: Clear chat history or launch settings with dedicated UI controls.

### 2. ⚡ Ghost Text Inline Code Completion
- **AI Completion As You Type**: Generates intelligent ghost-text completions directly in your active editor.
- **Sub-50ms Ultra-Low Latency**: Optimized to query fast, lightweight local models without freezing your IDE.
- **Dedicated Completion Model Setting**: Optionally assign a separate smaller model (e.g. `qwen2.5-coder:1.5b`) exclusively for ghost text completions while keeping your main model (e.g. `deepseek-r1` or `qwen2.5-coder:7b`) for chat.

### 3. ⌨️ Inline Code Editing (`Cmd/Ctrl + K`)
- **Cursor-style Quick Prompts**: Highlight any code snippet, press `Ctrl+K` (or `Cmd+K` on macOS), and enter natural language commands like *"Refactor to async/await"* or *"Convert this SQL query to Prisma ORM"*.

### 4. 🖱️ Right-Click Context Menu Actions
Highlight any code and right-click to run instant AI commands:
- 🔍 **Explain Selected Code**: Detailed breakdown of complex functions, algorithms, and logic.
- 🛠️ **Refactor Selected Code**: Cleans up syntax, optimizes performance, and applies modern language features.
- 🐛 **Fix / Debug Selected Code**: Identifies bugs, logical flaws, and edge-case exceptions, providing fixed code.
- 🧪 **Generate Unit Tests**: Automatically writes comprehensive unit test suites for functions and classes.

### 5. 🔒 100% Private, Offline Architecture
- **Zero Cloud Dependence**: No API keys required (OpenAI, Anthropic, etc.).
- **Zero Data Leakage**: Connects directly via standard HTTP to your local host (`http://localhost:11434` or `http://localhost:1234`).
- **Complete Air-Gapped Compatibility**: Works seamlessly without an active internet connection.

### 6. 🧠 Built-in Custom LLM Training Suite (Kaggle Ready)
Train small language models (1.5B – 3B parameters) on Kaggle's free GPU and export them to GGUF format for Ollama:
- 📁 **Codebase Extractor Script (`scripts/extract_codebase_dataset.py`)**: Recursively scans your personal repos and converts your source code files into fine-tuning JSONL pairs.
- 🎨 **Personal Style Fine-Tuner (`scripts/train_personal_coder.py`)**: Fine-tunes small LLMs using Unsloth + QLoRA so the AI learns your function naming conventions, project architecture, and coding patterns.
- 🛡️ **Security Vulnerability Model Fine-Tuner (`scripts/train_security_model.py`)**: Fine-tunes LLMs to detect OWASP Top 10 security vulnerabilities and generate secure patches.

---

## 📋 Prerequisites

Before installing HyperCursor, make sure you have:
1. **VS Code**: Version `1.85.0` or higher.
2. **Node.js**: Version `18.0.0` or higher & `npm`.
3. **Local LLM Backend**: [Ollama](https://ollama.com) (Recommended) or [LM Studio](https://lmstudio.ai).

---

## 🚀 Setup & Installation Guide

### Option 1: Running in Development Mode (Testing / Debugging)

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/MimoHasPurpose/smol-cursor.git
   cd smol-cursor
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Compile TypeScript**:
   ```bash
   npm run compile
   ```

4. **Launch Extension Development Host**:
   - Press **`F5`** in VS Code (or navigate to **Run and Debug** -> click **Run HyperCursor Extension**).
   - A new VS Code window will open with **HyperCursor** active!
   - Click the **Rocket (🚀)** icon on the left Activity Bar to open the Chat Panel.

---

### Option 2: Building & Installing `.vsix` Package (Daily Use in VS Code)

To install HyperCursor permanently into your main VS Code editor:

1. **Install VS Code Extension Compiler (`vsce`)**:
   ```bash
   npm install -g @vscode/vsce
   ```

2. **Package into `.vsix`**:
   ```bash
   npx @vscode/vsce package --no-dependencies
   ```
   *This creates a `hyper-cursor-0.2.0.vsix` file in your root folder.*

3. **Install into VS Code**:
   ```bash
   code --install-extension hyper-cursor-0.2.0.vsix
   ```
   *(Or open VS Code -> Extensions (Ctrl+Shift+X) -> Click `...` menu -> **Install from VSIX** -> select `hyper-cursor-0.2.0.vsix`).*

---

## 🦙 Setting Up Your Local LLM Backend

### Method A: Ollama (Recommended)

1. Install Ollama from [ollama.com](https://ollama.com).
2. Pull and run a coding model in your terminal:
   ```bash
   # Powerful general coding model (7B)
   ollama run qwen2.5-coder

   # Or lightweight fast model (1.5B) for low VRAM / fast inline completions
   ollama run qwen2.5-coder:1.5b
   ```
3. Ollama starts automatically on `http://localhost:11434`.

---

### Method B: LM Studio / llama.cpp / vLLM

1. Launch **LM Studio**.
2. Load your desired model.
3. Start the **Local Inference Server** on port `1234` (`http://localhost:1234/v1`).
4. In VS Code settings, set `hyperCursor.provider` to `OpenAI Compatible (LM Studio / vLLM / llama.cpp)` and `hyperCursor.baseUrl` to `http://localhost:1234`.

---

## 🧠 Training Custom LLMs for HyperCursor

HyperCursor includes pre-configured Python scripts under `scripts/` to train small language models on **Kaggle's free GPU**:

### 1. Fine-Tune an LLM on Your Personal Codebase & Style
Train a model to learn your function naming, architectural patterns, and coding conventions:

```bash
# Step 1: Extract your codebase into a training JSONL dataset
python scripts/extract_codebase_dataset.py --dir /path/to/your/projects --out my_codebase_dataset.jsonl

# Step 2: Fine-tune small LLM (Qwen2.5-Coder-1.5B) using 4-bit QLoRA
python scripts/train_personal_coder.py
```

### 2. Fine-Tune a Security Vulnerability Scanner LLM
Train a model to detect security flaws (SQLi, XSS, OWASP Top 10) and recommend patches:

```bash
python scripts/train_security_model.py
```

### 3. Load Trained GGUF into Ollama
After Kaggle finishes training, download the `.gguf` file and register it:

1. Create a `Modelfile`:
   ```dockerfile
   FROM ./hyper-personal-coder-unsloth.Q4_K_M.gguf
   PARAMETER temperature 0.2
   SYSTEM "You are HyperCursor Personal, fine-tuned on the user's codebase and style."
   ```
2. Import to Ollama:
   ```bash
   ollama create hyper-personal-coder -f Modelfile
   ```
3. Select `hyper-personal-coder` in HyperCursor's model dropdown!

---

## ⚙️ Extension Settings Reference

Access settings via **VS Code Settings** (`Ctrl+,` / `Cmd+,`) -> search for `HyperCursor`:

| Setting | Default Value | Description |
| :--- | :--- | :--- |
| `hyperCursor.provider` | `Ollama Native` | `Ollama Native` or `OpenAI Compatible (LM Studio / vLLM)` |
| `hyperCursor.baseUrl` | `http://localhost:11434` | Base URL of local LLM server |
| `hyperCursor.model` | `qwen2.5-coder` | Active model for chat & edit tasks |
| `hyperCursor.temperature` | `0.2` | Generation temperature (0.0 = deterministic) |
| `hyperCursor.enableInlineCompletions` | `true` | Toggle AI ghost text completions as you type |
| `hyperCursor.inlineCompletionModel` | `""` | Optional fast sub-model for inline completion (e.g. `qwen2.5-coder:1.5b`) |
| `hyperCursor.systemPrompt` | `"You are HyperCursor..."` | Custom system prompt sent to LLM |

---

## ⌨️ Keyboard Shortcuts & Commands

| Command | Shortcut | Description |
| :--- | :--- | :--- |
| `HyperCursor: Focus Chat` | — | Opens and focuses sidebar chat panel |
| `HyperCursor: Inline Edit Code` | `Ctrl+K` / `Cmd+K` | Opens inline instruction box over highlighted code |
| `HyperCursor: Explain Selected Code` | Context Menu | Explains selected code in sidebar chat |
| `HyperCursor: Refactor Selected Code` | Context Menu | Refactors highlighted code |
| `HyperCursor: Fix / Debug Selected Code` | Context Menu | Analyzes and fixes bugs/errors |
| `HyperCursor: Generate Unit Tests` | Context Menu | Generates unit test suite |

---

## 📂 Project Structure

```
smol-cursor/
├── src/
│   ├── extension.ts                     # Extension entry point & command registry
│   ├── services/
│   │   └── llmService.ts                # HTTP streaming client for Ollama & OpenAI APIs
│   ├── providers/
│   │   ├── chatViewProvider.ts          # Webview sidebar UI & event bus
│   │   ├── inlineCompletionProvider.ts  # Ghost text inline code completion
│   │   └── diffEditProvider.ts          # Ctrl+K inline prompt & context commands
│   └── utils/
│       └── editorUtils.ts               # VS Code editor context & selection helpers
├── scripts/
│   ├── extract_codebase_dataset.py      # Extracts local repo into fine-tuning JSONL dataset
│   ├── train_personal_coder.py          # Fine-tunes LLM on personal coding style
│   └── train_security_model.py          # Fine-tunes LLM on security vulnerability detection
├── package.json                         # Extension manifest & settings schema
└── .vscode/
    └── launch.json                      # F5 Extension Host debug launcher
```

---

## 📄 License

MIT License - feel free to customize and extend HyperCursor for your development workflow!
