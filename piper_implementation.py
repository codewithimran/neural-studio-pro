/**
 * PIPER TTS PYTHON IMPLEMENTATION GUIDE
 * 
 * This file provides the Python code requested for a local Piper TTS setup.
 * Note: This script is intended for local execution on your machine.
 */

import os
import subprocess
import sys
import requests
import tarfile
from pathlib import Path

# Configuration
PIPER_VERSION = "2023.11.14-2"
PIPER_URL = f"https://github.com/rhasspy/piper/releases/download/v{PIPER_VERSION}/piper_linux_x86_64.tar.gz"
MODEL_URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/high/en_US-lessac-high.onnx"
CONFIG_URL = "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/high/en_US-lessac-high.onnx.json"

def setup_piper():
    """Downloads and extracts Piper binary and models."""
    base_dir = Path("piper_tts")
    base_dir.mkdir(exist_ok=True)
    
    bin_dir = base_dir / "bin"
    model_dir = base_dir / "models"
    bin_dir.mkdir(exist_ok=True)
    model_dir.mkdir(exist_ok=True)

    # Download Piper binary (Linux example)
    piper_bin = bin_dir / "piper"
    if not piper_bin.exists():
        print("Downloading Piper binary...")
        r = requests.get(PIPER_URL, stream=True)
        tar_path = bin_dir / "piper.tar.gz"
        with open(tar_path, 'wb') as f:
            for chunk in r.iter_content(chunk_size=8192):
                f.write(chunk)
        
        with tarfile.open(tar_path, "r:gz") as tar:
            tar.extractall(path=bin_dir)
        os.remove(tar_path)
        print("Piper binary ready.")

    # Download Model
    model_path = model_dir / "model.onnx"
    config_path = model_dir / "model.onnx.json"
    
    if not model_path.exists():
        print("Downloading voice model...")
        r = requests.get(MODEL_URL)
        with open(model_path, 'wb') as f: f.write(r.content)
        r = requests.get(CONFIG_URL)
        with open(config_path, 'wb') as f: f.write(r.content)
        print("Model ready.")

    return str(bin_dir / "piper" / "piper"), str(model_path)

def synthesize(text, output_file="output.wav"):
    piper_path, model_path = setup_piper()
    
    print(f"Synthesizing: {text}")
    try:
        # Run piper via subprocess
        command = [
            piper_path,
            "--model", model_path,
            "--output_file", output_file
        ]
        
        process = subprocess.Popen(
            command,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        
        stdout, stderr = process.communicate(input=text)
        
        if process.returncode == 0:
            print(f"Success! Saved to {output_file}")
            # Optional: play audio (requires aplay or similar)
            # subprocess.run(["aplay", output_file])
        else:
            print(f"Error: {stderr}")
            
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        text = " ".join(sys.argv[1:])
    else:
        text = input("Enter text to synthesize: ")
    
    synthesize(text)
