# Ancient Skies stream server

Runs the ISS stream 24/7 on the Hetzner server (Ubuntu), so the PC can stay off.

- **Set up / update:** `curl -fsSL https://raw.githubusercontent.com/ancientskiesas-hub/ancient-skies-autopost/main/streamer/install.sh | sudo bash`
- **Check on it:** `stream-status`
- **Stop / start:** `sudo systemctl stop ancient-skies-stream@iss` / `start`
- **Change the stream key:** `sudo rm /etc/ancient-skies/iss.key` then run the setup line again.

How it works: a hidden Chrome (Xvfb) opens `streams/iss.conf`'s URL, ffmpeg sends picture + sound to YouTube for
11.5 hours, stops so YouTube saves the replay, waits a minute and starts a fresh broadcast. The server pulls this
folder from GitHub every 10 minutes; changes apply at the next restart. The stream key never leaves the server.
