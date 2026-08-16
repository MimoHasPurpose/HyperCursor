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

---

## 🔮 Future Roadmap & Upcoming Upgrades

We are working on upgrading Smol Cursor into an **Agentic Multi-LLM System** where specialized tasks automatically route to dedicated local models:

### 1. 🔀 Multi-Model Agent Router Architecture
Instead of relying on a single global model for every request, Smol Cursor will feature a dynamic **Agent Router** (`llmRouter.ts`) that assigns specialized models and tailored system prompts based on task intent.

### 2. 🛡️ Dedicated Security Vulnerability Scanner (`securityAuditor`)
* **Task Model**: `DeepSeek-R1` / `Mistral-7B-Instruct`
* **Features**: Automated workspace and active file security auditing for OWASP Top 10 vulnerabilities, SQL injections, hardcoded secrets, and unsafe memory access with CVE severity ratings (Low/Medium/High/Critical).

### 3. 💻 Automated Terminal Error Debugger (`terminalDebugger`)
* **Task Model**: `Qwen2.5-Coder-7B`
* **Features**: VS Code shell listener (`onDidEndTerminalShellExecution`) that detects non-zero exit codes, parses terminal stdout/stderr logs and stack traces, and pops up instant one-click terminal fix suggestions.

### 4. 🔄 Code Modernization & Deprecation Checker (`codeRefactor`)
* **Task Model**: `Codestral` / `Qwen2.5-Coder-14B`
* **Features**: Scans legacy code for deprecated library functions, framework patterns, and outdated API endpoints, automatically refactoring them to modern coding standards.

### 5. ⚡ Dedicated Low-Latency Ghost Text Model (`inlineCompletion`)
* **Task Model**: `Qwen2.5-Coder-1.5B` / `DeepSeek-Coder-1.5B`
* **Features**: Separate lightweight model dedicated exclusively to sub-50ms typing ghost text completions, keeping your main model reserved for complex chat and refactoring tasks.

---

## 🧠 Custom Security LLM Training (Kaggle Guide)

You can fine-tune your own small language model (e.g. `Qwen2.5-Coder-1.5B`) specifically for **Security Vulnerability Detection & Patch Generation** on Kaggle's free T4 GPU, export it to GGUF format, and run it locally inside Ollama & Smol Cursor!

### Step 1: Run Fine-Tuning Script on Kaggle
A complete PyTorch + Unsloth QLoRA script is provided in [`scripts/train_security_model.py`](file:///home/mimo/Desktop/github/smol-cursor/scripts/train_security_model.py):

```bash
pip install unsloth trl datasets transformers torch
python scripts/train_security_model.py
```

### Step 2: Key Training Script Logic
The training script uses **4-bit QLoRA quantization** to train on 16GB VRAM, targets security audit dataset formats, and saves directly to GGUF:

```python
from unsloth import FastLanguageModel
from trl import SFTTrainer

# Load 1.5B parameter lightweight coder
model, tokenizer = FastLanguageModel.from_pretrained(
    model_name = "unsloth/Qwen2.5-Coder-1.5B-Instruct",
    max_seq_length = 2048,
    load_in_4bit = True,
)

# Export directly to GGUF format for Ollama!
model.save_pretrained_gguf("smol-security-coder", tokenizer, quantization_method="q4_k_m")
```

### Step 3: Import Trained Model into Ollama
Once Kaggle finishes training, download `smol-security-coder-unsloth.Q4_K_M.gguf` to your machine and register it with Ollama:

1. Create a `Modelfile`:
   ```dockerfile
   FROM ./smol-security-coder-unsloth.Q4_K_M.gguf
   PARAMETER temperature 0.1
   SYSTEM "You are a specialized Cybersecurity LLM trained to detect code vulnerabilities and recommend secure fixes."
   ```

2. Register in Ollama:
   ```bash
   ollama create smol-security-coder -f Modelfile
   ```

3. Select `smol-security-coder` in Smol Cursor's model dropdown in VS Code!


