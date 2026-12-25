export interface ArticleHeading { id: string; text: string; level: number; }
export function extractArticleHeadings(sections: { heading: string }[]): ArticleHeading[] {
  return sections.map((s, i) => ({
    id: `section-${i + 1}-${s.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    text: s.heading, level: 2,
  }));
}
