import { useState } from "react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function useCurriculumVersions() {
  const versions = useCurriculumStore((s) => s.versions);
  const [compareWith, setCompareWith] = useState(versions[1]?.version ?? "");
  return { versions, current: versions[0], compareWith, setCompareWith,
    compared: versions.find((v) => v.version === compareWith) ?? versions[1] };
}
