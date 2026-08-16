import * as vscode from 'vscode';
import { getActiveEditorContext } from '../utils/editorUtils';

export interface ImpactReference {
    filePath: string;
    relativePath: string;
    line: number;
    column: number;
}

export interface ImpactReport {
    target: string;
    sourceFile: string;
    references: ImpactReference[];
    affectedFiles: string[];
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

/**
 * Extracts a likely function/class/variable name from the selected code.
 */
function extractSymbolName(code: string): string | null {
    const patterns = [
        /function\s+([A-Za-z_$][\w$]*)/,
        /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/,
        /class\s+([A-Za-z_$][\w$]*)/,
        /interface\s+([A-Za-z_$][\w$]*)/,
        /type\s+([A-Za-z_$][\w$]*)/,
        /(?:async\s+)?([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/,
    ];

    for (const pattern of patterns) {
        const match = code.match(pattern);

        if (match?.[1]) {
            return match[1];
        }
    }

    return null;
}


async function findReferences(
    editor: vscode.TextEditor,
    position: vscode.Position
): Promise<ImpactReference[]> {
    const references = await vscode.commands.executeCommand<vscode.Location[]>(
        'vscode.executeReferenceProvider',
        editor.document.uri,
        position
    );

    if (!references) {
        return [];
    }

    return references.map((location) => ({
        filePath: location.uri.fsPath,
        relativePath: vscode.workspace.asRelativePath(location.uri, false),
        line: location.range.start.line + 1,
        column: location.range.start.character + 1,
    }));
}


function findSymbolPosition(
    editor: vscode.TextEditor,
    symbolName: string
): vscode.Position | null {
    const document = editor.document;

    for (let line = 0; line < document.lineCount; line++) {
        const lineText = document.lineAt(line).text;

        const index = lineText.indexOf(symbolName);

        if (index !== -1) {
            return new vscode.Position(line, index);
        }
    }

    return null;
}


export async function analyzeImpact(): Promise<ImpactReport | null> {
    const context = getActiveEditorContext();

    if (!context) {
        vscode.window.showErrorMessage('No active editor found.');
        return null;
    }

    if (!context.selectedText.trim()) {
        vscode.window.showErrorMessage(
            'Please select a function, class, or variable first.'
        );
        return null;
    }

    const symbolName = extractSymbolName(context.selectedText);

    if (!symbolName) {
        vscode.window.showErrorMessage(
            'Could not identify a symbol from the selected code.'
        );
        return null;
    }

    const editor = vscode.window.activeTextEditor;

    if (!editor) {
        return null;
    }

    const position = findSymbolPosition(editor, symbolName);

    if (!position) {
        vscode.window.showErrorMessage(
            `Could not locate "${symbolName}" in the current file.`
        );
        return null;
    }

    const references = await findReferences(editor, position);


    const affectedFiles = [
        ...new Set(
            references
                .map((reference) => reference.relativePath)
                .filter((file) => file !== context.filename)
        ),
    ];

    let riskLevel: ImpactReport['riskLevel'] = 'LOW';

    if (affectedFiles.length >= 5) {
        riskLevel = 'HIGH';
    } else if (affectedFiles.length >= 2) {
        riskLevel = 'MEDIUM';
    }

    return {
        target: symbolName,
        sourceFile: context.filename,
        references,
        affectedFiles,
        riskLevel,
    };
}