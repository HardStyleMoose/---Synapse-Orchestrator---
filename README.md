# SYNAPSE ORCHESTRATOR

## Getting Started
1. Install LM Studio.
2. Enable the **Local Server** in LM Studio (usually port 1234).
3. Ensure you have the `lms` CLI tool available (optional, but recommended).

## Setup
- Define `LM_STUDIO_URL` in your environment (default: `http://127.0.0.1:1234/v1`).
- The router runs on port 3000 (standard for this environment).
- Point your external tools to `http://<your-app-url>/v1`.

## Features
- **Hardware Detection**: Automatically assesses CPU/GPU/RAM.
- **Smart Routing**: Categorizes prompts and delegates to the best loaded model.
- **Auto-Downloader**: Recommends and downloads models from Hugging Face with user consent.
