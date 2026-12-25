import { z } from "zod";
import { contributionBodySchema } from "../shared/validation/community.schema";
export const answerSchema = z.object({ body: contributionBodySchema });
export type AnswerInput = z.infer<typeof answerSchema>;
