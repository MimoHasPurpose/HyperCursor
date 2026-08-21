import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { LLMService, ChatMessage, getConfig, getModeRuntime, AgentMode } from '../services/llmService';
import { getActiveEditorContext, insertAtCursor, replaceSelection } from '../utils/editorUtils';
import { ConversationManager } from '../services/conversationManager';
import { AttachedFile, FileAccessService } from '../services/fileAccessService';
import { getChatHtml } from './chatHtml';
import { WorkspaceInstructionsService } from '../services/workspaceInstructionsService';
import { CodebaseIndexService } from '../services/codebaseIndexService';

const CODE_MODE_FILE_INSTRUCTIONS = `

When the user grants access to a file, you may propose edits to that file only.
When you change a granted file, output the COMPLETE updated file in a markdown fence.
The fence language MUST be the workspace-relative path, for example:
\`\`\`src/example.ts
// full file contents
\`\`\`
Do not invent paths. Do not edit files that were not granted.`;

type PermissionMode = 'ask' | 'approve' | 'full';

interface QueuedPrompt {
    id: number;
    prompt: string;
    includeContext: boolean;
}

export class HyperCursorChatViewProvider implements vscode.WebviewViewProvider, vscode.Disposable {
    public static readonly viewType = 'hyperCursorView';
    private _view?: vscode.WebviewView;
    private _panel?: vscode.WebviewPanel;
    private _targets = new Set<vscode.Webview>();
    private _messages: ChatMessage[] = [];
    private _cancellationTokenSource?: vscode.CancellationTokenSource;
    private _mode: AgentMode = 'code';
    private _attachedFiles: AttachedFile[] = [];
    private _conversationId?: string;
    private _permissionMode: PermissionMode = 'ask';
    private _isGenerating = false;
    private _generation = 0;
    private _pendingPrompts: Array<{ prompt: string; includeContext: boolean }> = [];
    private _messageQueue: QueuedPrompt[] = [];
    private _nextQueueId = 1;
    private _disposables: vscode.Disposable[] = [];
    private static readonly MAX_QUEUED_MESSAGES = 20;

    constructor(private readonly _extensionUri: vscode.Uri) {}

    public dispose() {
        this._cancellationTokenSource?.cancel();
        this._cancellationTokenSource?.dispose();
        this._cancellationTokenSource = undefined;
        for (const d of this._disposables) {
            d.dispose();
        }
        this._disposables = [];
        this._targets.clear();
    }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        _context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ) {
        this._view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };
        this._bindWebview(webviewView.webview, 'sidebar');
        this._disposables.push(
            webviewView.onDidDispose(() => this._targets.delete(webviewView.webview))
        );
    }

    private _bindWebview(webview: vscode.Webview, layout: 'sidebar' | 'panel') {
        const logoUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'media', 'logo.svg')
        ).toString();
        const mediaPath = path.join(this._extensionUri.fsPath, 'media');
        let stickerName = 'spongebob.gif';
        try {
            if (fs.existsSync(mediaPath)) {
                const files = fs.readdirSync(mediaPath);
                const match = files.find((f: string) => /\.(gif|png|jpg|jpeg|webp)$/i.test(f) && f !== 'logo.svg');
                if (match) stickerName = match;
            }
        } catch {}
        const spongebobUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'media', stickerName)
        ).toString();
        this._targets.add(webview);
        const msgDisposable = webview.onDidReceiveMessage((data) => {
            void this._onWebviewMessage(data).catch((error) => {
                console.error('HyperCursor webview message failed:', error);
                if (data?.type === 'sendMessage' && this._isGenerating) {
                    this._recoverFromGenerationFailure(error);
                }
                vscode.window.showErrorMessage(error instanceof Error ? error.message : 'HyperCursor action failed');
            });
        });
        this._disposables.push(msgDisposable);

        // Register the message listener before loading the HTML. The webview sends
        // `webviewReady` as soon as its script runs; registering after setting html
        // can lose that message and leave the model picker permanently empty.
        const config = getConfig();
        const initialModel = this._mode === 'plan' ? config.planModeModel : config.codeModeModel;
        webview.html = getChatHtml(layout, logoUri, spongebobUri, initialModel);
    }

    private _post(message: unknown) {
        for (const webview of this._targets) {
            webview.postMessage(message);
        }
    }

    public async openFloatingWindow() {
        if (this._panel) {
            this._panel.reveal(vscode.ViewColumn.Active);
        } else {
            this._panel = vscode.window.createWebviewPanel(
                'hyperCursorPanel',
                'HyperCursor',
                vscode.ViewColumn.Beside,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true,
                    localResourceRoots: [this._extensionUri]
                }
            );

            this._bindWebview(this._panel.webview, 'panel');
            this._disposables.push(
                this._panel.onDidDispose(() => {
                    if (this._panel) {
                        this._targets.delete(this._panel.webview);
                    }
                    this._panel = undefined;
                })
            );
        }

        vscode.window.showInformationMessage('HyperCursor opened beside the active editor.');
    }

    private async _onWebviewMessage(data: any) {
        switch (data.type) {
            case 'webviewReady':
                // The initial post can occur before the webview script has attached
                // its message listener. Re-send the state once it confirms readiness.
                await this._updateModelList();
                this._syncUiState();
                if (this._messages.length > 0) {
                    this._post({ type: 'restoreHistory', messages: this._messages });
                }
                break;
            case 'sendMessage':
                await this._handleSendMessage(data.text, data.includeContext, false, data.images);
                break;
            case 'cancelGeneration':
                this._cancellationTokenSource?.cancel();
                break;
            case 'cancelQueuedMessage':
                this._messageQueue = this._messageQueue.filter((item) => item.id !== Number(data.id));
                this._postQueueState();
                break;
            case 'clearQueue':
                this._messageQueue = [];
                this._postQueueState();
                break;
            case 'clearHistory':
                this._generation++;
                this._cancellationTokenSource?.cancel();
                this._cancellationTokenSource?.dispose();
                this._cancellationTokenSource = undefined;
                this._isGenerating = false;
                this._messageQueue = [];
                this._messages = [];
                this._conversationId = undefined;
                this._post({ type: 'historyCleared' });
                this._postQueueState();
                this._post({ type: 'generationState', isGenerating: false });
                break;
            case 'insertCode':
                if (await insertAtCursor(String(data.code || ''))) {
                    vscode.window.showInformationMessage('Code inserted at cursor');
                } else {
                    vscode.window.showWarningMessage('Could not insert code at the cursor');
                }
                break;
            case 'replaceSelection':
                if (await replaceSelection(String(data.code || ''))) {
                    vscode.window.showInformationMessage('Selection replaced');
                } else {
                    vscode.window.showWarningMessage('No active selection in editor');
                }
                break;
            case 'applyFile':
                await this._applyFileWithPermission(data.path, data.code);
                break;
            case 'setPermissionMode':
                this._permissionMode = data.mode === 'full' || data.mode === 'approve' ? data.mode : 'ask';
                break;
            case 'refreshModels':
                await this._updateModelList();
                break;
            case 'selectModel':
                await this._setModeModel(data.model);
                break;
            case 'setMode':
                await this.setMode(data.mode === 'plan' ? 'plan' : 'code');
                break;
            case 'attachFile':
                await this.attachFileByName();
                break;
            case 'attachFilePath':
                await this.attachFileByName(data.path);
                break;
            case 'copyTerminalOutput':
                await this.copyLastTerminalOutput();
                break;
            case 'detachFile':
                this._attachedFiles = this._attachedFiles.filter((f) => f.relativePath !== data.path);
                this._syncUiState();
                break;
            case 'openFloating':
                await this.openFloatingWindow();
                break;
            case 'openSettings':
                vscode.commands.executeCommand('workbench.action.openSettings', 'hyperCursor');
                break;
        }
    }

    public async setMode(mode: AgentMode) {
        this._mode = mode;
        this._syncUiState();
        await this._updateModelList();
        vscode.window.showInformationMessage(`HyperCursor: ${mode === 'plan' ? 'Plan' : 'Code'} mode`);
    }

    public async attachFileByName(name?: string) {
        const query = name ?? await vscode.window.showInputBox({
            prompt: 'Grant the model access to a file (name or relative path)',
            placeHolder: 'e.g. extension.ts or src/providers/chatViewProvider.ts'
        });
        if (!query) {
            return;
        }

        const file = await FileAccessService.resolveByName(query);
        if (!file) {
            return;
        }

        this._attachedFiles = this._attachedFiles.filter((f) => f.relativePath !== file.relativePath);
        this._attachedFiles.push(file);
        this._syncUiState();
        vscode.window.showInformationMessage(`Granted access: ${file.relativePath}`);
    }

    public async copyLastTerminalOutput() {
        const terminal = vscode.window.activeTerminal;
        if (!terminal) {
            vscode.window.showWarningMessage('Open a VS Code terminal and run a command first.');
            return;
        }

        terminal.show(true);
        await vscode.commands.executeCommand('workbench.action.terminal.copyLastCommandOutput');
        await new Promise<void>((resolve) => setTimeout(resolve, 80));

        const output = (await vscode.env.clipboard.readText()).trim();
        if (!output) {
            vscode.window.showInformationMessage('No output was found for the last terminal command.');
            return;
        }

        this._post({ type: 'terminalOutput', text: output });
        this._view?.show?.(true);
    }

    public async viewConversations() {
        ConversationManager.initialize();
        const conversations = await ConversationManager.listConversations();
        if (conversations.length === 0) {
            vscode.window.showInformationMessage('No saved conversations yet.');
            return;
        }

        const picked = await vscode.window.showQuickPick(
            conversations.map((c) => ({
                label: `${c.id} · ${c.mode === 'plan' ? 'Plan' : 'Code'} · ${c.messageCount} messages`,
                description: new Date(c.timestamp).toLocaleString(),
                detail: c.preview,
                conv: c
            })),
            { placeHolder: 'Load a saved conversation' }
        );

        if (!picked) {
            return;
        }

        const messages = await ConversationManager.loadConversation(picked.conv.filename);
        this._messages = messages;
        this._conversationId = picked.conv.id;
        this._mode = picked.conv.mode;
        this._view?.show?.(true);
        this._post({ type: 'restoreHistory', messages });
        this._syncUiState();
    }

    public handleExternalPrompt(prompt: string, includeCodeContext: boolean = true) {
        this._view?.show?.(true);
        if (this._targets.size === 0) {
            this._pendingPrompts.push({ prompt, includeContext: includeCodeContext });
            return;
        }
        void this._handleSendMessage(prompt, includeCodeContext).catch((error) => {
            console.error('HyperCursor external prompt failed:', error);
            if (this._isGenerating) {
                this._recoverFromGenerationFailure(error);
            }
            vscode.window.showErrorMessage(error instanceof Error ? error.message : 'HyperCursor request failed');
        });
    }

    private _flushPendingPrompts() {
        if (this._targets.size === 0 || this._pendingPrompts.length === 0) return;
        const pending = this._pendingPrompts.splice(0);
        for (const item of pending) {
            this.handleExternalPrompt(item.prompt, item.includeContext);
        }
    }

    private async _updateModelList() {
        if (this._targets.size === 0) return;
        const initialConfig = getConfig();
        const activeModel = this._mode === 'plan' ? initialConfig.planModeModel : initialConfig.codeModeModel;

        // Post current active model immediately so UI never stays stuck on "Loading models..."
        this._post({
            type: 'modelList',
            models: [activeModel],
            currentModel: activeModel,
            mode: this._mode,
            provider: initialConfig.provider,
            baseUrl: initialConfig.baseUrl
        });

        try {
            const models = await LLMService.fetchAvailableModels();
            if (this._targets.size === 0) return;
            const updatedConfig = getConfig();
            const currentModel = this._mode === 'plan' ? updatedConfig.planModeModel : updatedConfig.codeModeModel;
            const finalModels = (models && models.length > 0) ? models : [currentModel];
            this._post({
                type: 'modelList',
                models: finalModels,
                currentModel,
                mode: this._mode,
                provider: updatedConfig.provider,
                baseUrl: updatedConfig.baseUrl
            });
        } catch (e) {
            console.error('Failed to post model list:', e);
        }
    }

    private async _applyFileWithPermission(relativePath: string, code: string) {
        const normalizedPath = String(relativePath || '').replace(/\\/g, '/').replace(/^\.\//, '');
        const isGranted = this._attachedFiles.some((file) => (
            file.relativePath.replace(/\\/g, '/').replace(/^\.\//, '') === normalizedPath
        ));
        if (!isGranted) {
            vscode.window.showWarningMessage(`Grant access to ${normalizedPath} before applying edits.`);
            return;
        }

        if (this._permissionMode === 'ask') {
            const choice = await vscode.window.showWarningMessage(
                `Allow HyperCursor to edit ${normalizedPath}?`,
                { modal: true },
                'Allow once'
            );
            if (choice !== 'Allow once') return;
        }

        await FileAccessService.applyEdit(normalizedPath, code);
    }

    private async _setModeModel(model: string) {
        const key = this._mode === 'plan' ? 'planModeModel' : 'codeModeModel';
        await vscode.workspace.getConfiguration('hyperCursor').update(key, model, vscode.ConfigurationTarget.Global);
        vscode.window.showInformationMessage(`${this._mode === 'plan' ? 'Plan' : 'Code'} mode model set to: ${model}`);
    }

    private _syncUiState() {
        this._post({
            type: 'uiState',
            mode: this._mode,
            attachedFiles: this._attachedFiles.map((f) => ({ name: f.name, relativePath: f.relativePath })),
            queuedMessages: this._messageQueue.map(({ id, prompt }) => ({ id, text: prompt })),
            isGenerating: this._isGenerating
        });
    }

    private _postQueueState() {
        this._post({
            type: 'queueState',
            queuedMessages: this._messageQueue.map(({ id, prompt }) => ({ id, text: prompt }))
        });
    }

    private _recoverFromGenerationFailure(error: unknown) {
        this._isGenerating = false;
        this._cancellationTokenSource?.dispose();
        this._cancellationTokenSource = undefined;
        this._post({
            type: 'errorResponse',
            error: error instanceof Error ? error.message : 'HyperCursor request failed'
        });
        this._post({ type: 'generationState', isGenerating: false });
        void this._drainMessageQueue();
    }

    private _enqueueMessage(prompt: string, includeContext: boolean) {
        if (this._messageQueue.length >= HyperCursorChatViewProvider.MAX_QUEUED_MESSAGES) {
            vscode.window.showWarningMessage(
                `HyperCursor can queue up to ${HyperCursorChatViewProvider.MAX_QUEUED_MESSAGES} messages.`
            );
            return;
        }

        const item: QueuedPrompt = {
            id: this._nextQueueId++,
            prompt,
            includeContext
        };
        this._messageQueue.push(item);
        this._postQueueState();
    }

    private async _drainMessageQueue() {
        if (this._isGenerating || this._targets.size === 0) return;

        const next = this._messageQueue.shift();
        this._postQueueState();
        if (!next) return;

        try {
            await this._handleSendMessage(next.prompt, next.includeContext, true);
        } catch (error) {
            console.error('HyperCursor queued prompt failed:', error);
            this._isGenerating = false;
            this._cancellationTokenSource?.dispose();
            this._cancellationTokenSource = undefined;
            this._post({
                type: 'errorResponse',
                error: error instanceof Error ? error.message : 'Queued HyperCursor request failed'
            });
            this._post({ type: 'generationState', isGenerating: false });
            vscode.window.showErrorMessage(error instanceof Error ? error.message : 'Queued HyperCursor request failed');
        }
        if (!this._isGenerating) {
            void this._drainMessageQueue();
        }
    }

    private async _refreshAttachedContents() {
        const refreshed: AttachedFile[] = [];
        for (const file of this._attachedFiles) {
            const latest = await FileAccessService.resolveByName(file.relativePath);
            refreshed.push(latest || file);
        }
        this._attachedFiles = refreshed;
    }

    private async _handleSendMessage(userPrompt: string, includeContext: boolean, fromQueue = false, images?: string[]) {
        if (this._targets.size === 0) return;
        const hasText = typeof userPrompt === 'string' && userPrompt.trim();
        const hasImages = Array.isArray(images) && images.length > 0;
        if (!hasText && !hasImages) return;
        if (this._isGenerating && !fromQueue) {
            this._enqueueMessage(userPrompt.trim(), includeContext);
            return;
        }
        this._isGenerating = true;
        const generation = ++this._generation;
        this._post({ type: 'generationState', isGenerating: true });

        const mentionNames = [...userPrompt.matchAll(/@([^\s@]+)/g)].map((m) => m[1]);
        for (const mention of mentionNames) {
            if (!this._attachedFiles.some((f) => f.name === mention || f.relativePath === mention || f.relativePath.endsWith(mention))) {
                const file = await FileAccessService.resolveByName(mention);
                if (file) {
                    this._attachedFiles.push(file);
                }
            }
        }
        await this._refreshAttachedContents();
        this._syncUiState();

        if (generation !== this._generation) return;

        let fullPrompt = userPrompt;
        const indexedContext = await CodebaseIndexService.getRelevantContext(userPrompt);
        if (indexedContext) {
            fullPrompt = `${indexedContext}\n\n${fullPrompt}`;
        }
        if (generation !== this._generation) return;
        const editorContext = getActiveEditorContext();
        const grantedFiles = FileAccessService.formatForPrompt(this._attachedFiles);

        if (grantedFiles) {
            fullPrompt = `${grantedFiles}\n\n${fullPrompt}`;
        }

        if (includeContext && editorContext) {
            const contextPath = editorContext.filename.replace(/\\/g, '/');
            const alreadyGranted = this._attachedFiles.some((f) => (
                f.fsPath === editorContext.filename || f.relativePath.replace(/\\/g, '/') === contextPath
            ));
            if (!alreadyGranted) {
                if (editorContext.selectedText.trim()) {
                    fullPrompt = `Selected Code (${editorContext.filename}):\n\`\`\`${editorContext.languageId}\n${editorContext.selectedText}\n\`\`\`\n\n${fullPrompt}`;
                } else if (editorContext.fullCode.trim()) {
                    fullPrompt = `Active File (${editorContext.filename}):\n\`\`\`${editorContext.languageId}\n${editorContext.fullCode}\n\`\`\`\n\n${fullPrompt}`;
                }
            }
        }

        if (generation !== this._generation) return;

        const userMsg: ChatMessage = {
            role: 'user',
            content: fullPrompt,
            ...(hasImages ? { images } : {})
        };
        this._messages.push(userMsg);

        this._post({
            type: 'userMessage',
            text: userPrompt || 'Image attached',
            displayText: userPrompt || 'Image attached',
            contextAttached: (includeContext && !!editorContext) || this._attachedFiles.length > 0,
            attachedFiles: this._attachedFiles.map((f) => f.relativePath)
        });

        this._post({ type: 'startResponse' });

        this._cancellationTokenSource = new vscode.CancellationTokenSource();
        let accumulatedResponse = '';
        const runtime = getModeRuntime(this._mode);
        const systemPrompt = this._mode === 'code'
            ? runtime.systemPrompt + CODE_MODE_FILE_INSTRUCTIONS
            : runtime.systemPrompt;
        const projectInstructions = WorkspaceInstructionsService.load();

        try {
            await LLMService.streamChat(
                this._messages,
                (chunk) => {
                    if (generation !== this._generation) return;
                    accumulatedResponse += chunk;
                    this._post({
                        type: 'streamChunk',
                        chunk: chunk,
                        fullText: accumulatedResponse
                    });
                },
                async () => {
                    if (generation !== this._generation) return;
                    this._messages.push({ role: 'assistant', content: accumulatedResponse });
                    this._conversationId = await ConversationManager.saveConversation(
                        this._messages,
                        this._mode,
                        this._conversationId
                    ) || this._conversationId;
                    this._post({
                        type: 'endResponse',
                        fullText: accumulatedResponse
                    });
                },
                (err) => {
                    if (generation !== this._generation) return;
                    this._post({
                        type: 'errorResponse',
                        error: err.message || 'Failed to connect to local LLM server'
                    });
                },
                this._cancellationTokenSource.token,
                { model: runtime.model, systemPrompt: systemPrompt + projectInstructions }
            );
        } catch (err: any) {
            this._post({
                type: 'errorResponse',
                error: err.message || 'Unexpected error'
            });
        } finally {
            if (generation === this._generation) {
                this._isGenerating = false;
                this._cancellationTokenSource?.dispose();
                this._cancellationTokenSource = undefined;
                this._post({ type: 'generationState', isGenerating: false });
                if (!fromQueue) {
                    void this._drainMessageQueue();
                }
            }
        }
    }
}
