"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/extension.ts
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate,
  deactivate: () => deactivate
});
module.exports = __toCommonJS(extension_exports);
var vscode11 = __toESM(require("vscode"));

// src/providers/chatViewProvider.ts
var vscode7 = __toESM(require("vscode"));

// src/services/llmService.ts
var vscode = __toESM(require("vscode"));
var fetchWithTimeout = async (input, init = {}, timeoutMs = 15e3) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
};
function getConfig() {
  const config = vscode.workspace.getConfiguration("hyperCursor");
  const model = config.get("model", "qwen2.5-coder");
  return {
    provider: config.get("provider", "Ollama Native"),
    baseUrl: config.get("baseUrl", "http://localhost:11434").replace(/\/+$/, ""),
    model,
    planModeModel: config.get("planModeModel", "") || model,
    codeModeModel: config.get("codeModeModel", "") || model,
    temperature: config.get("temperature", 0.2),
    systemPrompt: config.get("systemPrompt", "You are HyperCursor, an expert AI programming assistant."),
    planModeSystemPrompt: config.get("planModeSystemPrompt", "You are HyperCursor in Plan Mode. Focus on architecture, design patterns, project structure, and high-level planning."),
    codeModeSystemPrompt: config.get("codeModeSystemPrompt", "You are HyperCursor in Code Mode. Focus on writing clean, efficient, and correct code."),
    inlineCompletionModel: config.get("inlineCompletionModel", "")
  };
}
function getModeRuntime(mode) {
  const config = getConfig();
  if (mode === "plan") {
    return { model: config.planModeModel, systemPrompt: config.planModeSystemPrompt };
  }
  return { model: config.codeModeModel, systemPrompt: config.codeModeSystemPrompt };
}
var LLMService = class {
  /**
   * Fetch list of available models from the local server
   */
  static async fetchAvailableModels() {
    const config = getConfig();
    const isOllama = config.provider.includes("Ollama");
    const endpoint = isOllama ? `${config.baseUrl}/api/tags` : `${config.baseUrl}/v1/models`;
    try {
      const res = await fetchWithTimeout(endpoint, {}, 5e3);
      if (!res.ok) {
        return [config.model];
      }
      const data = await res.json();
      if (isOllama && data.models && Array.isArray(data.models)) {
        return data.models.map((m) => m.name || m.model);
      } else if (data.data && Array.isArray(data.data)) {
        return data.data.map((m) => m.id);
      }
      return [config.model];
    } catch (err) {
      console.error("Failed to fetch models:", err);
      return [config.model];
    }
  }
  /**
   * Stream chat completion tokens from local LLM
   */
  static async streamChat(messages, onChunk, onDone, onError, cancellationToken, options) {
    const config = getConfig();
    const isOllama = config.provider.includes("Ollama");
    const model = options?.model || config.model;
    const systemPrompt = options?.systemPrompt ?? config.systemPrompt;
    const allMessages = [];
    if (systemPrompt) {
      allMessages.push({ role: "system", content: systemPrompt });
    }
    allMessages.push(...messages);
    const controller = new AbortController();
    if (cancellationToken) {
      cancellationToken.onCancellationRequested(() => controller.abort());
    }
    const url = isOllama ? `${config.baseUrl}/api/chat` : `${config.baseUrl}/v1/chat/completions`;
    const payload = isOllama ? {
      model,
      messages: allMessages,
      stream: true,
      options: { temperature: config.temperature }
    } : {
      model,
      messages: allMessages,
      temperature: config.temperature,
      stream: true
    };
    let timeout;
    try {
      timeout = setTimeout(() => controller.abort(), 12e4);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!response.ok) {
        const text = await response.text();
        onError(new Error(`Server error (${response.status}): ${text}`));
        return;
      }
      if (!response.body) {
        onError(new Error("No response body received from server"));
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done)
          break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed)
            continue;
          if (isOllama) {
            try {
              const parsed = JSON.parse(trimmed);
              if (parsed.message?.content) {
                onChunk(parsed.message.content);
              }
            } catch (e) {
            }
          } else {
            if (trimmed.startsWith("data: ")) {
              const jsonStr = trimmed.replace(/^data:\s*/, "");
              if (jsonStr === "[DONE]")
                continue;
              try {
                const parsed = JSON.parse(jsonStr);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content)
                  onChunk(content);
              } catch (e) {
              }
            }
          }
        }
      }
      if (buffer.trim()) {
        if (isOllama) {
          try {
            const parsed = JSON.parse(buffer.trim());
            if (parsed.message?.content)
              onChunk(parsed.message.content);
          } catch (e) {
          }
        }
      }
      await onDone();
    } catch (err) {
      if (err.name === "AbortError") {
        onError(new Error("Request cancelled"));
      } else {
        onError(err);
      }
    } finally {
      if (timeout)
        clearTimeout(timeout);
    }
  }
  /**
   * Non-streaming quick completion for inline ghost text / edit actions
   */
  static async getQuickCompletion(prompt, maxTokens = 32) {
    const config = getConfig();
    const isOllama = config.provider.includes("Ollama");
    const activeModel = config.inlineCompletionModel || config.model;
    if (isOllama) {
      const url = `${config.baseUrl}/api/generate`;
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      if (!res.ok)
        throw new Error(`Completion server error (${res.status})`);
      const data = await res.json();
      return data.response || "";
    } else {
      const url = `${config.baseUrl}/v1/completions`;
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: activeModel,
          prompt,
          max_tokens: maxTokens,
          temperature: 0.1,
          stop: ["\n"]
        })
      });
      if (!res.ok)
        throw new Error(`Completion server error (${res.status})`);
      const data = await res.json();
      return data.choices?.[0]?.text || "";
    }
  }
};

// src/utils/editorUtils.ts
var vscode2 = __toESM(require("vscode"));
var path = __toESM(require("path"));
function getActiveEditorContext() {
  const editor = vscode2.window.activeTextEditor;
  if (!editor) {
    return null;
  }
  const document = editor.document;
  const workspaceFolder = vscode2.workspace.getWorkspaceFolder(document.uri);
  const selection = editor.selection;
  const selectedText = document.getText(selection);
  const fullCode = document.getText();
  const cursorLine = selection.active.line;
  const cursorColumn = selection.active.character;
  return {
    filename: workspaceFolder ? path.relative(workspaceFolder.uri.fsPath, document.uri.fsPath).replace(/\\/g, "/") : document.fileName,
    languageId: document.languageId,
    selectedText,
    fullCode,
    cursorLine,
    cursorColumn
  };
}
async function replaceSelection(text) {
  const editor = vscode2.window.activeTextEditor;
  if (!editor) {
    return false;
  }
  return editor.edit((editBuilder) => {
    editBuilder.replace(editor.selection, text);
  });
}
async function insertAtCursor(text) {
  const editor = vscode2.window.activeTextEditor;
  if (!editor) {
    return false;
  }
  return editor.edit((editBuilder) => {
    editBuilder.insert(editor.selection.active, text);
  });
}

// src/services/conversationManager.ts
var vscode3 = __toESM(require("vscode"));
var fs = __toESM(require("fs"));
var path2 = __toESM(require("path"));
var ConversationManager = class {
  static conversationsDir = null;
  /** Conversations are stored inside the currently opened project workspace. */
  static initialize() {
    const workspaceFolder = vscode3.workspace.workspaceFolders?.[0];
    if (!workspaceFolder)
      return null;
    const expectedDir = path2.join(workspaceFolder.uri.fsPath, ".hypercursor", "conversations");
    if (this.conversationsDir === expectedDir && fs.existsSync(expectedDir))
      return expectedDir;
    this.conversationsDir = expectedDir;
    if (!fs.existsSync(this.conversationsDir)) {
      fs.mkdirSync(this.conversationsDir, { recursive: true });
    }
    return this.conversationsDir;
  }
  static async saveConversation(messages, mode, conversationId) {
    const config = vscode3.workspace.getConfiguration("hyperCursor");
    if (!config.get("saveConversations", true))
      return "";
    if (!this.conversationsDir)
      this.initialize();
    if (!this.conversationsDir)
      return "";
    const id = conversationId || this.generateId();
    const timestamp = Date.now();
    const filename = `${id}.md`;
    const filepath = path2.join(this.conversationsDir, filename);
    const markdown = this.toMarkdown(id, mode, timestamp, messages);
    try {
      fs.writeFileSync(filepath, markdown, "utf-8");
      const legacyPath = path2.join(this.conversationsDir, `${id}.json`);
      if (fs.existsSync(legacyPath))
        fs.unlinkSync(legacyPath);
      return id;
    } catch (error) {
      console.error("Failed to save conversation:", error);
      return "";
    }
  }
  static async loadConversation(filename) {
    if (!this.conversationsDir)
      return [];
    try {
      const content = fs.readFileSync(path2.join(this.conversationsDir, filename), "utf-8");
      return filename.endsWith(".md") ? this.fromMarkdown(content) : this.fromLegacyJson(content);
    } catch (error) {
      console.error("Failed to load conversation:", error);
      return [];
    }
  }
  static async listConversations() {
    if (!this.conversationsDir || !fs.existsSync(this.conversationsDir))
      return [];
    try {
      const files = fs.readdirSync(this.conversationsDir).filter((file) => file.endsWith(".md") || file.endsWith(".json")).sort().reverse();
      const conversations = [];
      for (const file of files) {
        try {
          const content = fs.readFileSync(path2.join(this.conversationsDir, file), "utf-8");
          const metadata = file.endsWith(".md") ? this.readMarkdownMetadata(content) : this.readLegacyMetadata(content);
          const messages = file.endsWith(".md") ? this.fromMarkdown(content) : this.fromLegacyJson(content);
          const firstUser = messages.find((message) => message.role === "user");
          conversations.push({
            id: metadata.id || path2.basename(file, path2.extname(file)),
            filename: file,
            timestamp: metadata.timestamp || fs.statSync(path2.join(this.conversationsDir, file)).mtimeMs,
            mode: metadata.mode === "plan" ? "plan" : "code",
            messageCount: messages.length,
            preview: firstUser?.content.substring(0, 100) || "Empty conversation"
          });
        } catch {
        }
      }
      return conversations;
    } catch (error) {
      console.error("Failed to list conversations:", error);
      return [];
    }
  }
  static async deleteConversation(id) {
    if (!this.conversationsDir)
      return false;
    try {
      for (const file of fs.readdirSync(this.conversationsDir)) {
        if (file.startsWith(id) && (file.endsWith(".md") || file.endsWith(".json"))) {
          fs.unlinkSync(path2.join(this.conversationsDir, file));
        }
      }
      return true;
    } catch (error) {
      console.error("Failed to delete conversation:", error);
      return false;
    }
  }
  static async exportAsMarkdown(id) {
    if (!this.conversationsDir)
      return null;
    const conversation = (await this.listConversations()).find((item) => item.id === id);
    if (!conversation)
      return null;
    return path2.join(this.conversationsDir, conversation.filename);
  }
  static toMarkdown(id, mode, timestamp, messages) {
    const visibleMessages = messages.filter((message) => message.role !== "system");
    let markdown = `---
id: ${id}
mode: ${mode}
timestamp: ${timestamp}
messageCount: ${visibleMessages.length}
---

`;
    markdown += `# HyperCursor Conversation

`;
    markdown += `**Mode:** ${mode}

**Date:** ${new Date(timestamp).toLocaleString()}

---

`;
    for (const message of visibleMessages) {
      const role = message.role === "user" ? "User" : "Assistant";
      markdown += `## ${role}

${message.content}

---

`;
    }
    return markdown;
  }
  static fromMarkdown(content) {
    const messages = [];
    const matches = [...content.matchAll(/^## (User|Assistant)\s*$/gm)];
    for (let i = 0; i < matches.length; i++) {
      const match = matches[i];
      const start = (match.index || 0) + match[0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index || content.length : content.length;
      const message = content.slice(start, end).replace(/^\s+|\s+$/g, "").replace(/\n---\s*$/g, "").trim();
      messages.push({ role: match[1].toLowerCase(), content: message });
    }
    return messages;
  }
  static readMarkdownMetadata(content) {
    const header = content.match(/^---\n([\s\S]*?)\n---/);
    const values = {};
    for (const line of (header?.[1] || "").split("\n")) {
      const separator = line.indexOf(":");
      if (separator > 0)
        values[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
    }
    return { id: values.id, mode: values.mode === "plan" ? "plan" : "code", timestamp: Number(values.timestamp) };
  }
  static fromLegacyJson(content) {
    try {
      return JSON.parse(content).messages || [];
    } catch {
      return [];
    }
  }
  static readLegacyMetadata(content) {
    try {
      const data = JSON.parse(content);
      return { id: data.id, mode: data.mode, timestamp: data.timestamp };
    } catch {
      return {};
    }
  }
  static generateId() {
    return `conv_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
};

// src/services/fileAccessService.ts
var vscode4 = __toESM(require("vscode"));
var path3 = __toESM(require("path"));
var FileAccessService = class {
  static async resolveByName(rawName) {
    const name = rawName.replace(/^@/, "").trim().replace(/\\/g, "/");
    if (!name) {
      return void 0;
    }
    const normalizedName = path3.posix.normalize(name);
    if (path3.posix.isAbsolute(name) || /^[a-zA-Z]:\//.test(name) || normalizedName === ".." || normalizedName.startsWith("../")) {
      vscode4.window.showWarningMessage("Only files inside the current workspace can be granted.");
      return void 0;
    }
    const workspaceFolder = vscode4.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode4.window.showWarningMessage("Open a folder so HyperCursor can grant file access.");
      return void 0;
    }
    const root = workspaceFolder.uri;
    const directUri = vscode4.Uri.joinPath(root, name);
    try {
      const stat = await vscode4.workspace.fs.stat(directUri);
      if (stat.type & vscode4.FileType.File) {
        return this._readAttached(directUri, workspaceFolder);
      }
    } catch {
    }
    const basename3 = path3.posix.basename(name);
    const matches = await vscode4.workspace.findFiles(
      `**/${basename3}`,
      "**/{node_modules,dist,.git,.hypercursor}/**",
      30
    );
    const filtered = name.includes("/") ? matches.filter((uri) => this._toRelative(uri, workspaceFolder).replace(/\\/g, "/").endsWith(name)) : matches;
    if (filtered.length === 0) {
      vscode4.window.showWarningMessage(`No file found matching "${name}".`);
      return void 0;
    }
    if (filtered.length === 1) {
      return this._readAttached(filtered[0], workspaceFolder);
    }
    const picked = await vscode4.window.showQuickPick(
      filtered.map((uri) => ({
        label: path3.basename(uri.fsPath),
        description: this._toRelative(uri, workspaceFolder),
        uri
      })),
      { placeHolder: `Multiple files match "${name}". Choose one to grant access.` }
    );
    return picked ? this._readAttached(picked.uri, workspaceFolder) : void 0;
  }
  static async applyEdit(filePath, content) {
    const workspaceFolder = vscode4.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode4.window.showWarningMessage("Open a folder to apply file edits.");
      return false;
    }
    const normalized = path3.posix.normalize(filePath.replace(/\\/g, "/").replace(/^\/+/, ""));
    if (!normalized || normalized === ".") {
      vscode4.window.showErrorMessage("Cannot apply edits without a file path.");
      return false;
    }
    const workspaceRoot = path3.resolve(workspaceFolder.uri.fsPath);
    const candidatePath = path3.resolve(workspaceRoot, normalized);
    const relativeCandidate = path3.relative(workspaceRoot, candidatePath);
    if (relativeCandidate === ".." || relativeCandidate.startsWith(`..${path3.sep}`) || path3.isAbsolute(relativeCandidate)) {
      vscode4.window.showErrorMessage("Cannot apply edits outside the current workspace.");
      return false;
    }
    let uri = vscode4.Uri.file(candidatePath);
    try {
      await vscode4.workspace.fs.stat(uri);
    } catch {
      const matches = await vscode4.workspace.findFiles(
        `**/${path3.posix.basename(normalized)}`,
        "**/{node_modules,dist,.git}/**",
        10
      );
      const exact = matches.find((m) => this._toRelative(m, workspaceFolder).replace(/\\/g, "/") === normalized);
      if (exact) {
        uri = exact;
      } else if (matches.length === 1) {
        uri = matches[0];
      } else {
        vscode4.window.showErrorMessage(`Cannot apply edit: file not found (${filePath}). Attach it first.`);
        return false;
      }
    }
    const encoder = new TextEncoder();
    await vscode4.workspace.fs.writeFile(uri, encoder.encode(content.replace(/\r?\n$/, "") + "\n"));
    const doc = await vscode4.workspace.openTextDocument(uri);
    await vscode4.window.showTextDocument(doc, { preview: false, preserveFocus: true });
    vscode4.window.showInformationMessage(`Applied edits to ${this._toRelative(uri, workspaceFolder)}`);
    return true;
  }
  static formatForPrompt(files) {
    if (files.length === 0) {
      return "";
    }
    return files.map((file) => `Granted file access (${file.relativePath}):
\`\`\`${file.languageId}
${file.content}
\`\`\``).join("\n\n");
  }
  static async _readAttached(uri, workspaceFolder) {
    const bytes = await vscode4.workspace.fs.readFile(uri);
    const content = Buffer.from(bytes).toString("utf-8");
    const doc = await vscode4.workspace.openTextDocument(uri);
    return {
      name: path3.basename(uri.fsPath),
      relativePath: this._toRelative(uri, workspaceFolder),
      fsPath: uri.fsPath,
      languageId: doc.languageId,
      content
    };
  }
  static _toRelative(uri, workspaceFolder) {
    return path3.relative(workspaceFolder.uri.fsPath, uri.fsPath).replace(/\\/g, "/");
  }
};

// src/providers/chatHtml.ts
function getChatHtml(layout, logoUri) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HyperCursor</title>
    <style>
        :root {
            --bg: var(--vscode-sideBar-background);
            --fg: var(--vscode-foreground);
            --muted: var(--vscode-descriptionForeground, rgba(255,255,255,.55));
            --border: var(--vscode-widget-border, rgba(127,127,127,.28));
            --accent: var(--vscode-button-background);
            --accent-fg: var(--vscode-button-foreground);
            --accent-hover: var(--vscode-button-hoverBackground);
            --editor: var(--vscode-editor-background);
            --input: var(--vscode-input-background);
            --focus: var(--vscode-focusBorder);
            --danger: var(--vscode-errorForeground, #f87171);
            --radius: 10px;
            --funk-cyan: #20E3B2;
            --funk-blue: #29B6F6;
            --funk-violet: #7C4DFF;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        html, body { height: 100%; }

        body {
            font-family: var(--vscode-font-family, ui-sans-serif, system-ui, sans-serif);
            font-size: 13px;
            color: var(--fg);
            background: var(--bg);
            display: flex;
            justify-content: center;
        }

        .app {
            display: flex;
            flex-direction: column;
            width: 100%;
            height: 100%;
            min-width: 0;
            min-height: 0;
        }

        body.layout-panel {
            background: var(--editor);
        }

        body.layout-panel .app {
            max-width: 880px;
        }

        .topbar {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 12px;
            border-bottom: 1px solid var(--border);
            flex-shrink: 0;
        }

        .brand {
            min-width: 0;
            flex: 1;
        }

        .brand-name {
            font-size: 11px;
            font-weight: 650;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }

        .brand-sub {
            font-size: 10px;
            color: var(--muted);
            margin-top: 1px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .segment {
            display: inline-flex;
            padding: 2px;
            border: 1px solid var(--border);
            border-radius: 8px;
            background: color-mix(in srgb, var(--fg) 5%, transparent);
            flex-shrink: 0;
        }

        .segment button {
            border: 0;
            background: transparent;
            color: var(--muted);
            padding: 4px 9px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
        }

        .segment button.active {
            background: var(--editor);
            color: var(--fg);
            box-shadow: 0 1px 0 rgba(0,0,0,.2);
        }

        .icon-row { display: flex; gap: 2px; flex-shrink: 0; }

        .icon-btn {
            width: 28px;
            height: 28px;
            border: 0;
            border-radius: 7px;
            background: transparent;
            color: var(--muted);
            cursor: pointer;
            display: grid;
            place-items: center;
        }

        .icon-btn:hover {
            background: color-mix(in srgb, var(--fg) 10%, transparent);
            color: var(--fg);
        }

        .icon-btn svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.8; }

        .model-row {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 12px;
            border-bottom: 1px solid var(--border);
            flex-shrink: 0;
        }

        .model-label {
            font-size: 10px;
            font-weight: 600;
            color: var(--muted);
            letter-spacing: 0.04em;
            text-transform: uppercase;
            white-space: nowrap;
        }

        select {
            flex: 1;
            min-width: 0;
            height: 28px;
            border: 1px solid var(--border);
            border-radius: 8px;
            background: var(--input);
            color: var(--fg);
            padding: 0 8px;
            font-size: 12px;
            outline: none;
        }

        select:focus { border-color: var(--focus); }

        .thread {
            flex: 1;
            min-height: 0;
            position: relative;
            overflow: hidden;
        }

        .messages {
            height: 100%;
            overflow-y: auto;
            padding: 18px 14px 36px;
        }

        .empty {
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            min-height: 78%;
            color: var(--muted);
            padding: 28px 16px;
            gap: 10px;
            overflow: hidden;
            isolation: isolate;
        }

        .empty::before, .empty::after { display: none; }

        .empty-mark {
            width: 64px;
            height: 64px;
            border-radius: 18px;
            display: grid;
            place-items: center;
            margin-bottom: 4px;
            background: color-mix(in srgb, var(--editor) 70%, #0b1220);
            border: 1px solid color-mix(in srgb, var(--funk-cyan) 45%, var(--border));
            box-shadow:
                0 0 0 1px color-mix(in srgb, var(--funk-violet) 25%, transparent),
                0 10px 28px rgba(0,0,0,.28),
                0 0 24px color-mix(in srgb, var(--funk-cyan) 18%, transparent);
            animation: logoPulse 3.6s ease-in-out infinite;
        }

        .empty-mark img {
            width: 42px;
            height: 42px;
            object-fit: contain;
            display: block;
        }

        @keyframes logoPulse {
            0%, 100% { transform: translateY(0); box-shadow: 0 0 0 1px color-mix(in srgb, var(--funk-violet) 25%, transparent), 0 10px 28px rgba(0,0,0,.28), 0 0 24px color-mix(in srgb, var(--funk-cyan) 18%, transparent); }
            50% { transform: translateY(-2px); box-shadow: 0 0 0 1px color-mix(in srgb, var(--funk-cyan) 35%, transparent), 0 14px 32px rgba(0,0,0,.32), 0 0 32px color-mix(in srgb, var(--funk-blue) 22%, transparent); }
        }

        .empty-kicker {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.18em;
            text-transform: uppercase;
            color: var(--funk-cyan);
        }

        .empty h2 {
            font-size: 18px;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: var(--fg);
        }

        .empty p {
            font-size: 12px;
            line-height: 1.6;
            max-width: 260px;
        }

        .msg { margin: 0 0 16px; }
        .msg.user { display: flex; justify-content: flex-end; }

        .bubble {
            max-width: 100%;
            line-height: 1.55;
        }

        .msg.user .bubble {
            max-width: 92%;
            background: color-mix(in srgb, var(--accent) 18%, var(--editor));
            border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border));
            border-radius: 12px 12px 4px 12px;
            padding: 8px 11px;
        }

        .msg.assistant .bubble { color: var(--fg); }

        .context-tag {
            font-size: 10px;
            color: var(--muted);
            margin-bottom: 4px;
        }

        pre {
            background: var(--editor);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 10px;
            margin: 10px 0;
            overflow-x: auto;
        }

        code {
            font-family: var(--vscode-editor-font-family, ui-monospace, monospace);
            font-size: 12px;
        }

        .code-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 6px;
            margin-top: 8px;
        }

        .action-btn {
            border: 1px solid var(--border);
            background: transparent;
            color: var(--fg);
            border-radius: 6px;
            padding: 3px 8px;
            font-size: 11px;
            cursor: pointer;
        }

        .action-btn:hover { background: color-mix(in srgb, var(--fg) 8%, transparent); }
        .apply-btn { border-color: color-mix(in srgb, var(--accent) 50%, var(--border)); }

        .error-banner {
            border: 1px solid color-mix(in srgb, var(--danger) 40%, var(--border));
            background: color-mix(in srgb, var(--danger) 10%, transparent);
            color: var(--danger);
            border-radius: 8px;
            padding: 10px 12px;
            font-size: 12px;
            margin-bottom: 12px;
        }

        .fish-pond {
            position: absolute;
            left: 0;
            right: 0;
            bottom: 0;
            height: 56px;
            overflow: hidden;
            pointer-events: none;
            z-index: 2;
            opacity: .88;
            mask-image: none;
        }

        .fish-pond.hidden { display: none; }

        .fish-lane {
            position: absolute;
            left: -40px;
            will-change: left, transform;
        }

        .fish-lane .fish {
            width: 36px;
            height: 18px;
            display: block;
            filter: drop-shadow(0 1px 1px rgba(0,0,0,.15));
        }

        .lane-a {
            bottom: 28px;
            animation: swimAcross 22s linear infinite;
        }

        .lane-b {
            bottom: 10px;
            animation: swimAcross 28s linear infinite reverse;
            animation-delay: -8s;
        }

        .lane-b .fish { width: 28px; height: 14px; opacity: .85; }

        .lane-c {
            bottom: 38px;
            animation: swimAcross 34s linear infinite;
            animation-delay: -14s;
        }

        .lane-c .fish { width: 22px; height: 11px; opacity: .7; }
        .lane-d, .lane-e, .lane-f, .lane-g { bottom: 0; }
        .lane-d { animation: swimAcross 26s linear infinite reverse; animation-delay: -5s; }
        .lane-e { animation: swimAcross 20s linear infinite; animation-delay: -11s; }
        .lane-f { animation: swimAcross 32s linear infinite reverse; animation-delay: -17s; }
        .lane-g { animation: swimAcross 24s linear infinite; animation-delay: -20s; }
        .lane-d .fish { width: 30px; height: 15px; }
        .lane-e .fish { width: 25px; height: 13px; }
        .lane-f .fish { width: 42px; height: 21px; }
        .lane-g .fish { width: 20px; height: 10px; }

        .fish-swim {
            transform-origin: 24px 12px;
            animation: glide 2.4s ease-in-out infinite;
        }

        .fish-swim .tail {
            transform-origin: 8px 12px;
            animation: tailFlick 0.7s ease-in-out infinite;
        }

        .fish-swim .fin {
            transform-origin: 24px 12px;
            animation: finWave 1.1s ease-in-out infinite;
        }

        .lane-b .fish-swim { animation-duration: 2.8s; }
        .lane-c .fish-swim { animation-duration: 3.2s; }

        @keyframes swimAcross {
            0% { left: -48px; transform: scaleX(1); }
            46% { left: calc(100% - 4px); transform: scaleX(1); }
            50% { left: calc(100% - 4px); transform: scaleX(-1); }
            96% { left: -48px; transform: scaleX(-1); }
            100% { left: -48px; transform: scaleX(1); }
        }

        @keyframes glide {
            0%, 100% { transform: translateY(0) rotate(-2deg); }
            50% { transform: translateY(-3px) rotate(2deg); }
        }

        @keyframes tailFlick {
            0%, 100% { transform: rotate(-12deg) scaleX(.95); }
            50% { transform: rotate(14deg) scaleX(1.05); }
        }

        @keyframes finWave {
            0%, 100% { transform: rotate(-4deg); }
            50% { transform: rotate(6deg); }
        }

        .composer {
            flex-shrink: 0;
            margin: 8px 10px 10px;
            padding: 8px;
            border: 1px solid var(--border);
            border-radius: 12px;
            background: var(--editor);
        }

        .message-queue {
            display: none;
            flex-shrink: 0;
            margin: 0 6px 6px;
            padding: 7px 10px;
            border: 1px solid #3a3b3c;
            border-radius: 10px;
            background: #202122;
        }

        .message-queue.visible { display: block; }

        .queue-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: #929292;
            font-size: 11px;
            margin-bottom: 4px;
        }

        .queue-clear, .queue-remove {
            border: 0;
            background: transparent;
            color: #858585;
            cursor: pointer;
            padding: 2px 4px;
        }

        .queue-clear:hover, .queue-remove:hover { color: #d4d4d4; }

        .queue-item {
            display: flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
            padding: 4px 0;
            color: #c7c7c7;
            font-size: 12px;
        }

        .queue-item::before {
            content: "";
            width: 5px;
            height: 5px;
            flex: 0 0 5px;
            border-radius: 50%;
            background: #858585;
        }

        .queue-text {
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .queue-remove { margin-left: auto; font-size: 16px; line-height: 1; }

        .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 2px 6px; }

        .file-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 10px;
            padding: 2px 8px;
            border-radius: 999px;
            border: 1px solid var(--border);
            color: var(--muted);
        }

        .file-chip button {
            border: 0;
            background: none;
            color: inherit;
            cursor: pointer;
        }

        textarea {
            width: 100%;
            border: 0;
            resize: none;
            outline: none;
            background: transparent;
            color: var(--fg);
            font: inherit;
            height: 64px;
            padding: 4px 6px 8px;
        }

        .composer-bar {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .ghost {
            border: 1px solid var(--border);
            background: transparent;
            color: var(--fg);
            border-radius: 7px;
            height: 28px;
            padding: 0 8px;
            font-size: 11px;
            cursor: pointer;
        }

        .ghost:hover { background: color-mix(in srgb, var(--fg) 8%, transparent); }

        .terminal-btn { display: grid; place-items: center; }
        .terminal-btn::before { display: none; }
        .terminal-btn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; }

        .context-toggle {
            display: flex;
            align-items: center;
            gap: 5px;
            font-size: 11px;
            color: var(--muted);
            cursor: pointer;
            user-select: none;
        }

        .send {
            margin-left: auto;
            width: 30px;
            height: 30px;
            padding: 0;
            border: 1px solid var(--border);
            border-radius: 50%;
            background: var(--accent);
            color: var(--accent-fg);
            cursor: pointer;
            display: grid;
            place-items: center;
        }

        .send:hover { background: var(--accent-hover); }
        .send svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }

        .typing-dots span {
            display: inline-block;
            width: 5px;
            height: 5px;
            margin-right: 3px;
            border-radius: 50%;
            background: var(--muted);
            animation: typing 1.4s infinite ease-in-out both;
        }

        .typing-dots span:nth-child(1) { animation-delay: -0.32s; }
        .typing-dots span:nth-child(2) { animation-delay: -0.16s; }

        @keyframes typing {
            0%, 80%, 100% { transform: scale(0.4); opacity: .4; }
            40% { transform: scale(1); opacity: 1; }
        }

        /* Flat sky-blue aquarium skin. */
        :root { --bg: #252526; --editor: #1e1e1e; --input: #2d2d30; --fg: #d4d4d4; --muted: #969696; --border: #454545; --accent: #5a5a5a; --accent-fg: #ffffff; --accent-hover: #6a6a6a; --focus: #888888; }
        body, body.layout-panel { background: #252526; color: #d4d4d4; font-family: var(--vscode-font-family, "Segoe UI", Arial, sans-serif); }
        .app { background: #252526; }
        .topbar { padding: 7px 9px; background: #333333; border-bottom: 1px solid #505050; }
        .brand-sub, .model-row, .model-label { display: none; }
        .brand-name { text-transform: none; letter-spacing: 0; font-size: 13px; color: #d4d4d4; }
        button, select, textarea { font-family: inherit; }
        .segment button, .icon-btn, .ghost, .action-btn { border-radius: 3px; }
        .model-row { padding: 4px 8px; }
        .thread { background: #252526; }
        .messages { padding: 10px 8px 36px; }
        .empty { min-height: 78%; }
        .empty::before, .empty::after { display: none; }
        .empty-mark, .empty-kicker, .empty h2, .empty p { display: none; }
        .fish-pond { display: none; }
        .composer { background: #333333; border-color: #505050; border-radius: 3px; }
        textarea, select { color: #d4d4d4; background: #2d2d30; border-color: #505050; border-radius: 3px; }
        .send { background: #d4d4d4; color: #1e1e1e; border-color: #707070; }
        .send:hover { background: #ffffff; }

        /* Reference-inspired conversation layout. */
        body, body.layout-panel { background: #171819; color: #c7c7c7; }
        .app, .thread { background: #171819; }
        .topbar { height: 58px; padding: 0 8px; background: #171819; border: 0; }
        .topbar::before { content: "\u2039"; color: #858585; font-size: 28px; line-height: 1; margin-right: 6px; }
        .brand-name { color: #c7c7c7; font-size: 16px; font-weight: 400; }
        .segment { display: none; }
        .icon-row { margin-left: auto; gap: 4px; }
        .icon-btn { width: 30px; height: 30px; color: #858585; background: transparent; border: 0; }
        .icon-btn:hover { background: #262728; color: #d5d5d5; }
        .model-row { display: none; }
        .model-row .model-label { display: none; }
        .model-row select { flex: 1; width: 100%; height: 30px; padding: 0 8px; font-size: 12px; }
        .messages { padding: 22px 14px 150px; }
        .msg { margin-bottom: 22px; }
        .msg.user .bubble { max-width: 82%; padding: 12px 16px; color: #d4d4d4; background: #242526; border: 0; border-radius: 22px; line-height: 1.5; }
        .msg.assistant .bubble { color: #c7c7c7; line-height: 1.65; }
        .context-tag { color: #777; }
        pre { background: #202122; border-color: #38393a; border-radius: 12px; }
        .composer { position: relative; height: 108px; min-height: 108px; margin: 0 6px 8px; padding: 9px 12px 7px; background: #171819; border: 1px solid #3a3b3c; border-radius: 24px; overflow: visible; }
        textarea { height: 44px; padding: 2px 6px 6px; background: transparent; border: 0; color: #d4d4d4; font-size: 16px; }
        textarea::placeholder { color: #5f6061; }
        .composer-bar {
            display: grid;
            grid-template-columns: 30px 30px 30px minmax(0, 1fr) 34px;
            align-items: center;
            min-width: 0;
            min-height: 30px;
            gap: 8px;
        }
        .ghost { width: 30px; height: 30px; padding: 0; border: 0; background: transparent; color: #a8a8a8; font-size: 0; }
        .ghost::before { content: "+"; font-size: 28px; font-weight: 200; line-height: 25px; }
        .ghost:hover { background: #242526; color: #e0e0e0; }
        .context-toggle { width: 30px; height: 30px; font-size: 0; color: #a8a8a8; }
        .context-toggle input { display: none; }
        .context-toggle::before { content: "\u270B"; font-size: 17px; filter: grayscale(1); opacity: .75; }
        .send { width: 34px; height: 34px; margin-left: 0; border: 0; background: #777879; color: #171819; }
        .send:hover { background: #a7a7a7; }
        .send svg { width: 17px; height: 17px; }
        .permission-wrap { position: relative; }
        .permission-menu { display: none; position: absolute; left: 0; bottom: 38px; width: min(250px, calc(100vw - 20px)); max-height: 190px; overflow-y: auto; padding: 4px; background: #202122; border: 1px solid #414243; border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,.35); z-index: 10; }
        .permission-menu.open { display: block; }
        .permission-option { display: grid; grid-template-columns: 22px 1fr 16px; align-items: center; gap: 4px; width: 100%; padding: 5px 6px; border: 0; border-radius: 5px; background: transparent; color: #d0d0d0; text-align: left; cursor: pointer; }
        .permission-option:hover { background: #2b2c2d; }
        .permission-option strong { display: block; font-size: 12px; font-weight: 400; }
        .permission-option small { display: block; margin-top: 1px; color: #969696; font-size: 10px; line-height: 1.25; }
        .permission-option.selected::after { content: "\u2713"; color: #bdbdbd; font-size: 16px; }
        .permission-option.full strong, .permission-option.full small { color: #d1a900; }
        .permission-wrap .context-toggle { width: 30px; padding: 0; border: 0; background: transparent; color: #858585; }
        .permission-wrap .context-toggle::before { display: none; }
        .permission-wrap .context-toggle span { display: none; }
        .permission-wrap .context-toggle::after { display: none; }
        .permission-icon { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
        .permission-wrap .context-toggle .permission-icon { display: block; }
        .permission-option > .permission-symbol { display: grid; place-items: center; font-size: inherit; color: #aaa; }
        .permission-option > .permission-symbol::after { content: none; }
        .permission-option > .permission-symbol .permission-icon { width: 16px; height: 16px; }
        .permission-option > span:first-child { font-size: 0; }
        .permission-option > span:first-child::after { font-size: 14px; }
        .permission-option:nth-child(1) > span:first-child::after { content: "\\270b"; }
        .permission-option:nth-child(2) > span:first-child::after { content: "\\2713"; }
        .permission-option:nth-child(3) > span:first-child::after { content: "\\26a0"; }
        .active-file-toggle { display: none; }
        .model-picker { position: relative; min-width: 0; }
        .composer-model { width: 100%; height: 30px; padding: 0 6px; overflow: hidden; border: 0; background: #171819; color: #b8b8b8; font-size: 12px; text-align: left; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
        .model-menu { display: none; position: absolute; right: 0; bottom: 36px; width: 210px; max-height: 220px; overflow-y: auto; padding: 4px; background: #202122; border: 1px solid #414243; border-radius: 5px; box-shadow: 0 8px 24px rgba(0,0,0,.4); z-index: 11; }
        .model-menu.open { display: block; }
        .model-option { display: block; width: 100%; padding: 8px 9px; border: 0; border-radius: 3px; background: transparent; color: #d0d0d0; text-align: left; cursor: pointer; }
        .model-option:hover, .model-option.selected { background: #303132; color: #fff; }
        .file-access { display: none; margin: -2px 0 6px; }
        .file-access.open { display: block; }
        .file-access input { width: 100%; height: 34px; padding: 0 9px; border: 1px solid #4c4d4e; border-radius: 5px; background: #202122; color: #d4d4d4; font-size: 14px; }
        .file-access input::placeholder { color: #626364; }
        .file-access small { display: block; padding: 5px 8px 0; color: #b7b7b7; font-size: 12px; }
        .file-chip { background: #252627; border-color: #454647; color: #aaa; border-radius: 12px; }
        .fish-pond { display: none; }
        .message-queue { background: #202122; }
    </style>
</head>
<body class="layout-${layout}">
    <div class="app">
        <header class="topbar">
            <div class="brand">
                <div class="brand-name">HyperCursor</div>
                <div class="brand-sub" id="modelLabel">Code model</div>
            </div>
            <div class="segment">
                <button class="mode-btn" data-mode="plan" id="planModeBtn">Plan</button>
                <button class="mode-btn active" data-mode="code" id="codeModeBtn">Code</button>
            </div>
            <div class="icon-row">
                ${layout === "sidebar" ? `<button class="icon-btn" id="popoutBtn" title="Open floating window">
                    <svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-9 9"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>
                </button>` : ""}
                <button class="icon-btn" id="refreshBtn" title="Refresh models">
                    <svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14.2-5.1L20 8"/><path d="M20 4v4h-4"/><path d="M20 12a8 8 0 0 1-14.2 5.1L4 16"/><path d="M4 20v-4h4"/></svg>
                </button>
                <button class="icon-btn" id="clearBtn" title="New chat">
                    <svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/></svg>
                </button>
                <button class="icon-btn" id="settingsBtn" title="Settings">
                    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
                </button>
            </div>
        </header>

        <div class="model-row">
            <span class="model-label">Model</span>
            <select id="modelSelectLegacy" title="Model for the current mode">
                <option value="">Loading models\u2026</option>
            </select>
        </div>

        <div class="thread">
            <div class="messages" id="chatContainer">
                <div class="empty" id="emptyState">
                </div>
            </div>
        </div>

        <div class="message-queue" id="messageQueue" aria-live="polite"></div>

        <footer class="composer">
            <div class="chips" id="attachedFiles"></div>
            <textarea id="promptInput" placeholder="Ask about this file or your code..."></textarea>
            <div class="file-access" id="fileAccess">
                <input id="fileAccessInput" placeholder="e.g. extension.ts or src/providers/chatViewProvider.ts" />
                <small>Grant the model access to a file. Press Enter to confirm or Escape to cancel.</small>
            </div>
            <div class="composer-bar">
                <button class="ghost" id="attachBtn" title="Grant file access by name">Attach</button>
                <button class="ghost terminal-btn" id="terminalBtn" title="Copy last terminal output into chat" aria-label="Copy last terminal output into chat">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M12 15h5"/></svg>
                </button>
                <div class="permission-wrap">
                    <button class="context-toggle" id="permissionBtn" title="Permissions" aria-label="Permissions">
                        <svg class="permission-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 11V4a1.5 1.5 0 0 1 3 0v7"/><path d="M14 11V5.5a1.5 1.5 0 0 1 3 0v7"/><path d="M17 12V8a1.5 1.5 0 0 1 3 0v7.5a5.5 5.5 0 0 1-5.5 5.5h-1A5.5 5.5 0 0 1 8 15.5V12l-1.2-1.2a1.5 1.5 0 0 0-2.1 2.1l3.6 3.6"/></svg>
                    </button>
                    <div class="permission-menu" id="permissionMenu">
                        <button class="permission-option selected" data-permission="ask">
                            <span class="permission-symbol"><svg class="permission-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 11V4a1.5 1.5 0 0 1 3 0v7"/><path d="M14 11V5.5a1.5 1.5 0 0 1 3 0v7"/><path d="M17 12V8a1.5 1.5 0 0 1 3 0v7.5a5.5 5.5 0 0 1-5.5 5.5h-1A5.5 5.5 0 0 1 8 15.5V12l-1.2-1.2a1.5 1.5 0 0 0-2.1 2.1l3.6 3.6"/></svg></span><span><strong>Ask for approval</strong><small>Always ask to edit external files and use the internet</small></span>
                        </button>
                        <button class="permission-option" data-permission="approve">
                            <span>\u25C9</span><span><strong>Approve for me</strong><small>Only ask for actions detected as potentially unsafe</small></span>
                        </button>
                        <button class="permission-option full" data-permission="full">
                            <span>!</span><span><strong>Full access</strong><small>Unrestricted access to files granted to HyperCursor</small></span>
                        </button>
                    </div>
                </div>
                <label class="context-toggle active-file-toggle">
                    <input type="checkbox" id="includeContext" checked />
                    <span>Active file</span>
                </label>
                <div class="model-picker">
                    <button id="modelSelect" class="composer-model" title="Choose a model for the current mode">Loading models...</button>
                    <div id="modelMenu" class="model-menu"></div>
                </div>
                <button class="send" id="sendBtn" aria-label="Send message" title="Send message">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>
                </button>
            </div>
        </footer>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        const chatContainer = document.getElementById('chatContainer');
        const promptInput = document.getElementById('promptInput');
        const sendBtn = document.getElementById('sendBtn');
        const includeContext = document.getElementById('includeContext');
        const modelSelect = document.getElementById('modelSelect');
        const modelMenu = document.getElementById('modelMenu');
        const clearBtn = document.getElementById('clearBtn');
        const refreshBtn = document.getElementById('refreshBtn');
        const settingsBtn = document.getElementById('settingsBtn');
        const attachBtn = document.getElementById('attachBtn');
        const terminalBtn = document.getElementById('terminalBtn');
        const fileAccess = document.getElementById('fileAccess');
        const fileAccessInput = document.getElementById('fileAccessInput');
        const attachedFilesEl = document.getElementById('attachedFiles');
        const planModeBtn = document.getElementById('planModeBtn');
        const codeModeBtn = document.getElementById('codeModeBtn');
        const modelLabel = document.getElementById('modelLabel');
        const popoutBtn = document.getElementById('popoutBtn');
        const emptyState = document.getElementById('emptyState');
        const permissionBtn = document.getElementById('permissionBtn');
        const permissionMenu = document.getElementById('permissionMenu');
        const permissionOptions = document.querySelectorAll('.permission-option');
        const messageQueue = document.getElementById('messageQueue');

        let currentAssistantMessage = null;
        let isGenerating = false;

        function hideEmpty() {
            if (emptyState) emptyState.style.display = 'none';
        }

        function showEmpty(text) {
            chatContainer.innerHTML = '';
            const el = document.createElement('div');
            el.className = 'empty';
            el.id = 'emptyState';
            el.innerHTML = '';
            chatContainer.appendChild(el);
        }

        function sendMessage() {
            const text = promptInput.value.trim();
            if (!text) return;
            vscode.postMessage({
                type: 'sendMessage',
                text: text,
                includeContext: includeContext.checked
            });
            promptInput.value = '';
        }

        function renderQueue(items) {
            const queued = Array.isArray(items) ? items : [];
            messageQueue.innerHTML = '';
            messageQueue.classList.toggle('visible', queued.length > 0);
            if (queued.length === 0) return;

            const header = document.createElement('div');
            header.className = 'queue-header';
            const label = document.createElement('span');
            label.textContent = 'Queued ' + queued.length;
            const clear = document.createElement('button');
            clear.className = 'queue-clear';
            clear.type = 'button';
            clear.textContent = 'Clear';
            clear.title = 'Clear queued messages';
            clear.onclick = () => vscode.postMessage({ type: 'clearQueue' });
            header.appendChild(label);
            header.appendChild(clear);
            messageQueue.appendChild(header);

            queued.forEach((item) => {
                const row = document.createElement('div');
                row.className = 'queue-item';
                const text = document.createElement('span');
                text.className = 'queue-text';
                text.textContent = item.text || '';
                text.title = item.text || '';
                const remove = document.createElement('button');
                remove.className = 'queue-remove';
                remove.type = 'button';
                remove.textContent = '\xD7';
                remove.title = 'Remove from queue';
                remove.onclick = () => vscode.postMessage({ type: 'cancelQueuedMessage', id: item.id });
                row.appendChild(text);
                row.appendChild(remove);
                messageQueue.appendChild(row);
            });
        }

        function updateGenerationUi(generating) {
            isGenerating = !!generating;
            const label = isGenerating ? 'Queue message' : 'Send message';
            sendBtn.title = label;
            sendBtn.setAttribute('aria-label', label);
        }

        sendBtn.addEventListener('click', sendMessage);
        permissionBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            permissionMenu.classList.toggle('open');
        });
        permissionOptions.forEach((option) => {
            option.addEventListener('click', () => {
                permissionOptions.forEach((item) => item.classList.remove('selected'));
                option.classList.add('selected');
                permissionMenu.classList.remove('open');
                vscode.postMessage({ type: 'setPermissionMode', mode: option.getAttribute('data-permission') });
            });
        });
        document.addEventListener('click', () => permissionMenu.classList.remove('open'));
        modelSelect.addEventListener('click', (e) => {
            e.stopPropagation();
            modelMenu.classList.toggle('open');
        });
        document.addEventListener('click', () => modelMenu.classList.remove('open'));
        promptInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        clearBtn.addEventListener('click', () => vscode.postMessage({ type: 'clearHistory' }));
        refreshBtn.addEventListener('click', () => vscode.postMessage({ type: 'refreshModels' }));
        settingsBtn.addEventListener('click', () => vscode.postMessage({ type: 'openSettings' }));
        attachBtn.addEventListener('click', () => {
            fileAccess.classList.add('open');
            fileAccessInput.focus();
        });
        terminalBtn.addEventListener('click', () => vscode.postMessage({ type: 'copyTerminalOutput' }));
        fileAccessInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                fileAccess.classList.remove('open');
                fileAccessInput.value = '';
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const path = fileAccessInput.value.trim();
                if (path) vscode.postMessage({ type: 'attachFilePath', path });
                fileAccess.classList.remove('open');
                fileAccessInput.value = '';
            }
        });
        if (popoutBtn) popoutBtn.addEventListener('click', () => vscode.postMessage({ type: 'openFloating' }));
        planModeBtn.addEventListener('click', () => vscode.postMessage({ type: 'setMode', mode: 'plan' }));
        codeModeBtn.addEventListener('click', () => vscode.postMessage({ type: 'setMode', mode: 'code' }));
        function setModeUi(mode) {
            planModeBtn.classList.toggle('active', mode === 'plan');
            codeModeBtn.classList.toggle('active', mode === 'code');
            modelLabel.textContent = mode === 'plan' ? 'Plan model' : 'Code model';
        }

        function renderAttached(files) {
            attachedFilesEl.innerHTML = '';
            (files || []).forEach((f) => {
                const chip = document.createElement('span');
                chip.className = 'file-chip';
                chip.innerHTML = escapeHtml(f.relativePath) + ' <button title="Remove">\xD7</button>';
                chip.querySelector('button').onclick = () => {
                    vscode.postMessage({ type: 'detachFile', path: f.relativePath });
                };
                attachedFilesEl.appendChild(chip);
            });
        }

        function wrapMessage(role, inner, isHtml) {
            hideEmpty();
            const msg = document.createElement('div');
            msg.className = 'msg ' + role;
            const bubble = document.createElement('div');
            bubble.className = 'bubble';
            if (isHtml) bubble.innerHTML = inner;
            else bubble.textContent = inner;
            msg.appendChild(bubble);
            chatContainer.appendChild(msg);
            chatContainer.scrollTop = chatContainer.scrollHeight;
            return bubble;
        }

        window.addEventListener('message', event => {
            const message = event.data;
            switch (message.type) {
                case 'modelList':
                    modelMenu.innerHTML = '';
                    if (message.mode) setModeUi(message.mode);
                    const models = (message.models && message.models.length) ? message.models : [message.currentModel];
                    models.forEach(m => {
                        const option = document.createElement('button');
                        option.type = 'button';
                        option.className = 'model-option' + (m === message.currentModel ? ' selected' : '');
                        option.textContent = m;
                        option.addEventListener('click', () => {
                            modelSelect.textContent = m;
                            modelMenu.querySelectorAll('.model-option').forEach((item) => item.classList.remove('selected'));
                            option.classList.add('selected');
                            modelMenu.classList.remove('open');
                            vscode.postMessage({ type: 'selectModel', model: m });
                        });
                        modelMenu.appendChild(option);
                    });
                    modelSelect.textContent = message.currentModel || 'No models available';
                    break;
                case 'uiState':
                    setModeUi(message.mode);
                    renderAttached(message.attachedFiles);
                    renderQueue(message.queuedMessages);
                    updateGenerationUi(message.isGenerating);
                    break;
                case 'queueState':
                    renderQueue(message.queuedMessages);
                    break;
                case 'generationState':
                    updateGenerationUi(message.isGenerating);
                    break;
                case 'terminalOutput':
                    promptInput.value = (promptInput.value.trim()
                        ? promptInput.value.trim() + '

'
                        : '') + 'Terminal output:
' + message.text;
                    promptInput.focus();
                    promptInput.selectionStart = promptInput.selectionEnd = promptInput.value.length;
                    break;
                case 'userMessage':
                    hideEmpty();
                    const userDiv = document.createElement('div');
                    userDiv.className = 'msg user';
                    const bubble = document.createElement('div');
                    bubble.className = 'bubble';
                    if (message.contextAttached) {
                        const tag = document.createElement('div');
                        tag.className = 'context-tag';
                        tag.textContent = message.attachedFiles && message.attachedFiles.length
                            ? message.attachedFiles.join(', ')
                            : 'Active file attached';
                        bubble.appendChild(tag);
                    }
                    const userText = document.createElement('div');
                    userText.textContent = message.displayText;
                    bubble.appendChild(userText);
                    userDiv.appendChild(bubble);
                    chatContainer.appendChild(userDiv);
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                    break;
                case 'startResponse':
                    currentAssistantMessage = wrapMessage('assistant', '<div class="typing-dots"><span></span><span></span><span></span></div>', true);
                    break;
                case 'streamChunk':
                case 'endResponse':
                    if (currentAssistantMessage) {
                        currentAssistantMessage.innerHTML = renderMarkdown(message.fullText);
                        attachCodeActionListeners(currentAssistantMessage);
                    }
                    if (message.type === 'endResponse') currentAssistantMessage = null;
                    chatContainer.scrollTop = chatContainer.scrollHeight;
                    break;
                case 'errorResponse':
                    if (currentAssistantMessage) {
                        currentAssistantMessage.closest('.msg')?.remove();
                        currentAssistantMessage = null;
                    }
                    hideEmpty();
                    const errDiv = document.createElement('div');
                    errDiv.className = 'error-banner';
                    errDiv.innerHTML = '<strong>Connection failed.</strong> ' + escapeHtml(message.error) + '<br><small>Confirm Ollama or LM Studio is running.</small>';
                    chatContainer.appendChild(errDiv);
                    break;
                case 'historyCleared':
                    showEmpty('Grant a file, choose Plan or Code, then ask your local model.');
                    currentAssistantMessage = null;
                    updateGenerationUi(false);
                    renderQueue([]);
                    break;
                case 'restoreHistory':
                    chatContainer.innerHTML = '';
                    currentAssistantMessage = null;
                    (message.messages || []).forEach((msg) => {
                        if (msg.role === 'system') return;
                        if (msg.role === 'assistant') {
                            wrapMessage('assistant', renderMarkdown(msg.content), true);
                            attachCodeActionListeners(chatContainer.lastElementChild);
                        } else {
                            wrapMessage('user', msg.content, false);
                        }
                    });
                    break;
            }
        });

        function escapeHtml(text) {
            return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        }

        function looksLikeFilePath(lang) {
            if (!lang) return false;
            return lang.includes('/') || lang.includes('\\\\') || /\\.\\w+$/.test(lang);
        }

        function renderMarkdown(text) {
            let html = escapeHtml(text);
            html = html.replace(/\`\`\`([^\\n]*)\\n([\\s\\S]*?)\`\`\`/g, (match, lang, code) => {
                const rawCode = unescapeHtml(code);
                const fence = (lang || '').trim();
                const filePath = looksLikeFilePath(fence) ? fence.replace(/^\\w+:/, '') : '';
                let actions = '<button class="action-btn insert-btn" data-code="' + encodeURIComponent(rawCode) + '">Insert</button>' +
                    '<button class="action-btn replace-btn" data-code="' + encodeURIComponent(rawCode) + '">Replace selection</button>';
                if (filePath) {
                    actions += '<button class="action-btn apply-btn" data-code="' + encodeURIComponent(rawCode) + '" data-path="' + encodeURIComponent(filePath) + '">Apply to file</button>';
                }
                return '<pre><code>' + code + '</code><div class="code-actions">' + actions + '</div></pre>';
            });
            html = html.replace(/\`([^\`]+)\`/g, '<code>$1</code>');
            html = html.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
            html = html.replace(/\\n/g, '<br>');
            return html;
        }

        function unescapeHtml(text) {
            return text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
        }

        function attachCodeActionListeners(container) {
            container.querySelectorAll('.insert-btn').forEach(btn => {
                btn.onclick = () => vscode.postMessage({ type: 'insertCode', code: decodeURIComponent(btn.getAttribute('data-code')) });
            });
            container.querySelectorAll('.replace-btn').forEach(btn => {
                btn.onclick = () => vscode.postMessage({ type: 'replaceSelection', code: decodeURIComponent(btn.getAttribute('data-code')) });
            });
            container.querySelectorAll('.apply-btn').forEach(btn => {
                btn.onclick = () => vscode.postMessage({
                    type: 'applyFile',
                    path: decodeURIComponent(btn.getAttribute('data-path')),
                    code: decodeURIComponent(btn.getAttribute('data-code'))
                });
            });
        }
    </script>
</body>
</html>`;
}

// src/services/workspaceInstructionsService.ts
var fs2 = __toESM(require("fs"));
var path4 = __toESM(require("path"));
var vscode5 = __toESM(require("vscode"));
var WorkspaceInstructionsService = class {
  static rootFiles = [
    "AGENTS.md",
    "CLAUDE.md",
    "GEMINI.md",
    ".cursorrules",
    ".cursor/rules/index.mdc",
    ".codex/instructions.md"
  ];
  static load() {
    const folder = vscode5.workspace.workspaceFolders?.[0];
    if (!folder)
      return "";
    const root = folder.uri.fsPath;
    const files = this.rootFiles.map((file) => path4.join(root, file));
    const steeringDir = path4.join(root, ".kiro", "steering");
    if (fs2.existsSync(steeringDir)) {
      for (const file of fs2.readdirSync(steeringDir)) {
        if (file.toLowerCase().endsWith(".md")) {
          files.push(path4.join(steeringDir, file));
        }
      }
    }
    const sections = [];
    let totalLength = 0;
    for (const file of files) {
      try {
        if (!fs2.existsSync(file) || !fs2.statSync(file).isFile())
          continue;
        const content = fs2.readFileSync(file, "utf8").trim();
        if (!content)
          continue;
        const remaining = 24e3 - totalLength;
        if (remaining <= 0)
          break;
        const clipped = content.slice(0, remaining);
        sections.push(`## ${path4.relative(root, file)}
${clipped}`);
        totalLength += clipped.length;
      } catch {
      }
    }
    return sections.length ? `

PROJECT INSTRUCTIONS
Follow these repository instructions when answering or editing:

${sections.join("\n\n")}` : "";
  }
};

// src/services/codebaseIndexService.ts
var fs3 = __toESM(require("fs"));
var path5 = __toESM(require("path"));
var vscode6 = __toESM(require("vscode"));
var CodebaseIndexService = class {
  static files = [];
  static workspaceRoot = null;
  static indexed = false;
  static stopWords = /* @__PURE__ */ new Set([
    "the",
    "and",
    "this",
    "that",
    "with",
    "from",
    "your",
    "you",
    "are",
    "for",
    "can",
    "could",
    "please",
    "into",
    "what",
    "how",
    "why",
    "file",
    "code"
  ]);
  static ignoredDirectories = /* @__PURE__ */ new Set([
    ".git",
    ".hypercursor",
    "node_modules",
    "dist",
    "build",
    "out",
    ".next",
    ".venv",
    "venv",
    "__pycache__",
    "coverage"
  ]);
  static textExtensions = /* @__PURE__ */ new Set([
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
    ".py",
    ".java",
    ".go",
    ".rs",
    ".c",
    ".cpp",
    ".h",
    ".hpp",
    ".cs",
    ".php",
    ".rb",
    ".swift",
    ".kt",
    ".json",
    ".md",
    ".yaml",
    ".yml",
    ".toml",
    ".xml",
    ".html",
    ".css",
    ".scss",
    ".less",
    ".sql",
    ".sh",
    ".ps1",
    ".txt"
  ]);
  static async rebuild() {
    const folder = vscode6.workspace.workspaceFolders?.[0];
    if (!folder)
      return 0;
    this.workspaceRoot = folder.uri.fsPath;
    this.files = [];
    this.walk(this.workspaceRoot);
    this.indexed = true;
    return this.files.length;
  }
  static async getRelevantContext(query) {
    const currentRoot = vscode6.workspace.workspaceFolders?.[0]?.uri.fsPath || null;
    if (!this.indexed || this.workspaceRoot !== currentRoot)
      await this.rebuild();
    if (!query.trim() || this.files.length === 0)
      return "";
    const terms = query.toLowerCase().split(/[^a-z0-9_./-]+/).filter((term) => term.length > 2 && !this.stopWords.has(term));
    const ranked = this.files.map((file) => {
      const haystack = `${file.relativePath}
${file.content}`.toLowerCase();
      const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
      return { file, score };
    }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);
    if (ranked.length === 0)
      return "";
    let remaining = 12e3;
    const sections = [];
    for (const item of ranked) {
      if (remaining <= 0)
        break;
      const content = item.file.content.slice(0, Math.min(3e3, remaining));
      sections.push(`### ${item.file.relativePath}
${content}`);
      remaining -= content.length;
    }
    return `

CODEBASE INDEX CONTEXT
Relevant indexed files for this request:

${sections.join("\n\n")}`;
  }
  static walk(directory) {
    if (this.files.length >= 5e3)
      return;
    let entries = [];
    try {
      entries = fs3.readdirSync(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (this.files.length >= 5e3)
        return;
      if (entry.name.startsWith(".") && entry.name !== ".env.example")
        continue;
      if (entry.isDirectory() && this.ignoredDirectories.has(entry.name))
        continue;
      const fullPath = path5.join(directory, entry.name);
      if (entry.isDirectory()) {
        this.walk(fullPath);
      } else if (entry.isFile() && this.textExtensions.has(path5.extname(entry.name).toLowerCase())) {
        try {
          const stat = fs3.statSync(fullPath);
          if (stat.size > 25e4)
            continue;
          const content = fs3.readFileSync(fullPath, "utf8");
          if (content.includes("\0"))
            continue;
          this.files.push({
            relativePath: path5.relative(this.workspaceRoot, fullPath),
            content
          });
        } catch {
        }
      }
    }
  }
};

// src/providers/chatViewProvider.ts
var CODE_MODE_FILE_INSTRUCTIONS = `

When the user grants access to a file, you may propose edits to that file only.
When you change a granted file, output the COMPLETE updated file in a markdown fence.
The fence language MUST be the workspace-relative path, for example:
\`\`\`src/example.ts
// full file contents
\`\`\`
Do not invent paths. Do not edit files that were not granted.`;
var HyperCursorChatViewProvider = class _HyperCursorChatViewProvider {
  constructor(_extensionUri) {
    this._extensionUri = _extensionUri;
  }
  static viewType = "hyperCursorView";
  _view;
  _panel;
  _targets = /* @__PURE__ */ new Set();
  _messages = [];
  _cancellationTokenSource;
  _mode = "code";
  _attachedFiles = [];
  _conversationId;
  _permissionMode = "ask";
  _isGenerating = false;
  _generation = 0;
  _pendingPrompts = [];
  _messageQueue = [];
  _nextQueueId = 1;
  static MAX_QUEUED_MESSAGES = 20;
  resolveWebviewView(webviewView, _context, _token) {
    this._view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };
    this._bindWebview(webviewView.webview, "sidebar");
    webviewView.onDidDispose(() => this._targets.delete(webviewView.webview));
  }
  _bindWebview(webview, layout) {
    const logoUri = webview.asWebviewUri(
      vscode7.Uri.joinPath(this._extensionUri, "media", "logo.svg")
    ).toString();
    webview.html = getChatHtml(layout, logoUri);
    this._targets.add(webview);
    webview.onDidReceiveMessage((data) => {
      void this._onWebviewMessage(data).catch((error) => {
        console.error("HyperCursor webview message failed:", error);
        if (data?.type === "sendMessage" && this._isGenerating) {
          this._recoverFromGenerationFailure(error);
        }
        vscode7.window.showErrorMessage(error instanceof Error ? error.message : "HyperCursor action failed");
      });
    });
    this._updateModelList();
    this._syncUiState();
    if (this._messages.length > 0) {
      webview.postMessage({ type: "restoreHistory", messages: this._messages });
    }
    this._flushPendingPrompts();
  }
  _post(message) {
    for (const webview of this._targets) {
      webview.postMessage(message);
    }
  }
  async openFloatingWindow() {
    if (this._panel) {
      this._panel.reveal(vscode7.ViewColumn.Active);
    } else {
      this._panel = vscode7.window.createWebviewPanel(
        "hyperCursorPanel",
        "HyperCursor",
        vscode7.ViewColumn.Beside,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [this._extensionUri]
        }
      );
      this._bindWebview(this._panel.webview, "panel");
      this._panel.onDidDispose(() => {
        if (this._panel) {
          this._targets.delete(this._panel.webview);
        }
        this._panel = void 0;
      });
    }
    vscode7.window.showInformationMessage("HyperCursor opened beside the active editor.");
  }
  async _onWebviewMessage(data) {
    switch (data.type) {
      case "sendMessage":
        await this._handleSendMessage(data.text, data.includeContext);
        break;
      case "cancelGeneration":
        this._cancellationTokenSource?.cancel();
        break;
      case "cancelQueuedMessage":
        this._messageQueue = this._messageQueue.filter((item) => item.id !== Number(data.id));
        this._postQueueState();
        break;
      case "clearQueue":
        this._messageQueue = [];
        this._postQueueState();
        break;
      case "clearHistory":
        this._generation++;
        this._cancellationTokenSource?.cancel();
        this._cancellationTokenSource?.dispose();
        this._cancellationTokenSource = void 0;
        this._isGenerating = false;
        this._messageQueue = [];
        this._messages = [];
        this._conversationId = void 0;
        this._post({ type: "historyCleared" });
        this._postQueueState();
        this._post({ type: "generationState", isGenerating: false });
        break;
      case "insertCode":
        if (await insertAtCursor(String(data.code || ""))) {
          vscode7.window.showInformationMessage("Code inserted at cursor");
        } else {
          vscode7.window.showWarningMessage("Could not insert code at the cursor");
        }
        break;
      case "replaceSelection":
        if (await replaceSelection(String(data.code || ""))) {
          vscode7.window.showInformationMessage("Selection replaced");
        } else {
          vscode7.window.showWarningMessage("No active selection in editor");
        }
        break;
      case "applyFile":
        await this._applyFileWithPermission(data.path, data.code);
        break;
      case "setPermissionMode":
        this._permissionMode = data.mode === "full" || data.mode === "approve" ? data.mode : "ask";
        break;
      case "refreshModels":
        await this._updateModelList();
        break;
      case "selectModel":
        await this._setModeModel(data.model);
        break;
      case "setMode":
        await this.setMode(data.mode === "plan" ? "plan" : "code");
        break;
      case "attachFile":
        await this.attachFileByName();
        break;
      case "attachFilePath":
        await this.attachFileByName(data.path);
        break;
      case "copyTerminalOutput":
        await this.copyLastTerminalOutput();
        break;
      case "detachFile":
        this._attachedFiles = this._attachedFiles.filter((f) => f.relativePath !== data.path);
        this._syncUiState();
        break;
      case "openFloating":
        await this.openFloatingWindow();
        break;
      case "openSettings":
        vscode7.commands.executeCommand("workbench.action.openSettings", "hyperCursor");
        break;
    }
  }
  async setMode(mode) {
    this._mode = mode;
    this._syncUiState();
    await this._updateModelList();
    vscode7.window.showInformationMessage(`HyperCursor: ${mode === "plan" ? "Plan" : "Code"} mode`);
  }
  async attachFileByName(name) {
    const query = name ?? await vscode7.window.showInputBox({
      prompt: "Grant the model access to a file (name or relative path)",
      placeHolder: "e.g. extension.ts or src/providers/chatViewProvider.ts"
    });
    if (!query) {
      return;
    }
    const file = await FileAccessService.resolveByName(query);
    if (!file) {
      return;
    }
    this._attachedFiles = this._attachedFiles.filter((f) => f.relativePath !== file.relativePath);
    this._attachedFiles.push(file);
    this._syncUiState();
    vscode7.window.showInformationMessage(`Granted access: ${file.relativePath}`);
  }
  async copyLastTerminalOutput() {
    const terminal = vscode7.window.activeTerminal;
    if (!terminal) {
      vscode7.window.showWarningMessage("Open a VS Code terminal and run a command first.");
      return;
    }
    terminal.show(true);
    await vscode7.commands.executeCommand("workbench.action.terminal.copyLastCommandOutput");
    await new Promise((resolve2) => setTimeout(resolve2, 80));
    const output = (await vscode7.env.clipboard.readText()).trim();
    if (!output) {
      vscode7.window.showInformationMessage("No output was found for the last terminal command.");
      return;
    }
    this._post({ type: "terminalOutput", text: output });
    this._view?.show?.(true);
  }
  async viewConversations() {
    ConversationManager.initialize();
    const conversations = await ConversationManager.listConversations();
    if (conversations.length === 0) {
      vscode7.window.showInformationMessage("No saved conversations yet.");
      return;
    }
    const picked = await vscode7.window.showQuickPick(
      conversations.map((c) => ({
        label: `${c.mode === "plan" ? "Plan" : "Code"} \xB7 ${c.messageCount} messages`,
        description: new Date(c.timestamp).toLocaleString(),
        detail: c.preview,
        conv: c
      })),
      { placeHolder: "Load a saved conversation" }
    );
    if (!picked) {
      return;
    }
    const messages = await ConversationManager.loadConversation(picked.conv.filename);
    this._messages = messages;
    this._conversationId = picked.conv.id;
    this._mode = picked.conv.mode;
    this._view?.show?.(true);
    this._post({ type: "restoreHistory", messages });
    this._syncUiState();
  }
  handleExternalPrompt(prompt, includeCodeContext = true) {
    this._view?.show?.(true);
    if (this._targets.size === 0) {
      this._pendingPrompts.push({ prompt, includeContext: includeCodeContext });
      return;
    }
    void this._handleSendMessage(prompt, includeCodeContext).catch((error) => {
      console.error("HyperCursor external prompt failed:", error);
      if (this._isGenerating) {
        this._recoverFromGenerationFailure(error);
      }
      vscode7.window.showErrorMessage(error instanceof Error ? error.message : "HyperCursor request failed");
    });
  }
  _flushPendingPrompts() {
    if (this._targets.size === 0 || this._pendingPrompts.length === 0)
      return;
    const pending = this._pendingPrompts.splice(0);
    for (const item of pending) {
      this.handleExternalPrompt(item.prompt, item.includeContext);
    }
  }
  async _updateModelList() {
    if (this._targets.size === 0)
      return;
    try {
      const models = await LLMService.fetchAvailableModels();
      const currentConfig = getConfig();
      this._post({
        type: "modelList",
        models,
        currentModel: this._mode === "plan" ? currentConfig.planModeModel : currentConfig.codeModeModel,
        mode: this._mode,
        provider: currentConfig.provider,
        baseUrl: currentConfig.baseUrl
      });
    } catch (e) {
      console.error("Failed to post model list:", e);
    }
  }
  async _applyFileWithPermission(relativePath, code) {
    const normalizedPath = String(relativePath || "").replace(/\\/g, "/").replace(/^\.\//, "");
    const isGranted = this._attachedFiles.some((file) => file.relativePath.replace(/\\/g, "/").replace(/^\.\//, "") === normalizedPath);
    if (!isGranted) {
      vscode7.window.showWarningMessage(`Grant access to ${normalizedPath} before applying edits.`);
      return;
    }
    if (this._permissionMode === "ask") {
      const choice = await vscode7.window.showWarningMessage(
        `Allow HyperCursor to edit ${normalizedPath}?`,
        { modal: true },
        "Allow once"
      );
      if (choice !== "Allow once")
        return;
    }
    await FileAccessService.applyEdit(normalizedPath, code);
  }
  async _setModeModel(model) {
    const key = this._mode === "plan" ? "planModeModel" : "codeModeModel";
    await vscode7.workspace.getConfiguration("hyperCursor").update(key, model, vscode7.ConfigurationTarget.Global);
    vscode7.window.showInformationMessage(`${this._mode === "plan" ? "Plan" : "Code"} mode model set to: ${model}`);
  }
  _syncUiState() {
    this._post({
      type: "uiState",
      mode: this._mode,
      attachedFiles: this._attachedFiles.map((f) => ({ name: f.name, relativePath: f.relativePath })),
      queuedMessages: this._messageQueue.map(({ id, prompt }) => ({ id, text: prompt })),
      isGenerating: this._isGenerating
    });
  }
  _postQueueState() {
    this._post({
      type: "queueState",
      queuedMessages: this._messageQueue.map(({ id, prompt }) => ({ id, text: prompt }))
    });
  }
  _recoverFromGenerationFailure(error) {
    this._isGenerating = false;
    this._cancellationTokenSource?.dispose();
    this._cancellationTokenSource = void 0;
    this._post({
      type: "errorResponse",
      error: error instanceof Error ? error.message : "HyperCursor request failed"
    });
    this._post({ type: "generationState", isGenerating: false });
    void this._drainMessageQueue();
  }
  _enqueueMessage(prompt, includeContext) {
    if (this._messageQueue.length >= _HyperCursorChatViewProvider.MAX_QUEUED_MESSAGES) {
      vscode7.window.showWarningMessage(
        `HyperCursor can queue up to ${_HyperCursorChatViewProvider.MAX_QUEUED_MESSAGES} messages.`
      );
      return;
    }
    const item = {
      id: this._nextQueueId++,
      prompt,
      includeContext
    };
    this._messageQueue.push(item);
    this._postQueueState();
  }
  async _drainMessageQueue() {
    if (this._isGenerating || this._targets.size === 0)
      return;
    const next = this._messageQueue.shift();
    this._postQueueState();
    if (!next)
      return;
    try {
      await this._handleSendMessage(next.prompt, next.includeContext, true);
    } catch (error) {
      console.error("HyperCursor queued prompt failed:", error);
      this._isGenerating = false;
      this._cancellationTokenSource?.dispose();
      this._cancellationTokenSource = void 0;
      this._post({
        type: "errorResponse",
        error: error instanceof Error ? error.message : "Queued HyperCursor request failed"
      });
      this._post({ type: "generationState", isGenerating: false });
      vscode7.window.showErrorMessage(error instanceof Error ? error.message : "Queued HyperCursor request failed");
    }
    if (!this._isGenerating) {
      void this._drainMessageQueue();
    }
  }
  async _refreshAttachedContents() {
    const refreshed = [];
    for (const file of this._attachedFiles) {
      const latest = await FileAccessService.resolveByName(file.relativePath);
      refreshed.push(latest || file);
    }
    this._attachedFiles = refreshed;
  }
  async _handleSendMessage(userPrompt, includeContext, fromQueue = false) {
    if (this._targets.size === 0)
      return;
    if (typeof userPrompt !== "string" || !userPrompt.trim())
      return;
    if (this._isGenerating && !fromQueue) {
      this._enqueueMessage(userPrompt.trim(), includeContext);
      return;
    }
    this._isGenerating = true;
    const generation = ++this._generation;
    this._post({ type: "generationState", isGenerating: true });
    const mentionNames = [...userPrompt.matchAll(/@([^\s@]+)/g)].map((m) => m[1]);
    for (const mention of mentionNames) {
      if (!this._attachedFiles.some((f) => f.name === mention || f.relativePath === mention || f.relativePath.endsWith(mention))) {
        const file = await FileAccessService.resolveByName(mention);
        if (file) {
          this._attachedFiles.push(file);
        }
      }
    }
    await this._refreshAttachedContents();
    this._syncUiState();
    if (generation !== this._generation)
      return;
    let fullPrompt = userPrompt;
    const indexedContext = await CodebaseIndexService.getRelevantContext(userPrompt);
    if (indexedContext) {
      fullPrompt = `${indexedContext}

${fullPrompt}`;
    }
    if (generation !== this._generation)
      return;
    const editorContext = getActiveEditorContext();
    const grantedFiles = FileAccessService.formatForPrompt(this._attachedFiles);
    if (grantedFiles) {
      fullPrompt = `${grantedFiles}

${fullPrompt}`;
    }
    if (includeContext && editorContext) {
      const contextPath = editorContext.filename.replace(/\\/g, "/");
      const alreadyGranted = this._attachedFiles.some((f) => f.fsPath === editorContext.filename || f.relativePath.replace(/\\/g, "/") === contextPath);
      if (!alreadyGranted) {
        if (editorContext.selectedText.trim()) {
          fullPrompt = `Selected Code (${editorContext.filename}):
\`\`\`${editorContext.languageId}
${editorContext.selectedText}
\`\`\`

${fullPrompt}`;
        } else if (editorContext.fullCode.trim()) {
          fullPrompt = `Active File (${editorContext.filename}):
\`\`\`${editorContext.languageId}
${editorContext.fullCode}
\`\`\`

${fullPrompt}`;
        }
      }
    }
    if (generation !== this._generation)
      return;
    const userMsg = { role: "user", content: fullPrompt };
    this._messages.push(userMsg);
    this._post({
      type: "userMessage",
      text: userPrompt,
      displayText: userPrompt,
      contextAttached: includeContext && !!editorContext || this._attachedFiles.length > 0,
      attachedFiles: this._attachedFiles.map((f) => f.relativePath)
    });
    this._post({ type: "startResponse" });
    this._cancellationTokenSource = new vscode7.CancellationTokenSource();
    let accumulatedResponse = "";
    const runtime = getModeRuntime(this._mode);
    const systemPrompt = this._mode === "code" ? runtime.systemPrompt + CODE_MODE_FILE_INSTRUCTIONS : runtime.systemPrompt;
    const projectInstructions = WorkspaceInstructionsService.load();
    try {
      await LLMService.streamChat(
        this._messages,
        (chunk) => {
          if (generation !== this._generation)
            return;
          accumulatedResponse += chunk;
          this._post({
            type: "streamChunk",
            chunk,
            fullText: accumulatedResponse
          });
        },
        async () => {
          if (generation !== this._generation)
            return;
          this._messages.push({ role: "assistant", content: accumulatedResponse });
          this._conversationId = await ConversationManager.saveConversation(
            this._messages,
            this._mode,
            this._conversationId
          ) || this._conversationId;
          this._post({
            type: "endResponse",
            fullText: accumulatedResponse
          });
        },
        (err) => {
          if (generation !== this._generation)
            return;
          this._post({
            type: "errorResponse",
            error: err.message || "Failed to connect to local LLM server"
          });
        },
        this._cancellationTokenSource.token,
        { model: runtime.model, systemPrompt: systemPrompt + projectInstructions }
      );
    } catch (err) {
      this._post({
        type: "errorResponse",
        error: err.message || "Unexpected error"
      });
    } finally {
      if (generation === this._generation) {
        this._isGenerating = false;
        this._cancellationTokenSource?.dispose();
        this._cancellationTokenSource = void 0;
        this._post({ type: "generationState", isGenerating: false });
        if (!fromQueue) {
          void this._drainMessageQueue();
        }
      }
    }
  }
};

// src/providers/inlineCompletionProvider.ts
var vscode8 = __toESM(require("vscode"));
var HyperCursorInlineCompletionProvider = class _HyperCursorInlineCompletionProvider {
  static outputChannel = vscode8.window.createOutputChannel("HyperCursor Debug");
  async provideInlineCompletionItems(document, position, context, token) {
    const enableInline = vscode8.workspace.getConfiguration("hyperCursor").get("enableInlineCompletions", true);
    if (!enableInline) {
      return void 0;
    }
    const lineText = document.lineAt(position.line).text.substring(0, position.character);
    _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
      `[Inline] Triggered at line ${position.line}, col ${position.character}. Line text: "${lineText}"`
    );
    const startLine = Math.max(0, position.line - 25);
    const prefixRange = new vscode8.Range(new vscode8.Position(startLine, 0), position);
    const prefixText = document.getText(prefixRange);
    if (!prefixText.trim()) {
      return void 0;
    }
    const lang = document.languageId && document.languageId !== "plaintext" ? document.languageId : "python";
    const prompt = `# Language: ${lang}
# File: ${document.fileName.split("/").pop()}
${prefixText}`;
    try {
      let completionText = await LLMService.getQuickCompletion(prompt, 32);
      _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
        `[Inline] LLM Raw Response: "${completionText}"`
      );
      if (!completionText) {
        return void 0;
      }
      let cleaned = completionText.split("```")[0].split("\n")[0];
      if (cleaned.startsWith(prompt)) {
        cleaned = cleaned.slice(prompt.length);
      }
      if (cleaned.startsWith(prefixText)) {
        cleaned = cleaned.slice(prefixText.length);
      }
      if (cleaned.startsWith(lineText)) {
        cleaned = cleaned.slice(lineText.length);
      }
      if (lineText.endsWith(" ") && cleaned.startsWith(" ")) {
        cleaned = cleaned.trimStart();
      }
      if (!cleaned.trim()) {
        return void 0;
      }
      _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
        `[Inline] Cleaned Suggestion: "${cleaned}"`
      );
      const item = new vscode8.InlineCompletionItem(cleaned, new vscode8.Range(position, position));
      return [item];
    } catch (error) {
      _HyperCursorInlineCompletionProvider.outputChannel.appendLine(
        `[Inline] Error: ${error}`
      );
      console.error("[HyperCursor] Inline completion error:", error);
      return void 0;
    }
  }
};

// src/providers/diffEditProvider.ts
var vscode9 = __toESM(require("vscode"));
var DiffEditProvider = class {
  /**
   * Cmd/Ctrl+K style inline prompt editor
   */
  static async handleInlineEdit(chatProvider2) {
    const editor = vscode9.window.activeTextEditor;
    if (!editor) {
      vscode9.window.showErrorMessage("No active editor found");
      return;
    }
    const selection = editor.selection;
    const selectedText = editor.document.getText(selection);
    const promptInput = await vscode9.window.showInputBox({
      prompt: "HyperCursor: What would you like to edit or generate?",
      placeHolder: selectedText ? "e.g. Refactor to use async/await, add error handling..." : "e.g. Write a function that parses CSV files..."
    });
    if (!promptInput) {
      return;
    }
    if (chatProvider2) {
      chatProvider2.handleExternalPrompt(promptInput, true);
    }
  }
  static async handleExplainCode(chatProvider2) {
    chatProvider2.handleExternalPrompt("Please explain this code in detail, highlighting key logic and potential edge cases.", true);
  }
  static async handleRefactorCode(chatProvider2) {
    chatProvider2.handleExternalPrompt("Please refactor this code to make it cleaner, more maintainable, and efficient.", true);
  }
  static async handleFixCode(chatProvider2) {
    chatProvider2.handleExternalPrompt("Please analyze this code for bugs, errors, security vulnerabilities, or logic flaws and provide fixed code.", true);
  }
  static async handleGenerateTests(chatProvider2) {
    chatProvider2.handleExternalPrompt("Please write comprehensive unit tests for this code.", true);
  }
};

// src/services/libraryDocsService.ts
var vscode10 = __toESM(require("vscode"));
var LIBRARIES = [
  {
    name: "NumPy",
    url: "https://numpy.org/doc/stable/reference/index.html",
    matches: [/\bimport\s+numpy\b/i, /\bfrom\s+numpy\b/i, /\bnp\./i]
  },
  {
    name: "Pandas",
    url: "https://pandas.pydata.org/docs/",
    matches: [/\bimport\s+pandas\b/i, /\bfrom\s+pandas\b/i, /\bpd\./i]
  },
  {
    name: "React",
    url: "https://react.dev/reference/react",
    matches: [/\bfrom\s+["']react["']/i, /\brequire\(["']react["']\)/i]
  }
];
var LibraryDocsService = class {
  static detectLibrary(source) {
    return LIBRARIES.find((library) => library.matches.some((pattern) => pattern.test(source)));
  }
  static findLibrary(name) {
    return LIBRARIES.find((library) => library.name.toLowerCase() === name.trim().toLowerCase());
  }
  static async download(library) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1e4);
    try {
      const response = await fetch(library.url, {
        signal: controller.signal,
        headers: { "User-Agent": "HyperCursor VS Code extension" }
      });
      if (!response.ok) {
        throw new Error(`Documentation request failed (${response.status})`);
      }
      const html = await response.text();
      const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&#39;/gi, "'").replace(/&quot;/gi, '"').replace(/\s+/g, " ").trim();
      if (!text)
        throw new Error("Documentation page returned no readable text");
      return text.slice(0, 3e4);
    } finally {
      clearTimeout(timeout);
    }
  }
  static async summarizeForActiveFile(sendToModel) {
    const editor = vscode10.window.activeTextEditor;
    const source = editor?.document.getText() || "";
    const detected = this.detectLibrary(source);
    const defaultName = detected?.name || "NumPy";
    const name = await vscode10.window.showInputBox({
      prompt: "Which library documentation should HyperCursor fetch?",
      value: defaultName,
      placeHolder: "NumPy, Pandas, or React"
    });
    if (!name)
      return;
    const library = this.findLibrary(name);
    if (!library) {
      vscode10.window.showErrorMessage("Supported libraries: NumPy, Pandas, and React.");
      return;
    }
    await vscode10.window.withProgress(
      { location: vscode10.ProgressLocation.Notification, title: `Fetching ${library.name} documentation...` },
      async () => {
        try {
          const docs = await this.download(library);
          sendToModel(`Summarize the official ${library.name} documentation below for a developer working in this project. Focus on the most useful APIs, common patterns, correct examples, and important gotchas. Keep the answer practical and concise. Mention that the source is ${library.url}.

DOCUMENTATION:
${docs}`);
        } catch (error) {
          vscode10.window.showErrorMessage(`Could not fetch ${library.name} documentation: ${error.message || "unknown error"}`);
        }
      }
    );
  }
};

// src/extension.ts
var statusBarItem;
var chatProvider;
function activate(context) {
  console.log("HyperCursor extension activated");
  ConversationManager.initialize();
  chatProvider = new HyperCursorChatViewProvider(context.extensionUri);
  context.subscriptions.push(
    vscode11.window.registerWebviewViewProvider(
      HyperCursorChatViewProvider.viewType,
      chatProvider
    )
  );
  const inlineCompletionProvider = new HyperCursorInlineCompletionProvider();
  context.subscriptions.push(
    vscode11.languages.registerInlineCompletionItemProvider(
      [{ scheme: "file" }, { scheme: "untitled" }],
      inlineCompletionProvider
    )
  );
  context.subscriptions.push(
    vscode11.commands.registerCommand("hyperCursor.focusChat", () => {
      vscode11.commands.executeCommand("hyperCursorView.focus");
    }),
    vscode11.commands.registerCommand("hyperCursor.openFloatingChat", () => {
      chatProvider.openFloatingWindow();
    }),
    vscode11.commands.registerCommand("hyperCursor.inlineEdit", () => {
      DiffEditProvider.handleInlineEdit(chatProvider);
    }),
    vscode11.commands.registerCommand("hyperCursor.explainCode", () => {
      DiffEditProvider.handleExplainCode(chatProvider);
    }),
    vscode11.commands.registerCommand("hyperCursor.refactorCode", () => {
      DiffEditProvider.handleRefactorCode(chatProvider);
    }),
    vscode11.commands.registerCommand("hyperCursor.fixCode", () => {
      DiffEditProvider.handleFixCode(chatProvider);
    }),
    vscode11.commands.registerCommand("hyperCursor.generateTests", () => {
      DiffEditProvider.handleGenerateTests(chatProvider);
    }),
    vscode11.commands.registerCommand("hyperCursor.fetchLibraryDocs", () => {
      LibraryDocsService.summarizeForActiveFile((prompt) => chatProvider.handleExternalPrompt(prompt, true));
    }),
    vscode11.commands.registerCommand("hyperCursor.indexCodebase", async () => {
      const count = await CodebaseIndexService.rebuild();
      vscode11.window.showInformationMessage(`HyperCursor indexed ${count} files in this workspace.`);
    }),
    vscode11.commands.registerCommand("hyperCursor.switchToPlanMode", () => {
      chatProvider.setMode("plan");
    }),
    vscode11.commands.registerCommand("hyperCursor.switchToCodeMode", () => {
      chatProvider.setMode("code");
    }),
    vscode11.commands.registerCommand("hyperCursor.selectFile", () => {
      chatProvider.attachFileByName();
    }),
    vscode11.commands.registerCommand("hyperCursor.copyTerminalOutput", () => {
      chatProvider.copyLastTerminalOutput();
    }),
    vscode11.commands.registerCommand("hyperCursor.viewConversations", () => {
      chatProvider.viewConversations();
    })
  );
  statusBarItem = vscode11.window.createStatusBarItem(vscode11.StatusBarAlignment.Right, 100);
  statusBarItem.command = "hyperCursor.openFloatingChat";
  updateStatusBar();
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);
  context.subscriptions.push(
    vscode11.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("hyperCursor")) {
        updateStatusBar();
      }
    })
  );
}
function updateStatusBar() {
  const config = getConfig();
  statusBarItem.text = `$(sparkle) HyperCursor`;
  statusBarItem.tooltip = `Click to open floating chat
Provider: ${config.provider}
Plan: ${config.planModeModel}
Code: ${config.codeModeModel}`;
}
function deactivate() {
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate,
  deactivate
});
