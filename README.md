# Hej hej!

Welcome to the source code of my personal website, **[bjorn-martinsson.github.io](https://bjorn-martinsson.github.io/)**.

I'm Björn, a Swedish mathematician and competitive programmer based in Stockholm. In the competitive
programming world I go by **pajenegod**. I love algorithms, crisp code and solving problems in Python,
and I've spent many years coaching ICPC teams at KTH.

I wanted a website that was more fun than a list of links, so every page has something going on behind
the text:

- **[Home](https://bjorn-martinsson.github.io/)**: Tetris pieces fall and slowly build famous pictures,
  like the Mona Lisa and the Great Wave. Can you tell what it is before the name shows up?
- **[Competitive programming](https://bjorn-martinsson.github.io/competitive-programming.html)**:
  classic algorithms animate themselves, from merge sort and convex hull to push–relabel and
  centroid decomposition.
- **[Math & teaching](https://bjorn-martinsson.github.io/math.html)**: proofs of well known theorems are written out in chalk, can you guess which one?
- **[Projects](https://bjorn-martinsson.github.io/projects.html)**: a little game where you pick
  the right glasses for a patient until their blurry view turns sharp.
- **[Rocket jumping](https://bjorn-martinsson.github.io/rocket-jumping.html)**: Team Fortress 2
  rocket jump arcs fly across the screen.

Use the buttons in the header to pause, skip or go fullscreen and just watch.

The Tetris pictures are not AI art. Each one is the optimal solution to an optimisation problem;
[how it works](https://bjorn-martinsson.github.io/how-it-works.html) explains it, and the code lives
on in its own project, [TetrisArt](https://github.com/bjorn-martinsson/TetrisArt).

## Made with Claude

This website was coded with the help of Claude. The ideas, the content and the many rounds of
feedback are mine.

## Running it locally

It's plain HTML, CSS and JavaScript with no build step, so just open `index.html` in a browser.

To add a Tetris picture, put the image in `art/`, add a line to `art/pictures.txt` and run
`python tools/build_art.py --preview` (needs `numpy`, `scipy` and `opencv-python-headless`).

## License

[Apache 2.0](LICENSE). If you like something here, feel free to borrow it. Tack för att du tittar förbi!
