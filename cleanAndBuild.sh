#!/bin/bash
set -euo pipefail

rm -rf node_modules package-lock.json
npm install

# ---- Parse arguments ----
VERSION=${1:-4.0.3}
PLATFORM=${2:-arm64}

./build.sh ${VERSION} ${PLATFORM}

