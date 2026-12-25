import { z } from "zod";
import { isValidArxivId } from "../utils/normalizeArxivId";
import { isValidDOI } from "../utils/normalizeDOI";

export const collectionSchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(80),
  description: z.string().trim().max(280).optional().default(""),
  visibility: z.enum(["personal", "shared"]),
});
export const paperMetadataSchema = z.object({
  title: z.string().trim().min(4, "Title is too short"),
  authors: z.string().trim().min(2, "Add at least one author"),
  year: z.coerce.number().int().min(1900).max(2100),
  venue: z.string().trim().min(2, "Venue is required"),
  field: z.string().trim().min(2, "Field is required"),
  abstract: z.string().trim().max(2000).optional().default(""),
  tags: z.string().optional().default(""),
});
export const doiSchema = z.object({ doi: z.string().refine(isValidDOI, "Enter a valid DOI, e.g. 10.1145/1327452.1327492") });
export const arxivSchema = z.object({ arxivId: z.string().refine(isValidArxivId, "Enter a valid arXiv ID, e.g. 1706.03762") });
export const urlImportSchema = z.object({ url: z.string().url("Enter a valid URL") });
export const inviteMemberSchema = z.object({
  email: z.string().email("Enter a valid email"),
  role: z.enum(["editor", "viewer"]),
});
export type CollectionFormValues = z.infer<typeof collectionSchema>;
export type PaperMetadataValues = z.infer<typeof paperMetadataSchema>;
