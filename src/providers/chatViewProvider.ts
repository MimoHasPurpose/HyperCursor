import * as vscode from 'vscode';
import { LLMService, ChatMessage, getConfig } from '../services/llmService';
import { getActiveEditorContext, insertAtCursor, replaceSelection } from '../utils/editorUtils';

export class SmolCursorChatViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'smolCursorView';
    private _view?: vscode.WebviewView;
    private _messages: ChatMessage[] = [];
    private _cancellationTokenSource?: vscode.CancellationTokenSource;

    constructor(private readonly _extensionUri: vscode.Uri) {}

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        // Fetch models when view becomes visible
        this._updateModelList();

        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'sendMessage':
                    await this._handleSendMessage(data.text, data.includeContext);
                    break;
                case 'cancelGeneration':
                    this._cancellationTokenSource?.cancel();
                    break;
                case 'clearHistory':
                    this._messages = [];
                    this._view?.webview.postMessage({ type: 'historyCleared' });
                    break;
                case 'insertCode':
                    insertAtCursor(data.code);
                    vscode.window.showInformationMessage('Code inserted at cursor');
                    break;
                case 'replaceSelection':
                    if (replaceSelection(data.code)) {
                        vscode.window.showInformationMessage('Selection replaced');
                    } else {
                        vscode.window.showWarningMessage('No active selection in editor');
                    }
                    break;
                case 'refreshModels':
                    await this._updateModelList();
                    break;
                case 'selectModel':
                    await vscode.workspace.getConfiguration('smolCursor').update('model', data.model, vscode.ConfigurationTarget.Global);
                    vscode.window.showInformationMessage(`Active model set to: ${data.model}`);
                    break;
                case 'openSettings':
                    vscode.commands.executeCommand('workbench.action.openSettings', 'smolCursor');
                    break;
            }
        });
    }

    public handleExternalPrompt(prompt: string, includeCodeContext: boolean = true) {
        if (this._view) {
            this._view.show?.(true);
            this._handleSendMessage(prompt, includeCodeContext);
        }
    }

    private async _updateModelList() {
        if (!this._view) return;
        try {
            const models = await LLMService.fetchAvailableModels();
            const currentConfig = getConfig();
            this._view.webview.postMessage({
                type: 'modelList',
                models,
                currentModel: currentConfig.model,
                provider: currentConfig.provider,
                baseUrl: currentConfig.baseUrl
            });
        } catch (e) {
            console.error('Failed to post model list:', e);
        }
    }

    private async _handleSendMessage(userPrompt: string, includeContext: boolean) {
        if (!this._view) return;

        let fullPrompt = userPrompt;
        const editorContext = getActiveEditorContext();

        if (includeContext && editorContext) {
            if (editorContext.selectedText.trim()) {
                fullPrompt = `Selected Code (${editorContext.filename}):\n\`\`\`${editorContext.languageId}\n${editorContext.selectedText}\n\`\`\`\n\nQuestion / Request: ${userPrompt}`;
            } else if (editorContext.fullCode.trim()) {
                fullPrompt = `Active File (${editorContext.filename}):\n\`\`\`${editorContext.languageId}\n${editorContext.fullCode}\n\`\`\`\n\nQuestion / Request: ${userPrompt}`;
            }
        }

        const userMsg: ChatMessage = { role: 'user', content: fullPrompt };
        this._messages.push(userMsg);

        // Send user message to webview UI
        this._view.webview.postMessage({
            type: 'userMessage',
            text: userPrompt,
            displayText: userPrompt,
            contextAttached: includeContext && !!editorContext
        });

        // Prepare streaming assistant response
        this._view.webview.postMessage({ type: 'startResponse' });

        this._cancellationTokenSource = new vscode.CancellationTokenSource();

        let accumulatedResponse = '';

        try {
            await LLMService.streamChat(
                this._messages,
                (chunk) => {
                    accumulatedResponse += chunk;
                    this._view?.webview.postMessage({
                        type: 'streamChunk',
                        chunk: chunk,
                        fullText: accumulatedResponse
                    });
                },
                () => {
                    this._messages.push({ role: 'assistant', content: accumulatedResponse });
                    this._view?.webview.postMessage({
                        type: 'endResponse',
                        fullText: accumulatedResponse
                    });
                },
                (err) => {
                    this._view?.webview.postMessage({
                        type: 'errorResponse',
                        error: err.message || 'Failed to connect to local LLM server'
                    });
                },
                this._cancellationTokenSource.token
            );
        } catch (err: any) {
            this._view.webview.postMessage({
                type: 'errorResponse',
                error: err.message || 'Unexpected error'
            });
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Smol Cursor Chat</title>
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

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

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

        .sparkle-icon {
            color: #60a5fa;
        }

        .controls {
            display: flex;
            gap: 6px;
        }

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

        .icon-btn:hover {
            opacity: 1;
            background: rgba(255, 255, 255, 0.1);
        }

        .model-selector-bar {
            display: flex;
            align-items: center;
            gap: 8px;
        }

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

        .message {
            display: flex;
            flex-direction: column;
            gap: 6px;
            max-width: 100%;
        }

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

        code {
            font-family: var(--vscode-editor-font-family, 'Fira Code', monospace);
            font-size: 12px;
        }

        .code-actions {
            display: flex;
            justify-content: flex-end;
            gap: 6px;
            margin-top: 6px;
        }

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

        .action-btn:hover {
            background: var(--accent-color);
            color: white;
        }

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

        .input-bar {
            display: flex;
            gap: 6px;
            position: relative;
        }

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

        textarea:focus {
            border-color: var(--accent-color);
        }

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

        .send-btn:hover {
            background: var(--button-hover);
        }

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
                <span class="sparkle-icon">✨</span> Smol Cursor
            </div>
            <div class="controls">
                <button class="icon-btn" id="refreshBtn" title="Refresh Models">🔄</button>
                <button class="icon-btn" id="clearBtn" title="Clear History">🗑️</button>
                <button class="icon-btn" id="settingsBtn" title="Open Extension Settings">⚙️</button>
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
            👋 Hi! I'm <strong>Smol Cursor</strong>, connected to your local LLM. Ask me anything, or highlight code in your editor and ask for refactoring, explanations, or fixes!
        </div>
    </div>

    <div class="footer">
        <label class="context-toggle">
            <input type="checkbox" id="includeContext" checked />
            <span>Include Active Code / Selection</span>
        </label>
        <div class="input-bar">
            <textarea id="promptInput" placeholder="Ask Smol Cursor... (Press Enter to send, Shift+Enter for newline)"></textarea>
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
                        tag.textContent = '📎 Code Attached';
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
                    chatContainer.innerHTML = '<div class="message assistant">Chat history cleared. How can I help you?</div>';
                    break;
            }
        });

        function escapeHtml(text) {
            return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        }

        function renderMarkdown(text) {
            // Simple markdown formatter with code block extraction & action buttons
            let html = escapeHtml(text);

            // Format code blocks ```lang ... ```
            html = html.replace(/```(\\w*)\\n([\\s\\S]*?)```/g, (match, lang, code) => {
                const rawCode = unescapeHtml(code);
                return \`<pre><code class="language-\${lang}">\${code}</code><div class="code-actions">
                    <button class="action-btn insert-btn" data-code="\${encodeURIComponent(rawCode)}">Insert at Cursor</button>
                    <button class="action-btn replace-btn" data-code="\${encodeURIComponent(rawCode)}">Replace Selection</button>
                </div></pre>\`;
            });

            // Inline code `code`
            html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
            // Bold **text**
            html = html.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
            // Newlines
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
}
