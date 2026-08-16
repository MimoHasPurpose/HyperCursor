import * as vscode from 'vscode';
import { LLMService, getConfig } from '../services/llmService';
import { getActiveEditorContext, replaceSelection } from '../utils/editorUtils';
import { HyperCursorChatViewProvider } from './chatViewProvider';

export class DiffEditProvider {

    /**
     * Cmd/Ctrl+K style inline prompt editor
     */
    static async handleInlineEdit(chatProvider: HyperCursorChatViewProvider) {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found');
            return;
        }

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);

        const promptInput = await vscode.window.showInputBox({
            prompt: 'HyperCursor: What would you like to edit or generate?',
            placeHolder: selectedText ? 'e.g. Refactor to use async/await, add error handling...' : 'e.g. Write a function that parses CSV files...'
        });

        if (!promptInput) {
            return;
        }

        if (chatProvider) {
            chatProvider.handleExternalPrompt(promptInput, true);
        }
    }

    static async handleExplainCode(chatProvider: HyperCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please explain this code in detail, highlighting key logic and potential edge cases.', true);
    }

    static async handleRefactorCode(chatProvider: HyperCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please refactor this code to make it cleaner, more maintainable, and efficient.', true);
    }

    static async handleFixCode(chatProvider: HyperCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please analyze this code for bugs, errors, security vulnerabilities, or logic flaws and provide fixed code.', true);
    }

    static async handleGenerateTests(chatProvider: HyperCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please write comprehensive unit tests for this code.', true);
    }
}
