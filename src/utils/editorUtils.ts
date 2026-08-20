import * as vscode from 'vscode';
import * as path from 'path';

export interface EditorContext {
    filename: string;
    languageId: string;
    selectedText: string;
    fullCode: string;
    cursorLine: number;
    cursorColumn: number;
}

export function getActiveEditorContext(): EditorContext | null {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return null;
    }

    const document = editor.document;
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
    const selection = editor.selection;
    const selectedText = document.getText(selection);
    const fullCode = document.getText();
    const cursorLine = selection.active.line;
    const cursorColumn = selection.active.character;

    return {
        filename: workspaceFolder
            ? path.relative(workspaceFolder.uri.fsPath, document.uri.fsPath).replace(/\\/g, '/')
            : document.fileName,
        languageId: document.languageId,
        selectedText,
        fullCode,
        cursorLine,
        cursorColumn
    };
}

export async function replaceSelection(text: string): Promise<boolean> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return false;
    }

    return editor.edit(editBuilder => {
        editBuilder.replace(editor.selection, text);
    });
}

export async function insertAtCursor(text: string): Promise<boolean> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return false;
    }

    return editor.edit(editBuilder => {
        editBuilder.insert(editor.selection.active, text);
    });
}
