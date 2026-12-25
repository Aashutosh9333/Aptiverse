"use client";
import { AnswerSection } from "../answers/AnswerSection";
import { ArticleContent } from "../article/ArticleContent";
import { ArticleHeader } from "../article/ArticleHeader";
import { ArticleReferences } from "../article/ArticleReferences";
import { ArticleTableOfContents } from "../article/ArticleTableOfContents";
import { DiscussionAuthor } from "../components/DiscussionAuthor";
import { DiscussionEngagement } from "../components/DiscussionEngagement";
import { Card } from "../../shared/components/community-ui";
import { CodeBlock } from "../../shared/components/CodeBlock";
import { RichContentRenderer } from "../../shared/components/RichContentRenderer";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function TechnicalArticleThread() {
  const { discussion: d } = useThreadData();
  const set = useCommunityStore((s) => s.set);
  if (!d) return null;
  const hasSections = Boolean(d.articleSections?.length);
  return (<>
    <DiscussionAuthor />
    <Card>
      <ArticleHeader />
      {hasSections ? (
        <>
          <div className="mt-5"><ArticleTableOfContents /></div>
          <div className="mt-6"><ArticleContent /></div>
        </>
      ) : (
        <div className="mt-3"><RichContentRenderer paragraphs={d.body} /></div>
      )}
      {d.codeSnippet ? (
        <div className="mt-4">
          <CodeBlock snippet={d.codeSnippet}
            onExpand={() => set({ dialog: "expanded-code", activeCode: d.codeSnippet ?? null })} />
        </div>
      ) : null}
      <div className="mt-6"><ArticleReferences /></div>
    </Card>
    <DiscussionEngagement /><AnswerSection />
  </>);
}
