import * as vscode from 'vscode';
import * as path from 'path';

export interface AttachedFile {
    name: string;
    relativePath: string;
    fsPath: string;
    languageId: string;
    content: string;
}

export class FileAccessService {
    static async resolveByName(rawName: string): Promise<AttachedFile | undefined> {
        const name = rawName.replace(/^@/, '').trim().replace(/\\/g, '/');
        if (!name) {
            return undefined;
        }

        const normalizedName = path.posix.normalize(name);
        if (path.posix.isAbsolute(name) || /^[a-zA-Z]:\//.test(name) || normalizedName === '..' || normalizedName.startsWith('../')) {
            vscode.window.showWarningMessage('Only files inside the current workspace can be granted.');
            return undefined;
        }

        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            vscode.window.showWarningMessage('Open a folder so HyperCursor can grant file access.');
            return undefined;
        }

        const root = workspaceFolder.uri;
        const directUri = vscode.Uri.joinPath(root, name);
        try {
            const stat = await vscode.workspace.fs.stat(directUri);
            if (stat.type & vscode.FileType.File) {
                return this._readAttached(directUri, workspaceFolder);
            }
        } catch {
            // not a direct relative path — search by filename
        }

        const basename = path.posix.basename(name);
        const matches = await vscode.workspace.findFiles(
            `**/${basename}`,
            '**/{node_modules,dist,.git,.hypercursor}/**',
            30
        );

        const filtered = name.includes('/')
            ? matches.filter((uri) => this._toRelative(uri, workspaceFolder).replace(/\\/g, '/').endsWith(name))
            : matches;

        if (filtered.length === 0) {
            vscode.window.showWarningMessage(`No file found matching "${name}".`);
            return undefined;
        }

        if (filtered.length === 1) {
            return this._readAttached(filtered[0], workspaceFolder);
        }

        const picked = await vscode.window.showQuickPick(
            filtered.map((uri) => ({
                label: path.basename(uri.fsPath),
                description: this._toRelative(uri, workspaceFolder),
                uri
            })),
            { placeHolder: `Multiple files match "${name}". Choose one to grant access.` }
        );

        return picked ? this._readAttached(picked.uri, workspaceFolder) : undefined;
    }

    static async applyEdit(filePath: string, content: string): Promise<boolean> {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            vscode.window.showWarningMessage('Open a folder to apply file edits.');
            return false;
        }

        const normalized = path.posix.normalize(filePath.replace(/\\/g, '/').replace(/^\/+/, ''));
        if (!normalized || normalized === '.') {
            vscode.window.showErrorMessage('Cannot apply edits without a file path.');
            return false;
        }
        const workspaceRoot = path.resolve(workspaceFolder.uri.fsPath);
        const candidatePath = path.resolve(workspaceRoot, normalized);
        const relativeCandidate = path.relative(workspaceRoot, candidatePath);
        if (relativeCandidate === '..' || relativeCandidate.startsWith(`..${path.sep}`) || path.isAbsolute(relativeCandidate)) {
            vscode.window.showErrorMessage('Cannot apply edits outside the current workspace.');
            return false;
        }

        let uri = vscode.Uri.file(candidatePath);

        try {
            await vscode.workspace.fs.stat(uri);
        } catch {
            const matches = await vscode.workspace.findFiles(
                `**/${path.posix.basename(normalized)}`,
                '**/{node_modules,dist,.git}/**',
                10
            );
            const exact = matches.find((m) => this._toRelative(m, workspaceFolder).replace(/\\/g, '/') === normalized);
            if (exact) {
                uri = exact;
            } else if (matches.length === 1) {
                uri = matches[0];
            } else {
                vscode.window.showErrorMessage(`Cannot apply edit: file not found (${filePath}). Attach it first.`);
                return false;
            }
        }

        const encoder = new TextEncoder();
        await vscode.workspace.fs.writeFile(uri, encoder.encode(content.replace(/\r?\n$/, '') + '\n'));
        const doc = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(doc, { preview: false, preserveFocus: true });
        vscode.window.showInformationMessage(`Applied edits to ${this._toRelative(uri, workspaceFolder)}`);
        return true;
    }

    static formatForPrompt(files: AttachedFile[]): string {
        if (files.length === 0) {
            return '';
        }

        return files.map((file) => (
            `Granted file access (${file.relativePath}):\n\`\`\`${file.languageId}\n${file.content}\n\`\`\``
        )).join('\n\n');
    }

    private static async _readAttached(uri: vscode.Uri, workspaceFolder: vscode.WorkspaceFolder): Promise<AttachedFile> {
        const bytes = await vscode.workspace.fs.readFile(uri);
        const content = Buffer.from(bytes).toString('utf-8');
        const doc = await vscode.workspace.openTextDocument(uri);
        return {
            name: path.basename(uri.fsPath),
            relativePath: this._toRelative(uri, workspaceFolder),
            fsPath: uri.fsPath,
            languageId: doc.languageId,
            content
        };
    }

    private static _toRelative(uri: vscode.Uri, workspaceFolder: vscode.WorkspaceFolder): string {
        return path.relative(workspaceFolder.uri.fsPath, uri.fsPath).replace(/\\/g, '/');
    }
}
