// P07 resource types (mirror API / Prisma Resource shape).
export type Resource = {
  source: string; initials: string; title: string; type: string; desc: string;
  level: string; access: string; tags: string[]; url: string;
};
