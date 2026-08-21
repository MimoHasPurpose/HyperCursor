"use strict";var we=Object.create;var G=Object.defineProperty;var xe=Object.getOwnPropertyDescriptor;var Ce=Object.getOwnPropertyNames;var Me=Object.getPrototypeOf,ke=Object.prototype.hasOwnProperty;var _e=(r,e)=>{for(var t in e)G(r,t,{get:e[t],enumerable:!0})},ie=(r,e,t,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of Ce(e))!ke.call(r,o)&&o!==t&&G(r,o,{get:()=>e[o],enumerable:!(s=xe(e,o))||s.enumerable});return r};var y=(r,e,t)=>(t=r!=null?we(Me(r)):{},ie(e||!r||!r.__esModule?G(t,"default",{value:r,enumerable:!0}):t,r)),Se=r=>ie(G({},"__esModule",{value:!0}),r);var Fe={};_e(Fe,{activate:()=>Pe,deactivate:()=>Ie});module.exports=Se(Fe);var u=y(require("vscode"));var l=y(require("vscode")),he=y(require("path")),X=y(require("fs"));var re=y(require("vscode")),te=async(r,e={},t=15e3)=>{let s=new AbortController,o=setTimeout(()=>s.abort(),t);try{return await fetch(r,{...e,signal:s.signal})}finally{clearTimeout(o)}},V=(r,e)=>`${/\/v1$/i.test(r)?r:`${r}/v1`}/${e}`;function _(){let r=re.workspace.getConfiguration("hyperCursor"),e=r.get("model","qwen2.5-coder");return{provider:r.get("provider","Ollama Native"),baseUrl:r.get("baseUrl","http://localhost:11434").replace(/\/+$/,""),model:e,planModeModel:r.get("planModeModel","")||e,codeModeModel:r.get("codeModeModel","")||e,temperature:r.get("temperature",.2),systemPrompt:r.get("systemPrompt","You are HyperCursor, an expert AI programming assistant."),planModeSystemPrompt:r.get("planModeSystemPrompt","You are HyperCursor in Plan Mode. Focus on architecture, design patterns, project structure, and high-level planning."),codeModeSystemPrompt:r.get("codeModeSystemPrompt","You are HyperCursor in Code Mode. Focus on writing clean, efficient, and correct code."),inlineCompletionModel:r.get("inlineCompletionModel","")}}function ae(r){let e=_();return r==="plan"?{model:e.planModeModel,systemPrompt:e.planModeSystemPrompt}:{model:e.codeModeModel,systemPrompt:e.codeModeSystemPrompt}}var $=class{static async fetchAvailableModels(){let e=_(),t=e.provider.includes("Ollama"),s=[];t?(s.push(`${e.baseUrl}/api/tags`),e.baseUrl.includes("localhost")&&s.push(`${e.baseUrl.replace("localhost","127.0.0.1")}/api/tags`)):(s.push(V(e.baseUrl,"models")),e.baseUrl.includes("localhost")&&s.push(V(e.baseUrl.replace("localhost","127.0.0.1"),"models")));for(let o of s)try{let i=await te(o,{},4e3);if(!i.ok)continue;let a=await i.json();if(t&&a.models&&Array.isArray(a.models)){let n=a.models.map(c=>c.name||c.model).filter(Boolean);if(n.length>0)return n}else if(a.data&&Array.isArray(a.data)){let n=a.data.map(c=>c.id).filter(Boolean);if(n.length>0)return n}}catch{}return[e.model]}static async streamChat(e,t,s,o,i,a){let n=_(),c=n.provider.includes("Ollama"),d=a?.model||n.model,g=a?.systemPrompt??n.systemPrompt,p=[];g&&p.push({role:"system",content:g}),p.push(...e);let x=new AbortController;i&&i.onCancellationRequested(()=>x.abort());let b=c?`${n.baseUrl}/api/chat`:V(n.baseUrl,"chat/completions"),I=c?p.map(h=>({role:h.role,content:h.content,...h.images&&h.images.length>0?{images:h.images.map(f=>f.replace(/^data:image\/\w+;base64,/,""))}:{}})):p.map(h=>{if(h.images&&h.images.length>0&&h.role==="user"){let f=[{type:"text",text:h.content||" "}];return h.images.forEach(k=>{f.push({type:"image_url",image_url:{url:k}})}),{role:h.role,content:f}}return{role:h.role,content:h.content}}),O=c?{model:d,messages:I,stream:!0,options:{temperature:n.temperature}}:{model:d,messages:I,temperature:n.temperature,stream:!0},j;try{j=setTimeout(()=>x.abort(),12e4);let h=await fetch(b,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(O),signal:x.signal});if(!h.ok){let B=await h.text();o(new Error(`Server error (${h.status}): ${B}`));return}if(!h.body){o(new Error("No response body received from server"));return}let f=h.body.getReader(),k=new TextDecoder("utf-8"),F="";for(;;){let{done:B,value:ve}=await f.read();if(B)break;F+=k.decode(ve,{stream:!0});let oe=F.split(`
`);F=oe.pop()||"";for(let be of oe){let Q=be.trim();if(Q){if(c)try{let D=JSON.parse(Q);D.message?.content&&t(D.message.content)}catch{}else if(Q.startsWith("data: ")){let D=Q.replace(/^data:\s*/,"");if(D==="[DONE]")continue;try{let ne=JSON.parse(D).choices?.[0]?.delta?.content;ne&&t(ne)}catch{}}}}}if(F.trim()&&c)try{let B=JSON.parse(F.trim());B.message?.content&&t(B.message.content)}catch{}await s()}catch(h){h.name==="AbortError"?o(new Error("Request cancelled")):o(h)}finally{j&&clearTimeout(j)}}static async getQuickCompletion(e,t=32){let s=_(),o=s.provider.includes("Ollama"),i=s.inlineCompletionModel||s.model;if(o){let a=`${s.baseUrl}/api/generate`,n=await te(a,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:i,prompt:e,stream:!1,options:{temperature:.1,num_predict:t,stop:[`
`]}})});if(!n.ok)throw new Error(`Completion server error (${n.status})`);return(await n.json()).response||""}else{let a=V(s.baseUrl,"completions"),n=await te(a,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:i,prompt:e,max_tokens:t,temperature:.1,stop:[`
`]})});if(!n.ok)throw new Error(`Completion server error (${n.status})`);return(await n.json()).choices?.[0]?.text||""}}};var H=y(require("vscode")),ce=y(require("path"));function de(){let r=H.window.activeTextEditor;if(!r)return null;let e=r.document,t=H.workspace.getWorkspaceFolder(e.uri),s=r.selection,o=e.getText(s),i=e.getText(),a=s.active.line,n=s.active.character;return{filename:t?ce.relative(t.uri.fsPath,e.uri.fsPath).replace(/\\/g,"/"):e.fileName,languageId:e.languageId,selectedText:o,fullCode:i,cursorLine:a,cursorColumn:n}}async function le(r){let e=H.window.activeTextEditor;return e?e.edit(t=>{t.replace(e.selection,r)}):!1}async function pe(r){let e=H.window.activeTextEditor;return e?e.edit(t=>{t.insert(e.selection.active,r)}):!1}var J=y(require("vscode")),v=y(require("fs")),M=y(require("path")),S=class{static conversationsDir=null;static initialize(){let e=J.workspace.workspaceFolders?.[0];if(!e)return null;let t=M.join(e.uri.fsPath,".hypercursor","conversations");return this.conversationsDir===t&&v.existsSync(t)?t:(this.conversationsDir=t,v.existsSync(this.conversationsDir)||v.mkdirSync(this.conversationsDir,{recursive:!0}),this.conversationsDir)}static async saveConversation(e,t,s){if(!J.workspace.getConfiguration("hyperCursor").get("saveConversations",!0)||(this.conversationsDir||this.initialize(),!this.conversationsDir))return"";let i=s||this.generateId(),a=Date.now(),n=`${i}.md`,c=M.join(this.conversationsDir,n),d=this.toMarkdown(i,t,a,e);try{v.writeFileSync(c,d,"utf-8");let g=M.join(this.conversationsDir,`${i}.json`);return v.existsSync(g)&&v.unlinkSync(g),i}catch(g){return console.error("Failed to save conversation:",g),""}}static async loadConversation(e){if(!this.conversationsDir)return[];try{let t=v.readFileSync(M.join(this.conversationsDir,e),"utf-8");return e.endsWith(".md")?this.fromMarkdown(t):this.fromLegacyJson(t)}catch(t){return console.error("Failed to load conversation:",t),[]}}static async listConversations(){if(!this.conversationsDir||!v.existsSync(this.conversationsDir))return[];try{let e=v.readdirSync(this.conversationsDir).filter(s=>s.endsWith(".md")||s.endsWith(".json")).sort().reverse(),t=[];for(let s of e)try{let o=v.readFileSync(M.join(this.conversationsDir,s),"utf-8"),i=s.endsWith(".md")?this.readMarkdownMetadata(o):this.readLegacyMetadata(o),a=s.endsWith(".md")?this.fromMarkdown(o):this.fromLegacyJson(o),n=a.find(c=>c.role==="user");t.push({id:i.id||M.basename(s,M.extname(s)),filename:s,timestamp:i.timestamp||v.statSync(M.join(this.conversationsDir,s)).mtimeMs,mode:i.mode==="plan"?"plan":"code",messageCount:a.length,preview:n?.content.substring(0,100)||"Empty conversation"})}catch{}return t.sort((s,o)=>o.timestamp-s.timestamp),t}catch(e){return console.error("Failed to list conversations:",e),[]}}static async deleteConversation(e){if(!this.conversationsDir)return!1;try{for(let t of v.readdirSync(this.conversationsDir))t.startsWith(e)&&(t.endsWith(".md")||t.endsWith(".json"))&&v.unlinkSync(M.join(this.conversationsDir,t));return!0}catch(t){return console.error("Failed to delete conversation:",t),!1}}static async exportAsMarkdown(e){if(!this.conversationsDir)return null;let t=(await this.listConversations()).find(s=>s.id===e);return t?M.join(this.conversationsDir,t.filename):null}static getStickerFileName(){let e=J.workspace.workspaceFolders?.[0];if(!e)return"spongebob.gif";let t=M.join(e.uri.fsPath,"media");try{if(v.existsSync(t)){let o=v.readdirSync(t).find(i=>/\.(gif|png|jpg|jpeg|webp)$/i.test(i)&&i!=="logo.svg");if(o)return o}}catch{}return"spongebob.gif"}static toMarkdown(e,t,s,o){let i=o.filter(c=>c.role!=="system"),a=this.getStickerFileName(),n=`---
id: ${e}
mode: ${t}
timestamp: ${s}
messageCount: ${i.length}
---

`;n+=`<img src="../../media/${a}" align="right" width="110" style="float: right; margin-top: -12px; margin-bottom: 10px; margin-left: 10px;" alt="Sticker" />

`,n+=`# HyperCursor Conversation

`,n+=`**Mode:** ${t}

**Date:** ${new Date(s).toLocaleString()}

---

`;for(let c of i){let d=c.role==="user"?"User":"Assistant";n+=`## ${d}

${c.content}

---

`}return n}static fromMarkdown(e){let t=[],s=[...e.matchAll(/^## (User|Assistant)\s*$/gm)];for(let o=0;o<s.length;o++){let i=s[o],a=(i.index||0)+i[0].length,n=o+1<s.length&&s[o+1].index||e.length,c=e.slice(a,n).replace(/^\s+|\s+$/g,"").replace(/\n---\s*$/g,"").trim();t.push({role:i[1].toLowerCase(),content:c})}return t}static readMarkdownMetadata(e){let t=e.match(/^---\n([\s\S]*?)\n---/),s={};for(let o of(t?.[1]||"").split(`
`)){let i=o.indexOf(":");i>0&&(s[o.slice(0,i).trim()]=o.slice(i+1).trim())}return{id:s.id,mode:s.mode==="plan"?"plan":"code",timestamp:Number(s.timestamp)}}static fromLegacyJson(e){try{return JSON.parse(e).messages||[]}catch{return[]}}static readLegacyMetadata(e){try{let t=JSON.parse(e);return{id:t.id,mode:t.mode,timestamp:t.timestamp}}catch{return{}}}static generateId(){if(!this.conversationsDir||!v.existsSync(this.conversationsDir))return"conv1";try{let e=v.readdirSync(this.conversationsDir),t=0;for(let s of e){let o=s.match(/^conv_?(\d+)\.(md|json)$/i);if(o){let i=parseInt(o[1],10);!isNaN(i)&&i>t&&(t=i)}}return`conv${t+1}`}catch{return"conv1"}}};var m=y(require("vscode")),w=y(require("path")),A=class{static async resolveByName(e){let t=e.replace(/^@/,"").trim().replace(/\\/g,"/");if(!t)return;let s=w.posix.normalize(t);if(w.posix.isAbsolute(t)||/^[a-zA-Z]:\//.test(t)||s===".."||s.startsWith("../")){m.window.showWarningMessage("Only files inside the current workspace can be granted.");return}let o=m.workspace.workspaceFolders?.[0];if(!o){m.window.showWarningMessage("Open a folder so HyperCursor can grant file access.");return}let i=o.uri,a=m.Uri.joinPath(i,t);try{if((await m.workspace.fs.stat(a)).type&m.FileType.File)return this._readAttached(a,o)}catch{}let n=w.posix.basename(t),c=await m.workspace.findFiles(`**/${n}`,"**/{node_modules,dist,.git,.hypercursor}/**",30),d=t.includes("/")?c.filter(p=>this._toRelative(p,o).replace(/\\/g,"/").endsWith(t)):c;if(d.length===0){m.window.showWarningMessage(`No file found matching "${t}".`);return}if(d.length===1)return this._readAttached(d[0],o);let g=await m.window.showQuickPick(d.map(p=>({label:w.basename(p.fsPath),description:this._toRelative(p,o),uri:p})),{placeHolder:`Multiple files match "${t}". Choose one to grant access.`});return g?this._readAttached(g.uri,o):void 0}static async applyEdit(e,t){let s=m.workspace.workspaceFolders?.[0];if(!s)return m.window.showWarningMessage("Open a folder to apply file edits."),!1;let o=w.posix.normalize(e.replace(/\\/g,"/").replace(/^\/+/,""));if(!o||o===".")return m.window.showErrorMessage("Cannot apply edits without a file path."),!1;let i=w.resolve(s.uri.fsPath),a=w.resolve(i,o),n=w.relative(i,a);if(n===".."||n.startsWith(`..${w.sep}`)||w.isAbsolute(n))return m.window.showErrorMessage("Cannot apply edits outside the current workspace."),!1;let c=m.Uri.file(a);try{await m.workspace.fs.stat(c)}catch{let p=await m.workspace.findFiles(`**/${w.posix.basename(o)}`,"**/{node_modules,dist,.git}/**",10),x=p.find(b=>this._toRelative(b,s).replace(/\\/g,"/")===o);if(x)c=x;else if(p.length===1)c=p[0];else return m.window.showErrorMessage(`Cannot apply edit: file not found (${e}). Attach it first.`),!1}let d=new TextEncoder;await m.workspace.fs.writeFile(c,d.encode(t.replace(/\r?\n$/,"")+`
`));let g=await m.workspace.openTextDocument(c);return await m.window.showTextDocument(g,{preview:!1,preserveFocus:!0}),m.window.showInformationMessage(`Applied edits to ${this._toRelative(c,s)}`),!0}static formatForPrompt(e){return e.length===0?"":e.map(t=>`Granted file access (${t.relativePath}):
\`\`\`${t.languageId}
${t.content}
\`\`\``).join(`

`)}static async _readAttached(e,t){let s=await m.workspace.fs.readFile(e),o=Buffer.from(s).toString("utf-8"),i=await m.workspace.openTextDocument(e);return{name:w.basename(e.fsPath),relativePath:this._toRelative(e,t),fsPath:e.fsPath,languageId:i.languageId,content:o}}static _toRelative(e,t){return w.relative(t.uri.fsPath,e.fsPath).replace(/\\/g,"/")}};function me(r,e,t){return`<!DOCTYPE html>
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
<body class="layout-${r}">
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
                ${r==="sidebar"?`<button class="icon-btn" id="popoutBtn" title="Open floating window">
                    <svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-9 9"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>
                </button>`:""}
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
                    ${t?`<div class="empty-mark"><img id="stickerImg" src="${t}" onload="removeWhiteBackground(this)" alt="Sticker" /></div>`:""}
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
                    <button class="ghost" id="permissionBtn" title="Permissions">\u270B Permissions</button>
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
            if (/.gif(?.*)?$/i.test(src)) return; // Preserve animated GIF playback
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

        const spongebobUri = "${t||""}";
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
                chip.innerHTML = '<img src="' + imgSrc + '" style="width: 18px; height: 18px; object-fit: cover; border-radius: 3px;" /> <span>Pasted Image</span> <button type="button">\xD7</button>';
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
</html>`}var E=y(require("fs")),R=y(require("path")),ue=y(require("vscode")),Y=class{static rootFiles=["AGENTS.md","CLAUDE.md","GEMINI.md",".cursorrules",".cursor/rules/index.mdc",".codex/instructions.md"];static load(){let e=ue.workspace.workspaceFolders?.[0];if(!e)return"";let t=e.uri.fsPath,s=this.rootFiles.map(n=>R.join(t,n)),o=R.join(t,".kiro","steering");if(E.existsSync(o))for(let n of E.readdirSync(o))n.toLowerCase().endsWith(".md")&&s.push(R.join(o,n));let i=[],a=0;for(let n of s)try{if(!E.existsSync(n)||!E.statSync(n).isFile())continue;let c=E.readFileSync(n,"utf8").trim();if(!c)continue;let d=24e3-a;if(d<=0)break;let g=c.slice(0,d);i.push(`## ${R.relative(t,n)}
${g}`),a+=g.length}catch{}return i.length?`

PROJECT INSTRUCTIONS
Follow these repository instructions when answering or editing:

${i.join(`

`)}`:""}};var N=y(require("fs")),W=y(require("path")),se=y(require("vscode")),U=class{static files=[];static workspaceRoot=null;static indexed=!1;static stopWords=new Set(["the","and","this","that","with","from","your","you","are","for","can","could","please","into","what","how","why","file","code"]);static ignoredDirectories=new Set([".git",".hypercursor","node_modules","dist","build","out",".next",".venv","venv","__pycache__","coverage"]);static textExtensions=new Set([".ts",".tsx",".js",".jsx",".mjs",".cjs",".py",".java",".go",".rs",".c",".cpp",".h",".hpp",".cs",".php",".rb",".swift",".kt",".json",".md",".yaml",".yml",".toml",".xml",".html",".css",".scss",".less",".sql",".sh",".ps1",".txt"]);static async rebuild(){let e=se.workspace.workspaceFolders?.[0];return e?(this.workspaceRoot=e.uri.fsPath,this.files=[],this.walk(this.workspaceRoot),this.indexed=!0,this.files.length):0}static async getRelevantContext(e){let t=se.workspace.workspaceFolders?.[0]?.uri.fsPath||null;if((!this.indexed||this.workspaceRoot!==t)&&await this.rebuild(),!e.trim()||this.files.length===0)return"";let s=e.toLowerCase().split(/[^a-z0-9_./-]+/).filter(n=>n.length>2&&!this.stopWords.has(n)),o=this.files.map(n=>{let c=`${n.relativePath}
${n.content}`.toLowerCase(),d=s.reduce((g,p)=>g+(c.includes(p)?1:0),0);return{file:n,score:d}}).filter(n=>n.score>0).sort((n,c)=>c.score-n.score).slice(0,5);if(o.length===0)return"";let i=12e3,a=[];for(let n of o){if(i<=0)break;let c=n.file.content.slice(0,Math.min(3e3,i));a.push(`### ${n.file.relativePath}
${c}`),i-=c.length}return`

CODEBASE INDEX CONTEXT
Relevant indexed files for this request:

${a.join(`

`)}`}static walk(e){if(this.files.length>=5e3)return;let t=[];try{t=N.readdirSync(e,{withFileTypes:!0})}catch{return}for(let s of t){if(this.files.length>=5e3)return;if(s.name.startsWith(".")&&s.name!==".env.example"||s.isDirectory()&&this.ignoredDirectories.has(s.name))continue;let o=W.join(e,s.name);if(s.isDirectory())this.walk(o);else if(s.isFile()&&this.textExtensions.has(W.extname(s.name).toLowerCase()))try{if(N.statSync(o).size>25e4)continue;let a=N.readFileSync(o,"utf8");if(a.includes("\0"))continue;this.files.push({relativePath:W.relative(this.workspaceRoot,o),content:a})}catch{}}}};var Ee=`

When the user grants access to a file, you may propose edits to that file only.
When you change a granted file, output the COMPLETE updated file in a markdown fence.
The fence language MUST be the workspace-relative path, for example:
\`\`\`src/example.ts
// full file contents
\`\`\`
Do not invent paths. Do not edit files that were not granted.`,z=class r{constructor(e){this._extensionUri=e}static viewType="hyperCursorView";_view;_panel;_targets=new Set;_messages=[];_cancellationTokenSource;_mode="code";_attachedFiles=[];_conversationId;_permissionMode="ask";_isGenerating=!1;_generation=0;_pendingPrompts=[];_messageQueue=[];_nextQueueId=1;_disposables=[];static MAX_QUEUED_MESSAGES=20;dispose(){this._cancellationTokenSource?.cancel(),this._cancellationTokenSource?.dispose(),this._cancellationTokenSource=void 0;for(let e of this._disposables)e.dispose();this._disposables=[],this._targets.clear()}resolveWebviewView(e,t,s){this._view=e,e.webview.options={enableScripts:!0,localResourceRoots:[this._extensionUri]},this._bindWebview(e.webview,"sidebar"),this._disposables.push(e.onDidDispose(()=>this._targets.delete(e.webview)))}_bindWebview(e,t){let s=e.asWebviewUri(l.Uri.joinPath(this._extensionUri,"media","logo.svg")).toString(),o=he.join(this._extensionUri.fsPath,"media"),i="spongebob.gif";try{if(X.existsSync(o)){let d=X.readdirSync(o).find(g=>/\.(gif|png|jpg|jpeg|webp)$/i.test(g)&&g!=="logo.svg");d&&(i=d)}}catch{}let a=e.asWebviewUri(l.Uri.joinPath(this._extensionUri,"media",i)).toString();e.html=me(t,s,a),this._targets.add(e);let n=e.onDidReceiveMessage(c=>{this._onWebviewMessage(c).catch(d=>{console.error("HyperCursor webview message failed:",d),c?.type==="sendMessage"&&this._isGenerating&&this._recoverFromGenerationFailure(d),l.window.showErrorMessage(d instanceof Error?d.message:"HyperCursor action failed")})});this._disposables.push(n),this._updateModelList(),this._syncUiState(),this._messages.length>0&&e.postMessage({type:"restoreHistory",messages:this._messages}),this._flushPendingPrompts()}_post(e){for(let t of this._targets)t.postMessage(e)}async openFloatingWindow(){this._panel?this._panel.reveal(l.ViewColumn.Active):(this._panel=l.window.createWebviewPanel("hyperCursorPanel","HyperCursor",l.ViewColumn.Beside,{enableScripts:!0,retainContextWhenHidden:!0,localResourceRoots:[this._extensionUri]}),this._bindWebview(this._panel.webview,"panel"),this._disposables.push(this._panel.onDidDispose(()=>{this._panel&&this._targets.delete(this._panel.webview),this._panel=void 0}))),l.window.showInformationMessage("HyperCursor opened beside the active editor.")}async _onWebviewMessage(e){switch(e.type){case"webviewReady":await this._updateModelList(),this._syncUiState(),this._messages.length>0&&this._post({type:"restoreHistory",messages:this._messages});break;case"sendMessage":await this._handleSendMessage(e.text,e.includeContext,!1,e.images);break;case"cancelGeneration":this._cancellationTokenSource?.cancel();break;case"cancelQueuedMessage":this._messageQueue=this._messageQueue.filter(t=>t.id!==Number(e.id)),this._postQueueState();break;case"clearQueue":this._messageQueue=[],this._postQueueState();break;case"clearHistory":this._generation++,this._cancellationTokenSource?.cancel(),this._cancellationTokenSource?.dispose(),this._cancellationTokenSource=void 0,this._isGenerating=!1,this._messageQueue=[],this._messages=[],this._conversationId=void 0,this._post({type:"historyCleared"}),this._postQueueState(),this._post({type:"generationState",isGenerating:!1});break;case"insertCode":await pe(String(e.code||""))?l.window.showInformationMessage("Code inserted at cursor"):l.window.showWarningMessage("Could not insert code at the cursor");break;case"replaceSelection":await le(String(e.code||""))?l.window.showInformationMessage("Selection replaced"):l.window.showWarningMessage("No active selection in editor");break;case"applyFile":await this._applyFileWithPermission(e.path,e.code);break;case"setPermissionMode":this._permissionMode=e.mode==="full"||e.mode==="approve"?e.mode:"ask";break;case"refreshModels":await this._updateModelList();break;case"selectModel":await this._setModeModel(e.model);break;case"setMode":await this.setMode(e.mode==="plan"?"plan":"code");break;case"attachFile":await this.attachFileByName();break;case"attachFilePath":await this.attachFileByName(e.path);break;case"copyTerminalOutput":await this.copyLastTerminalOutput();break;case"detachFile":this._attachedFiles=this._attachedFiles.filter(t=>t.relativePath!==e.path),this._syncUiState();break;case"openFloating":await this.openFloatingWindow();break;case"openSettings":l.commands.executeCommand("workbench.action.openSettings","hyperCursor");break}}async setMode(e){this._mode=e,this._syncUiState(),await this._updateModelList(),l.window.showInformationMessage(`HyperCursor: ${e==="plan"?"Plan":"Code"} mode`)}async attachFileByName(e){let t=e??await l.window.showInputBox({prompt:"Grant the model access to a file (name or relative path)",placeHolder:"e.g. extension.ts or src/providers/chatViewProvider.ts"});if(!t)return;let s=await A.resolveByName(t);s&&(this._attachedFiles=this._attachedFiles.filter(o=>o.relativePath!==s.relativePath),this._attachedFiles.push(s),this._syncUiState(),l.window.showInformationMessage(`Granted access: ${s.relativePath}`))}async copyLastTerminalOutput(){let e=l.window.activeTerminal;if(!e){l.window.showWarningMessage("Open a VS Code terminal and run a command first.");return}e.show(!0),await l.commands.executeCommand("workbench.action.terminal.copyLastCommandOutput"),await new Promise(s=>setTimeout(s,80));let t=(await l.env.clipboard.readText()).trim();if(!t){l.window.showInformationMessage("No output was found for the last terminal command.");return}this._post({type:"terminalOutput",text:t}),this._view?.show?.(!0)}async viewConversations(){S.initialize();let e=await S.listConversations();if(e.length===0){l.window.showInformationMessage("No saved conversations yet.");return}let t=await l.window.showQuickPick(e.map(o=>({label:`${o.id} \xB7 ${o.mode==="plan"?"Plan":"Code"} \xB7 ${o.messageCount} messages`,description:new Date(o.timestamp).toLocaleString(),detail:o.preview,conv:o})),{placeHolder:"Load a saved conversation"});if(!t)return;let s=await S.loadConversation(t.conv.filename);this._messages=s,this._conversationId=t.conv.id,this._mode=t.conv.mode,this._view?.show?.(!0),this._post({type:"restoreHistory",messages:s}),this._syncUiState()}handleExternalPrompt(e,t=!0){if(this._view?.show?.(!0),this._targets.size===0){this._pendingPrompts.push({prompt:e,includeContext:t});return}this._handleSendMessage(e,t).catch(s=>{console.error("HyperCursor external prompt failed:",s),this._isGenerating&&this._recoverFromGenerationFailure(s),l.window.showErrorMessage(s instanceof Error?s.message:"HyperCursor request failed")})}_flushPendingPrompts(){if(this._targets.size===0||this._pendingPrompts.length===0)return;let e=this._pendingPrompts.splice(0);for(let t of e)this.handleExternalPrompt(t.prompt,t.includeContext)}async _updateModelList(){if(this._targets.size===0)return;let e=_(),t=this._mode==="plan"?e.planModeModel:e.codeModeModel;this._post({type:"modelList",models:[t],currentModel:t,mode:this._mode,provider:e.provider,baseUrl:e.baseUrl});try{let s=await $.fetchAvailableModels();if(this._targets.size===0)return;let o=_(),i=this._mode==="plan"?o.planModeModel:o.codeModeModel,a=s&&s.length>0?s:[i];this._post({type:"modelList",models:a,currentModel:i,mode:this._mode,provider:o.provider,baseUrl:o.baseUrl})}catch(s){console.error("Failed to post model list:",s)}}async _applyFileWithPermission(e,t){let s=String(e||"").replace(/\\/g,"/").replace(/^\.\//,"");if(!this._attachedFiles.some(i=>i.relativePath.replace(/\\/g,"/").replace(/^\.\//,"")===s)){l.window.showWarningMessage(`Grant access to ${s} before applying edits.`);return}this._permissionMode==="ask"&&await l.window.showWarningMessage(`Allow HyperCursor to edit ${s}?`,{modal:!0},"Allow once")!=="Allow once"||await A.applyEdit(s,t)}async _setModeModel(e){let t=this._mode==="plan"?"planModeModel":"codeModeModel";await l.workspace.getConfiguration("hyperCursor").update(t,e,l.ConfigurationTarget.Global),l.window.showInformationMessage(`${this._mode==="plan"?"Plan":"Code"} mode model set to: ${e}`)}_syncUiState(){this._post({type:"uiState",mode:this._mode,attachedFiles:this._attachedFiles.map(e=>({name:e.name,relativePath:e.relativePath})),queuedMessages:this._messageQueue.map(({id:e,prompt:t})=>({id:e,text:t})),isGenerating:this._isGenerating})}_postQueueState(){this._post({type:"queueState",queuedMessages:this._messageQueue.map(({id:e,prompt:t})=>({id:e,text:t}))})}_recoverFromGenerationFailure(e){this._isGenerating=!1,this._cancellationTokenSource?.dispose(),this._cancellationTokenSource=void 0,this._post({type:"errorResponse",error:e instanceof Error?e.message:"HyperCursor request failed"}),this._post({type:"generationState",isGenerating:!1}),this._drainMessageQueue()}_enqueueMessage(e,t){if(this._messageQueue.length>=r.MAX_QUEUED_MESSAGES){l.window.showWarningMessage(`HyperCursor can queue up to ${r.MAX_QUEUED_MESSAGES} messages.`);return}let s={id:this._nextQueueId++,prompt:e,includeContext:t};this._messageQueue.push(s),this._postQueueState()}async _drainMessageQueue(){if(this._isGenerating||this._targets.size===0)return;let e=this._messageQueue.shift();if(this._postQueueState(),!!e){try{await this._handleSendMessage(e.prompt,e.includeContext,!0)}catch(t){console.error("HyperCursor queued prompt failed:",t),this._isGenerating=!1,this._cancellationTokenSource?.dispose(),this._cancellationTokenSource=void 0,this._post({type:"errorResponse",error:t instanceof Error?t.message:"Queued HyperCursor request failed"}),this._post({type:"generationState",isGenerating:!1}),l.window.showErrorMessage(t instanceof Error?t.message:"Queued HyperCursor request failed")}this._isGenerating||this._drainMessageQueue()}}async _refreshAttachedContents(){let e=[];for(let t of this._attachedFiles){let s=await A.resolveByName(t.relativePath);e.push(s||t)}this._attachedFiles=e}async _handleSendMessage(e,t,s=!1,o){if(this._targets.size===0)return;let i=typeof e=="string"&&e.trim(),a=Array.isArray(o)&&o.length>0;if(!i&&!a)return;if(this._isGenerating&&!s){this._enqueueMessage(e.trim(),t);return}this._isGenerating=!0;let n=++this._generation;this._post({type:"generationState",isGenerating:!0});let c=[...e.matchAll(/@([^\s@]+)/g)].map(f=>f[1]);for(let f of c)if(!this._attachedFiles.some(k=>k.name===f||k.relativePath===f||k.relativePath.endsWith(f))){let k=await A.resolveByName(f);k&&this._attachedFiles.push(k)}if(await this._refreshAttachedContents(),this._syncUiState(),n!==this._generation)return;let d=e,g=await U.getRelevantContext(e);if(g&&(d=`${g}

${d}`),n!==this._generation)return;let p=de(),x=A.formatForPrompt(this._attachedFiles);if(x&&(d=`${x}

${d}`),t&&p){let f=p.filename.replace(/\\/g,"/");this._attachedFiles.some(F=>F.fsPath===p.filename||F.relativePath.replace(/\\/g,"/")===f)||(p.selectedText.trim()?d=`Selected Code (${p.filename}):
\`\`\`${p.languageId}
${p.selectedText}
\`\`\`

${d}`:p.fullCode.trim()&&(d=`Active File (${p.filename}):
\`\`\`${p.languageId}
${p.fullCode}
\`\`\`

${d}`))}if(n!==this._generation)return;let b={role:"user",content:d,...a?{images:o}:{}};this._messages.push(b),this._post({type:"userMessage",text:e||"Image attached",displayText:e||"Image attached",contextAttached:t&&!!p||this._attachedFiles.length>0,attachedFiles:this._attachedFiles.map(f=>f.relativePath)}),this._post({type:"startResponse"}),this._cancellationTokenSource=new l.CancellationTokenSource;let I="",O=ae(this._mode),j=this._mode==="code"?O.systemPrompt+Ee:O.systemPrompt,h=Y.load();try{await $.streamChat(this._messages,f=>{n===this._generation&&(I+=f,this._post({type:"streamChunk",chunk:f,fullText:I}))},async()=>{n===this._generation&&(this._messages.push({role:"assistant",content:I}),this._conversationId=await S.saveConversation(this._messages,this._mode,this._conversationId)||this._conversationId,this._post({type:"endResponse",fullText:I}))},f=>{n===this._generation&&this._post({type:"errorResponse",error:f.message||"Failed to connect to local LLM server"})},this._cancellationTokenSource.token,{model:O.model,systemPrompt:j+h})}catch(f){this._post({type:"errorResponse",error:f.message||"Unexpected error"})}finally{n===this._generation&&(this._isGenerating=!1,this._cancellationTokenSource?.dispose(),this._cancellationTokenSource=void 0,this._post({type:"generationState",isGenerating:!1}),s||this._drainMessageQueue())}}};var P=y(require("vscode"));var K=class{log(e){console.debug(`[HyperCursor] ${e}`)}async provideInlineCompletionItems(e,t,s,o){if(!P.workspace.getConfiguration("hyperCursor").get("enableInlineCompletions",!0))return;let a=e.lineAt(t.line).text.substring(0,t.character);this.log(`[Inline] Triggered at line ${t.line}, col ${t.character}. Line text: "${a}"`);let n=Math.max(0,t.line-25),c=new P.Range(new P.Position(n,0),t),d=e.getText(c);if(!d.trim())return;let p=`# Language: ${e.languageId&&e.languageId!=="plaintext"?e.languageId:"python"}
# File: ${e.fileName.split("/").pop()}
${d}`;try{let x=await $.getQuickCompletion(p,32);if(this.log(`[Inline] LLM Raw Response: "${x}"`),!x)return;let b=x.split("```")[0].split(`
`)[0];return b.startsWith(p)&&(b=b.slice(p.length)),b.startsWith(d)&&(b=b.slice(d.length)),b.startsWith(a)&&(b=b.slice(a.length)),a.endsWith(" ")&&b.startsWith(" ")&&(b=b.trimStart()),b.trim()?(this.log(`[Inline] Cleaned Suggestion: "${b}"`),[new P.InlineCompletionItem(b,new P.Range(t,t))]):void 0}catch(x){this.log(`[Inline] Error: ${x}`),console.error("[HyperCursor] Inline completion error:",x);return}}};var Z=y(require("vscode")),L=class{static async handleInlineEdit(e){let t=Z.window.activeTextEditor;if(!t){Z.window.showErrorMessage("No active editor found");return}let s=t.selection,o=t.document.getText(s),i=await Z.window.showInputBox({prompt:"HyperCursor: What would you like to edit or generate?",placeHolder:o?"e.g. Refactor to use async/await, add error handling...":"e.g. Write a function that parses CSV files..."});i&&e&&e.handleExternalPrompt(i,!0)}static async handleExplainCode(e){e.handleExternalPrompt("Please explain this code in detail, highlighting key logic and potential edge cases.",!0)}static async handleRefactorCode(e){e.handleExternalPrompt("Please refactor this code to make it cleaner, more maintainable, and efficient.",!0)}static async handleFixCode(e){e.handleExternalPrompt("Please analyze this code for bugs, errors, security vulnerabilities, or logic flaws and provide fixed code.",!0)}static async handleGenerateTests(e){e.handleExternalPrompt("Please write comprehensive unit tests for this code.",!0)}};var T=y(require("vscode")),ge=[{name:"NumPy",url:"https://numpy.org/doc/stable/reference/index.html",matches:[/\bimport\s+numpy\b/i,/\bfrom\s+numpy\b/i,/\bnp\./i]},{name:"Pandas",url:"https://pandas.pydata.org/docs/",matches:[/\bimport\s+pandas\b/i,/\bfrom\s+pandas\b/i,/\bpd\./i]},{name:"React",url:"https://react.dev/reference/react",matches:[/\bfrom\s+["']react["']/i,/\brequire\(["']react["']\)/i]}],ee=class{static detectLibrary(e){return ge.find(t=>t.matches.some(s=>s.test(e)))}static findLibrary(e){return ge.find(t=>t.name.toLowerCase()===e.trim().toLowerCase())}static async download(e){let t=new AbortController,s=setTimeout(()=>t.abort(),1e4);try{let o=await fetch(e.url,{signal:t.signal,headers:{"User-Agent":"HyperCursor VS Code extension"}});if(!o.ok)throw new Error(`Documentation request failed (${o.status})`);let a=(await o.text()).replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&#39;/gi,"'").replace(/&quot;/gi,'"').replace(/\s+/g," ").trim();if(!a)throw new Error("Documentation page returned no readable text");return a.slice(0,3e4)}finally{clearTimeout(s)}}static async summarizeForActiveFile(e){let s=T.window.activeTextEditor?.document.getText()||"",i=this.detectLibrary(s)?.name||"NumPy",a=await T.window.showInputBox({prompt:"Which library documentation should HyperCursor fetch?",value:i,placeHolder:"NumPy, Pandas, or React"});if(!a)return;let n=this.findLibrary(a);if(!n){T.window.showErrorMessage("Supported libraries: NumPy, Pandas, and React.");return}await T.window.withProgress({location:T.ProgressLocation.Notification,title:`Fetching ${n.name} documentation...`},async()=>{try{let c=await this.download(n);e(`Summarize the official ${n.name} documentation below for a developer working in this project. Focus on the most useful APIs, common patterns, correct examples, and important gotchas. Keep the answer practical and concise. Mention that the source is ${n.url}.

DOCUMENTATION:
${c}`)}catch(c){T.window.showErrorMessage(`Could not fetch ${n.name} documentation: ${c.message||"unknown error"}`)}})}};var q,C;function Pe(r){console.log("HyperCursor extension activated"),S.initialize(),C=new z(r.extensionUri),r.subscriptions.push(C),r.subscriptions.push(u.window.registerWebviewViewProvider(z.viewType,C));let e=new K;r.subscriptions.push(u.languages.registerInlineCompletionItemProvider([{scheme:"file"},{scheme:"untitled"}],e)),r.subscriptions.push(u.commands.registerCommand("hyperCursor.focusChat",()=>{u.commands.executeCommand("hyperCursorView.focus")}),u.commands.registerCommand("hyperCursor.openFloatingChat",()=>{C.openFloatingWindow()}),u.commands.registerCommand("hyperCursor.inlineEdit",()=>{L.handleInlineEdit(C)}),u.commands.registerCommand("hyperCursor.explainCode",()=>{L.handleExplainCode(C)}),u.commands.registerCommand("hyperCursor.refactorCode",()=>{L.handleRefactorCode(C)}),u.commands.registerCommand("hyperCursor.fixCode",()=>{L.handleFixCode(C)}),u.commands.registerCommand("hyperCursor.generateTests",()=>{L.handleGenerateTests(C)}),u.commands.registerCommand("hyperCursor.fetchLibraryDocs",()=>{ee.summarizeForActiveFile(t=>C.handleExternalPrompt(t,!0))}),u.commands.registerCommand("hyperCursor.indexCodebase",async()=>{let t=await U.rebuild();u.window.showInformationMessage(`HyperCursor indexed ${t} files in this workspace.`)}),u.commands.registerCommand("hyperCursor.switchToPlanMode",()=>{C.setMode("plan")}),u.commands.registerCommand("hyperCursor.switchToCodeMode",()=>{C.setMode("code")}),u.commands.registerCommand("hyperCursor.selectFile",()=>{C.attachFileByName()}),u.commands.registerCommand("hyperCursor.copyTerminalOutput",()=>{C.copyLastTerminalOutput()}),u.commands.registerCommand("hyperCursor.viewConversations",()=>{C.viewConversations()})),q=u.window.createStatusBarItem(u.StatusBarAlignment.Right,100),q.command="hyperCursor.openFloatingChat",fe(),q.show(),r.subscriptions.push(q),r.subscriptions.push(u.workspace.onDidChangeConfiguration(t=>{t.affectsConfiguration("hyperCursor")&&fe()}))}function fe(){let r=_();q.text="$(sparkle) HyperCursor",q.tooltip=`Click to open floating chat
Provider: ${r.provider}
Plan: ${r.planModeModel}
Code: ${r.codeModeModel}`}function Ie(){C?.dispose()}0&&(module.exports={activate,deactivate});
