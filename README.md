# Research at Binghamton SSIE, 1969–2026

A scroll-driven story of the research of Binghamton University's School of Systems Science and
Industrial Engineering (SSIE), drawn on a map of 188,897 papers by its 61 faculty members and their
co-authors. Scrolling moves through time: papers appear year by year, then the page compares early
and recent work and shows the papers of eight Distinguished faculty members.

- `index.html`, `story.css`, `story.js`: the page (no build step; served by GitHub Pages).
- `data/pts.bin`: one record of 12 bytes per paper: x, y (float32, map coordinates in [0, 1]),
  year (uint16), SSIE-faculty flag (uint8), padding.
- `data/meta.json`: counts and the eight faculty members (name, title, topic, paper indices).

Papers come from OpenAlex (snapshot of March 2026). Positions come from Doc2LoRA embeddings of each
paper's title and abstract (LFM3-1.7B), laid out with UMAP; papers without an abstract are placed by
their title. The interactive map: https://skojaku-idea-atlas.static.hf.space/
