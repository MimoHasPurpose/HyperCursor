export function getChatHtml(layout: 'sidebar' | 'panel', logoUri: string): string {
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
        .topbar::before { content: "‹"; color: #858585; font-size: 28px; line-height: 1; margin-right: 6px; }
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
        .context-toggle::before { content: "✋"; font-size: 17px; filter: grayscale(1); opacity: .75; }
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
        .permission-option.selected::after { content: "✓"; color: #bdbdbd; font-size: 16px; }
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

        <div class="model-row">
            <span class="model-label">Model</span>
            <select id="modelSelectLegacy" title="Model for the current mode">
                <option value="">Loading models…</option>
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
                            <span>◉</span><span><strong>Approve for me</strong><small>Only ask for actions detected as potentially unsafe</small></span>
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
                        ? promptInput.value.trim() + '\n\n'
                        : '') + 'Terminal output:\n' + message.text;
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
