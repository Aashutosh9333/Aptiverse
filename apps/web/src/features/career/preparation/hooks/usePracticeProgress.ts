"use client";
import {usePrep} from "../store/preparation-ui.store";

import {practiceApi} from "../services/practice.api";
void practiceApi;
export function usePracticeProgress(){ return usePrep(s=>({problems:s.problems,questions:s.questions})); }
