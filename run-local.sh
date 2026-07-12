#!/bin/bash

# Multi-PiP Local Server Bootstrapper
# OS: macOS

PORT=8000
DIR="$(cd "$(dirname "$0")" && pwd)"

cleanup_port() {
  echo "🧹 Cleaning up old process on port $PORT..."
  lsof -t -i:$PORT | xargs kill -9 2>/dev/null || true
}

echo "=========================================================="
echo "⚡ Starting Multi-PiP Dashboard Local Server..."
echo "=========================================================="
echo "📂 Directory: $DIR"
echo "🔌 Port: $PORT"

# Clean up port 8000 before starting
cleanup_port

# Check if Python is installed to spin up http.server
if command -v python3 &>/dev/null; then
  echo "✅ python3 ditemukan. Menjalankan server lokal..."
  
  # Open browser automatically on macOS
  sleep 1.5 && open "http://localhost:$PORT" &
  
  # Run Server
  python3 -m http.server $PORT --directory "$DIR"
  
elif command -v npx &>/dev/null; then
  echo "✅ npx ditemukan. Menjalankan server lokal dengan serve..."
  
  # Open browser automatically on macOS
  sleep 1.5 && open "http://localhost:$PORT" &
  
  # Run Server
  npx -y serve -l $PORT "$DIR"
  
else
  echo "❌ Error: python3 atau Node.js (npx) tidak ditemukan!"
  echo "Silakan install python3 atau Node.js terlebih dahulu untuk menjalankan server lokal."
  exit 1
fi
