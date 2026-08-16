import * as vscode from 'vscode';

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
            const res = await fetch(endpoint);
            if (!res.ok) {
                return [config.model];
            }
            const data: any = await res.json();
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

        const controller = new AbortController();
        if (cancellationToken) {
            cancellationToken.onCancellationRequested(() => controller.abort());
        }

        const url = isOllama 
            ? `${config.baseUrl}/api/chat`
            : `${config.baseUrl}/v1/chat/completions`;

        const payload = isOllama
            ? {
                model: config.model,
                messages: allMessages,
                stream: true,
                options: { temperature: config.temperature }
              }
            : {
                model: config.model,
                messages: allMessages,
                temperature: config.temperature,
                stream: true
              };

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            if (!response.ok) {
                const text = await response.text();
                onError(new Error(`Server error (${response.status}): ${text}`));
                return;
            }

            if (!response.body) {
                onError(new Error('No response body received from server'));
                return;
            }

            const reader = (response.body as any).getReader();
            const decoder = new TextDecoder('utf-8');
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; // Keep trailing incomplete line in buffer

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed) continue;

                    if (isOllama) {
                        try {
                            const parsed = JSON.parse(trimmed);
                            if (parsed.message?.content) {
                                onChunk(parsed.message.content);
                            }
                        } catch (e) {
                            // ignore malformed JSON chunk
                        }
                    } else {
                        // OpenAI format
                        if (trimmed.startsWith('data: ')) {
                            const jsonStr = trimmed.replace(/^data:\s*/, '');
                            if (jsonStr === '[DONE]') continue;
                            try {
                                const parsed = JSON.parse(jsonStr);
                                const content = parsed.choices?.[0]?.delta?.content;
                                if (content) onChunk(content);
                            } catch (e) {
                                // ignore
                            }
                        }
                    }
                }
            }

            // Flush remaining buffer if any
            if (buffer.trim()) {
                if (isOllama) {
                    try {
                        const parsed = JSON.parse(buffer.trim());
                        if (parsed.message?.content) onChunk(parsed.message.content);
                    } catch (e) {}
                }
            }

            onDone();

        } catch (err: any) {
            if (err.name === 'AbortError') {
                onError(new Error('Request cancelled'));
            } else {
                onError(err);
            }
        }
    }

    /**
     * Non-streaming quick completion for inline ghost text / edit actions
     */
    static async getQuickCompletion(prompt: string, maxTokens: number = 32): Promise<string> {
        const config = getConfig();
        const isOllama = config.provider.includes('Ollama');
        const activeModel = config.inlineCompletionModel || config.model;

        if (isOllama) {
            const url = `${config.baseUrl}/api/generate`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: activeModel,
                    prompt,
                    stream: false,
                    options: {
                        temperature: 0.1,
                        num_predict: maxTokens,
                        stop: ["\n"]
                    }
                })
            });
            const data: any = await res.json();
            return data.response || '';
        } else {
            const url = `${config.baseUrl}/v1/completions`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: activeModel,
                    prompt,
                    max_tokens: maxTokens,
                    temperature: 0.1,
                    stop: ["\n"]
                })
            });
            const data: any = await res.json();
            return data.choices?.[0]?.text || '';
        }
    }
}
