import type { ContentBlock } from "../types/contentBlock.types";
import type { VersionDiff } from "../types/lessonVersion.types";
const key=(b:ContentBlock)=>b.type+":"+(b.title??(b.text??"").slice(0,40));
export function compareLessonVersions(older:ContentBlock[],newer:ContentBlock[]):VersionDiff{
  const oldMap=new Map(older.map(b=>[key(b),b])); const newMap=new Map(newer.map(b=>[key(b),b]));
  const added=[...newMap.keys()].filter(k=>!oldMap.has(k));
  const removed=[...oldMap.keys()].filter(k=>!newMap.has(k));
  const changed=[...newMap.keys()].filter(k=>oldMap.has(k)&&JSON.stringify(oldMap.get(k))!==JSON.stringify(newMap.get(k)));
  return {added,removed,changed};
}
