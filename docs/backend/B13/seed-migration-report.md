# B13 Research — Seed & Migration Report

## Migration
`20261229000000_b13_research`, additive: 17 new models
(238 → **255 total**), `DiscussionThread.researchPaperId`,
`ContentReport.targetResearchPaperId` + restored exactly-one-target
CHECK, FTS/trigram indexes, append-only notebook-revision trigger,
scope CHECKs. Fresh `prisma migrate deploy` verified.

## Seed (`seedB13`, idempotent, after `seedB14`)
- 6 topics.
- **5 real papers with verified identifiers**: Attention Is All You
  Need (arXiv:1706.03762), BERT (arXiv:1810.04805), Adam
  (arXiv:1412.6980), ResNet (arXiv:1512.03385), Deep learning,
  Nature 2015 (DOI 10.1038/nature14539, PMID 26017442).
- **1 fictional `isDemo` paper** — clearly fictional, **no fake DOI**
  or other invented identifier.
- Abstracts empty (no reproduced copyrighted text); no copyrighted
  PDFs seeded.
- Personal + institution + cohort collections; library/annotation/
  notebook workspace for the fictional seeded coordinator;
  BERT → Attention related edge.
- Seed ×2 verified stable (idempotent create-if-absent).
