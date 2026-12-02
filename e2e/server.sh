#!/usr/bin/env bash
set -e
export STUDYOS_PGLITE_DIR=.data/e2e-pglite
export STUDYOS_DEMO_MODE=true
export NODE_ENV=development
exec npm run dev -- --hostname 127.0.0.1 --port 3100
