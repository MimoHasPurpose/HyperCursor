import * as vscode from 'vscode';

/**
 * Represents a single scanned source file within the workspace.
 */
export interface ScannedFile {
  /** Absolute filesystem path */
  filePath: string;
  /** Path relative to the workspace root (used for display / diffing) */
  relativePath: string;
  /** Raw file contents */
  content: string;
  /** File size in bytes */
  size: number;
  /** Language identifier as recognized by VS Code (e.g. "typescript") */
  languageId: string;
}

/**
 * Options to control how the workspace is scanned.
 */
export interface WorkspaceScanOptions {
  /** Glob pattern for files to include. Defaults to common source extensions. */
  includeGlob?: string;
  /** Additional glob patterns to exclude, merged with the default ignore list. */
  extraExcludeGlobs?: string[];
  /** Max number of files to read (safety cap for very large workspaces). */
  maxFiles?: number;
  /** Max file size in bytes to read; larger files are skipped. */
  maxFileSizeBytes?: number;
}

const DEFAULT_INCLUDE_GLOB =
  '**/*.{ts,tsx,js,jsx,json,md,py,go,rs,java,c,cpp,h,hpp,cs,rb,php,html,css,scss,yaml,yml}';

const DEFAULT_EXCLUDE_DIRS = [
  'node_modules',
  '.git',
  'dist',
  'build',
  'out',
  'coverage',
  '.next',
  '.turbo',
  '.vscode-test',
  '.cache',
  'vendor',
  'target', // Rust/Java build output
  '__pycache__',
  '.venv',
  'venv',
];

const DEFAULT_MAX_FILES = 2000;
const DEFAULT_MAX_FILE_SIZE_BYTES = 1_000_000; // 1MB per file

/**
 * Builds a combined exclude glob from the default ignore list plus any
 * caller-supplied patterns.
 */
function buildExcludeGlob(extra: string[] = []): string {
  const dirPatterns = DEFAULT_EXCLUDE_DIRS.map((dir) => `**/${dir}/**`);
  return `{${[...dirPatterns, ...extra].join(',')}}`;
}

/**
 * Scans the current VS Code workspace for relevant source files and
 * returns their contents. Read-only: never writes, modifies, or deletes
 * anything in the workspace.
 *
 * Intended to be consumed by a future `impactAnalyzer.ts`, which can take
 * the returned `ScannedFile[]` and reason about cross-file impact.
 */
export async function scanWorkspace(
  options: WorkspaceScanOptions = {}
): Promise<ScannedFile[]> {
  const {
    includeGlob = DEFAULT_INCLUDE_GLOB,
    extraExcludeGlobs = [],
    maxFiles = DEFAULT_MAX_FILES,
    maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
  } = options;

  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || workspaceFolders.length === 0) {
    return [];
  }

  const excludeGlob = buildExcludeGlob(extraExcludeGlobs);

  // findFiles searches across all workspace folders and already respects
  // files.exclude / search.exclude settings in addition to our glob.
  const uris = await vscode.workspace.findFiles(
    includeGlob,
    excludeGlob,
    maxFiles
  );

  const results: ScannedFile[] = [];

  for (const uri of uris) {
    try {
      const stat = await vscode.workspace.fs.stat(uri);

      if (stat.type !== vscode.FileType.File) {
        continue;
      }
      if (stat.size > maxFileSizeBytes) {
        continue;
      }

      const document = await vscode.workspace.openTextDocument(uri);
      const content = document.getText();

      const relativePath = vscode.workspace.asRelativePath(uri, false);
      const languageId = inferLanguageId(uri);

      results.push({
        filePath: uri.fsPath,
        relativePath,
        content,
        size: stat.size,
        languageId,
      });
    } catch {
      // Skip unreadable files (binary, permissions, race conditions, etc.)
      // rather than failing the entire scan.
      continue;
    }
  }

  return results;
}

/**
 * Best-effort language id inference from file extension, mirroring what
 * VS Code would typically assign. Kept local/dependency-free rather than
 * opening every file as a TextDocument (which would be heavier and could
 * have side effects like triggering extensions on open).
 */
function inferLanguageId(uri: vscode.Uri): string {
  const ext = uri.fsPath.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescriptreact',
    js: 'javascript',
    jsx: 'javascriptreact',
    json: 'json',
    md: 'markdown',
    py: 'python',
    go: 'go',
    rs: 'rust',
    java: 'java',
    c: 'c',
    cpp: 'cpp',
    h: 'c',
    hpp: 'cpp',
    cs: 'csharp',
    rb: 'ruby',
    php: 'php',
    html: 'html',
    css: 'css',
    scss: 'scss',
    yaml: 'yaml',
    yml: 'yaml',
  };
  return map[ext] ?? 'plaintext';
}