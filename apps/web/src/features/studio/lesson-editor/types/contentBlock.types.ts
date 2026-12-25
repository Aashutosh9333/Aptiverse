export type BlockType = "paragraph"|"heading"|"code"|"callout"|"table"|"image"|"video"|"diagram"|"terminal"|"file-tree"|"quiz"|"exercise"|"resource"|"summary";
export interface ContentBlock {
  id: string; type: BlockType; title?: string; text?: string; code?: string; language?: string;
  items?: string[]; rows?: string[][]; url?: string; caption?: string; variant?: "info"|"tip"|"warning"|"mistake";
  options?: string[]; answer?: number; explanation?: string; source?: string;
}
export const BLOCK_LABELS: Record<BlockType,string> = { paragraph:"Paragraph", heading:"Heading", code:"Code Example", callout:"Callout", table:"Table", image:"Image", video:"Video", diagram:"Diagram", terminal:"Terminal", "file-tree":"File Structure", quiz:"Quiz", exercise:"Coding Exercise", resource:"Resource", summary:"Summary" };
