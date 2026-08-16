import * as vscode from 'vscode';
import { SmolCursorChatViewProvider } from './providers/chatViewProvider';
import { SmolCursorInlineCompletionProvider } from './providers/inlineCompletionProvider';
import { DiffEditProvider } from './providers/diffEditProvider';
import { getConfig } from './services/llmService';

let statusBarItem: vscode.StatusBarItem;

export function activate(context: vscode.ExtensionContext) {
    console.log('Smol Cursor extension activated');

    // 1. Register Webview Chat View Provider
    const chatProvider = new SmolCursorChatViewProvider(context.extensionUri);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            SmolCursorChatViewProvider.viewType,
            chatProvider
        )
    );

    // 2. Register Inline Ghost Text Completion Provider
    const inlineCompletionProvider = new SmolCursorInlineCompletionProvider();
    context.subscriptions.push(
        vscode.languages.registerInlineCompletionItemProvider(
            { pattern: '**' },
            inlineCompletionProvider
        )
    );

    // 3. Register Commands
    context.subscriptions.push(
        vscode.commands.registerCommand('smolCursor.focusChat', () => {
            vscode.commands.executeCommand('smolCursorView.focus');
        }),
        vscode.commands.registerCommand('smolCursor.inlineEdit', () => {
            DiffEditProvider.handleInlineEdit(chatProvider);
        }),
        vscode.commands.registerCommand('smolCursor.explainCode', () => {
            DiffEditProvider.handleExplainCode(chatProvider);
        }),
        vscode.commands.registerCommand('smolCursor.refactorCode', () => {
            DiffEditProvider.handleRefactorCode(chatProvider);
        }),
        vscode.commands.registerCommand('smolCursor.fixCode', () => {
            DiffEditProvider.handleFixCode(chatProvider);
        }),
        vscode.commands.registerCommand('smolCursor.generateTests', () => {
            DiffEditProvider.handleGenerateTests(chatProvider);
        })
    );

    // 4. Create Status Bar Item
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'smolCursor.focusChat';
    updateStatusBar();
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    // 5. Listen to Configuration Changes
    context.subscriptions.push(
        vscode.workspace.onDidChangeConfiguration((e) => {
            if (e.affectsConfiguration('smolCursor')) {
                updateStatusBar();
            }
        })
    );
}

function updateStatusBar() {
    const config = getConfig();
    statusBarItem.text = `$(sparkle) Smol Cursor (${config.model})`;
    statusBarItem.tooltip = `Provider: ${config.provider} | URL: ${config.baseUrl} | Model: ${config.model}`;
}

export function deactivate() {}
