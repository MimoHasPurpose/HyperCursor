"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/extension.ts
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate,
  deactivate: () => deactivate
});
module.exports = __toCommonJS(extension_exports);
var vscode6 = __toESM(require("vscode"));

// src/providers/chatViewProvider.ts
var vscode3 = __toESM(require("vscode"));

// src/services/llmService.ts
var vscode = __toESM(require("vscode"));
function getConfig() {
  const config = vscode.workspace.getConfiguration("hyperCursor");
  return {
    provider: config.get("provider", "Ollama Native"),
    baseUrl: config.get("baseUrl", "http://localhost:11434").replace(/\/+$/, ""),
    model: config.get("model", "qwen2.5-coder"),
    temperature: config.get("temperature", 0.2),
    systemPrompt: config.get("systemPrompt", "You are HyperCursor, an expert AI programming assistant."),
    inlineCompletionModel: config.get("inlineCompletionModel", "")
  };
}
var LLMService = class {
  /**
   * Fetch list of available models from the local server
   */
  static async fetchAvailableModels() {
    const config = getConfig();
    const isOllama = config.provider.includes("Ollama");
    const endpoint = isOllama ? `${config.baseUrl}/api/tags` : `${config.baseUrl}/v1/models`;
    try {
      const res = await fetch(endpoint);
      if (!res.ok) {
        return [config.model];
      }
      const data = await res.json();
      if (isOllama && data.models && Array.isArray(data.models)) {
        return data.models.map((m) => m.name || m.model);
      } else if (data.data && Array.isArray(data.data)) {
        return data.data.map((m) => m.id);
      }
      return [config.model];
    } catch (err) {
      console.error("Failed to fetch models:", err);
      return [config.model];
    }
  }
  /**
   * Stream chat completion tokens from local LLM
   */
  static async streamChat(messages, onChunk, onDone, onError, cancellationToken) {
    const config = getConfig();
    const isOllama = config.provider.includes("Ollama");
    const allMessages = [];
    if (config.systemPrompt) {
      allMessages.push({ role: "system", content: config.systemPrompt });
    }
    allMessages.push(...messages);
    const controller = new AbortController();
    if (cancellationToken) {
      cancellationToken.onCancellationRequested(() => controller.abort());
    }
    const url = isOllama ? `${config.baseUrl}/api/chat` : `${config.baseUrl}/v1/chat/completions`;
    const payload = isOllama ? {
      model: config.model,
      messages: allMessages,
      stream: true,
      options: { temperature: config.temperature }
    } : {
      model: config.model,
      messages: allMessages,
      temperature: config.temperature,
      stream: true
    };
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!response.ok) {
        const text = await response.text();
        onError(new Error(`Server error (${response.status}): ${text}`));
        return;
      }
      if (!response.body) {
        onError(new Error("No response body received from server"));
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done)
          break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed)
            continue;
          if (isOllama) {
            try {
              const parsed = JSON.parse(trimmed);
              if (parsed.message?.content) {
                onChunk(parsed.message.content);
              }
            } catch (e) {
            }
          } else {
            if (trimmed.startsWith("data: ")) {
              const jsonStr = trimmed.replace(/^data:\s*/, "");
              if (jsonStr === "[DONE]")
                continue;
              try {
                const parsed = JSON.parse(jsonStr);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content)
                  onChunk(content);
              } catch (e) {
              }
            }
          }
        }
      }
      if (buffer.trim()) {
        if (isOllama) {
          try {
            const parsed = JSON.parse(buffer.trim());
            if (parsed.message?.content)
              onChunk(parsed.message.content);
          } catch (e) {
          }
        }
      }
      onDone();
    } catch (err) {
      if (err.name === "AbortError") {
        onError(new Error("Request cancelled"));
      } else {
        onError(err);
      }
    }
  }
  /**
   * Non-streaming quick completion for inline ghost text / edit actions
   */
  static async getQuickCompletion(prompt, maxTokens = 32) {
    const config = getConfig();
    const isOllama = config.provider.includes("Ollama");
    const activeModel = config.inlineCompletionModel || config.model;
    if (isOllama) {
      const url = `${config.baseUrl}/api/generate`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: activeModel,
          prompt,
          stream: false,
          options: {
            temperature: 0.1,
            num_predict: maxTokens,
            stop: ["\n"]
          }
        })
      });
      const data = await res.json();
      return data.response || "";
    } else {
      const url = `${config.baseUrl}/v1/completions`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: activeModel,
          prompt,
          max_tokens: maxTokens,
          temperature: 0.1,
          stop: ["\n"]
        })
      });
      const data = await res.json();
      return data.choices?.[0]?.text || "";
    }
  }
};

// src/utils/editorUtils.ts
var vscode2 = __toESM(require("vscode"));
function getActiveEditorContext() {
  const editor = vscode2.window.activeTextEditor;
  if (!editor) {
    return null;
  }
  const document = editor.document;
  const selection = editor.selection;
  const selectedText = document.getText(selection);
  const fullCode = document.getText();
  const cursorLine = selection.active.line;
  const cursorColumn = selection.active.character;
  return {
    filename: document.fileName.split("/").pop() || document.fileName,
    languageId: document.languageId,
    selectedText,
    fullCode,
    cursorLine,
    cursorColumn
  };
}
function replaceSelection(text) {
  const editor = vscode2.window.activeTextEditor;
  if (!editor) {
    return false;
  }
  editor.edit((editBuilder) => {
    editBuilder.replace(editor.selection, text);
  });
  return true;
}
function insertAtCursor(text) {
  const editor = vscode2.window.activeTextEditor;
  if (!editor) {
    return false;
  }
  editor.edit((editBuilder) => {
    editBuilder.insert(editor.selection.active, text);
  });
  return true;
}

// src/providers/chatViewProvider.ts
var HyperCursorChatViewProvider = class {
  constructor(_extensionUri) {
    this._extensionUri = _extensionUri;
  }
  static viewType = "hyperCursorView";
  _view;
  _messages = [];
  _cancellationTokenSource;
  resolveWebviewView(webviewView, context, _token) {
    this._view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };
    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
    this._updateModelList();
    webviewView.webview.onDidReceiveMessage(async (data) => {
      switch (data.type) {
        case "sendMessage":
          await this._handleSendMessage(data.text, data.includeContext);
          break;
        case "cancelGeneration":
          this._cancellationTokenSource?.cancel();
          break;
        case "clearHistory":
          this._messages = [];
          this._view?.webview.postMessage({ type: "historyCleared" });
          break;
        case "insertCode":
          insertAtCursor(data.code);
          vscode3.window.showInformationMessage("Code inserted at cursor");
          break;
        case "replaceSelection":
          if (replaceSelection(data.code)) {
            vscode3.window.showInformationMessage("Selection replaced");
          } else {
            vscode3.window.showWarningMessage("No active selection in editor");
          }
          break;
        case "refreshModels":
          await this._updateModelList();
          break;
        case "selectModel":
          await vscode3.workspace.getConfiguration("hyperCursor").update("model", data.model, vscode3.ConfigurationTarget.Global);
          vscode3.window.showInformationMessage(`Active model set to: ${data.model}`);
          break;
        case "openSettings":
          vscode3.commands.executeCommand("workbench.action.openSettings", "hyperCursor");
          break;
      }
    });
  }
  handleExternalPrompt(prompt, includeCodeContext = true) {
    if (this._view) {
      this._view.show?.(true);
      this._handleSendMessage(prompt, includeCodeContext);
    }
  }
  async _updateModelList() {
    if (!this._view)
      return;
    try {
      const models = await LLMService.fetchAvailableModels();
      const currentConfig = getConfig();
      this._view.webview.postMessage({
        type: "modelList",
        models,
        currentModel: currentConfig.model,
        provider: currentConfig.provider,
        baseUrl: currentConfig.baseUrl
      });
    } catch (e) {
      console.error("Failed to post model list:", e);
    }
  }
  async _handleSendMessage(userPrompt, includeContext) {
    if (!this._view)
      return;
    let fullPrompt = userPrompt;
    const editorContext = getActiveEditorContext();
    if (includeContext && editorContext) {
      if (editorContext.selectedText.trim()) {
        fullPrompt = `Selected Code (${editorContext.filename}):
\`\`\`${editorContext.languageId}
${editorContext.selectedText}
\`\`\`

Question / Request: ${userPrompt}`;
      } else if (editorContext.fullCode.trim()) {
        fullPrompt = `Active File (${editorContext.filename}):
\`\`\`${editorContext.languageId}
${editorContext.fullCode}
\`\`\`

Question / Request: ${userPrompt}`;
      }
    }
    const userMsg = { role: "user", content: fullPrompt };
    this._messages.push(userMsg);
    this._view.webview.postMessage({
      type: "userMessage",
      text: userPrompt,
      displayText: userPrompt,
      contextAttached: includeContext && !!editorContext
    });
    this._view.webview.postMessage({ type: "startResponse" });
    this._cancellationTokenSource = new vscode3.CancellationTokenSource();
    let accumulatedResponse = "";
    try {
      await LLMService.streamChat(
        this._messages,
        (chunk) => {
          accumulatedResponse += chunk;
          this._view?.webview.postMessage({
            type: "streamChunk",
            chunk,
            fullText: accumulatedResponse
          });
        },
        () => {
          this._messages.push({ role: "assistant", content: accumulatedResponse });
          this._view?.webview.postMessage({
            type: "endResponse",
            fullText: accumulatedResponse
          });
        },
        (err) => {
          this._view?.webview.postMessage({
            type: "errorResponse",
            error: err.message || "Failed to connect to local LLM server"
          });
        },
        this._cancellationTokenSource.token
      );
    } catch (err) {
      this._view.webview.postMessage({
        type: "errorResponse",
        error: err.message || "Unexpected error"
      });
    }
  }
  _getHtmlForWebview(webview) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HyperCursor AI Chat</title>
    <style>
        :root {
            --bg-color: var(--vscode-sideBar-background);
            --fg-color: var(--vscode-sideBar-foreground);
            --input-bg: var(--vscode-input-background);
            --input-fg: var(--vscode-input-foreground);
            --input-border: var(--vscode-input-border, #333);
            --button-bg: var(--vscode-button-background);
            --button-fg: var(--vscode-button-foreground);
            --button-hover: var(--vscode-button-hoverBackground);
            --card-bg: var(--vscode-editor-background);
            --accent-color: #3b82f6;
            --code-bg: #1e1e1e;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
            font-family: var(--vscode-font-family, system-ui, -apple-system, sans-serif);
            font-size: var(--vscode-font-size, 13px);
            background-color: var(--bg-color);
            color: var(--fg-color);
            display: flex;
            flex-direction: column;
            height: 100vh;
            overflow: hidden;
        }

        .header {
            padding: 10px 14px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            display: flex;
            flex-direction: column;
            gap: 8px;
            background-color: rgba(0, 0, 0, 0.15);
        }

        .header-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .title-badge {
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 13px;
            letter-spacing: 0.3px;
        }

        .sparkle-icon { color: #60a5fa; }

        .controls { display: flex; gap: 6px; }

        .icon-btn {
            background: transparent;
            border: none;
            color: var(--fg-color);
            cursor: pointer;
            padding: 4px;
            border-radius: 4px;
            opacity: 0.7;
            transition: opacity 0.2s, background 0.2s;
        }

        .icon-btn:hover { opacity: 1; background: rgba(255, 255, 255, 0.1); }

        .model-selector-bar { display: flex; align-items: center; gap: 8px; }

        select {
            background: var(--input-bg);
            color: var(--input-fg);
            border: 1px solid var(--input-border);
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            width: 100%;
            outline: none;
            cursor: pointer;
        }

        .chat-container {
            flex: 1;
            overflow-y: auto;
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }

        .message { display: flex; flex-direction: column; gap: 6px; max-width: 100%; }

        .message.user {
            align-self: flex-end;
            background: rgba(59, 130, 246, 0.15);
            border: 1px solid rgba(59, 130, 246, 0.3);
            border-radius: 10px 10px 2px 10px;
            padding: 10px 12px;
            max-width: 90%;
        }

        .message.assistant {
            align-self: flex-start;
            background: var(--card-bg);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 10px 10px 10px 2px;
            padding: 12px;
            width: 100%;
            line-height: 1.5;
        }

        .context-tag {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 10px;
            background: rgba(96, 165, 250, 0.2);
            color: #93c5fd;
            padding: 2px 6px;
            border-radius: 4px;
            margin-bottom: 4px;
            width: fit-content;
        }

        pre {
            background: var(--code-bg);
            border-radius: 6px;
            padding: 10px;
            margin: 8px 0;
            overflow-x: auto;
            position: relative;
            border: 1px solid rgba(255, 255, 255, 0.1);
        }

        code { font-family: var(--vscode-editor-font-family, 'Fira Code', monospace); font-size: 12px; }

        .code-actions { display: flex; justify-content: flex-end; gap: 6px; margin-top: 6px; }

        .action-btn {
            background: rgba(255, 255, 255, 0.08);
            border: none;
            color: var(--fg-color);
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 11px;
            cursor: pointer;
            transition: background 0.2s;
        }

        .action-btn:hover { background: var(--accent-color); color: white; }

        .error-banner {
            background: rgba(239, 68, 68, 0.15);
            border: 1px solid rgba(239, 68, 68, 0.4);
            color: #fca5a5;
            padding: 10px;
            border-radius: 6px;
            font-size: 12px;
            margin: 8px 0;
        }

        .footer {
            padding: 10px;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
            background: var(--bg-color);
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .input-bar { display: flex; gap: 6px; position: relative; }

        textarea {
            flex: 1;
            background: var(--input-bg);
            color: var(--input-fg);
            border: 1px solid var(--input-border);
            border-radius: 6px;
            padding: 8px 10px;
            font-family: inherit;
            font-size: 13px;
            resize: none;
            height: 60px;
            outline: none;
        }

        textarea:focus { border-color: var(--accent-color); }

        .send-btn {
            background: var(--button-bg);
            color: var(--button-fg);
            border: none;
            border-radius: 6px;
            padding: 0 14px;
            cursor: pointer;
            font-weight: 600;
            transition: background 0.2s;
        }

        .send-btn:hover { background: var(--button-hover); }

        .context-toggle {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            opacity: 0.8;
            cursor: pointer;
            user-select: none;
        }

        .typing-dots span {
            display: inline-block;
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background-color: var(--fg-color);
            animation: typing 1.4s infinite ease-in-out both;
        }

        .typing-dots span:nth-child(1) { animation-delay: -0.32s; }
        .typing-dots span:nth-child(2) { animation-delay: -0.16s; }

        @keyframes typing {
            0%, 80%, 100% { transform: scale(0); }
            40% { transform: scale(1.0); }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="header-top">
            <div class="title-badge">
                <span class="sparkle-icon">\u{1F680}</span> HyperCursor
            </div>
            <div class="controls">
                <button class="icon-btn" id="refreshBtn" title="Refresh Models">\u{1F504}</button>
                <button class="icon-btn" id="clearBtn" title="Clear History">\u{1F5D1}\uFE0F</button>
                <button class="icon-btn" id="settingsBtn" title="Open Settings">\u2699\uFE0F</button>
            </div>
        </div>
        <div class="model-selector-bar">
            <select id="modelSelect" title="Select Local Model">
                <option value="">Loading local models...</option>
            </select>
        </div>
    </div>

    <div class="chat-container" id="chatContainer">
        <div class="message assistant">
            \u{1F44B} Welcome to <strong>HyperCursor</strong>! Connected to your local LLM. Ask me anything, or highlight code in your editor to edit, refactor, or explain!
        </div>
    </div>

    <div class="footer">
        <label class="context-toggle">
            <input type="checkbox" id="includeContext" checked />
            <span>Include Active Code / Selection</span>
        </label>
        <div class="input-bar">
            <textarea id="promptInput" placeholder="Ask HyperCursor... (Enter to send, Shift+Enter for newline)"></textarea>
            <button class="send-btn" id="sendBtn">Send</button>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        const chatContainer = document.getElementById('chatContainer');
        const promptInput = document.getElementById('promptInput');
        const sendBtn = document.getElementById('sendBtn');
        const includeContext = document.getElementById('includeContext');
        const modelSelect = document.getElementById('modelSelect');
        const clearBtn = document.getElementById('clearBtn');
        const refreshBtn = document.getElementById('refreshBtn');
        const settingsBtn = document.getElementById('settingsBtn');

        let currentAssistantMessage = null;

        function sendMessage() {
            const text = promptInput.value.trim();
            if (!text) return;

            vscode.postMessage({
                type: 'sendMessage',
                text: text,
                includeContext: includeContext.checked
            });

            promptInput.value = '';
        }

        sendBtn.addEventListener('click', sendMessage);
        promptInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });

        clearBtn.addEventListener('click', () => {
            vscode.postMessage({ type: 'clearHistory' });
        });

        refreshBtn.addEventListener('click', () => {
            vscode.postMessage({ type: 'refreshModels' });
        });

        settingsBtn.addEventListener('click', () => {
            vscode.postMessage({ type: 'openSettings' });
        });

        modelSelect.addEventListener('change', () => {
            vscode.postMessage({
                type: 'selectModel',
                model: modelSelect.value
            });
        });

        window.addEventListener('message', event => {
            const message = event.data;

            switch (message.type) {
                case 'modelList':
                    modelSelect.innerHTML = '';
                    if (message.models && message.models.length > 0) {
                        message.models.forEach(m => {
                            const opt = document.createElement('option');
                            opt.value = m;
                            opt.textContent = m;
                            if (m === message.currentModel) opt.selected = true;
                            modelSelect.appendChild(opt);
                        });
                    } else {
                        const opt = document.createElement('option');
                        opt.value = message.currentModel;
                        opt.textContent = message.currentModel;
                        modelSelect.appendChild(opt);
                    }
                    break;

                case 'userMessage':
                    const userDiv = document.createElement('div');
                    userDiv.className = 'message user';
                    if (message.contextAttached) {
                        const tag = document.createElement('div');
                        tag.className = 'context-tag';
                        tag.textContent = '\u{1F4CE} Code Attached';
                        userDiv.appendChild(tag);
                    }
                    const userText = document.createElement('div');
                    userText.textContent = message.displayText;
                    userDiv.appendChild(userText);
                    chatContainer.appendChild(userDiv);
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                    break;

                case 'startResponse':
                    currentAssistantMessage = document.createElement('div');
                    currentAssistantMessage.className = 'message assistant';
                    currentAssistantMessage.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
                    chatContainer.appendChild(currentAssistantMessage);
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                    break;

                case 'streamChunk':
                    if (currentAssistantMessage) {
                        currentAssistantMessage.innerHTML = renderMarkdown(message.fullText);
                        attachCodeActionListeners(currentAssistantMessage);
                    }
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                    break;

                case 'endResponse':
                    if (currentAssistantMessage) {
                        currentAssistantMessage.innerHTML = renderMarkdown(message.fullText);
                        attachCodeActionListeners(currentAssistantMessage);
                    }
                    currentAssistantMessage = null;
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                    break;

                case 'errorResponse':
                    if (currentAssistantMessage) {
                        currentAssistantMessage.remove();
                        currentAssistantMessage = null;
                    }
                    const errDiv = document.createElement('div');
                    errDiv.className = 'error-banner';
                    errDiv.innerHTML = '<strong>Connection Error:</strong> ' + escapeHtml(message.error) + '<br><small>Make sure Ollama or LM Studio is running in the background.</small>';
                    chatContainer.appendChild(errDiv);
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                    break;

                case 'historyCleared':
                    chatContainer.innerHTML = '<div class="message assistant">Chat history cleared. How can HyperCursor help you?</div>';
                    break;
            }
        });

        function escapeHtml(text) {
            return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        }

        function renderMarkdown(text) {
            let html = escapeHtml(text);

            html = html.replace(/\`\`\`(\\w*)\\n([\\s\\S]*?)\`\`\`/g, (match, lang, code) => {
                const rawCode = unescapeHtml(code);
                return '<pre><code class="language-' + lang + '">' + code + '</code><div class="code-actions">' +
                    '<button class="action-btn insert-btn" data-code="' + encodeURIComponent(rawCode) + '">Insert at Cursor</button>' +
                    '<button class="action-btn replace-btn" data-code="' + encodeURIComponent(rawCode) + '">Replace Selection</button>' +
                '</div></pre>';
            });

            html = html.replace(/\`([^\`]+)\`/g, '<code>$1</code>');
            html = html.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
            html = html.replace(/\\n/g, '<br>');

            return html;
        }

        function unescapeHtml(text) {
            return text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
        }

        function attachCodeActionListeners(container) {
            container.querySelectorAll('.insert-btn').forEach(btn => {
                btn.onclick = () => {
                    const code = decodeURIComponent(btn.getAttribute('data-code'));
                    vscode.postMessage({ type: 'insertCode', code });
                };
            });

            container.querySelectorAll('.replace-btn').forEach(btn => {
                btn.onclick = () => {
                    const code = decodeURIComponent(btn.getAttribute('data-code'));
                    vscode.postMessage({ type: 'replaceSelection', code });
                };
            });
        }
    </script>
</body>
</html>`;
  }
};

// src/providers/inlineCompletionProvider.ts
var vscode4 = __toESM(require("vscode"));
var HyperCursorInlineCompletionProvider = class _HyperCursorInlineCompletionProvider {
  static outputChannel = vscode4.window.createOutputChannel("HyperCursor Debug");
  async provideInlineCompletionItems(document, position, context, token) {
    const enableInline = vscode4.workspace.getConfiguration("hyperCursor").get("enableInlineCompletions", true);
    if (!enableInline) {
      return void 0;
    }
    const lineText = document.lineAt(position.line).text.substring(0, position.character);
    _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
      `[Inline] Triggered at line ${position.line}, col ${position.character}. Line text: "${lineText}"`
    );
    const startLine = Math.max(0, position.line - 25);
    const prefixRange = new vscode4.Range(new vscode4.Position(startLine, 0), position);
    const prefixText = document.getText(prefixRange);
    if (!prefixText.trim()) {
      return void 0;
    }
    const lang = document.languageId && document.languageId !== "plaintext" ? document.languageId : "python";
    const prompt = `# Language: ${lang}
# File: ${document.fileName.split("/").pop()}
${prefixText}`;
    try {
      let completionText = await LLMService.getQuickCompletion(prompt, 32);
      _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
        `[Inline] LLM Raw Response: "${completionText}"`
      );
      if (!completionText) {
        return void 0;
      }
      let cleaned = completionText.replace(/^```[a-zA-Z]*\n?/, "").replace(/```\s*$/, "");
      if (cleaned.startsWith(prompt)) {
        cleaned = cleaned.slice(prompt.length);
      }
      if (cleaned.startsWith(prefixText)) {
        cleaned = cleaned.slice(prefixText.length);
      }
      if (cleaned.startsWith(lineText)) {
        cleaned = cleaned.slice(lineText.length);
      }
      if (lineText.endsWith(" ") && cleaned.startsWith(" ")) {
        cleaned = cleaned.trimStart();
      }
      if (!cleaned.trim()) {
        return void 0;
      }
      _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
        `[Inline] Cleaned Suggestion: "${cleaned}"`
      );
      const item = new vscode4.InlineCompletionItem(cleaned, new vscode4.Range(position, position));
      return [item];
    } catch (error) {
      _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
        `[Inline] Error: ${error}`
      );
      console.error("[HyperCursor] Inline completion error:", error);
      return void 0;
    }
  }
};

// src/providers/diffEditProvider.ts
var vscode5 = __toESM(require("vscode"));
var DiffEditProvider = class {
  /**
   * Cmd/Ctrl+K style inline prompt editor
   */
  static async handleInlineEdit(chatProvider) {
    const editor = vscode5.window.activeTextEditor;
    if (!editor) {
      vscode5.window.showErrorMessage("No active editor found");
      return;
    }
    const selection = editor.selection;
    const selectedText = editor.document.getText(selection);
    const promptInput = await vscode5.window.showInputBox({
      prompt: "HyperCursor: What would you like to edit or generate?",
      placeHolder: selectedText ? "e.g. Refactor to use async/await, add error handling..." : "e.g. Write a function that parses CSV files..."
    });
    if (!promptInput) {
      return;
    }
    if (chatProvider) {
      chatProvider.handleExternalPrompt(promptInput, true);
    }
  }
  static async handleExplainCode(chatProvider) {
    chatProvider.handleExternalPrompt("Please explain this code in detail, highlighting key logic and potential edge cases.", true);
  }
  static async handleRefactorCode(chatProvider) {
    chatProvider.handleExternalPrompt("Please refactor this code to make it cleaner, more maintainable, and efficient.", true);
  }
  static async handleFixCode(chatProvider) {
    chatProvider.handleExternalPrompt("Please analyze this code for bugs, errors, security vulnerabilities, or logic flaws and provide fixed code.", true);
  }
  static async handleGenerateTests(chatProvider) {
    chatProvider.handleExternalPrompt("Please write comprehensive unit tests for this code.", true);
  }
};

// src/extension.ts
var statusBarItem;
function activate(context) {
  console.log("HyperCursor extension activated");
  const chatProvider = new HyperCursorChatViewProvider(context.extensionUri);
  context.subscriptions.push(
    vscode6.window.registerWebviewViewProvider(
      HyperCursorChatViewProvider.viewType,
      chatProvider
    )
  );
  const inlineCompletionProvider = new HyperCursorInlineCompletionProvider();
  context.subscriptions.push(
    vscode6.languages.registerInlineCompletionItemProvider(
      [{ scheme: "file" }, { scheme: "untitled" }],
      inlineCompletionProvider
    )
  );
  context.subscriptions.push(
    vscode6.commands.registerCommand("hyperCursor.focusChat", () => {
      vscode6.commands.executeCommand("hyperCursorView.focus");
    }),
    vscode6.commands.registerCommand("hyperCursor.inlineEdit", () => {
      DiffEditProvider.handleInlineEdit(chatProvider);
    }),
    vscode6.commands.registerCommand("hyperCursor.explainCode", () => {
      DiffEditProvider.handleExplainCode(chatProvider);
    }),
    vscode6.commands.registerCommand("hyperCursor.refactorCode", () => {
      DiffEditProvider.handleRefactorCode(chatProvider);
    }),
    vscode6.commands.registerCommand("hyperCursor.fixCode", () => {
      DiffEditProvider.handleFixCode(chatProvider);
    }),
    vscode6.commands.registerCommand("hyperCursor.generateTests", () => {
      DiffEditProvider.handleGenerateTests(chatProvider);
    })
  );
  statusBarItem = vscode6.window.createStatusBarItem(vscode6.StatusBarAlignment.Right, 100);
  statusBarItem.command = "hyperCursor.focusChat";
  updateStatusBar();
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);
  context.subscriptions.push(
    vscode6.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("hyperCursor")) {
        updateStatusBar();
      }
    })
  );
}
function updateStatusBar() {
  const config = getConfig();
  statusBarItem.text = `$(sparkle) HyperCursor (${config.model})`;
  statusBarItem.tooltip = `Provider: ${config.provider} | URL: ${config.baseUrl} | Model: ${config.model}`;
}
function deactivate() {
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate,
  deactivate
});
