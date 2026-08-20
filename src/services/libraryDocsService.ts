import * as vscode from 'vscode';

interface LibraryDocs {
    name: string;
    url: string;
    matches: RegExp[];
}

const LIBRARIES: LibraryDocs[] = [
    {
        name: 'NumPy',
        url: 'https://numpy.org/doc/stable/reference/index.html',
        matches: [/\bimport\s+numpy\b/i, /\bfrom\s+numpy\b/i, /\bnp\./i]
    },
    {
        name: 'Pandas',
        url: 'https://pandas.pydata.org/docs/',
        matches: [/\bimport\s+pandas\b/i, /\bfrom\s+pandas\b/i, /\bpd\./i]
    },
    {
        name: 'React',
        url: 'https://react.dev/reference/react',
        matches: [/\bfrom\s+["']react["']/i, /\brequire\(["']react["']\)/i]
    }
];

export class LibraryDocsService {
    static detectLibrary(source: string): LibraryDocs | undefined {
        return LIBRARIES.find((library) => library.matches.some((pattern) => pattern.test(source)));
    }

    static findLibrary(name: string): LibraryDocs | undefined {
        return LIBRARIES.find((library) => library.name.toLowerCase() === name.trim().toLowerCase());
    }

    static async download(library: LibraryDocs): Promise<string> {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        try {
            const response = await fetch(library.url, {
                signal: controller.signal,
                headers: { 'User-Agent': 'HyperCursor VS Code extension' }
            });
            if (!response.ok) {
                throw new Error(`Documentation request failed (${response.status})`);
            }

            const html = await response.text();
            const text = html
                .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/&nbsp;/gi, ' ')
                .replace(/&amp;/gi, '&')
                .replace(/&#39;/gi, "'")
                .replace(/&quot;/gi, '"')
                .replace(/\s+/g, ' ')
                .trim();

            if (!text) throw new Error('Documentation page returned no readable text');
            return text.slice(0, 30000);
        } finally {
            clearTimeout(timeout);
        }
    }

    static async summarizeForActiveFile(
        sendToModel: (prompt: string) => void
    ) {
        const editor = vscode.window.activeTextEditor;
        const source = editor?.document.getText() || '';
        const detected = this.detectLibrary(source);
        const defaultName = detected?.name || 'NumPy';
        const name = await vscode.window.showInputBox({
            prompt: 'Which library documentation should HyperCursor fetch?',
            value: defaultName,
            placeHolder: 'NumPy, Pandas, or React'
        });
        if (!name) return;

        const library = this.findLibrary(name);
        if (!library) {
            vscode.window.showErrorMessage('Supported libraries: NumPy, Pandas, and React.');
            return;
        }

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Fetching ${library.name} documentation...` },
            async () => {
                try {
                    const docs = await this.download(library);
                    sendToModel(`Summarize the official ${library.name} documentation below for a developer working in this project. Focus on the most useful APIs, common patterns, correct examples, and important gotchas. Keep the answer practical and concise. Mention that the source is ${library.url}.\n\nDOCUMENTATION:\n${docs}`);
                } catch (error: any) {
                    vscode.window.showErrorMessage(`Could not fetch ${library.name} documentation: ${error.message || 'unknown error'}`);
                }
            }
        );
    }
}
