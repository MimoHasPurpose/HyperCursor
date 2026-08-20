# HyperCursor: Multi-Model Routing Plan

This document describes a future multi-model routing system for HyperCursor. It is a design proposal, not a list of features that are already implemented.

## Goal

Use different local models for different tasks:

- General chat and planning
- Security review
- Terminal and build-error diagnosis
- Refactoring and code updates
- Fast inline completions

Routing should remain compatible with Ollama and OpenAI-compatible local servers.

## Current architecture

HyperCursor currently has:

- `LLMService` for Ollama and OpenAI-compatible requests
- Plan and Code modes with separate models and prompts
- A dedicated inline-completion model option
- Streaming chat responses
- File attachments and active-editor context
- Inline editing and code actions

The existing mode-specific model selection is the first stage of routing. A task router can be added without replacing the current chat provider.

## Proposed task types

```ts
export type TaskType =
    | 'generalChat'
    | 'securityAudit'
    | 'terminalDebug'
    | 'refactor'
    | 'inlineCompletion';
```

Each task type should have a model setting and a focused system prompt. If a task-specific model is not configured, the router should fall back to the active Code model.

## Proposed settings

Add these settings under the existing `hyperCursor` configuration namespace:

| Setting | Example default | Purpose |
| --- | --- | --- |
| `hyperCursor.securityModel` | `deepseek-r1` | Security reviews and vulnerability analysis |
| `hyperCursor.terminalModel` | `qwen2.5-coder` | Build, test, and shell error diagnosis |
| `hyperCursor.refactorModel` | `qwen2.5-coder` | Refactoring and migration tasks |
| `hyperCursor.inlineCompletionModel` | Empty | Optional fast model for ghost text |

The router should log the selected task and model to the existing debug output channel, without logging source code or secrets.

## Proposed router interface

```ts
export interface RoutedTask {
    type: TaskType;
    prompt: string;
    model: string;
    systemPrompt: string;
}

export class LLMRouter {
    static createTask(type: TaskType, prompt: string): RoutedTask {
        // Resolve the configured model and task-specific system prompt.
        // Fall back to the active Code model when necessary.
        throw new Error('Not implemented');
    }
}
```

The router should remain a small policy layer. Request streaming, cancellation, retries, and provider-specific HTTP behavior should continue to live in `LLMService`.

## Workflows

### Security review

Add a command that sends the selected code or active file to a security-focused model. The response should identify:

1. The vulnerable code and its location
2. The vulnerability category and severity
3. Why the vulnerability exists
4. A safe remediation
5. Tests that prevent regression

The command must not automatically apply a security patch. It should show the proposed change for review first.

### Terminal and build-error diagnosis

When a task fails, let the user send terminal output to HyperCursor. The first version should use explicit user selection or pasted output rather than attempting to read arbitrary terminal buffers.

Any future automatic terminal integration must:

- Ask before running commands
- Display the exact command and working directory
- Never expose environment variables or secrets to the model
- Allow commands to be denied or cancelled

### Refactoring and migration

Use the refactoring model for selected code, deprecated API checks, and framework migrations. Changes should be returned as a reviewable diff or a complete file only when the file has been explicitly granted.

### Inline completion

Keep inline completions on a smaller, faster model. The prompt should contain only the minimum surrounding code needed for the completion, and requests should be cancelled when the document changes.

## Security and privacy requirements

- Keep all requests local unless the user explicitly configures a remote endpoint.
- Do not send ungranted files.
- Redact likely secrets before sending logs or configuration files.
- Require confirmation before file writes or command execution.
- Keep task routing and model selection visible in settings or the status bar.

## Implementation order

1. Add task types and model settings.
2. Add `LLMRouter` as a thin layer over `LLMService`.
3. Route the existing context-menu commands.
4. Add an explicit terminal-error workflow.
5. Add tests for fallback models, cancellation, and prompt construction.
6. Add reviewable diffs before enabling automatic file application.
