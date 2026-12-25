import {z} from "zod";
export const annotationSchema=z.object({comment:z.string().max(500),tags:z.string().max(120)});
export const noteSchema=z.object({title:z.string().min(3,"Title needs 3+ characters"),body:z.string().min(5,"Note needs 5+ characters")});
export const bookmarkSchema=z.object({label:z.string().min(2,"Label needs 2+ characters")});
export const questionSchema=z.object({text:z.string().min(8,"Question needs 8+ characters")});
export const shareSchema=z.object({email:z.string().email("Enter a valid email")});
