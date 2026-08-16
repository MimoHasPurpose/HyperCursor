import * as vscode from 'vscode';
import { LLMService, getConfig } from '../services/llmService';

export class HyperCursorInlineCompletionProvider implements vscode.InlineCompletionItemProvider {

    async provideInlineCompletions(
        document: vscode.TextDocument,
        position: vscode.Position,
        context: vscode.InlineCompletionContext,
        token: vscode.CancellationToken
    ): Promise<vscode.InlineCompletionItem[] | vscode.InlineCompletionList | undefined> {
        const enableInline = vscode.workspace.getConfiguration('hyperCursor').get<boolean>('enableInlineCompletions', true);
        if (!enableInline) {
            return undefined;
        }

        // Get preceding text up to 50 lines for speed
        const startLine = Math.max(0, position.line - 50);
        const prefixRange = new vscode.Range(new vscode.Position(startLine, 0), position);
        const prefixText = document.getText(prefixRange);

        const prompt = `// Language: ${document.languageId}\n// File: ${document.fileName.split('/').pop()}\n${prefixText}`;

        try {
            if (token.isCancellationRequested) {
                return undefined;
            }

            const completionText = await LLMService.getQuickCompletion(prompt, 128);

            if (token.isCancellationRequested || !completionText) {
                return undefined;
            }

            let cleanedText = completionText;
            if (cleanedText.startsWith(prefixText)) {
                cleanedText = cleanedText.slice(prefixText.length);
            }

            const item = new vscode.InlineCompletionItem(cleanedText, new vscode.Range(position, position));
            return [item];
        } catch (error) {
            console.error('Inline completion error:', error);
            return undefined;
        }
    }
}
