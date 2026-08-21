export function getChatHtml(layout: 'sidebar' | 'panel', logoUri: string, spongebobUri?: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>HyperCursor</title>
    <style>
        :root {
            --bg: var(--vscode-sideBar-background, #1e1e1e);
            --fg: var(--vscode-foreground, #cccccc);
            --muted: var(--vscode-descriptionForeground, rgba(255,255,255,0.55));
            --border: var(--vscode-widget-border, rgba(127,127,127,0.2));
            --accent: var(--vscode-button-background, #0e639c);
            --accent-fg: var(--vscode-button-foreground, #ffffff);
            --accent-hover: var(--vscode-button-hoverBackground, #1177bb);
            --editor: var(--vscode-editor-background, #1e1e1e);
            --input-bg: var(--vscode-input-background, #252526);
            --input-fg: var(--vscode-input-foreground, #cccccc);
            --input-border: var(--vscode-input-border, rgba(127,127,127,0.3));
            --focus: var(--vscode-focusBorder, #007acc);
            --danger: var(--vscode-errorForeground, #f87171);
            --radius: 6px;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { height: 100%; width: 100%; overflow: hidden; }

        body {
            font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, 'Courier New', monospace);
            font-size: 12px;
            color: var(--fg);
            background: var(--bg);
        }

        .app {
            display: flex;
            flex-direction: column;
            width: 100%;
            height: 100%;
            min-width: 0;
            min-height: 0;
        }

        body.layout-panel .app {
            max-width: 900px;
            margin: 0 auto;
        }

        /* Topbar */
        .topbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 8px 12px;
            border-bottom: 1px solid var(--border);
            background: color-mix(in srgb, var(--bg) 95%, #ffffff 5%);
            flex-shrink: 0;
        }

        .brand {
            display: flex;
            flex-direction: column;
            min-width: 0;
            font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, 'Courier New', monospace);
        }

        .brand-name {
            font-size: 12.5px;
            font-weight: 600;
            color: var(--fg);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, 'Courier New', monospace);
        }

        .brand-sub {
            font-size: 9.5px;
            color: var(--muted);
            font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, 'Courier New', monospace);
        }

        .segment {
            display: inline-flex;
            padding: 2px;
            border: 1px solid var(--border);
            border-radius: var(--radius);
            background: var(--input-bg);
            flex-shrink: 0;
        }

        .segment button {
            border: 0;
            background: transparent;
            color: var(--muted);
            padding: 3px 10px;
            border-radius: calc(var(--radius) - 2px);
            font-size: 11px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.15s ease;
        }

        .segment button.active {
            background: var(--accent);
            color: var(--accent-fg);
            font-weight: 600;
        }

        .icon-row {
            display: flex;
            align-items: center;
            gap: 2px;
            flex-shrink: 0;
        }

        .icon-btn {
            width: 26px;
            height: 26px;
            border: 0;
            border-radius: var(--radius);
            background: transparent;
            color: var(--muted);
            cursor: pointer;
            display: grid;
            place-items: center;
            transition: background 0.15s ease, color 0.15s ease;
        }

        .icon-btn:hover {
            background: color-mix(in srgb, var(--fg) 10%, transparent);
            color: var(--fg);
        }

        .icon-btn svg {
            width: 14px;
            height: 14px;
            fill: none;
            stroke: currentColor;
            stroke-width: 1.8;
        }

        /* Thread & Messages */
        .thread {
            flex: 1;
            min-height: 0;
            position: relative;
            overflow: hidden;
            display: flex;
            flex-direction: column;
        }

        .messages {
            flex: 1;
            overflow-y: auto;
            padding: 12px 14px 20px;
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            height: 100%;
            color: var(--muted);
            padding: 24px;
            gap: 8px;
        }

        .empty-mark {
            width: 130px;
            height: 130px;
            display: grid;
            place-items: center;
            margin-bottom: 12px;
            filter: drop-shadow(0 6px 14px rgba(0,0,0,0.35));
            animation: stickerFloat 3s ease-in-out infinite;
        }

        .empty-mark img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
            display: block;
        }

        @keyframes stickerFloat {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-6px); }
        }

        .empty h2 {
            font-size: 15px;
            font-weight: 600;
            color: var(--fg);
            margin-bottom: 6px;
        }

        .empty p {
            font-size: 11.5px;
            max-width: 240px;
            line-height: 1.5;
        }

        .msg {
            display: flex;
            flex-direction: column;
            max-width: 100%;
        }

        .msg.user {
            align-items: flex-end;
        }

        .msg.assistant {
            align-items: flex-start;
        }

        .bubble {
            line-height: 1.5;
            font-size: 12.5px;
            max-width: 90%;
            word-wrap: break-word;
        }

        .msg.user .bubble {
            background: color-mix(in srgb, var(--accent) 25%, var(--input-bg));
            border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--border));
            border-radius: 12px 12px 2px 12px;
            padding: 8px 12px;
            color: var(--fg);
        }

        .msg.assistant .bubble {
            background: var(--input-bg);
            border: 1px solid var(--border);
            border-radius: 12px 12px 12px 2px;
            padding: 10px 14px;
            color: var(--fg);
            width: 100%;
        }

        .context-tag {
            font-size: 10px;
            color: var(--muted);
            margin-bottom: 4px;
            display: flex;
            align-items: center;
            gap: 4px;
        }

        pre {
            background: var(--editor);
            border: 1px solid var(--border);
            border-radius: 6px;
            padding: 10px;
            margin: 8px 0;
            overflow-x: auto;
        }

        code {
            font-family: var(--vscode-editor-font-family, monospace);
            font-size: 11.5px;
        }

        .code-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 6px;
            margin-top: 6px;
        }

        .action-btn {
            border: 1px solid var(--border);
            background: transparent;
            color: var(--fg);
            border-radius: 4px;
            padding: 2px 8px;
            font-size: 10.5px;
            cursor: pointer;
        }

        .action-btn:hover { background: color-mix(in srgb, var(--fg) 10%, transparent); }
        .apply-btn { border-color: color-mix(in srgb, var(--accent) 50%, var(--border)); color: var(--accent-hover); }

        .error-banner {
            border: 1px solid color-mix(in srgb, var(--danger) 40%, var(--border));
            background: color-mix(in srgb, var(--danger) 10%, transparent);
            color: var(--danger);
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 11.5px;
            margin-bottom: 8px;
        }

        /* Message Queue */
        .message-queue {
            display: none;
            margin: 0 8px 6px;
            padding: 6px 10px;
            border: 1px solid var(--border);
            border-radius: var(--radius);
            background: var(--input-bg);
        }

        .message-queue.visible { display: block; }

        .queue-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: var(--muted);
            font-size: 10.5px;
            margin-bottom: 4px;
        }

        .queue-clear, .queue-remove {
            border: 0;
            background: transparent;
            color: var(--muted);
            cursor: pointer;
        }
        .queue-clear:hover, .queue-remove:hover { color: var(--fg); }

        .queue-item {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            color: var(--fg);
            padding: 2px 0;
        }

        .queue-text {
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            flex: 1;
        }

        /* Composer Footer */
        .composer {
            flex-shrink: 0;
            margin: 0 8px 10px;
            padding: 8px;
            border: 1px solid var(--border);
            border-radius: 10px;
            background: var(--input-bg);
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .chips { display: flex; flex-wrap: wrap; gap: 4px; }

        .file-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 10px;
            padding: 2px 8px;
            border-radius: 12px;
            border: 1px solid var(--border);
            background: color-mix(in srgb, var(--fg) 5%, transparent);
            color: var(--fg);
        }

        .file-chip button {
            border: 0;
            background: none;
            color: var(--muted);
            cursor: pointer;
            font-size: 12px;
            line-height: 1;
        }
        .file-chip button:hover { color: var(--danger); }

        textarea {
            width: 100%;
            min-height: 44px;
            max-height: 140px;
            border: 0;
            resize: vertical;
            outline: none;
            background: transparent;
            color: var(--input-fg);
            font-family: inherit;
            font-size: 12.5px;
            line-height: 1.45;
            padding: 4px 6px;
        }

        textarea::placeholder {
            color: var(--muted);
        }

        .file-access { display: none; }
        .file-access.open { display: block; margin-bottom: 4px; }
        .file-access input {
            width: 100%;
            height: 28px;
            padding: 0 8px;
            border: 1px solid var(--focus);
            border-radius: var(--radius);
            background: var(--editor);
            color: var(--fg);
            font-size: 11.5px;
            outline: none;
        }
        .file-access small { font-size: 10px; color: var(--muted); margin-top: 2px; display: block; }

        .composer-bar {
            display: flex;
            align-items: center;
            gap: 6px;
            width: 100%;
        }

        .ghost {
            border: 1px solid var(--border);
            background: transparent;
            color: var(--fg);
            border-radius: 6px;
            height: 26px;
            padding: 0 8px;
            font-size: 10.5px;
            font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, 'Courier New', monospace);
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            white-space: nowrap;
        }

        .ghost:hover {
            background: color-mix(in srgb, var(--fg) 8%, transparent);
        }

        .permission-wrap {
            position: relative;
        }

        .permission-menu {
            display: none;
            position: absolute;
            left: 0;
            bottom: 32px;
            width: 230px;
            padding: 4px;
            background: var(--input-bg);
            border: 1px solid var(--border);
            border-radius: 8px;
            box-shadow: 0 4px 16px rgba(0,0,0,0.3);
            z-index: 20;
        }

        .permission-menu.open { display: block; }

        .permission-option {
            display: block;
            width: 100%;
            padding: 6px 8px;
            border: 0;
            border-radius: 4px;
            background: transparent;
            color: var(--fg);
            text-align: left;
            cursor: pointer;
        }

        .permission-option:hover, .permission-option.selected {
            background: color-mix(in srgb, var(--accent) 20%, transparent);
        }

        .permission-option strong { display: block; font-size: 11px; }
        .permission-option small { display: block; font-size: 9.5px; color: var(--muted); }

        .model-picker {
            position: relative;
            flex: 0 1 auto;
            max-width: 160px;
            min-width: 90px;
        }

        .composer-model {
            width: 100%;
            height: 26px;
            padding: 0 8px;
            border: 1px solid var(--border);
            border-radius: 6px;
            background: transparent;
            color: var(--fg);
            font-size: 10.5px;
            font-family: var(--vscode-editor-font-family, 'Cascadia Code', Consolas, 'Courier New', monospace);
            text-align: left;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            cursor: pointer;
        }

        .composer-model:hover {
            border-color: var(--focus);
        }

        .model-menu {
            display: none;
            position: absolute;
            right: 0;
            bottom: 32px;
            width: 220px;
            max-height: 200px;
            overflow-y: auto;
            padding: 4px;
            background: var(--input-bg);
            border: 1px solid var(--border);
            border-radius: 6px;
            box-shadow: 0 4px 16px rgba(0,0,0,0.3);
            z-index: 20;
        }

        .model-menu.open { display: block; }

        .model-option {
            display: block;
            width: 100%;
            padding: 6px 8px;
            border: 0;
            border-radius: 4px;
            background: transparent;
            color: var(--fg);
            font-size: 11px;
            text-align: left;
            cursor: pointer;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .model-option:hover, .model-option.selected {
            background: var(--accent);
            color: var(--accent-fg);
        }

        .send {
            width: 28px;
            height: 28px;
            border: 0;
            border-radius: 50%;
            background: var(--accent);
            color: var(--accent-fg);
            cursor: pointer;
            display: grid;
            place-items: center;
            flex-shrink: 0;
            margin-left: auto;
            transition: background 0.15s ease;
        }

        .send:hover { background: var(--accent-hover); }
        .send svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.2; }

        .active-file-toggle {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            color: var(--muted);
            cursor: pointer;
        }

        .typing-dots span {
            display: inline-block;
            width: 4px;
            height: 4px;
            margin-right: 2px;
            border-radius: 50%;
            background: var(--muted);
            animation: typing 1.4s infinite ease-in-out both;
        }
        .typing-dots span:nth-child(1) { animation-delay: -0.32s; }
        .typing-dots span:nth-child(2) { animation-delay: -0.16s; }
        @keyframes typing {
            0%, 80%, 100% { transform: scale(0.4); opacity: 0.4; }
            40% { transform: scale(1); opacity: 1; }
        }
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
                ${layout === 'sidebar' ? `<button class="icon-btn" id="popoutBtn" title="Open floating window">
                    <svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-9 9"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>
                </button>` : ''}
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

        <div class="thread">
            <div class="messages" id="chatContainer">
                <div class="empty" id="emptyState">
                    ${spongebobUri ? `<div class="empty-mark"><img id="stickerImg" src="${spongebobUri}" onload="removeWhiteBackground(this)" alt="Sticker" /></div>` : ''}
                    <h2>HyperCursor</h2>
                    <p>Ask questions, edit code, or plan architecture with your local LLM.</p>
                </div>
            </div>
        </div>

        <div class="message-queue" id="messageQueue" aria-live="polite"></div>

        <footer class="composer">
            <div class="chips" id="attachedFiles"></div>
            <textarea id="promptInput" placeholder="Ask about this file or your code..."></textarea>
            <div class="file-access" id="fileAccess">
                <input id="fileAccessInput" placeholder="e.g. extension.ts or src/providers/chatViewProvider.ts" />
                <small>Grant file access. Press Enter to confirm or Escape to cancel.</small>
            </div>
            <div class="composer-bar">
                <button class="ghost" id="attachBtn" title="Grant file access by name">+ Attach</button>
                <button class="ghost" id="terminalBtn" title="Copy last terminal output into chat">&gt;_ Terminal</button>
                <div class="permission-wrap">
                    <button class="ghost" id="permissionBtn" title="Permissions">✋ Permissions</button>
                    <div class="permission-menu" id="permissionMenu">
                        <button class="permission-option selected" data-permission="ask">
                            <strong>Ask for approval</strong><small>Ask before editing files</small>
                        </button>
                        <button class="permission-option" data-permission="approve">
                            <strong>Approve for me</strong><small>Auto-approve safe actions</small>
                        </button>
                        <button class="permission-option" data-permission="full">
                            <strong>Full access</strong><small>Unrestricted access</small>
                        </button>
                    </div>
                </div>
                <div class="model-picker">
                    <button id="modelSelect" class="composer-model" title="Choose a model">Select model...</button>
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

        function removeWhiteBackground(imgEl) {
            if (!imgEl || imgEl.getAttribute('data-bg-removed')) return;
            const src = imgEl.src || '';
            if (/\.gif(\?.*)?$/i.test(src)) return; // Preserve animated GIF playback
            try {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = function() {
                    canvas.width = img.naturalWidth || img.width || 120;
                    canvas.height = img.naturalHeight || img.height || 120;
                    if (!canvas.width || !canvas.height) return;
                    ctx.drawImage(img, 0, 0);
                    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const data = imgData.data;
                    for (let i = 0; i < data.length; i += 4) {
                        const r = data[i], g = data[i+1], b = data[i+2];
                        if (r > 230 && g > 230 && b > 230) {
                            data[i+3] = 0; // Transparent
                        }
                    }
                    ctx.putImageData(imgData, 0, 0);
                    imgEl.src = canvas.toDataURL('image/png');
                    imgEl.setAttribute('data-bg-removed', 'true');
                };
                img.src = imgEl.src;
            } catch (e) {
                // Fallback
            }
        }

        const spongebobUri = "${spongebobUri || ''}";
        function showEmpty() {
            chatContainer.innerHTML = '';
            const el = document.createElement('div');
            el.className = 'empty';
            el.id = 'emptyState';
            const imgHtml = spongebobUri ? '<div class="empty-mark"><img id="stickerImg" src="' + spongebobUri + '" onload="removeWhiteBackground(this)" alt="Sticker" /></div>' : '';
            el.innerHTML = imgHtml + '<h2>HyperCursor</h2><p>Ask questions, edit code, or plan architecture with your local LLM.</p>';
            chatContainer.appendChild(el);
            const imgEl = el.querySelector('#stickerImg');
            if (imgEl) removeWhiteBackground(imgEl);
        }

        let pastedImages = [];

        function renderImageChips() {
            attachedFiles.querySelectorAll('.image-chip').forEach((el) => el.remove());
            pastedImages.forEach((imgSrc, idx) => {
                const chip = document.createElement('div');
                chip.className = 'file-chip image-chip';
                chip.innerHTML = '<img src="' + imgSrc + '" style="width: 18px; height: 18px; object-fit: cover; border-radius: 3px;" /> <span>Pasted Image</span> <button type="button">×</button>';
                chip.querySelector('button').onclick = () => {
                    pastedImages.splice(idx, 1);
                    renderImageChips();
                };
                attachedFiles.appendChild(chip);
            });
        }

        promptInput.addEventListener('paste', (e) => {
            const items = e.clipboardData && e.clipboardData.items;
            if (!items) return;
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                if (item.type.indexOf('image') !== -1) {
                    e.preventDefault();
                    const blob = item.getAsFile();
                    if (!blob) continue;
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const base64 = event.target.result;
                        pastedImages.push(base64);
                        renderImageChips();
                    };
                    reader.readAsDataURL(blob);
                }
            }
        });

        function sendMessage() {
            const text = promptInput.value.trim();
            if (!text && pastedImages.length === 0) return;
            vscode.postMessage({
                type: 'sendMessage',
                text: text,
                images: pastedImages,
                includeContext: true
            });
            promptInput.value = '';
            pastedImages = [];
            renderImageChips();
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
                remove.textContent = '×';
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
        if (permissionBtn && permissionMenu) {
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
        }
        document.addEventListener('click', () => {
            if (permissionMenu) permissionMenu.classList.remove('open');
            if (modelMenu) modelMenu.classList.remove('open');
        });
        if (modelSelect && modelMenu) {
            modelSelect.addEventListener('click', (e) => {
                e.stopPropagation();
                modelMenu.classList.toggle('open');
            });
        }
        promptInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        if (clearBtn) clearBtn.addEventListener('click', () => vscode.postMessage({ type: 'clearHistory' }));
        if (refreshBtn) refreshBtn.addEventListener('click', () => vscode.postMessage({ type: 'refreshModels' }));
        if (settingsBtn) settingsBtn.addEventListener('click', () => vscode.postMessage({ type: 'openSettings' }));
        if (attachBtn && fileAccess && fileAccessInput) {
            attachBtn.addEventListener('click', () => {
                fileAccess.classList.add('open');
                fileAccessInput.focus();
            });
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
        }
        if (terminalBtn) terminalBtn.addEventListener('click', () => vscode.postMessage({ type: 'copyTerminalOutput' }));
        if (popoutBtn) popoutBtn.addEventListener('click', () => vscode.postMessage({ type: 'openFloating' }));
        if (planModeBtn) planModeBtn.addEventListener('click', () => vscode.postMessage({ type: 'setMode', mode: 'plan' }));
        if (codeModeBtn) codeModeBtn.addEventListener('click', () => vscode.postMessage({ type: 'setMode', mode: 'code' }));

        function setModeUi(mode) {
            if (planModeBtn) planModeBtn.classList.toggle('active', mode === 'plan');
            if (codeModeBtn) codeModeBtn.classList.toggle('active', mode === 'code');
            if (modelLabel) modelLabel.textContent = mode === 'plan' ? 'Plan model' : 'Code model';
        }

        function renderAttached(files) {
            if (!attachedFilesEl) return;
            attachedFilesEl.innerHTML = '';
            (files || []).forEach((f) => {
                const chip = document.createElement('span');
                chip.className = 'file-chip';
                chip.innerHTML = escapeHtml(f.relativePath) + ' <button title="Remove">×</button>';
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
                    if (!modelMenu || !modelSelect) break;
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
                    modelSelect.textContent = message.currentModel || models[0] || 'Select model...';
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
                        ? promptInput.value.trim() + '\\n\\n'
                        : '') + 'Terminal output:\\n' + message.text;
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
                    showEmpty();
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

        // Tell the extension that this listener is ready before it sends initial state.
        vscode.postMessage({ type: 'webviewReady' });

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
            if (!container) return;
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
