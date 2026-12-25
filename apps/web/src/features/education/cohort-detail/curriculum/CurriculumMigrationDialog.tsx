"use client";
import {DialogShell,Btn} from "../components/cohort-ui";
export function CurriculumMigrationDialog({open,onClose,onConfirm}:{open:boolean;onClose:()=>void;onConfirm:()=>void}){
  if(!open)return null;
  return <DialogShell title="Migrate Curriculum Version" onClose={onClose}>
    <p className="text-sm text-muted">Moving this cohort to Full-Stack PERN Developer v2.1 keeps completed progress and maps renamed modules. Students mid-module keep their current version until the phase ends.</p>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={onConfirm}>Migrate cohort</Btn></div></DialogShell>;
}
