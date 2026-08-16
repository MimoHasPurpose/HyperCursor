import * as vscode from 'vscode';
import { HyperCursorChatViewProvider } from './providers/chatViewProvider';
import { HyperCursorInlineCompletionProvider } from './providers/inlineCompletionProvider';
import { DiffEditProvider } from './providers/diffEditProvider';
import { getConfig } from './services/llmService';

let statusBarItem: vscode.StatusBarItem;

export function activate(context: vscode.ExtensionContext) {
    console.log('HyperCursor extension activated');

    // 1. Register Webview Chat View Provider
    const chatProvider = new HyperCursorChatViewProvider(context.extensionUri);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            HyperCursorChatViewProvider.viewType,
            chatProvider
        )
    );

    // 2. Register Inline Ghost Text Completion Provider
    const inlineCompletionProvider = new HyperCursorInlineCompletionProvider();
    context.subscriptions.push(
        vscode.languages.registerInlineCompletionItemProvider(
            [{ scheme: 'file' }, { scheme: 'untitled' }],
            inlineCompletionProvider
        )
    );

    // 3. Register Commands
    context.subscriptions.push(
        vscode.commands.registerCommand('hyperCursor.focusChat', () => {
            vscode.commands.executeCommand('hyperCursorView.focus');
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
        })
    );

    // 4. Create Status Bar Item
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'hyperCursor.focusChat';
    updateStatusBar();
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    // 5. Listen to Configuration Changes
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
    statusBarItem.text = `$(sparkle) HyperCursor (${config.model})`;
    statusBarItem.tooltip = `Provider: ${config.provider} | URL: ${config.baseUrl} | Model: ${config.model}`;
}

export function deactivate() {}
