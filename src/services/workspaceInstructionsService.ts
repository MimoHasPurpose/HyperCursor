import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

/** Loads common project instruction files used by modern coding agents. */
export class WorkspaceInstructionsService {
    private static readonly rootFiles = [
        'AGENTS.md',
        'CLAUDE.md',
        'GEMINI.md',
        '.cursorrules',
        '.cursor/rules/index.mdc',
        '.codex/instructions.md'
    ];

    static load(): string {
        const folder = vscode.workspace.workspaceFolders?.[0];
        if (!folder) return '';

        const root = folder.uri.fsPath;
        const files = this.rootFiles.map((file) => path.join(root, file));
        const steeringDir = path.join(root, '.kiro', 'steering');
        if (fs.existsSync(steeringDir)) {
            for (const file of fs.readdirSync(steeringDir)) {
                if (file.toLowerCase().endsWith('.md')) {
                    files.push(path.join(steeringDir, file));
                }
            }
        }

        const sections: string[] = [];
        let totalLength = 0;
        for (const file of files) {
            try {
                if (!fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
                const content = fs.readFileSync(file, 'utf8').trim();
                if (!content) continue;
                const remaining = 24000 - totalLength;
                if (remaining <= 0) break;
                const clipped = content.slice(0, remaining);
                sections.push(`## ${path.relative(root, file)}\n${clipped}`);
                totalLength += clipped.length;
            } catch {
                // Ignore unreadable optional instruction files.
            }
        }

        return sections.length
            ? `\n\nPROJECT INSTRUCTIONS\nFollow these repository instructions when answering or editing:\n\n${sections.join('\n\n')}`
            : '';
    }
}
