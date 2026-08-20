import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

interface IndexedFile {
    relativePath: string;
    content: string;
}

export class CodebaseIndexService {
    private static files: IndexedFile[] = [];
    private static workspaceRoot: string | null = null;
    private static indexed = false;
    private static readonly stopWords = new Set([
        'the', 'and', 'this', 'that', 'with', 'from', 'your', 'you', 'are', 'for',
        'can', 'could', 'please', 'into', 'what', 'how', 'why', 'file', 'code'
    ]);

    private static readonly ignoredDirectories = new Set([
        '.git', '.hypercursor', 'node_modules', 'dist', 'build', 'out',
        '.next', '.venv', 'venv', '__pycache__', 'coverage'
    ]);
    private static readonly textExtensions = new Set([
        '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.java', '.go',
        '.rs', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.rb', '.swift',
        '.kt', '.json', '.md', '.yaml', '.yml', '.toml', '.xml', '.html',
        '.css', '.scss', '.less', '.sql', '.sh', '.ps1', '.txt'
    ]);

    static async rebuild(): Promise<number> {
        const folder = vscode.workspace.workspaceFolders?.[0];
        if (!folder) return 0;

        this.workspaceRoot = folder.uri.fsPath;
        this.files = [];
        this.walk(this.workspaceRoot);
        this.indexed = true;
        return this.files.length;
    }

    static async getRelevantContext(query: string): Promise<string> {
        const currentRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || null;
        if (!this.indexed || this.workspaceRoot !== currentRoot) await this.rebuild();
        if (!query.trim() || this.files.length === 0) return '';

        const terms = query.toLowerCase().split(/[^a-z0-9_./-]+/)
            .filter((term) => term.length > 2 && !this.stopWords.has(term));
        const ranked = this.files.map((file) => {
            const haystack = `${file.relativePath}\n${file.content}`.toLowerCase();
            const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
            return { file, score };
        }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);

        if (ranked.length === 0) return '';
        let remaining = 12000;
        const sections: string[] = [];
        for (const item of ranked) {
            if (remaining <= 0) break;
            const content = item.file.content.slice(0, Math.min(3000, remaining));
            sections.push(`### ${item.file.relativePath}\n${content}`);
            remaining -= content.length;
        }
        return `\n\nCODEBASE INDEX CONTEXT\nRelevant indexed files for this request:\n\n${sections.join('\n\n')}`;
    }

    private static walk(directory: string) {
        if (this.files.length >= 5000) return;
        let entries: fs.Dirent[] = [];
        try { entries = fs.readdirSync(directory, { withFileTypes: true }); } catch { return; }

        for (const entry of entries) {
            if (this.files.length >= 5000) return;
            if (entry.name.startsWith('.') && entry.name !== '.env.example') continue;
            if (entry.isDirectory() && this.ignoredDirectories.has(entry.name)) continue;
            const fullPath = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                this.walk(fullPath);
            } else if (entry.isFile() && this.textExtensions.has(path.extname(entry.name).toLowerCase())) {
                try {
                    const stat = fs.statSync(fullPath);
                    if (stat.size > 250000) continue;
                    const content = fs.readFileSync(fullPath, 'utf8');
                    if (content.includes('\0')) continue;
                    this.files.push({
                        relativePath: path.relative(this.workspaceRoot!, fullPath),
                        content
                    });
                } catch { /* Ignore files that cannot be read. */ }
            }
        }
    }
}
