import { describe, expect, it, vi } from "vitest";
import {
  bibtexToPaper,
  citationKeyFor,
  classifyAccess,
  emptyPaper,
  findDedupeMatch,
  formatCitation,
  normalizeArxivId,
  normalizeDoi,
  normalizeOrcid,
  paperToBibtex,
  paperToCslJson,
  paperToRis,
  parseBibtex,
  parseRis,
  scaledDotProductAttention,
  titleSimilarity,
  type NormalizedPaper,
} from "../../apps/api/src/modules/research/core";
import {
  ProviderClient,
  parseArxivAtom,
  providerStatuses,
  type ProviderConfig,
} from "../../apps/api/src/modules/research/providers";

// B13 unit: identifier normalization, BibTeX/RIS roundtrips, citation
// styles, dedupe rules, OA classification, attention math, and
// provider clients against deterministic fixtures (mocked fetch —
// no live network in tests).

const attention: NormalizedPaper = emptyPaper({
  title: "Attention Is All You Need",
  year: 2017,
  venue: "Advances in Neural Information Processing Systems",
  type: "conference-paper",
  authors: [
    { name: "Ashish Vaswani", orcid: null },
    { name: "Noam Shazeer", orcid: null },
  ],
  identifiers: [{ kind: "ARXIV", value: "1706.03762" }],
  sourceUrl: "https://arxiv.org/abs/1706.03762",
});

const nature: NormalizedPaper = emptyPaper({
  title: "Deep learning",
  year: 2015,
  venue: "Nature",
  volume: "521",
  issue: "7553",
  pages: "436-444",
  type: "review",
  authors: [
    { name: "Yann LeCun", orcid: null },
    { name: "Yoshua Bengio", orcid: null },
    { name: "Geoffrey Hinton", orcid: null },
  ],
  identifiers: [{ kind: "DOI", value: "10.1038/nature14539" }],
});

describe("identifier normalization", () => {
  it("normalizes DOIs from bare, doi: and URL forms", () => {
    expect(normalizeDoi("10.1038/Nature14539")).toBe("10.1038/nature14539");
    expect(normalizeDoi("doi: 10.1038/nature14539")).toBe("10.1038/nature14539");
    expect(normalizeDoi("https://doi.org/10.1038/nature14539")).toBe(
      "10.1038/nature14539",
    );
    expect(normalizeDoi("not a doi")).toBeNull();
    expect(normalizeDoi("10.123/abc")).toBeNull();
  });

  it("normalizes arXiv ids and strips versions", () => {
    expect(normalizeArxivId("arXiv:1706.03762v5")).toBe("1706.03762");
    expect(normalizeArxivId("https://arxiv.org/abs/1706.03762")).toBe("1706.03762");
    expect(normalizeArxivId("https://arxiv.org/pdf/1706.03762.pdf")).toBe(
      "1706.03762",
    );
    expect(normalizeArxivId("hep-th/9901001")).toBe("hep-th/9901001");
    expect(normalizeArxivId("1713.03762")).toBeNull(); // month 13
    expect(normalizeArxivId("hello")).toBeNull();
  });

  it("validates ORCID check digits", () => {
    // Well-known valid example iD from ORCID documentation.
    expect(normalizeOrcid("0000-0002-1825-0097")).toBe("0000-0002-1825-0097");
    expect(normalizeOrcid("https://orcid.org/0000-0002-1825-0097")).toBe(
      "0000-0002-1825-0097",
    );
    expect(normalizeOrcid("0000-0002-1825-0098")).toBeNull();
    expect(normalizeOrcid("1234")).toBeNull();
  });
});

describe("BibTeX parse + generate", () => {
  const bib = `@article{lecun2015,
  title = {Deep {L}earning & Beyond: 100% Coverage},
  author = {LeCun, Yann and Bengio, Yoshua and Hinton, Geoffrey},
  journal = {Nature},
  year = {2015},
  volume = {521},
  number = {7553},
  pages = {436--444},
  doi = {10.1038/nature14539}
}
@inproceedings{vaswani2017,
  title = "Attention Is All You Need",
  author = {Vaswani, Ashish and Shazeer, Noam},
  booktitle = {NeurIPS},
  year = 2017,
  eprint = {1706.03762},
  archivePrefix = {arXiv}
}
@article{broken,
  author = {No Title}
}`;

  it("parses entries, nested braces and reports per-record errors", () => {
    const { records, errors } = parseBibtex(bib);
    expect(records).toHaveLength(2);
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain("title");
    const paper = bibtexToPaper(records[0]);
    expect(paper.title).toContain("Deep Learning & Beyond");
    expect(paper.pages).toBe("436-444");
    expect(paper.identifiers).toEqual([
      { kind: "DOI", value: "10.1038/nature14539" },
    ]);
    const arxivPaper = bibtexToPaper(records[1]);
    expect(arxivPaper.identifiers).toEqual([
      { kind: "ARXIV", value: "1706.03762" },
    ]);
  });

  it("roundtrips generated BibTeX with escaping and deterministic keys", () => {
    const taken = new Set<string>();
    const out = paperToBibtex(nature, taken);
    expect(out).toContain("@article{lecun2015deep,");
    const reparsed = parseBibtex(out);
    expect(reparsed.errors).toHaveLength(0);
    const paper = bibtexToPaper(reparsed.records[0]);
    expect(paper.title).toBe("Deep learning");
    expect(paper.year).toBe(2015);
    expect(paper.authors.map((a) => a.name)).toEqual([
      "LeCun, Yann",
      "Bengio, Yoshua",
      "Hinton, Geoffrey",
    ]);
    // Deterministic key collision suffixes.
    expect(citationKeyFor(nature, taken)).toBe("lecun2015deepa");
    const tricky = emptyPaper({
      title: "Costs & Benefits: 50%_off #1",
      year: 2020,
      authors: [{ name: "Ada Lovelace", orcid: null }],
    });
    expect(paperToBibtex(tricky)).toContain("Costs \\& Benefits: 50\\%\\_off \\#1");
  });
});

describe("RIS parse + generate", () => {
  it("roundtrips a journal article", () => {
    const ris = paperToRis(nature);
    expect(ris).toContain("TY  - JOUR");
    expect(ris).toContain("DO  - 10.1038/nature14539");
    const { records, errors } = parseRis(ris);
    expect(errors).toHaveLength(0);
    expect(records[0].title).toBe("Deep learning");
    expect(records[0].year).toBe(2015);
    expect(records[0].pages).toBe("436-444");
    expect(records[0].identifiers).toEqual([
      { kind: "DOI", value: "10.1038/nature14539" },
    ]);
  });

  it("reports records without titles", () => {
    const { records, errors } = parseRis("TY  - JOUR\nAU  - Doe, Jane\nER  - \n");
    expect(records).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });
});

describe("CSL-JSON + citation styles", () => {
  it("exports CSL-JSON with structured authors", () => {
    const csl = paperToCslJson(nature);
    expect(csl.type).toBe("article-journal");
    expect(csl.DOI).toBe("10.1038/nature14539");
    expect(csl.author).toEqual([
      { family: "LeCun", given: "Yann" },
      { family: "Bengio", given: "Yoshua" },
      { family: "Hinton", given: "Geoffrey" },
    ]);
    expect(csl.issued).toEqual({ "date-parts": [[2015]] });
  });

  it("formats all six styles from metadata only", () => {
    const apa = formatCitation(nature, "apa");
    expect(apa.formatted).toContain("LeCun, Y., Bengio, Y., & Hinton, G. (2015).");
    expect(apa.formatted).toContain("https://doi.org/10.1038/nature14539");
    expect(apa.missingFields).toEqual([]);
    expect(formatCitation(nature, "mla").formatted).toContain("vol. 521");
    expect(formatCitation(nature, "chicago").formatted).toContain("2015.");
    expect(formatCitation(nature, "ieee").formatted).toContain(
      "doi: 10.1038/nature14539",
    );
    expect(formatCitation(nature, "harvard").formatted).toContain(
      "doi:10.1038/nature14539",
    );
    expect(formatCitation(nature, "vancouver").formatted).toContain(
      "LeCun Y, Bengio Y, Hinton G.",
    );
    expect(formatCitation(attention, "apa").formatted).toContain(
      "arXiv:1706.03762",
    );
  });

  it("never invents missing fields", () => {
    const sparse = emptyPaper({ title: "Untitled Work" });
    const result = formatCitation(sparse, "apa");
    expect(result.missingFields).toContain("authors");
    expect(result.missingFields).toContain("year");
    expect(result.formatted).toContain("n.d.");
    expect(result.formatted).not.toMatch(/\b(19|20)\d{2}\b/);
  });
});

describe("dedupe matching", () => {
  const existing = [
    {
      id: "p1",
      title: "Attention Is All You Need",
      year: 2017,
      firstAuthor: "Ashish Vaswani",
      identifiers: [{ kind: "ARXIV" as const, value: "1706.03762" }],
    },
    {
      id: "p2",
      title: "Deep learning",
      year: 2015,
      firstAuthor: "Yann LeCun",
      identifiers: [{ kind: "DOI" as const, value: "10.1038/nature14539" }],
    },
  ];

  it("exact identifier wins", () => {
    const match = findDedupeMatch(attention, existing);
    expect(match?.kind).toBe("exact-identifier");
    expect(match?.paperId).toBe("p1");
  });

  it("fuzzy needs title + year + first author", () => {
    const noIds = emptyPaper({
      title: "Attention Is All You Need",
      year: 2017,
      authors: [{ name: "Ashish Vaswani", orcid: null }],
    });
    expect(findDedupeMatch(noIds, existing)?.kind).toBe("fuzzy");
  });

  it("title alone is never identical", () => {
    const titleOnly = emptyPaper({ title: "Attention Is All You Need" });
    expect(findDedupeMatch(titleOnly, existing)).toBeNull();
    const wrongAuthor = emptyPaper({
      title: "Attention Is All You Need",
      year: 2017,
      authors: [{ name: "Someone Else", orcid: null }],
    });
    expect(findDedupeMatch(wrongAuthor, existing)).toBeNull();
    expect(titleSimilarity("Deep learning", "Deep learning")).toBe(1);
  });
});

describe("OA classification", () => {
  it("classifies from evidence only", () => {
    expect(classifyAccess({ license: "CC-BY-4.0" })).toBe("OPEN_ACCESS");
    expect(classifyAccess({ providerOa: true })).toBe("OPEN_ACCESS");
    expect(
      classifyAccess({
        locations: [
          {
            url: "https://publisher.example/paper.pdf", kind: "PDF",
            license: null, isOpenAccess: false, source: "crossref",
          },
        ],
      }),
    ).toBe("EXTERNAL_ACCESS");
    expect(classifyAccess({})).toBe("METADATA_ONLY");
    expect(classifyAccess({ hasPrivateUpload: true })).toBe("PRIVATE_UPLOAD");
  });
});

describe("attention calculator", () => {
  it("computes softmax(QK^T/sqrt(d))V", () => {
    const { weights, output, scale } = scaledDotProductAttention(
      [[1, 0]],
      [[1, 0], [0, 1]],
      [[10, 0], [0, 20]],
    );
    expect(scale).toBeCloseTo(1 / Math.sqrt(2));
    expect(weights[0][0] + weights[0][1]).toBeCloseTo(1);
    expect(weights[0][0]).toBeGreaterThan(weights[0][1]);
    expect(output[0][0]).toBeCloseTo(weights[0][0] * 10);
    expect(output[0][1]).toBeCloseTo(weights[0][1] * 20);
  });

  it("validates shapes, finiteness and masks", () => {
    expect(() =>
      scaledDotProductAttention([[1, 2]], [[1]], [[1]]),
    ).toThrow(/d_k/);
    expect(() =>
      scaledDotProductAttention([[Number.NaN]], [[1]], [[1]]),
    ).toThrow(/finite/);
    expect(() =>
      scaledDotProductAttention([[1]], [[1]], [[1]], [[true]]),
    ).toThrow(/masked/);
    const masked = scaledDotProductAttention(
      [[1]], [[1], [2]], [[5], [7]], [[false, true]],
    );
    expect(masked.weights[0]).toEqual([1, 0]);
    expect(masked.output[0][0]).toBe(5);
  });
});

// ---------------------------------------------------------------------------
// Provider fixtures (mocked fetch)
// ---------------------------------------------------------------------------

const config: ProviderConfig = {
  crossrefMailto: "operator@example.org",
  timeoutMs: 1000,
  baseUrls: {
    crossref: "https://api.crossref.org",
    openalex: "https://api.openalex.org",
    arxiv: "https://export.arxiv.org",
    "semantic-scholar": "https://api.semanticscholar.org",
  },
};

function jsonResponse(body: unknown, status = 200, headers = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

const crossrefFixture = {
  message: {
    DOI: "10.1038/nature14539",
    title: ["Deep learning"],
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
  },
};

const openalexFixture = {
  results: [
    {
      id: "https://openalex.org/W2626778328",
      doi: "https://doi.org/10.48550/arxiv.1706.03762",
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
      authorships: [{ author: { display_name: "Ashish Vaswani" } }],
      topics: [{ display_name: "Natural Language Processing" }],
    },
  ],
};

const arxivFixture = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
  <entry>
    <id>http://arxiv.org/abs/1706.03762v5</id>
    <title>Attention Is All You Need</title>
    <summary>The dominant sequence transduction models are based on complex
    recurrent or convolutional neural networks.</summary>
    <published>2017-06-12T17:57:34Z</published>
    <author><name>Ashish Vaswani</name></author>
    <author><name>Noam Shazeer</name></author>
    <category term="cs.CL" scheme="http://arxiv.org/schemas/atom"/>
    <arxiv:primary_category term="cs.CL"/>
  </entry>
</feed>`;

describe("provider clients (fixtures)", () => {
  it("crossref DOI lookup sends mailto and normalizes", async () => {
    const fetchFn = vi.fn(async (url: string) => {
      expect(url).toContain("mailto=operator%40example.org");
      return jsonResponse(crossrefFixture);
    });
    const client = new ProviderClient(config, fetchFn as never, async () => {});
    const paper = await client.crossrefByDoi("10.1038/nature14539");
    expect(paper.title).toBe("Deep learning");
    expect(paper.citationSource).toBe("crossref");
    expect(paper.authors).toHaveLength(3);
    expect(paper.identifiers).toEqual([
      { kind: "DOI", value: "10.1038/nature14539" },
    ]);
  });

  it("openalex search reconstructs abstracts and OA state", async () => {
    const fetchFn = vi.fn(async () => jsonResponse(openalexFixture));
    const client = new ProviderClient(config, fetchFn as never, async () => {});
    const [paper] = await client.openalexSearch("attention", 5);
    expect(paper.abstract).toBe("The Transformer model");
    expect(paper.oaStatus).toBe("OPEN_ACCESS");
    expect(paper.citationSource).toBe("openalex");
    expect(paper.identifiers).toContainEqual({
      kind: "OPENALEX",
      value: "W2626778328",
    });
  });

  it("parses arXiv Atom and refuses DOCTYPE payloads", async () => {
    const [paper] = parseArxivAtom(arxivFixture);
    expect(paper.title).toBe("Attention Is All You Need");
    expect(paper.identifiers).toEqual([
      { kind: "ARXIV", value: "1706.03762" },
    ]);
    expect(paper.oaStatus).toBe("OPEN_ACCESS");
    expect(() =>
      parseArxivAtom('<!DOCTYPE feed [<!ENTITY x "y">]><feed/>'),
    ).toThrow(/DOCTYPE/);
  });

  it("semantic scholar sends x-api-key only when configured", async () => {
    const seen: Array<Record<string, string>> = [];
    const fetchFn = vi.fn(async (_url: string, init: { headers: Record<string, string> }) => {
      seen.push(init.headers);
      return jsonResponse({
        paperId: "a".repeat(40),
        title: "Deep learning",
        year: 2015,
        citationCount: 90000,
        externalIds: { DOI: "10.1038/nature14539" },
        authors: [{ name: "Yann LeCun" }],
        openAccessPdf: { url: "https://example.org/paper.pdf" },
      });
    });
    const withKey = new ProviderClient(
      { ...config, semanticScholarApiKey: "test-key" },
      fetchFn as never,
      async () => {},
    );
    const paper = await withKey.semanticScholarById("10.1038/nature14539");
    expect(seen[0]["x-api-key"]).toBe("test-key");
    expect(paper.oaStatus).toBe("OPEN_ACCESS");
    expect(paper.citationSource).toBe("semantic-scholar");
  });

  it("429 is retried bounded, then surfaces honestly", async () => {
    let calls = 0;
    const fetchFn = vi.fn(async () => {
      calls += 1;
      return jsonResponse({ error: "slow down" }, 429, { "retry-after": "0" });
    });
    const client = new ProviderClient(config, fetchFn as never, async () => {});
    await expect(client.crossrefSearch("deep learning", 5)).rejects.toMatchObject({
      code: "PROVIDER_RATE_LIMITED",
      status: 429,
    });
    expect(calls).toBe(3);
  });

  it("404 and malformed payloads are typed errors, never fabricated", async () => {
    const notFound = new ProviderClient(
      config,
      (async () => jsonResponse({}, 404)) as never,
      async () => {},
    );
    await expect(notFound.crossrefByDoi("10.9999/nope")).rejects.toMatchObject({
      code: "PROVIDER_NOT_FOUND",
    });
    const malformed = new ProviderClient(
      config,
      (async () => new Response("<html>nope</html>", { status: 200 })) as never,
      async () => {},
    );
    await expect(malformed.openalexSearch("x", 5)).rejects.toMatchObject({
      code: "PROVIDER_BAD_RESPONSE",
    });
  });

  it("provider status never leaks secrets", () => {
    const statuses = providerStatuses({
      ...config,
      openalexApiKey: "secret-openalex",
      semanticScholarApiKey: "secret-s2",
    });
    const serialized = JSON.stringify(statuses);
    expect(serialized).not.toContain("secret-openalex");
    expect(serialized).not.toContain("secret-s2");
    expect(serialized).not.toContain("operator@example.org");
    expect(statuses.map((s) => s.provider)).toEqual([
      "crossref", "openalex", "arxiv", "semantic-scholar",
    ]);
  });
});
