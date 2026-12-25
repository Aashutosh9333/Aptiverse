import { z } from "zod";
import { contentBlockSchema } from "./contentBlock.schema";
export const lessonMetaSchema=z.object({title:z.string().min(3,"Title needs at least 3 characters"),slug:z.string().regex(/^[a-z0-9-]+$/,"Slug: lowercase letters, numbers, hyphens"),difficulty:z.string().min(1),duration:z.string().min(1),author:z.string().min(1)}).passthrough();
export const lessonDocumentSchema=z.object({meta:lessonMetaSchema,blocks:z.array(contentBlockSchema).min(1),objectives:z.array(z.string()).min(1,"Add at least one learning objective")}).passthrough();
