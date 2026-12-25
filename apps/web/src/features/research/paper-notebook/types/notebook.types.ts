export type HighlightColor="yellow"|"green"|"blue"|"purple"|"pink";
export type NoteType="Technical Explanation"|"Paper Summary"|"Implementation Idea"|"Question"|"Critique";
export type RightTab="notes"|"annotations"|"ai"|"references";
export type LeftTab="outline"|"thumbnails"|"bookmarks";
export type WorkspaceView="reader"|"note-editor"|"summary"|"methodology"|"questions"|"code"|"math"|"diagram";
export interface OutlineItem{id:string;label:string;page:number;children?:OutlineItem[]}
export interface DocPage{page:number;section:string;heading:string;paragraphs:string[]}
export interface Annotation{id:string;code:string;page:number;section:string;color:HighlightColor;quote:string;comment:string;tags:string[];created:string}
export interface ResearchNote{id:string;code:string;title:string;type:NoteType;section:string;page:number;body:string;tags:string[];linkedHighlights:number;edited:string;versions:{at:string;body:string}[]}
export interface Bookmark{id:string;label:string;page:number;section:string}
export interface Reference{id:string;title:string;authors:string;venue:string;year:number;saved:boolean}
export interface ResearchQuestion{id:string;text:string;answer:string;status:"open"|"answered"}
export interface LinkedProject{id:string;name:string;idea:string}
export interface PaperMeta{id:string;title:string;authors:string;venue:string;year:number;identifier:string;type:string;field:string;totalPages:number}
