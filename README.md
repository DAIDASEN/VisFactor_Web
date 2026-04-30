# VisFactor Benchmark Website

This folder is now self-contained for deployment.

## Included

- `index.html`
- `icon.png`
- `Results.xlsx`
- `static/` for all images, CSS, JS, and generated result data
- `tools/update_results_data.py` to regenerate website result files from the local `Results.xlsx`

## Update Results

Run:

```powershell
python .\tools\update_results_data.py
```

This regenerates:

- `static/results_data.json`
- `static/results_data.js`

## GitHub Pages

You can push this entire `VisFactor-benchmark` folder to a GitHub repository and deploy it with GitHub Pages directly.
