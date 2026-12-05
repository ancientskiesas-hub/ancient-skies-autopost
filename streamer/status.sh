#!/usr/bin/env bash
# Quick health check:  stream-status
for f in /tmp/stream-*.status; do [ -e "$f" ] && { echo "$(basename "$f" .status | sed 's/stream-//'): $(cat "$f")"; }; done
systemctl --no-pager --lines=0 status 'ancient-skies-stream@*' 2>/dev/null | grep -E 'ancient-skies-stream@|Active:'
echo "CPU load: $(cut -d' ' -f1-3 /proc/loadavg)   Memory: $(free -h | awk '/Mem/{print $3" used of "$2}')"
for e in /tmp/stream-*.err; do [ -s "$e" ] && { echo "Recent errors ($(basename "$e")):"; tail -n 5 "$e"; }; done
