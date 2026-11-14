<div align="center">
  <img src="assets/saksorn-ruangtanusak.png" alt="Saksorn Ruangtanusak" width="160">

  # Hi, I'm Saksorn (Harry) Ruangtanusak

  **Applied machine learning researcher working on language models and agents.**

  [Website](https://www.saksorn.com/) ·
  [Google Scholar](https://scholar.google.com/citations?user=xvEb1Q0AAAAJ&hl=en) ·
  [LinkedIn](https://www.linkedin.com/in/saksorn) ·
  [Email](mailto:saksorn.ruang@gmail.com)
</div>

---

I am an applied machine learning researcher at [SCB DataX](https://www.data-x.ai/) in Bangkok, where I work with the [Typhoon](https://opentyphoon.ai/) team on language models and agents.

My research spans LLM post-training, reasoning-model evaluation, tool-using agents, multilingual agent benchmarks, retrieval, and production AI systems. I am especially interested in long-horizon agents that can extend human capabilities while remaining useful, reliable, controllable, and grounded in real-world workflows.

## Selected work

- **[SEATauBench](https://aclanthology.org/2026.findings-emnlp.502/)** — adapting tool-agent-user evaluation to low-resource Southeast Asian languages. Published in Findings of EMNLP 2026.
- **[DoTA-RAG](https://arxiv.org/abs/2506.12571)** — Dynamic of Thought Aggregation for retrieval-augmented generation. Oral presentation at the SIGIR 2025 LiveRAG Challenge.
- **[Talk Less, Call Right](https://arxiv.org/abs/2509.00482)** — improving role-play LLM agents through automatic prompt optimization and role prompting. Spotlight at the EMNLP 2025 WordPlay Workshop.

## What I work on

```text
Language-model agents  ·  LLM post-training  ·  Agent evaluation
Retrieval and RAG       ·  Multilingual AI    ·  Production AI systems
```

Previously, I worked at SCBX R&D and Innovation Lab, CJ MORE, and AI and Robotics Ventures. Through the SCBX–Stanford HAI Corporate Affiliate Program, I also collaborated on AI research and use cases for the SCBX Group.

Explore my [publications](https://www.saksorn.com/publications.html), [talks](https://www.saksorn.com/talks.html), [awards](https://www.saksorn.com/awards.html), and [teaching](https://www.saksorn.com/teaching.html).

<details>
<summary>About this repository</summary>

This repository contains my static personal website, built with plain HTML, CSS, and JavaScript and deployed through GitHub Pages.

To preview locally, run `python3 -m http.server 8000` from the repository root and open `http://localhost:8000/`.

The Work page is served from `misc.html`. The homepage and Work page share the same five featured entries in static HTML. Update both pages when an entry changes.

### Homepage metrics

- Publications and preprints count the `.publication` entries in `publications.html`, one per co-authored work. Multiple links or versions of a paper count once.
- Talks and panels count the `.talk` entries in `talks.html`, one per listed speaking appearance.
- Awards and placements count the entries marked `data-counted-award` in `awards.html`. Count medals and final competitive placements once per event. The finalist result and the game-jam participation are listed separately from the counted awards.
- Years in AI use 2022 as the starting year. Review the displayed number when a full year has elapsed.

When editing the lists, update the corresponding numbers in `index.html`. Metrics are rendered in HTML so they are visible without JavaScript.

### Images

The Work images are cropped captures of the [EMNLP Paper Atlas](https://emnlp-paper-atlas.saksorn.com/) and the [Edge0 Cartside demo](https://edge0.app/). Publication figures and posters are stored as WebP images under `assets/publications/`. Their captions link to the original paper or poster and the applicable license. The three original covers identify the ICCI issue-ticket paper, ECTI-CON particle swarm paper, and PHYSOR OpenMC paper.

</details>
