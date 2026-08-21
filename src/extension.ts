import * as vscode from 'vscode';
import { HyperCursorChatViewProvider } from './providers/chatViewProvider';
import { HyperCursorInlineCompletionProvider } from './providers/inlineCompletionProvider';
import { DiffEditProvider } from './providers/diffEditProvider';
import { getConfig } from './services/llmService';
import { ConversationManager } from './services/conversationManager';
import { LibraryDocsService } from './services/libraryDocsService';
import { CodebaseIndexService } from './services/codebaseIndexService';

let statusBarItem: vscode.StatusBarItem;
let chatProvider: HyperCursorChatViewProvider;

export function activate(context: vscode.ExtensionContext) {
    console.log('HyperCursor extension activated');

    ConversationManager.initialize();

    chatProvider = new HyperCursorChatViewProvider(context.extensionUri);
    context.subscriptions.push(chatProvider);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            HyperCursorChatViewProvider.viewType,
            chatProvider
        )
    );


    const inlineCompletionProvider = new HyperCursorInlineCompletionProvider();
    context.subscriptions.push(
        vscode.languages.registerInlineCompletionItemProvider(
            [{ scheme: 'file' }, { scheme: 'untitled' }],
            inlineCompletionProvider
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('hyperCursor.focusChat', () => {
            vscode.commands.executeCommand('hyperCursorView.focus');
        }),
        vscode.commands.registerCommand('hyperCursor.openFloatingChat', () => {
            chatProvider.openFloatingWindow();
        }),
        vscode.commands.registerCommand('hyperCursor.inlineEdit', () => {
            DiffEditProvider.handleInlineEdit(chatProvider);
        }),
        vscode.commands.registerCommand('hyperCursor.explainCode', () => {
            DiffEditProvider.handleExplainCode(chatProvider);
        }),
        vscode.commands.registerCommand('hyperCursor.refactorCode', () => {
            DiffEditProvider.handleRefactorCode(chatProvider);
        }),
        vscode.commands.registerCommand('hyperCursor.fixCode', () => {
            DiffEditProvider.handleFixCode(chatProvider);
        }),
        vscode.commands.registerCommand('hyperCursor.generateTests', () => {
            DiffEditProvider.handleGenerateTests(chatProvider);
        }),
        vscode.commands.registerCommand('hyperCursor.fetchLibraryDocs', () => {
            LibraryDocsService.summarizeForActiveFile((prompt) => chatProvider.handleExternalPrompt(prompt, true));
        }),
        vscode.commands.registerCommand('hyperCursor.indexCodebase', async () => {
            const count = await CodebaseIndexService.rebuild();
            vscode.window.showInformationMessage(`HyperCursor indexed ${count} files in this workspace.`);
        }),
        vscode.commands.registerCommand('hyperCursor.switchToPlanMode', () => {
            chatProvider.setMode('plan');
        }),
        vscode.commands.registerCommand('hyperCursor.switchToCodeMode', () => {
            chatProvider.setMode('code');
        }),
        vscode.commands.registerCommand('hyperCursor.selectFile', () => {
            chatProvider.attachFileByName();
        }),
        vscode.commands.registerCommand('hyperCursor.copyTerminalOutput', () => {
            chatProvider.copyLastTerminalOutput();
        }),
        vscode.commands.registerCommand('hyperCursor.viewConversations', () => {
            chatProvider.viewConversations();
        })
    );

    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'hyperCursor.openFloatingChat';
    updateStatusBar();
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    context.subscriptions.push(
        vscode.workspace.onDidChangeConfiguration((e: vscode.ConfigurationChangeEvent) => {
            if (e.affectsConfiguration('hyperCursor')) {
                updateStatusBar();
            }
        })
    );
}

function updateStatusBar() {
    const config = getConfig();
    statusBarItem.text = `$(sparkle) HyperCursor`;
    statusBarItem.tooltip = `Click to open floating chat\nProvider: ${config.provider}\nPlan: ${config.planModeModel}\nCode: ${config.codeModeModel}`;
}

export function deactivate() {
    chatProvider?.dispose();
}
