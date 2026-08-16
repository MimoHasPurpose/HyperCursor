"""
Codebase Dataset Extractor for Personal LLM Fine-Tuning
======================================================
This script scans your personal code repositories, parses source code files,
and converts them into a structured JSONL dataset formatted for fine-tuning
a small LLM (e.g. Qwen2.5-Coder-1.5B) to learn YOUR coding style and patterns.
"""

import os
import json
import argparse

# Extensions to include
VALID_EXTENSIONS = {
    ".py", ".ts", ".tsx", ".js", ".jsx", ".go", ".rs",
    ".cpp", ".c", ".h", ".hpp", ".java", ".cs", ".php", ".rb", ".swift"
}

# Directories to ignore
IGNORE_DIRS = {
    "node_modules", ".git", "dist", "build", ".next", "__pycache__",
    "vendor", ".venv", "venv", "target", "out", ".idea", ".vscode"
}

def extract_codebase(source_dir: str, output_jsonl: str):
    dataset_entries = []
    total_files = 0

    print(f"[+] Scanning repository directory: {source_dir}...")

    for root, dirs, files in os.walk(source_dir):
        # Skip ignored directories
        dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]

        for file in files:
            ext = os.path.splitext(file)[1].lower()
            if ext in VALID_EXTENSIONS:
                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, source_dir)

                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        code_content = f.read().strip()

                    # Ignore trivial or empty files (< 50 characters)
                    if len(code_content) < 50:
                        continue

                    # Create a training pair learning your style
                    entry = {
                        "messages": [
                            {
                                "role": "system",
                                "content": "You are a personal AI coding assistant fine-tuned to match the user's specific coding conventions, naming styles, and architectural patterns."
                            },
                            {
                                "role": "user",
                                "content": f"Implement the source code for file `{rel_path}` following the project's coding style."
                            },
                            {
                                "role": "assistant",
                                "content": f"```\n{code_content}\n```"
                            }
                        ]
                    }
                    dataset_entries.append(entry)
                    total_files += 1

                except Exception as e:
                    print(f"[!] Warning: Could not read {file_path}: {e}")

    print(f"[+] Extracted {total_files} code files.")

    # Save to JSONL
    with open(output_jsonl, "w", encoding="utf-8") as out_f:
        for entry in dataset_entries:
            out_f.write(json.dumps(entry) + "\n")

    print(f"[+] Personal codebase dataset saved to: {output_jsonl}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract codebase into JSONL dataset for personal LLM training.")
    parser.add_argument("--dir", type=str, default=".", help="Path to your codebase directory")
    parser.add_argument("--out", type=str, default="my_codebase_dataset.jsonl", help="Output JSONL filename")
    args = parser.parse_args()

    extract_codebase(args.dir, args.out)
