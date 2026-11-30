# Gold_Lab User Manual

## What it is
Gold_Lab is a static demonstration space for the GoldWorm v6 + SHD-CCP cube extension (UOR-gated) model. It showcases the model's capabilities on ARC-AGI-3 tasks using precomputed results and visualizations.

## Prerequisites
- A modern web browser (Chrome, Firefox, Edge, Safari)
- Internet connection to load the static assets (if accessing via Hugging Face Spaces)
- For local execution: a web server (e.g., Python's http.server) or ability to open HTML files directly

## Run on Windows (PowerShell)
### Option 1: Direct file access
```powershell
# Open index.html in your default browser
Start-Process "index.html"
```

### Option 2: Local web server (recommended for full functionality)
```powershell
# Ensure Python is installed, then serve the directory
python -m http.server 8000
# Open your browser to http://localhost:8000
```

## Run on Linux (bash)
### Option 1: Direct file access
```bash
# Open index.html in your default browser
xdg-open index.html
# Alternatively, specify a browser:
# firefox index.html
# google-chrome index.html
```

### Option 2: Local web server (recommended for full functionality)
```bash
# Ensure Python is installed, then serve the directory
python3 -m http.server 8000
# Open your browser to http://localhost:8000
```

## Configuration
No configuration is required for the static demo. All assets are embedded and the demo uses precomputed results.

## Usage walkthrough
1. Access the demo via one of the methods above (direct file access or local server).
2. The interface loads, displaying ARC-AGI-3 task examples and the GoldWorm v6 + SHD-CCP model's predictions.
3. Navigate through tasks using the provided controls to see input grids, expected outputs, and model predictions.
4. Each task visualization shows the model's internal representations where applicable.

## Known issues/honest limits
- The demo is static and does not execute the model in real-time; it displays precomputed results from the model checkpoint.
- Performance metrics shown (BPC, ARC-AGI-3 pass rates) are derived from the model's evaluation and may not reflect real-time inference speed.
- The SHD-CCP cube visualization is a simplified representation; actual cube operations involve higher-dimensional tensor manipulations.
- Demo does not support user-provided custom tasks; it only shows the predefined ARC-AGI-3 examples used in evaluation.

## Where model weights come from
- The model demonstrated (GoldWorm v6 + SHD-CCP cube extension) originates from the private model repository: Uuuuuuniiiiiii/goldworm-v6-shd-ccp.
- Access to this model repository requires explicit permission from the owner.
- The demo uses weights from the commit corresponding to the evaluation results shown (step 8000 on TinyStories-valid, 8/8 ARC-AGI-3 tasks passed).