import * as vscode from 'vscode';
import * as http from 'http';
import * as https from 'https';
import { URL } from 'url';

export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface LLMConfig {
    provider: 'Ollama Native' | 'OpenAI Compatible (LM Studio / vLLM / llama.cpp)' | string;
    baseUrl: string;
    model: string;
    temperature: number;
    systemPrompt: string;
    inlineCompletionModel?: string;
}

export function getConfig(): LLMConfig {
    const config = vscode.workspace.getConfiguration('hyperCursor');
    return {
        provider: config.get<string>('provider', 'Ollama Native'),
        baseUrl: config.get<string>('baseUrl', 'http://localhost:11434').replace(/\/+$/, ''),
        model: config.get<string>('model', 'qwen2.5-coder'),
        temperature: config.get<number>('temperature', 0.2),
        systemPrompt: config.get<string>('systemPrompt', 'You are HyperCursor, an expert AI programming assistant.'),
        inlineCompletionModel: config.get<string>('inlineCompletionModel', '')
    };
}

export class LLMService {

    /**
     * Fetch list of available models from the local server
     */
    static async fetchAvailableModels(): Promise<string[]> {
        const config = getConfig();
        const isOllama = config.provider.includes('Ollama');
        const endpoint = isOllama 
            ? `${config.baseUrl}/api/tags`
            : `${config.baseUrl}/v1/models`;

        try {
            const res = await this.httpGet(endpoint);
            const data = JSON.parse(res);
            if (isOllama && data.models && Array.isArray(data.models)) {
                return data.models.map((m: any) => m.name || m.model);
            } else if (data.data && Array.isArray(data.data)) {
                return data.data.map((m: any) => m.id);
            }
            return [config.model];
        } catch (err) {
            console.error('Failed to fetch models:', err);
            return [config.model];
        }
    }

    /**
     * Stream chat completion tokens from local LLM
     */
    static async streamChat(
        messages: ChatMessage[],
        onChunk: (chunk: string) => void,
        onDone: () => void,
        onError: (err: Error) => void,
        cancellationToken?: vscode.CancellationToken
    ): Promise<void> {
        const config = getConfig();
        const isOllama = config.provider.includes('Ollama');

        const allMessages: ChatMessage[] = [];
        if (config.systemPrompt) {
            allMessages.push({ role: 'system', content: config.systemPrompt });
        }
        allMessages.push(...messages);

        if (isOllama) {
            const url = `${config.baseUrl}/api/chat`;
            const payload = JSON.stringify({
                model: config.model,
                messages: allMessages,
                stream: true,
                options: {
                    temperature: config.temperature
                }
            });

            this.postStream(url, payload, (dataStr) => {
                const lines = dataStr.split('\n').filter(l => l.trim().length > 0);
                for (const line of lines) {
                    try {
                        const parsed = JSON.parse(line);
                        if (parsed.message?.content) {
                            onChunk(parsed.message.content);
                        }
                    } catch (e) {
                        // ignore partial JSON lines
                    }
                }
            }, onDone, onError, cancellationToken);

        } else {
            // OpenAI Compatible API
            const url = `${config.baseUrl}/v1/chat/completions`;
            const payload = JSON.stringify({
                model: config.model,
                messages: allMessages,
                temperature: config.temperature,
                stream: true
            });

            let buffer = '';
            this.postStream(url, payload, (dataStr) => {
                buffer += dataStr;
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; // Keep incomplete line in buffer

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('data: ')) {
                        const jsonStr = trimmed.replace(/^data:\s*/, '');
                        if (jsonStr === '[DONE]') {
                            continue;
                        }
                        try {
                            const parsed = JSON.parse(jsonStr);
                            const content = parsed.choices?.[0]?.delta?.content;
                            if (content) {
                                onChunk(content);
                            }
                        } catch (e) {
                            // ignore partial JSON line
                        }
                    }
                }
            }, onDone, onError, cancellationToken);
        }
    }

    /**
     * Non-streaming quick completion for inline ghost text / edit actions
     */
    static async getQuickCompletion(prompt: string, maxTokens: number = 256): Promise<string> {
        const config = getConfig();
        const isOllama = config.provider.includes('Ollama');
        const activeModel = config.inlineCompletionModel || config.model;

        if (isOllama) {
            const url = `${config.baseUrl}/api/generate`;
            const payload = JSON.stringify({
                model: activeModel,
                prompt,
                stream: false,
                options: {
                    temperature: 0.1,
                    num_predict: maxTokens
                }
            });
            const res = await this.httpPost(url, payload);
            const parsed = JSON.parse(res);
            return parsed.response || '';
        } else {
            const url = `${config.baseUrl}/v1/completions`;
            const payload = JSON.stringify({
                model: activeModel,
                prompt,
                max_tokens: maxTokens,
                temperature: 0.1
            });
            const res = await this.httpPost(url, payload);
            const parsed = JSON.parse(res);
            return parsed.choices?.[0]?.text || '';
        }
    }

    private static httpGet(urlStr: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const parsedUrl = new URL(urlStr);
            const lib = parsedUrl.protocol === 'https:' ? https : http;
            const req = lib.get(parsedUrl, { timeout: 5000 }, (res) => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(body);
                    } else {
                        reject(new Error(`HTTP ${res.statusCode}: ${body}`));
                    }
                });
            });
            req.on('error', reject);
            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Request timed out'));
            });
        });
    }

    private static httpPost(urlStr: string, bodyData: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const parsedUrl = new URL(urlStr);
            const lib = parsedUrl.protocol === 'https:' ? https : http;
            const req = lib.request(parsedUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(bodyData)
                },
                timeout: 30000
            }, (res) => {
                let responseBody = '';
                res.on('data', chunk => responseBody += chunk);
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(responseBody);
                    } else {
                        reject(new Error(`HTTP ${res.statusCode}: ${responseBody}`));
                    }
                });
            });

            req.on('error', reject);
            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Request timed out'));
            });
            req.write(bodyData);
            req.end();
        });
    }

    private static postStream(
        urlStr: string,
        bodyData: string,
        onData: (chunkStr: string) => void,
        onDone: () => void,
        onError: (err: Error) => void,
        cancellationToken?: vscode.CancellationToken
    ) {
        const parsedUrl = new URL(urlStr);
        const lib = parsedUrl.protocol === 'https:' ? https : http;

        const req = lib.request(parsedUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(bodyData)
            }
        }, (res) => {
            if (res.statusCode && (res.statusCode < 200 || res.statusCode >= 300)) {
                let errBody = '';
                res.on('data', c => errBody += c);
                res.on('end', () => onError(new Error(`HTTP ${res.statusCode}: ${errBody}`)));
                return;
            }

            res.setEncoding('utf8');
            res.on('data', (chunk: string) => {
                onData(chunk);
            });

            res.on('end', () => {
                onDone();
            });

            res.on('error', (err) => {
                onError(err);
            });
        });

        if (cancellationToken) {
            cancellationToken.onCancellationRequested(() => {
                req.destroy();
                onError(new Error('User cancelled the request'));
            });
        }

        req.on('error', (err) => onError(err));
        req.write(bodyData);
        req.end();
    }
}
