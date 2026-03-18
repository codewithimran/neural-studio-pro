# Neural TTS Studio

A professional Text-to-Speech application built with React, Express, and Gemini Neural TTS.

## Features
- **High-Fidelity Voices**: Choose from multiple neural voice profiles (Kore, Puck, Charon, Fenrir, Zephyr).
- **Real-time Synthesis**: Instant audio generation with playback.
- **History Tracking**: Keep track of your last 20 generations locally.
- **Audio Export**: Download generated speech as high-quality WAV files.
- **Sleek UI**: Modern, dark-themed "Hardware Studio" aesthetic.

## Project Structure
- `/src/App.tsx`: Main frontend application.
- `/src/services/ttsService.ts`: Integration with Gemini TTS API.
- `/server.ts`: Express server for full-stack deployment.
- `/piper_implementation.py`: **Python Piper TTS Script** (Requested for local use).

## Using the Python Piper Script
The `piper_implementation.py` file is a standalone script you can run locally on your machine to use the Piper TTS engine.

### Prerequisites (Local Machine)
1. Python 3.8+
2. `requests` library: `pip install requests`

### How to Run
```bash
python piper_implementation.py "Hello, this is a test of the Piper TTS engine."
```
The script will automatically:
1. Download the Piper binary for your OS.
2. Download the required ONNX voice models.
3. Synthesize the text into `output.wav`.

## Web App Development
To run the web application locally:
1. `npm install`
2. `npm run dev`
3. Open `http://localhost:3000`
