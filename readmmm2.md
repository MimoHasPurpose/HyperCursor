Ran command: `git push origin main`
Ran command: `clear`

To support **multiple LLMs**, where each model is specialized for a specific task (such as **security vulnerability scanning**, **bug hunting**, **terminal error resolution**, or **code updating**), you implement a **Multi-Model Agent Router** architecture.

Instead of routing every request to a single model, your extension dynamically routes prompts to specialized models with domain-tailored system prompts.

---

## 🏗️ Multi-LLM Architecture Overview

```
                          ┌───────────────────────────┐
                          │   VS Code User Actions    │
                          └─────────────┬─────────────┘
                                        │
                                        ▼
                          ┌───────────────────────────┐
                          │    LLM Agent Router       │
                          └─────────────┬─────────────┘
                                        │
     ┌──────────────────┬───────────────┼───────────────┬──────────────────┐
     │                  │               │               │                  │
     ▼                  ▼               ▼               ▼                  ▼
┌──────────────┐ ┌──────────────┐ ┌─────────────┐ ┌──────────────┐ ┌────────────────┐
│ Security     │ │ Terminal     │ │ Refactor /  │ │ Inline       │ │ General Chat   │
│ Auditor      │ │ Debugger     │ │ Bug Hunter  │ │ Completion   │ │ Model          │
├──────────────┤ ├──────────────┤ ├─────────────┤ ├──────────────┤ ├────────────────┤
│ DeepSeek-R1  │ │ Qwen2.5-Coder│ │ Codestral   │ │ Qwen2.5-1.5B │ │ Llama-3.2-3B   │
└──────────────┘ └──────────────┘ └─────────────┘ └──────────────┘ └────────────────┘
```

---

## 🛠️ Step-by-Step Implementation Guide

### Step 1: Update Settings Matrix in `package.json`

Define distinct configuration settings for each specialized LLM role in `package.json`:

```json
"smolCursor.models.generalChat": {
  "type": "string",
  "default": "qwen2.5-coder",
  "description": "LLM for general conversation and Q&A."
},
"smolCursor.models.securityAuditor": {
  "type": "string",
  "default": "deepseek-r1",
  "description": "LLM specialized in security auditing, vulnerability detection, and OWASP top 10."
},
"smolCursor.models.terminalDebugger": {
  "type": "string",
  "default": "qwen2.5-coder",
  "description": "LLM specialized in parsing CLI output, stack traces, and terminal errors."
},
"smolCursor.models.codeRefactor": {
  "type": "string",
  "default": "codestral",
  "description": "LLM specialized in deep code refactoring and architecture updates."
},
"smolCursor.models.inlineCompletion": {
  "type": "string",
  "default": "qwen2.5-coder:1.5b",
  "description": "Ultra-fast, lightweight LLM for real-time ghost text typing completions."
}
```

---

### Step 2: Build the Agent Router (`src/services/llmRouter.ts`)

Create an **Agent Router** that selects the right model and system prompt based on the task:

```typescript
import * as vscode from 'vscode';
import { LLMService, ChatMessage } from './llmService';

export enum TaskType {
    GeneralChat = 'generalChat',
    SecurityAudit = 'securityAuditor',
    TerminalError = 'terminalDebugger',
    CodeRefactor = 'codeRefactor',
    InlineCompletion = 'inlineCompletion'
}

const SYSTEM_PROMPTS: Record<TaskType, string> = {
    [TaskType.GeneralChat]: 
        "You are Smol Cursor, a helpful coding assistant.",
    
    [TaskType.SecurityAudit]: 
        "You are a Senior Cybersecurity Auditor & Penetration Tester. Analyze code strictly for security vulnerabilities (SQL injection, XSS, buffer overflows, insecure secrets, bad crypto, OWASP Top 10). Highlight exact CVE risk levels (Low/Medium/High/Critical) and supply secure patches.",

    [TaskType.TerminalError]: 
        "You are an expert DevOps and CLI Debugging Specialist. Analyze terminal error logs, compiler outputs, and stack traces. Provide the exact command or code fix needed to resolve the crash.",

    [TaskType.CodeRefactor]: 
        "You are a Principal Software Architect. Refactor code for optimal performance, memory efficiency, clean architecture, and modern language features.",

    [TaskType.InlineCompletion]: 
        "Complete the code snippet concisely."
};

export class LLMRouter {

    public static getModelForTask(task: TaskType): string {
        const config = vscode.workspace.getConfiguration('smolCursor.models');
        const defaultModel = vscode.workspace.getConfiguration('smolCursor').get<string>('model', 'qwen2.5-coder');
        return config.get<string>(task, defaultModel);
    }

    public static async executeTask(
        task: TaskType,
        userPrompt: string,
        onChunk: (chunk: string) => void,
        onDone: () => void,
        onError: (err: Error) => void
    ) {
        const targetModel = this.getModelForTask(task);
        const systemPrompt = SYSTEM_PROMPTS[task];

        const messages: ChatMessage[] = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];

        console.log(`[LLM Router] Routing task '${task}' to model '${targetModel}'`);

        // Execute via LLMService using targetModel
        await LLMService.streamChatWithModel(
            targetModel,
            messages,
            onChunk,
            onDone,
            onError
        );
    }
}
```

---

### Step 3: Implement Specialized Workflows

#### 🔒 Workflow 1: Security Vulnerability Scanner
Create a command `smolCursor.scanSecurity` that scans the current active file:

```typescript
vscode.commands.registerCommand('smolCursor.scanSecurity', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const code = editor.document.getText();
    const prompt = `Audit the following ${editor.document.languageId} code for security flaws:\n\n\`\`\`${editor.document.languageId}\n${code}\n\`\`\``;

    // Focus chat sidebar and route to Security LLM
    vscode.commands.executeCommand('smolCursorView.focus');
    chatProvider.handleExternalTask(TaskType.SecurityAudit, prompt);
});
```

#### 💻 Workflow 2: Automated Terminal Error Debugger
Listen to terminal executions in VS Code. When a command fails with a non-zero exit code, capture the terminal output and route it to the **Terminal Debugger Model**:

```typescript
vscode.window.onDidEndTerminalShellExecution(async (event) => {
    if (event.exitCode && event.exitCode !== 0) {
        const choice = await vscode.window.showErrorMessage(
            `Terminal command failed with exit code ${event.exitCode}`,
            'Ask Smol Cursor to Fix'
        );

        if (choice === 'Ask Smol Cursor to Fix') {
            // Read terminal buffer output
            const errorLog = await getTerminalOutput(event); 
            const prompt = `Command failed with exit code ${event.exitCode}.\nTerminal Log:\n\`\`\`\n${errorLog}\n\`\`\``;

            chatProvider.handleExternalTask(TaskType.TerminalError, prompt);
        }
    }
});
```

#### 🔄 Workflow 3: Code Update & Deprecation Checker
Route code comparison prompts to a model specialized in framework updates (e.g., updating React class components to Hooks, or Python 2 to Python 3, or updating deprecated APIs):

```typescript
const prompt = `Review this code for deprecated API calls and update it to the latest 2026 standards:\n\`\`\`\n${selectedCode}\n\`\`\``;
LLMRouter.executeTask(TaskType.CodeRefactor, prompt, ...);
```

---

### 💡 Recommended Local Models per Task

| Task / Use Case | Recommended Local Model | Why? |
| :--- | :--- | :--- |
| **Security Scanning** | `deepseek-r1` or `mistral-7b-instruct` | Strong reasoning capabilities to detect subtle exploit logic. |
| **Terminal Error Debugging** | `qwen2.5-coder:7b` | Excellent at parsing stack traces and shell output. |
| **Fast Ghost Text Completion** | `qwen2.5-coder:1.5b` or `deepseek-coder:1.5b` | Ultra-low latency (<50ms generation time). |
| **Code Refactoring & Updates** | `codestral` or `qwen2.5-coder:14b` | Great understanding of design patterns and modern APIs. |

---

### Would you like me to apply this Multi-LLM Router architecture directly into your `smol-cursor` repository now?