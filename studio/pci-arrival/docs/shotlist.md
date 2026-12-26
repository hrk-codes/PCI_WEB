# Arrival options: the second scene of the exhibition film

The drum hall at 7.5 s (right after the satellite arrival at Dankuni) was rejected as a first look. Five replacements, to
choose from. Each sample is 12 s, 1080p60: 1.5 s of the existing arrival, then 10.5 s (14 beats at 80 bpm) of the new
scene. `?scene=1..5` picks one; nothing here is in the exhibition film yet.

| # | name | picture | line on screen |
| --- | --- | --- | --- |
| 1 | The Strike | real lightning, two shots (0-3 s) > current runs along a heavy conductor in the dark (3-5.6) > the PCI mark powers on | Power needs a path |
| 2 | Sunrise over Bengal | real Kolkata aerial at dawn; a colossal metal PCI mark rises behind the city, sun behind it | West Bengal, India / Since 2013 (the city is Kolkata, so the line does not say Dankuni) |
| 3 | The Mark in Metal | one take: bare strands race, a sheath closes behind them, the cable bends into P, then C, I, CABLES | Dankuni, West Bengal / Since 2013 |
| 4 | Inside the Conductor | one take: out backwards through the heart of a 37-wire conductor, then the whole conductor and the mark | Inside every line |
| 5 | Born of Fire | real molten metal (three shots) > the mark, white-hot, cools to its own colours under real sparks | It begins with metal |

## Making it

    python3.13 -m venv v && v/bin/pip install bpy        # Blender as a module, Cycles on the CPU (5-10 s a frame at 1080p)
    v/bin/python blender/mark_metal.py out=/tmp/arr/mark          # 3
    v/bin/python blender/strike.py out=/tmp/arr/strike                   # 1
    v/bin/python blender/hero.py kind=storm|hot|landmark out=/tmp/arr/…  # 1, 5, 2 and 4
    v/bin/python blender/inside.py out=/tmp/arr/inside_a scale=.6 b=3.1  # 4, inside (all motion, no fine detail)
    v/bin/python blender/inside.py out=/tmp/arr/inside_b a=3.1 b=7       # 4, outside
    # the fast moments get true 60 fps frames: mid=1 renders only the frames between the 30 fps ones, into <name>_60
    … strike.py out=/tmp/arr/strike_60 mid=1 a=.4 b=2.4;  … mark_metal.py out=/tmp/arr/mark_60 mid=1 b=3.75
    … inside.py out=/tmp/arr/inside_a_60 mid=1 scale=.6 b=3.1;  … inside.py out=/tmp/arr/inside_b_60 mid=1 a=3.1 b=4.7
    tools/clips.sh storm_a storm_b fire_a fire_b fire_c sparks city mark strike storm hot landmark inside
    MOTION_REEL_SKILL=<skill> uv run audio/score.py
    RENDER_QUERY=scene=2 node ../tools/render.mjs --film pci-arrival --video-only
    tools/mux.sh 2 out/pci-arrival/video_16x9.mp4 sunrise-over-bengal

3D is rendered at 30 fps; `tools/flow60.py` makes the other frames from optical flow wherever none was rendered. Wire ends are
real cuts (`saw`, `saw_end` in blender/common.py), so they hold up in close-up. `scale=2` on the Blender scripts gives the 4K frames once one is picked.
