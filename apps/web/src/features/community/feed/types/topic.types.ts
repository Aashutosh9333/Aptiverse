/** A followable community topic = an API tag. Categories are separate. */
export interface Topic {
  id: string; name: string; slug: string;
  discussionsThisWeek: number; followers: number;
  description: string; following: boolean;
}
