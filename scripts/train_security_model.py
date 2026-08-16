"""
Kaggle Training Script: Fine-tuning a Small LLM for Security Vulnerability Detection
=====================================================================================
This script fine-tunes a lightweight coding model (Qwen2.5-Coder-1.5B / Llama-3.2-3B)
on Kaggle's free T4 GPU to detect software vulnerabilities, classify CWEs, and output secure patches.

Outputs a quantized GGUF file directly compatible with Ollama and Smol Cursor!
"""

import os
import torch
from unsloth import FastLanguageModel
from datasets import load_dataset
from trl import SFTTrainer
from transformers import TrainingArguments

# -----------------------------------------------------------------------------
# 1. Configuration & Model Setup
# -----------------------------------------------------------------------------
MAX_SEQ_LENGTH = 2048
# Small model ideal for Kaggle T4 GPU (16GB VRAM)
MODEL_NAME = "unsloth/Qwen2.5-Coder-1.5B-Instruct"

print(f"[+] Loading base model: {MODEL_NAME}...")
model, tokenizer = FastLanguageModel.from_pretrained(
    model_name=MODEL_NAME,
    max_seq_length=MAX_SEQ_LENGTH,
    load_in_4bit=True,  # 4-bit QLoRA quantization for fast training
)

# -----------------------------------------------------------------------------
# 2. Add LoRA Adapters for Target Security Tasks
# -----------------------------------------------------------------------------
model = FastLanguageModel.get_peft_model(
    model,
    r=16,  # LoRA Rank
    target_modules=[
        "q_proj", "k_proj", "v_proj", "o_proj",
        "gate_proj", "up_proj", "down_proj"
    ],
    lora_alpha=16,
    lora_dropout=0,
    bias="none",
    use_gradient_checkpointing="unsloth",
)

# -----------------------------------------------------------------------------
# 3. Load Dataset (JSONL with security audit prompts & fixes)
# -----------------------------------------------------------------------------
# Expected JSONL format:
# {"messages": [{"role": "user", "content": "Audit code..."}, {"role": "assistant", "content": "Vulnerability: CWE-89..."}]}
DATASET_PATH = "security_dataset.jsonl"

if os.path.exists(DATASET_PATH):
    dataset = load_dataset("json", data_files=DATASET_PATH, split="train")
else:
    print("[!] Local dataset not found. Using a public security dataset demo...")
    # Example public dataset for vulnerability analysis
    dataset = load_dataset("m-a-p/CodeFeedback-Filtered-Instruction", split="train[:1000]")

def format_chat_template(examples):
    texts = []
    for messages in examples["messages"]:
        text = tokenizer.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=False
        )
        texts.append(text)
    return {"text": texts}

if "messages" in dataset.column_names:
    dataset = dataset.map(format_chat_template, batched=True)

# -----------------------------------------------------------------------------
# 4. Supervised Fine-Tuning (SFT) Parameters
# -----------------------------------------------------------------------------
training_args = TrainingArguments(
    per_device_train_batch_size=2,
    gradient_accumulation_steps=4,
    warmup_steps=10,
    max_steps=100,  # Increase to 500+ for full training runs
    learning_rate=2e-4,
    fp16=not torch.cuda.is_bf16_supported(),
    bf16=torch.cuda.is_bf16_supported(),
    logging_steps=5,
    optim="adamw_8bit",
    weight_decay=0.01,
    lr_scheduler_type="cosine",
    seed=3407,
    output_dir="security_model_outputs",
)

trainer = SFTTrainer(
    model=model,
    tokenizer=tokenizer,
    train_dataset=dataset,
    dataset_text_field="text" if "text" in dataset.column_names else "instruction",
    max_seq_length=MAX_SEQ_LENGTH,
    dataset_num_proc=2,
    packing=False,
    args=training_args,
)

print("[+] Starting Security Model Training on Kaggle...")
trainer_stats = trainer.train()
print("[+] Training Complete!")

# -----------------------------------------------------------------------------
# 5. Save & Export directly to GGUF format for Ollama
# -----------------------------------------------------------------------------
OUTPUT_GGUF_NAME = "smol-security-coder-q4"
print(f"[+] Exporting quantized GGUF model: {OUTPUT_GGUF_NAME}...")

model.save_pretrained_gguf(
    OUTPUT_GGUF_NAME,
    tokenizer,
    quantization_method="q4_k_m"  # Q4_K_M provides optimal balance of speed & quality
)

print("\n" + "="*70)
print("SUCCESS! Model exported to GGUF.")
print(f"Download file: {OUTPUT_GGUF_NAME}-unsloth.Q4_K_M.gguf from Kaggle output.")
print("Then import into Ollama using:")
print(f"  ollama create smol-security-coder -f Modelfile")
print("="*70)
