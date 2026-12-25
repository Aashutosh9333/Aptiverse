import { createServer, type Server } from "node:http";

// B13 deterministic provider fixtures for integration tests: a tiny
// local HTTP server speaking Crossref/OpenAlex/arXiv/Semantic Scholar
// shapes. The API subprocess points at it via the *_API_BASE_URL env
// overrides, so integration tests exercise the real provider HTTP
// path with zero live network. Fixture metadata mirrors the seeded
// verified papers (Attention arXiv:1706.03762, Deep learning DOI).

const crossrefWork = {
  DOI: "10.1038/nature14539",
  title: ["Deep learning"],
  abstract: "<jats:p>Deep learning allows computational models.</jats:p>",
  author: [
    { given: "Yann", family: "LeCun" },
    { given: "Yoshua", family: "Bengio" },
    { given: "Geoffrey", family: "Hinton" },
  ],
  published: { "date-parts": [[2015, 5, 27]] },
  "container-title": ["Nature"],
  publisher: "Nature Publishing Group",
  volume: "521",
  issue: "7553",
  page: "436-444",
  type: "journal-article",
  "is-referenced-by-count": 100000,
  URL: "https://doi.org/10.1038/nature14539",
};

const openalexWork = {
  id: "https://openalex.org/W2626778328",
  doi: null,
  title: "Attention Is All You Need",
  abstract_inverted_index: { The: [0], Transformer: [1], model: [2] },
  publication_year: 2017,
  publication_date: "2017-06-12",
  type: "preprint",
  cited_by_count: 120000,
  open_access: { is_oa: true, oa_url: "https://arxiv.org/pdf/1706.03762" },
  primary_location: {
    landing_page_url: "https://arxiv.org/abs/1706.03762",
    pdf_url: "https://arxiv.org/pdf/1706.03762",
    license: null,
    source: { display_name: "arXiv" },
  },
  authorships: [
    { author: { display_name: "Ashish Vaswani" } },
    { author: { display_name: "Noam Shazeer" } },
  ],
  topics: [{ display_name: "Natural Language Processing" }],
};

const arxivAtom = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
  <entry>
    <id>http://arxiv.org/abs/1706.03762v5</id>
    <title>Attention Is All You Need</title>
    <summary>The dominant sequence transduction models are based on complex recurrent or convolutional neural networks.</summary>
    <published>2017-06-12T17:57:34Z</published>
    <author><name>Ashish Vaswani</name></author>
    <author><name>Noam Shazeer</name></author>
    <category term="cs.CL" scheme="http://arxiv.org/schemas/atom"/>
  </entry>
</feed>`;

const s2Paper = {
  paperId: "b".repeat(40),
  title: "Deep learning",
  year: 2015,
  venue: "Nature",
  citationCount: 90000,
  externalIds: { DOI: "10.1038/nature14539" },
  authors: [{ name: "Yann LeCun" }],
  openAccessPdf: null,
  url: "https://www.semanticscholar.org/paper/" + "b".repeat(40),
};

export function startProviderFixtures(port: number): Promise<Server> {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const json = (body: unknown, status = 200) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    };
    // Crossref
    if (url.pathname.startsWith("/works/10.")) {
      if (decodeURIComponent(url.pathname).includes("10.1038/nature14539")) {
        return json({ message: crossrefWork });
      }
      return json({ error: "not found" }, 404);
    }
    if (url.pathname === "/works" && url.searchParams.has("query.bibliographic")) {
      return json({ message: { items: [crossrefWork] } });
    }
    // OpenAlex
    if (url.pathname === "/works" && url.searchParams.has("search")) {
      return json({ results: [openalexWork] });
    }
    if (url.pathname.startsWith("/works/W") || url.pathname.startsWith("/works/doi:")) {
      return json(openalexWork);
    }
    // arXiv
    if (url.pathname === "/api/query") {
      res.writeHead(200, { "content-type": "application/atom+xml" });
      return res.end(arxivAtom);
    }
    // Semantic Scholar
    if (url.pathname === "/graph/v1/paper/search") {
      return json({ data: [s2Paper] });
    }
    if (url.pathname.startsWith("/graph/v1/paper/")) {
      return json(s2Paper);
    }
    return json({ error: "unknown fixture route", path: url.pathname }, 404);
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}
