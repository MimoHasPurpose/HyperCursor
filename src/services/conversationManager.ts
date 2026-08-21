import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { ChatMessage } from './llmService';

export interface ConversationMetadata {
    id: string;
    filename: string;
    timestamp: number;
    mode: 'plan' | 'code';
    messageCount: number;
    preview: string;
}

export class ConversationManager {
    private static conversationsDir: string | null = null;

    /** Conversations are stored inside the currently opened project workspace. */
    static initialize(): string | null {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) return null;

        const expectedDir = path.join(workspaceFolder.uri.fsPath, '.hypercursor', 'conversations');
        if (this.conversationsDir === expectedDir && fs.existsSync(expectedDir)) return expectedDir;
        this.conversationsDir = expectedDir;
        if (!fs.existsSync(this.conversationsDir)) {
            fs.mkdirSync(this.conversationsDir, { recursive: true });
        }
        return this.conversationsDir;
    }

    static async saveConversation(
        messages: ChatMessage[],
        mode: 'plan' | 'code',
        conversationId?: string
    ): Promise<string> {
        const config = vscode.workspace.getConfiguration('hyperCursor');
        if (!config.get<boolean>('saveConversations', true)) return '';

        if (!this.conversationsDir) this.initialize();
        if (!this.conversationsDir) return '';

        const id = conversationId || this.generateId();
        const timestamp = Date.now();
        const filename = `${id}.md`;
        const filepath = path.join(this.conversationsDir, filename);
        const markdown = this.toMarkdown(id, mode, timestamp, messages);

        try {
            fs.writeFileSync(filepath, markdown, 'utf-8');
            const legacyPath = path.join(this.conversationsDir, `${id}.json`);
            if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);
            return id;
        } catch (error) {
            console.error('Failed to save conversation:', error);
            return '';
        }
    }

    static async loadConversation(filename: string): Promise<ChatMessage[]> {
        if (!this.conversationsDir) return [];
        try {
            const content = fs.readFileSync(path.join(this.conversationsDir, filename), 'utf-8');
            return filename.endsWith('.md') ? this.fromMarkdown(content) : this.fromLegacyJson(content);
        } catch (error) {
            console.error('Failed to load conversation:', error);
            return [];
        }
    }

    static async listConversations(): Promise<ConversationMetadata[]> {
        if (!this.conversationsDir || !fs.existsSync(this.conversationsDir)) return [];

        try {
            const files = fs.readdirSync(this.conversationsDir)
                .filter((file) => file.endsWith('.md') || file.endsWith('.json'))
                .sort()
                .reverse();
            const conversations: ConversationMetadata[] = [];

            for (const file of files) {
                try {
                    const content = fs.readFileSync(path.join(this.conversationsDir, file), 'utf-8');
                    const metadata = file.endsWith('.md')
                        ? this.readMarkdownMetadata(content)
                        : this.readLegacyMetadata(content);
                    const messages = file.endsWith('.md') ? this.fromMarkdown(content) : this.fromLegacyJson(content);
                    const firstUser = messages.find((message) => message.role === 'user');
                    conversations.push({
                        id: metadata.id || path.basename(file, path.extname(file)),
                        filename: file,
                        timestamp: metadata.timestamp || fs.statSync(path.join(this.conversationsDir!, file)).mtimeMs,
                        mode: metadata.mode === 'plan' ? 'plan' : 'code',
                        messageCount: messages.length,
                        preview: firstUser?.content.substring(0, 100) || 'Empty conversation'
                    });
                } catch {
                    // Ignore malformed conversation files.
                }
            }
            conversations.sort((a, b) => b.timestamp - a.timestamp);
            return conversations;
        } catch (error) {
            console.error('Failed to list conversations:', error);
            return [];
        }
    }

    static async deleteConversation(id: string): Promise<boolean> {
        if (!this.conversationsDir) return false;
        try {
            for (const file of fs.readdirSync(this.conversationsDir)) {
                if (file.startsWith(id) && (file.endsWith('.md') || file.endsWith('.json'))) {
                    fs.unlinkSync(path.join(this.conversationsDir, file));
                }
            }
            return true;
        } catch (error) {
            console.error('Failed to delete conversation:', error);
            return false;
        }
    }

    static async exportAsMarkdown(id: string): Promise<string | null> {
        if (!this.conversationsDir) return null;
        const conversation = (await this.listConversations()).find((item) => item.id === id);
        if (!conversation) return null;
        return path.join(this.conversationsDir, conversation.filename);
    }

    private static getStickerFileName(): string {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) return 'spongebob.gif';
        const mediaDir = path.join(workspaceFolder.uri.fsPath, 'media');
        try {
            if (fs.existsSync(mediaDir)) {
                const files = fs.readdirSync(mediaDir);
                const match = files.find((f) => /\.(gif|png|jpg|jpeg|webp)$/i.test(f) && f !== 'logo.svg');
                if (match) return match;
            }
        } catch {}
        return 'spongebob.gif';
    }

    private static toMarkdown(id: string, mode: 'plan' | 'code', timestamp: number, messages: ChatMessage[]): string {
        const visibleMessages = messages.filter((message) => message.role !== 'system');
        const stickerFile = this.getStickerFileName();
        let markdown = `---\nid: ${id}\nmode: ${mode}\ntimestamp: ${timestamp}\nmessageCount: ${visibleMessages.length}\n---\n\n`;
        markdown += `<img src="../../media/${stickerFile}" align="right" width="110" style="float: right; margin-top: -12px; margin-bottom: 10px; margin-left: 10px;" alt="Sticker" />\n\n`;
        markdown += `# HyperCursor Conversation\n\n`;
        markdown += `**Mode:** ${mode}\n\n**Date:** ${new Date(timestamp).toLocaleString()}\n\n---\n\n`;

        for (const message of visibleMessages) {
            const role = message.role === 'user' ? 'User' : 'Assistant';
            markdown += `## ${role}\n\n${message.content}\n\n---\n\n`;
        }
        return markdown;
    }

    private static fromMarkdown(content: string): ChatMessage[] {
        const messages: ChatMessage[] = [];
        const matches = [...content.matchAll(/^## (User|Assistant)\s*$/gm)];
        for (let i = 0; i < matches.length; i++) {
            const match = matches[i];
            const start = (match.index || 0) + match[0].length;
            const end = i + 1 < matches.length ? (matches[i + 1].index || content.length) : content.length;
            const message = content.slice(start, end).replace(/^\s+|\s+$/g, '').replace(/\n---\s*$/g, '').trim();
            messages.push({ role: match[1].toLowerCase() as 'user' | 'assistant', content: message });
        }
        return messages;
    }

    private static readMarkdownMetadata(content: string): Partial<ConversationMetadata> {
        const header = content.match(/^---\n([\s\S]*?)\n---/);
        const values: Record<string, string> = {};
        for (const line of (header?.[1] || '').split('\n')) {
            const separator = line.indexOf(':');
            if (separator > 0) values[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
        }
        return { id: values.id, mode: values.mode === 'plan' ? 'plan' : 'code', timestamp: Number(values.timestamp) };
    }

    private static fromLegacyJson(content: string): ChatMessage[] {
        try { return JSON.parse(content).messages || []; } catch { return []; }
    }

    private static readLegacyMetadata(content: string): Partial<ConversationMetadata> {
        try {
            const data = JSON.parse(content);
            return { id: data.id, mode: data.mode, timestamp: data.timestamp };
        } catch { return {}; }
    }

    private static generateId(): string {
        if (!this.conversationsDir || !fs.existsSync(this.conversationsDir)) {
            return 'conv1';
        }

        try {
            const files = fs.readdirSync(this.conversationsDir);
            let maxIndex = 0;
            for (const file of files) {
                const match = file.match(/^conv_?(\d+)\.(md|json)$/i);
                if (match) {
                    const num = parseInt(match[1], 10);
                    if (!isNaN(num) && num > maxIndex) {
                        maxIndex = num;
                    }
                }
            }
            return `conv${maxIndex + 1}`;
        } catch {
            return 'conv1';
        }
    }
}
