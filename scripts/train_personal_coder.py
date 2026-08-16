"""
Personal Code Style LLM Fine-Tuning Script (Unsloth + QLoRA)
=============================================================
This script fine-tunes a small language model (Qwen2.5-Coder-1.5B / Llama-3.2-3B)
on YOUR personal codebase dataset (`my_codebase_dataset.jsonl`).

After training, it exports a GGUF file so Ollama can serve your custom personalized AI model!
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
MODEL_NAME = "unsloth/Qwen2.5-Coder-1.5B-Instruct"
DATASET_PATH = "my_codebase_dataset.jsonl"
OUTPUT_GGUF_NAME = "hyper-personal-coder"

print(f"[+] Loading base model: {MODEL_NAME}...")
model, tokenizer = FastLanguageModel.from_pretrained(
    model_name=MODEL_NAME,
    max_seq_length=MAX_SEQ_LENGTH,
    load_in_4bit=True,  # 4-bit QLoRA for fast VRAM training
)

# -----------------------------------------------------------------------------
# 2. Configure LoRA to learn your coding patterns
# -----------------------------------------------------------------------------
model = FastLanguageModel.get_peft_model(
    model,
    r=32,  # Higher rank (32) allows capturing personal syntax & naming patterns
    target_modules=[
        "q_proj", "k_proj", "v_proj", "o_proj",
        "gate_proj", "up_proj", "down_proj"
    ],
    lora_alpha=32,
    lora_dropout=0,
    bias="none",
    use_gradient_checkpointing="unsloth",
)

# -----------------------------------------------------------------------------
# 3. Load Personal Codebase Dataset
# -----------------------------------------------------------------------------
if not os.path.exists(DATASET_PATH):
    raise FileNotFoundError(
        f"[!] Dataset file '{DATASET_PATH}' not found! "
        f"Run `python scripts/extract_codebase_dataset.py --dir /path/to/your/code` first."
    )

print(f"[+] Loading personal codebase dataset from '{DATASET_PATH}'...")
dataset = load_dataset("json", data_files=DATASET_PATH, split="train")

def format_chat_template(examples):
    texts = []
    for messages in examples["messages"]:
        text = tokenizer.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=False
        )
        texts.append(text)
    return {"text": texts}

dataset = dataset.map(format_chat_template, batched=True)

# -----------------------------------------------------------------------------
# 4. Supervised Fine-Tuning Setup
# -----------------------------------------------------------------------------
training_args = TrainingArguments(
    per_device_train_batch_size=2,
    gradient_accumulation_steps=4,
    warmup_steps=10,
    max_steps=120,  # Adjust based on dataset size (approx 3-5 epochs over your code)
    learning_rate=2e-4,
    fp16=not torch.cuda.is_bf16_supported(),
    bf16=torch.cuda.is_bf16_supported(),
    logging_steps=5,
    optim="adamw_8bit",
    weight_decay=0.01,
    lr_scheduler_type="cosine",
    seed=42,
    output_dir="personal_coder_outputs",
)

trainer = SFTTrainer(
    model=model,
    tokenizer=tokenizer,
    train_dataset=dataset,
    dataset_text_field="text",
    max_seq_length=MAX_SEQ_LENGTH,
    dataset_num_proc=2,
    packing=False,
    args=training_args,
)

print("[+] Fine-tuning LLM on your personal coding patterns...")
trainer.train()
print("[+] Training complete!")

# -----------------------------------------------------------------------------
# 5. Save & Export directly to GGUF format for Ollama
# -----------------------------------------------------------------------------
print(f"[+] Exporting quantized GGUF model: {OUTPUT_GGUF_NAME}...")

model.save_pretrained_gguf(
    OUTPUT_GGUF_NAME,
    tokenizer,
    quantization_method="q4_k_m"
)

print("\n" + "="*70)
print("SUCCESS! Model exported to GGUF.")
print(f"File: {OUTPUT_GGUF_NAME}-unsloth.Q4_K_M.gguf")
print("\nTo load into Ollama and HyperCursor:")
print(f"1. Create Modelfile:")
print(f"   FROM ./{OUTPUT_GGUF_NAME}-unsloth.Q4_K_M.gguf")
print(f"   PARAMETER temperature 0.2")
print(f"   SYSTEM \"You are a personal coding AI assistant tailored to the user's codebase.\"")
print(f"2. Run in terminal:")
print(f"   ollama create hyper-personal-coder -f Modelfile")
print("="*70)
