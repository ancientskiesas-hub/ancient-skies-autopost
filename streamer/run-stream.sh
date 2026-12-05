#!/usr/bin/env bash
# Runs one stream forever: open the page in a hidden Chrome, send picture + sound to YouTube,
# stop after RUN_HOURS so YouTube saves the replay, then start a fresh broadcast.
NAME="$1"; DIR=/opt/ancient-skies/streamer; LOG=/tmp/stream-$NAME.status
cleanup(){ kill $CPID $PPID2 $XPID 2>/dev/null; wait 2>/dev/null; }
trap 'cleanup; exit 0' TERM INT
while true; do
  source "$DIR/streams/$NAME.conf"            # re-read every cycle, so updates apply at the next restart
  KEY=$(cat "/etc/ancient-skies/$NAME.key")
  export DISPLAY=":$DISPLAY_NUM" XDG_RUNTIME_DIR="/tmp/xdg-$NAME"
  mkdir -p "$XDG_RUNTIME_DIR" && chmod 700 "$XDG_RUNTIME_DIR"
  export PULSE_SERVER="unix:$XDG_RUNTIME_DIR/pulse.sock"
  rm -rf "/tmp/chrome-$NAME" "$XDG_RUNTIME_DIR/pulse.sock"

  Xvfb "$DISPLAY" -screen 0 "${WIDTH}x${HEIGHT}x24" -nolisten tcp >/dev/null 2>&1 & XPID=$!
  pulseaudio -n --daemonize=no --exit-idle-time=-1 --disallow-exit \
    -L "module-native-protocol-unix socket=$XDG_RUNTIME_DIR/pulse.sock auth-anonymous=1" \
    -L "module-null-sink sink_name=out rate=48000" >/dev/null 2>&1 & PPID2=$!
  sleep 3; pactl set-default-sink out 2>/dev/null

  google-chrome --no-first-run --no-default-browser-check --disable-infobars --kiosk --noerrdialogs \
    --window-position=0,0 --window-size="$WIDTH,$HEIGHT" --autoplay-policy=no-user-gesture-required \
    --user-data-dir="/tmp/chrome-$NAME" --disable-features=Translate,MediaRouter --hide-scrollbars \
    --disable-background-timer-throttling --disable-renderer-backgrounding --force-device-scale-factor=1 \
    --ignore-gpu-blocklist --enable-unsafe-swiftshader --use-angle=swiftshader --enable-webgl \
    "$URL" >/dev/null 2>&1 & CPID=$!
  sleep 20   # let the page, videos and music load before going live

  START=$(date -u +%FT%TZ); echo "LIVE since $START (cycle of ${RUN_HOURS}h) - $URL" > "$LOG"
  timeout "$(awk "BEGIN{print int($RUN_HOURS*3600)}")" \
    ffmpeg -hide_banner -loglevel error -nostdin \
      -thread_queue_size 1024 -f x11grab -framerate "$FPS" -video_size "${WIDTH}x${HEIGHT}" -draw_mouse 0 -i "$DISPLAY.0" \
      -thread_queue_size 1024 -f pulse -i out.monitor \
      -c:v libx264 -preset "${PRESET:-veryfast}" -profile:v high -level 4.1 -r "$FPS" -b:v "$VBITRATE" -maxrate "$VBITRATE" -bufsize "$VBITRATE" \
      -pix_fmt yuv420p -g $((FPS*2)) -keyint_min $((FPS*2)) -sc_threshold 0 -x264-params "nal-hrd=cbr:force-cfr=1" \
      -c:a aac -b:a 128k -ar 48000 -ac 2 \
      -flvflags no_duration_filesize -f flv "rtmp://a.rtmp.youtube.com/live2/$KEY" 2>>"/tmp/stream-$NAME.err"
  RC=$?
  echo "Broadcast ended $(date -u +%FT%TZ) (exit $RC). Next one starts in ${PAUSE_SECS}s." > "$LOG"
  cleanup
  [ "$RC" = 124 ] && sleep "$PAUSE_SECS" || sleep 30   # 124 = planned 11.5h stop; otherwise a quick retry
done
