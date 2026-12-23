# bjorn-martinsson.github.io

Personal website. Plain HTML, CSS and JavaScript, with no framework and no build step
(except for the Tetris pictures, see below).

## Look at it locally

Double-click `index.html`. Everything works straight from the folder, no server needed.

## Put it online (GitHub Pages)

1. Create a public GitHub repository named exactly `bjorn-martinsson.github.io`.
2. Push the contents of this folder to its default branch.
3. After a minute it is live at https://bjorn-martinsson.github.io/
   (if not, check Settings → Pages: "Deploy from a branch", branch `main`, folder `/`).

## Files

| File | What it is |
|---|---|
| `index.html` | Home: intro card, Tetris background |
| `competitive-programming.html` | Algorithm animations in the background |
| `math.html` | Research and teaching; proofs typed out in the background |
| `projects.html` | Eye-chart simulator (to come), Tetris art, Source engine port |
| `rocket-jumping.html` | TF2 tools; rocket-jump arcs in the background |
| `how-it-works.html` | Explains the Tetris optimisation |
| `assets/site.css` | All styling. Each page sets its accent colour with `style="--accent: ..."` on `<body>` |
| `assets/site.js` | Nav, the video-style controls (back, play/pause, forward, speed, fullscreen; keys ← → K F), background runner, shuffled playlists, "show email" button |
| `assets/bg/*.js` | One background per page (`sight.js` is the glasses game on the projects page) |
| `assets/sight/*.js` | Copied from PhysicsOfSight (physics, worker, pictures); copy them again to update |
| `art/` | Tetris pictures and the generated `tilings.js` |
| `tools/` | `build_art.py` (builds the pictures) and `tetris_solver.py` (the optimiser) |

## Still to fill in

Everything you still need to write is marked with `class="todo"`, which shows up with an
orange dashed outline on the page. Search the HTML files for `todo`, replace the text, and
delete the class. In particular:

- the "what work I'm looking for" line on the home page
- Codeforces and LinkedIn links, `cv.pdf` (put the PDF in this folder), the CPython PR links
- your email in the "show email" button: `data-u` is the part before `@` written backwards,
  `data-d` the domain written backwards (so `you@example.com` is `data-u="uoy" data-d="moc.elpmaxe"`).
  The address is only put together when someone clicks, which stops most scrapers.
- papers, thesis, courses, Fancy BCheck description, Source engine link

## Adding a Tetris picture

1. Put the image in `art/` (public domain; crop so the subject fills the frame).
2. Add a line to `art/pictures.txt`:  `great-wave.jpg | The Great Wave off Kanagawa, Hokusai`
3. Run `python tools/build_art.py --preview` (needs `pip install numpy scipy opencv-python-headless`).
4. Check `art/previews/great-wave.png`, then commit `art/` (including `art/cache/` and `art/tilings.js`).

Only new or changed pictures are solved; a 10 × 20 board takes a few seconds and is proven
optimal. The first line in `pictures.txt` always plays first; the rest are shuffled. You can
give a picture another board size as a third column, e.g. `| 12x18`.

**A second picture set** (e.g. TF2 things for the rocket jumping page): make a folder such as
`art/rocket/` with its own images and `pictures.txt`, run `python tools/build_art.py art/rocket`,
and on that page replace `<script src="assets/bg/trajectories.js">` with
`<script src="art/rocket/tilings.js"></script><script src="assets/bg/tetris.js"></script>`.

## Adding a background animation

A background is a script that calls `startBackground(api => ({ resize() {}, frame(dt) {}, forward() {}, back() {} }))`.
`forward()` should jump to the finished animation, and on the next press go to the next one; `back()` goes
to the previous one (leave both out to hide the skip buttons). `api.playlist(n, first)` gives a shuffled
order with history, with item `first` always first.
`frame(dt)` must draw the whole canvas (`api.ctx`, size `api.width` × `api.height`) and is called
every frame with the elapsed milliseconds. `api.free()` is the empty area right of the text and
below the header; `api.panels(minWidth, maxCount)` splits it into side-by-side panels (more on
wide screens); `api.label(text, x, y, alpha)` draws a caption. Pausing, hidden tabs and
reduced-motion settings are handled by `site.js`. All backgrounds follow the same idea: the
name of what is being shown appears only when the animation finishes. The algorithms page shows how to add scenes: see `SCENES` in
`assets/bg/algorithms.js` (BFS, DFS, merge sort and Kruskal so far).

## The glasses game (projects page)

`assets/bg/sight.js` picks a patient, blurs what they look at with the real PhysicsOfSight
simulation, and the visitor turns sphere / cylinder / axis until it is sharp. Each picture hides a
small joke that can only be read with the right glasses (`assets/bg/sight_targets.js`; edit the
jokes there). The first patient (Leo) is always first and has no astigmatism, so only the sphere
dial is shown. To add a patient, add an entry to `PATIENTS`: who they are, which picture
(`board`, `card`, `sign`, `price`, `chart`, `poster` (the Monroe / Einstein hybrid image, public domain, in `hybrid_photo.js`) or `hybrid` (a drawn one)), the distance, how much they can still
focus (`acc`, dioptres), the pupil size, `astig`, and the range their prescription is drawn from.
