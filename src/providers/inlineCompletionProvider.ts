import * as vscode from 'vscode';
import { LLMService } from '../services/llmService';

export class HyperCursorInlineCompletionProvider implements vscode.InlineCompletionItemProvider {

    private static outputChannel = vscode.window.createOutputChannel('HyperCursor Debug');

    async provideInlineCompletionItems(
        document: vscode.TextDocument,
        position: vscode.Position,
        context: vscode.InlineCompletionContext,
        token: vscode.CancellationToken
    ): Promise<vscode.InlineCompletionItem[] | vscode.InlineCompletionList | undefined> {
        const enableInline = vscode.workspace.getConfiguration('hyperCursor').get<boolean>('enableInlineCompletions', true);
        if (!enableInline) {
            return undefined;
        }

        // Get line content up to cursor
        const lineText = document.lineAt(position.line).text.substring(0, position.character);

        HyperCursorInlineCompletionProvider.outputChannel.appendLine(
            `[Inline] Triggered at line ${position.line}, col ${position.character}. Line text: "${lineText}"`
        );

        // Get up to 25 lines preceding for prompt context
        const startLine = Math.max(0, position.line - 25);
        const prefixRange = new vscode.Range(new vscode.Position(startLine, 0), position);
        const prefixText = document.getText(prefixRange);

        if (!prefixText.trim()) {
            return undefined;
        }

        const lang = document.languageId && document.languageId !== 'plaintext' ? document.languageId : 'python';
        const prompt = `# Language: ${lang}\n# File: ${document.fileName.split('/').pop()}\n${prefixText}`;

        try {
            let completionText = await LLMService.getQuickCompletion(prompt, 32);

            HyperCursorInlineCompletionProvider.outputChannel.appendLine(
                `[Inline] LLM Raw Response: "${completionText}"`
            );

            if (!completionText) {
                return undefined;
            }

            // Extract ONLY pure code before markdown backticks or commentary text
            let cleaned = completionText.split('```')[0].split('\n')[0];

            // Remove prompt echo if model returned prefix
            if (cleaned.startsWith(prompt)) {
                cleaned = cleaned.slice(prompt.length);
            }
            if (cleaned.startsWith(prefixText)) {
                cleaned = cleaned.slice(prefixText.length);
            }
            if (cleaned.startsWith(lineText)) {
                cleaned = cleaned.slice(lineText.length);
            }

            // If line text ends with space and completion starts with space, trim leading space
            if (lineText.endsWith(' ') && cleaned.startsWith(' ')) {
                cleaned = cleaned.trimStart();
            }

            if (!cleaned.trim()) {
                return undefined;
            }

            HyperCursorInlineCompletionProvider.outputChannel.appendLine(
                `[Inline] Cleaned Suggestion: "${cleaned}"`
            );

            const item = new vscode.InlineCompletionItem(cleaned, new vscode.Range(position, position));
            return [item];
        } catch (error) {
            HyperCursorInlineCompletionProvider.outputChannel.appendLine(
                `[Inline] Error: ${error}`
            );
            console.error('[HyperCursor] Inline completion error:', error);
            return undefined;
        }
    }
}
