"use client";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { ActiveQuestion } from "../session/ActiveQuestion";
import { InterviewControls } from "../session/InterviewControls";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost, card } from "../components/interview-ui";
import { MicrophonePermission } from "./MicrophonePermission";
import { SpeakingIndicator } from "./SpeakingIndicator";
import { AudioControls } from "./AudioControls";
import { TranscriptPanel } from "./TranscriptPanel";
import { TranscriptEditor } from "./TranscriptEditor";
import { RecordingPrivacyDialog } from "./RecordingPrivacyDialog";

const simulated = "The event loop lets JavaScript handle async work on a single thread. Synchronous code runs on the call stack, promise callbacks queue as microtasks, and timers are macrotasks, so microtasks always run first.";
export function VoiceInterview() {
  const { session, setAnswer, mode, voiceStatus, aiStatus } = useInterviewStore();
  const [granted, setGranted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  useEffect(() => {
    if (!recording) return;
    const words = simulated.split(" ");
    let i = 0;
    const id = setInterval(() => {
      i += 3;
      setTranscript(words.slice(0, i).join(" "));
      if (i >= words.length) { clearInterval(id); setRecording(false); }
    }, 220);
    return () => clearInterval(id);
  }, [recording]);
  useEffect(() => {
    if (session && transcript) setAnswer(session.questions[session.index].id, transcript);
  }, [transcript]);
  return (
    <InterviewSessionLayout>
      <ActiveQuestion />
      {mode === "live" ? (
        <p role="note" className="rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-strong">
          Voice interview is unavailable{voiceStatus?.label ? ` — ${voiceStatus.label}` : ""}.
          {aiStatus && !aiStatus.available ? ` AI interviewer is also unavailable${aiStatus.label ? ` (${aiStatus.label})` : ""}.` : ""}
          {" "}The recorder below is a simulation; the transcript text is saved as your written answer.
        </p>
      ) : null}
      <section className={`${card} space-y-4 text-center`}>
        <MicrophonePermission granted={granted} onGrant={() => setGranted(true)} />
        <SpeakingIndicator speaking={recording} />
        <div className="flex flex-wrap justify-center gap-2">
          <AudioControls recording={recording} onToggle={() => { if (granted) setRecording(!recording); }} />
          <button className={btnGhost} onClick={() => setPrivacyOpen(true)}><ShieldCheck size={15} />Recording Privacy</button>
        </div>
        <div className="text-left"><TranscriptPanel transcript={transcript} /></div>
        <div className="text-left"><TranscriptEditor value={transcript} onChange={setTranscript} /></div>
      </section>
      <InterviewControls />
      <RecordingPrivacyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </InterviewSessionLayout>
  );
}
