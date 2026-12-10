#!/usr/bin/env bash
# Creates (or updates) the exe.dev VM and puts the server on it.
#   bash scripts/deploy-exe.sh <vm-name>
set -euo pipefail
cd "$(dirname "$0")/.."
VM="${1:?Usage: bash scripts/deploy-exe.sh <vm-name>}"
HOST="$VM.exe.xyz"
[[ "$VM" =~ ^[a-z][a-z0-9-]+$ ]] || { echo "Use lowercase letters, digits and dashes for the VM name"; exit 1; }
[ -f .env ] || { echo ".env is missing. Copy .env.example first"; exit 1; }
SSH=(ssh -o StrictHostKeyChecking=accept-new)

"${SSH[@]}" exe.dev whoami >/dev/null || { echo "Not signed in to exe.dev. Run: ssh exe.dev"; exit 1; }
if ! "${SSH[@]}" exe.dev ls --json | grep -q "\"$VM\""; then
  echo "Creating $VM"
  "${SSH[@]}" exe.dev new --name "$VM" --json
fi

sed -i "s|^SITE_URL=.*|SITE_URL=https://$HOST|" .env

echo "Copying the project"
tar czf - package.json package-lock.json server.mjs lib src public pristine |
  "${SSH[@]}" "$HOST" 'mkdir -p ~/cabin && tar xzf - -C ~/cabin'
# The Anthropic key stays on this machine unless LLM_URL points at Anthropic
if grep -q '^LLM_URL=https://api.anthropic.com' .env; then cat .env; else sed 's/^ANTHROPIC_API_KEY=.*/ANTHROPIC_API_KEY=/' .env; fi |
  "${SSH[@]}" "$HOST" 'umask 077; cat > ~/cabin/.env; chmod 600 ~/cabin/.env'

echo "Installing and starting"
"${SSH[@]}" "$HOST" 'bash -s' <<'REMOTE'
set -euo pipefail
cd ~/cabin
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 24 ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash - >/dev/null
  sudo apt-get install -y nodejs >/dev/null
fi
npm ci --omit=dev --no-fund --no-audit --loglevel=error
sudo tee /etc/systemd/system/cabin.service >/dev/null <<UNIT
[Unit]
Description=Break My Live Demo
After=network-online.target

[Service]
User=$(whoami)
WorkingDirectory=$HOME/cabin
ExecStart=$(command -v node) --env-file=.env server.mjs
Restart=always
RestartSec=2

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable cabin >/dev/null 2>&1
sudo systemctl restart cabin
for _ in $(seq 20); do curl -fs localhost:8080/healthz && break; sleep 0.5; done
echo
echo "LLM gateway: $(curl -s -o /dev/null -w '%{http_code}' https://llm.int.exe.xyz/v1/models)"
REMOTE

"${SSH[@]}" exe.dev share port "$VM" 8080
"${SSH[@]}" exe.dev share set-public "$VM"
echo "TV:     https://$HOST/tv"
echo "Phones: https://$HOST/play"
