// B13 seed reference data. Canonical papers carry ONLY verified real
// metadata (identifiers checked against arXiv/Nature records, Dec
// 2026); abstracts are left empty rather than reproduced from memory —
// a provider import fills them. One clearly fictional demo paper is
// labelled isDemo and carries NO identifier. No PDFs are seeded.
import type { NormalizedPaper } from "./core.js";
import { emptyPaper } from "./core.js";

export const SEED_TOPICS = [
  { slug: "machine-learning", name: "Machine Learning", description: "Models, training and evaluation." },
  { slug: "natural-language-processing", name: "Natural Language Processing", description: "Language models and text understanding." },
  { slug: "computer-vision", name: "Computer Vision", description: "Image recognition and visual models." },
  { slug: "deep-learning", name: "Deep Learning", description: "Neural network architectures and optimization." },
  { slug: "transformers", name: "Transformers", description: "Attention-based architectures." },
  { slug: "optimization", name: "Optimization", description: "Training algorithms for neural networks." },
] as const;

export interface SeedPaper {
  key: string;
  isDemo: boolean;
  paper: NormalizedPaper;
}

function arxivPaper(
  partial: Partial<NormalizedPaper> & { arxivId: string },
): NormalizedPaper {
  const { arxivId, ...rest } = partial;
  return emptyPaper({
    type: "preprint",
    oaStatus: "OPEN_ACCESS",
    sourceProvider: "seed",
    sourceUrl: `https://arxiv.org/abs/${arxivId}`,
    identifiers: [{ kind: "ARXIV", value: arxivId }],
    locations: [
      {
        url: `https://arxiv.org/abs/${arxivId}`, kind: "LANDING",
        license: null, isOpenAccess: true, source: "seed",
      },
      {
        url: `https://arxiv.org/pdf/${arxivId}`, kind: "PDF",
        license: null, isOpenAccess: true, source: "seed",
      },
    ],
    ...rest,
  });
}

export const SEED_PAPERS: SeedPaper[] = [
  {
    key: "attention",
    isDemo: false,
    paper: arxivPaper({
      arxivId: "1706.03762",
      title: "Attention Is All You Need",
      year: 2017,
      publishedDate: "2017-06-12",
      venue: "Advances in Neural Information Processing Systems (NeurIPS)",
      keywords: ["transformer", "attention", "sequence transduction"],
      authors: [
        "Ashish Vaswani", "Noam Shazeer", "Niki Parmar", "Jakob Uszkoreit",
        "Llion Jones", "Aidan N. Gomez", "Lukasz Kaiser", "Illia Polosukhin",
      ].map((name) => ({ name, orcid: null })),
      topics: ["Transformers", "Natural Language Processing", "Deep Learning"],
    }),
  },
  {
    key: "bert",
    isDemo: false,
    paper: arxivPaper({
      arxivId: "1810.04805",
      title:
        "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",
      year: 2019,
      publishedDate: "2018-10-11",
      venue: "NAACL-HLT",
      keywords: ["bert", "pre-training", "language understanding"],
      authors: [
        "Jacob Devlin", "Ming-Wei Chang", "Kenton Lee", "Kristina Toutanova",
      ].map((name) => ({ name, orcid: null })),
      topics: ["Transformers", "Natural Language Processing"],
    }),
  },
  {
    key: "adam",
    isDemo: false,
    paper: arxivPaper({
      arxivId: "1412.6980",
      title: "Adam: A Method for Stochastic Optimization",
      year: 2015,
      publishedDate: "2014-12-22",
      venue: "International Conference on Learning Representations (ICLR)",
      keywords: ["adam", "stochastic optimization", "gradient descent"],
      authors: ["Diederik P. Kingma", "Jimmy Ba"].map((name) => ({
        name,
        orcid: null,
      })),
      topics: ["Optimization", "Deep Learning"],
    }),
  },
  {
    key: "resnet",
    isDemo: false,
    paper: arxivPaper({
      arxivId: "1512.03385",
      title: "Deep Residual Learning for Image Recognition",
      year: 2016,
      publishedDate: "2015-12-10",
      venue: "IEEE Conference on Computer Vision and Pattern Recognition (CVPR)",
      keywords: ["resnet", "residual learning", "image recognition"],
      authors: ["Kaiming He", "Xiangyu Zhang", "Shaoqing Ren", "Jian Sun"].map(
        (name) => ({ name, orcid: null }),
      ),
      topics: ["Computer Vision", "Deep Learning"],
    }),
  },
  {
    key: "deep-learning-nature",
    isDemo: false,
    paper: emptyPaper({
      title: "Deep learning",
      year: 2015,
      publishedDate: "2015-05-27",
      venue: "Nature",
      publisher: "Nature Publishing Group",
      volume: "521",
      issue: "7553",
      pages: "436-444",
      type: "review",
      keywords: ["deep learning", "representation learning"],
      oaStatus: "EXTERNAL_ACCESS",
      sourceProvider: "seed",
      sourceUrl: "https://doi.org/10.1038/nature14539",
      authors: ["Yann LeCun", "Yoshua Bengio", "Geoffrey Hinton"].map(
        (name) => ({ name, orcid: null }),
      ),
      identifiers: [
        { kind: "DOI", value: "10.1038/nature14539" },
        { kind: "PMID", value: "26017442" },
      ],
      locations: [
        {
          url: "https://doi.org/10.1038/nature14539", kind: "LANDING",
          license: null, isOpenAccess: false, source: "seed",
        },
      ],
      topics: ["Deep Learning", "Machine Learning"],
    }),
  },
  {
    key: "demo-fictional",
    isDemo: true,
    paper: emptyPaper({
      title: "Demo Paper: Reading Research Papers Effectively (Fictional)",
      abstract:
        "Fictional demo record for exploring the research workspace. " +
        "It is not a real publication and has no DOI or arXiv id.",
      year: 2026,
      venue: "APTIVERSE Demo Collection",
      type: "other",
      keywords: ["demo", "reading skills"],
      oaStatus: "METADATA_ONLY",
      sourceProvider: "seed",
      authors: [{ name: "Demo Researcher", orcid: null }],
      topics: ["Machine Learning"],
    }),
  },
];
