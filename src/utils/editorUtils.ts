import * as vscode from 'vscode';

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
    const selection = editor.selection;
    const selectedText = document.getText(selection);
    const fullCode = document.getText();
    const cursorLine = selection.active.line;
    const cursorColumn = selection.active.character;

    return {
        filename: document.fileName.split('/').pop() || document.fileName,
        languageId: document.languageId,
        selectedText,
        fullCode,
        cursorLine,
        cursorColumn
    };
}

export function replaceSelection(text: string): boolean {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return false;
    }

    editor.edit(editBuilder => {
        editBuilder.replace(editor.selection, text);
    });
    return true;
}

export function insertAtCursor(text: string): boolean {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return false;
    }

    editor.edit(editBuilder => {
        editBuilder.insert(editor.selection.active, text);
    });
    return true;
}
