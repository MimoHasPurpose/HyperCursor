import * as vscode from 'vscode';
import { LLMService, getConfig } from '../services/llmService';
import { getActiveEditorContext, replaceSelection } from '../utils/editorUtils';
import { SmolCursorChatViewProvider } from './chatViewProvider';

export class DiffEditProvider {

    /**
     * Cmd/Ctrl+K style inline prompt editor
     */
    static async handleInlineEdit(chatProvider: SmolCursorChatViewProvider) {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found');
            return;
        }

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);

        const promptInput = await vscode.window.showInputBox({
            prompt: 'Smol Cursor: What would you like to edit or generate?',
            placeHolder: selectedText ? 'e.g. Refactor to use async/await, add error handling...' : 'e.g. Write a function that parses CSV files...'
        });

        if (!promptInput) {
            return;
        }

        // If selection exists, stream inline replacement / preview, or send to chat
        if (chatProvider) {
            chatProvider.handleExternalPrompt(promptInput, true);
        }
    }

    static async handleExplainCode(chatProvider: SmolCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please explain this code in detail, highlighting key logic and potential edge cases.', true);
    }

    static async handleRefactorCode(chatProvider: SmolCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please refactor this code to make it cleaner, more maintainable, and efficient.', true);
    }

    static async handleFixCode(chatProvider: SmolCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please analyze this code for bugs, errors, security vulnerabilities, or logic flaws and provide fixed code.', true);
    }

    static async handleGenerateTests(chatProvider: SmolCursorChatViewProvider) {
        chatProvider.handleExternalPrompt('Please write comprehensive unit tests for this code.', true);
    }
}
