# hf-runner

Private render runner. `~/github-runner/render.sh` on the laptop syncs a
HyperFrames project into `project/`, pushes, and dispatches the **render**
workflow: the video is split into chunks, rendered in parallel on GitHub
Actions, merged with ffmpeg, and the final MP4 is downloaded back to
`~/github-runner/output/` on the laptop.

Duration and HyperFrames version are read from the project itself
(`data-duration` in `project/index.html`, pinned version in
`project/package.json` when present).
