#!/usr/bin/env bash
# Ancient Skies stream server: one-command setup for a fresh Ubuntu server.
#   curl -fsSL https://raw.githubusercontent.com/ancientskiesas-hub/ancient-skies-autopost/main/streamer/install.sh | sudo bash
# Safe to run again: it updates everything and keeps your saved stream key.
set -euo pipefail
REPO=https://github.com/ancientskiesas-hub/ancient-skies-autopost
DIR=/opt/ancient-skies
say(){ printf '\n\033[1;33m== %s ==\033[0m\n' "$*"; }

say "Installing software (a few minutes)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y -qq
apt-get install -y -qq git ffmpeg xvfb pulseaudio pulseaudio-utils curl ca-certificates fonts-noto-color-emoji fonts-dejavu-core >/dev/null
if ! command -v google-chrome >/dev/null 2>&1; then
  curl -fsSL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  apt-get install -y -qq /tmp/chrome.deb >/dev/null && rm -f /tmp/chrome.deb
fi

say "Getting the stream code"
if [ -d "$DIR/.git" ]; then git -C "$DIR" pull -q
else git clone -q --depth 1 --filter=blob:none --sparse "$REPO" "$DIR" && git -C "$DIR" sparse-checkout set streamer; fi
chmod +x "$DIR"/streamer/*.sh

id streamer >/dev/null 2>&1 || useradd -m -s /bin/bash streamer
mkdir -p /etc/ancient-skies && chmod 750 /etc/ancient-skies

say "YouTube stream key"
if [ ! -s /etc/ancient-skies/iss.key ]; then
  echo "In YouTube Studio: Create > Go live > Stream, then copy the Stream key."
  read -rsp "Paste the stream key here (it stays hidden) and press Enter: " KEY </dev/tty; echo
  KEY=$(printf '%s' "$KEY" | tr -d '[:space:]')
  [ -n "$KEY" ] || { echo "No key entered. Run this again when you have it."; exit 1; }
  printf '%s' "$KEY" > /etc/ancient-skies/iss.key
else echo "Using the stream key saved earlier."; fi
chown -R root:streamer /etc/ancient-skies && chmod 640 /etc/ancient-skies/*.key

say "Starting the ISS stream (runs 24/7, restarts every 11.5 hours so replays save)"
cp "$DIR/streamer/ancient-skies-stream@.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable -q ancient-skies-stream@iss
systemctl restart ancient-skies-stream@iss
echo "*/10 * * * * root git -C $DIR pull -q && chmod +x $DIR/streamer/*.sh" > /etc/cron.d/ancient-skies-update
ln -sf "$DIR/streamer/status.sh" /usr/local/bin/stream-status

say "Done!"
echo "The ISS stream should appear in YouTube Studio within about a minute."
echo "Type  stream-status  any time to see how it's doing."
