#!/bin/bash
cd /home/claude/build
while pgrep -f "render.py video christmas" >/dev/null; do sleep 5; done
python3 mix.py out/christmas_video.mp4 /home/claude/vo/clean/christmas_lights_clean.mp3 out/Christmas_Lights_From_Space.mp4 warm timing/christmas_lights_sfx.json >> out/queue.log 2>&1
for job in "water earths_water space Earths_Water_In_One_Ball" "helmet 15_seconds_without_a_suit tense Helmet_Off_On_The_Moon" "venus Venus_sour_candy space Sour_Candy_vs_Venus" "jupiter if_earth_was_jupiters_moon space Earth_As_Jupiters_Moon"; do
  set -- $job
  python3 render.py video $1 out/$1_video.mp4 > out/$1.log 2>&1
  python3 mix.py out/$1_video.mp4 /home/claude/vo/clean/$2_tight.mp3 out/$4.mp4 $3 timing/$2_sfx.json >> out/queue.log 2>&1
  echo "$4 done $(date)" >> out/queue.log
done
echo ALL DONE >> out/queue.log
