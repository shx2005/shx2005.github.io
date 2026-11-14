# Publication figures and metadata

The four publications were cross-checked against
[Haoxiang Sun's Google Scholar profile](https://scholar.google.com/citations?user=MOgH2ksAAAAJ&hl=en)
and the papers and author-maintained repositories on 2026-11-14.
CVPR 2026 and Information Fusion are distinguished from the V-Zero arXiv preprint
and the UniWorld-Design technical report (as clarified by the author).
The V-Zero release item uses its arXiv submission month, June 2026.
The displayed V-Zero title uses the second-version title supplied by the author
on 2026-11-14. Its figure source below records the version used for the thumbnail.

Figures are taken from the author's papers, resized proportionally to 1200 pixels
wide and JPEG-compressed for the homepage. No scientific content was redrawn,
recolored, or cropped. Each thumbnail links to its source figure in the paper.

| Local image | Source | Selection rationale |
| --- | --- | --- |
| `images/publications/dr-seg.jpg` | [Dr. Seg, Fig. 8](https://arxiv.org/html/2603.00152v2#Sx1.F8), [original image](https://arxiv.org/html/2603.00152v2/fig3.png) | Connects Look-to-Confirm exploration to the concrete six-key segmentation result. Selected after comparing the benchmark radar (Fig. 1) and training pipeline (Fig. 5). |
| `images/publications/v-zero.jpg` | [V-Zero, Fig. 2](https://arxiv.org/html/2606.25319v1#Sx2.F2), [original image](https://arxiv.org/html/2606.25319v1/method_v3.png) | Shows the paper's distinctive positive/negative evidence comparison and trajectory gating. Fig. 1 explains generic training paradigms but does not show the new gating mechanism. |
| `images/publications/structure-to-synergy.jpg` | [From Structure to Synergy, Fig. 1](https://arxiv.org/html/2606.26196v1#S2.F1), [original image](https://arxiv.org/html/2606.26196v1/overview.jpg) | Summarizes the survey's central five-stage taxonomy, rather than illustrating only one stage. |
| `images/publications/uniworld-design.jpg` | [UniWorld-Design, Fig. 1](https://arxiv.org/html/2608.03971v1#S0.F1), [original image](https://arxiv.org/html/2608.03971v1/figure1.png) | Demonstrates both text-to-RGBA generation and instruction-controlled decomposition using a recognizable poster and transparent layers. |

Paper titles, full author lists, venue labels, and resource links live in
`_data/publications.yml`; dated announcements live in `_data/news.yml`.
Keep the paper's complete figure visible with `object-fit: contain` when changing
the layout. Avoid fixed crops that remove labels, comparisons, or methodology.
