#!/bin/bash
# Builds the browser demo for laurenlambrecht.com/goodgame-demo into dist/.
# Then copy dist/* into goodgame-demo/ in the MyPortfolio repo (replace the old files).
set -e
cd "$(dirname "$0")/.."
rm -rf dist
CI=1 npx expo export --platform web --output-dir dist
python3 scripts/web-demo-html.py dist/index.html
cp assets/icon.png dist/apple-touch-icon.png
