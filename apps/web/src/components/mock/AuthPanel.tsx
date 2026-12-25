"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { API_ROUTES } from "@aptiverse/api-contracts";
import { ApiError, authApi, api, setUnauthorizedHandler } from "@/lib/api";
import { setApiMode, useMockStore } from "@/lib/mock/store";
import { clearMessagingSession } from "@/features/communication/inbox/realtime/MessagingProvider";

// Real Better Auth login/register + DB dashboard summary.
// Guest (401 on /users/me) → demo mode, labelled as such. Any other failure
// (503, network, hydrate/dashboard/sync errors) is surfaced, never silently
// treated as "signed out / demo data is real". Session expiry mid-use flips
// back to the signed-out form via the api.ts 401 hook.
export function AuthPanel() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [hydrateError, setHydrateError] = useState("");
  const wasSignedIn = useRef(false);
  const me = useQuery({ queryKey: ["me"], queryFn: authApi.me, retry: false });
  const dash = useQuery({
    queryKey: ["dashboard"], enabled: me.isSuccess, retry: false,
    queryFn: () => api<{ enrollments: number; completedLessons: number; submissions: number; evidence: number }>(API_ROUTES.dashboard),
  });
  const hydrate = useMockStore((s) => s.hydrateFromServer);
  const apiSyncError = useMockStore((s) => s.apiSyncError);

  useEffect(() => {
    if (me.isSuccess) {
      wasSignedIn.current = true;
      setApiMode(true);
      setHydrateError("");
      api<Record<string, unknown>>(API_ROUTES.usersMeState)
        .then(hydrate)
        .catch((e: unknown) => {
          // 401 is handled by the expiry hook below; anything else means
          // the screen still shows local/demo data — say so explicitly.
          if (e instanceof ApiError && e.isUnauthorized) return;
          setHydrateError(
            `Could not load your server data (${e instanceof ApiError ? e.code : "error"}). Showing local demo data instead — it is not saved to your account.`,
          );
        });
    } else if (me.isError) {
      wasSignedIn.current = false;
      setApiMode(false);
    }
  }, [me.isSuccess, me.isError, hydrate]);

  // Session expiry: only act if we had a session (a guest's initial 401 is
  // normal). Resetting the flag before refetching prevents a 401 loop.
  useEffect(
    () =>
      setUnauthorizedHandler(() => {
        if (!wasSignedIn.current) return;
        wasSignedIn.current = false;
        setApiMode(false);
        clearMessagingSession(qc);
        setMsg("Session expired. Please log in again.");
        void qc.invalidateQueries({ queryKey: ["me"] });
        void qc.invalidateQueries({ queryKey: ["dashboard"] });
      }),
    [qc],
  );

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); setMsg(ok); await qc.invalidateQueries(); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Request failed"); }
  };
  const backendDown =
    me.isError && !(me.error instanceof ApiError && me.error.isUnauthorized);
  const alerts = (
    <>
      {backendDown ? (
        <p role="alert" className="text-sm font-medium text-primary-strong">
          Real account service unavailable ({me.error instanceof ApiError ? me.error.code : "network error"}).
          Demo mode below is local-only and not connected to an account.
        </p>
      ) : null}
      {hydrateError ? <p role="alert" className="text-sm font-medium text-primary-strong">{hydrateError}</p> : null}
      {apiSyncError ? <p role="alert" className="text-sm font-medium text-primary-strong">{apiSyncError}</p> : null}
    </>
  );
  if (me.isSuccess) return (
    <div className="mt-3 space-y-2 text-sm">
      <p>Signed in as <b>{me.data.user.name}</b> ({me.data.user.email}) · role {me.data.user.role ?? "learner"}</p>
      {dash.data ? <p className="text-muted">DB: {dash.data.enrollments} enrollments · {dash.data.completedLessons} lessons completed · {dash.data.submissions} submissions · {dash.data.evidence} evidence</p> : null}
      {dash.isError ? (
        <p role="alert" className="font-medium text-primary-strong">
          Dashboard failed to load ({dash.error instanceof ApiError ? dash.error.code : "network error"}). Your session is still active; retry by reloading.
        </p>
      ) : null}
      {alerts}
      <button onClick={() => run(async () => { await authApi.signOut(); clearMessagingSession(qc); }, "Signed out.")} className="w-full rounded-xl border border-border px-4 py-3 font-semibold">Sign out</button>
      {msg ? <p role="status" className="font-medium text-primary-strong">{msg}</p> : null}
    </div>
  );
  return (
    <div className="mt-3 space-y-2">
      <p className="text-sm text-muted">Real account (Better Auth + PostgreSQL). Demo accounts below still work offline.</p>
      {alerts}
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (register only)" aria-label="Name" className="w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" className="w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8 chars)" aria-label="Password" className="w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm outline-none focus:border-primary" />
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => run(() => authApi.signIn(email, password), "Signed in.")} className="rounded-[10px] bg-primary-filled py-2.5 text-sm font-semibold text-white">Log in</button>
        <button onClick={() => run(() => authApi.signUp(name, email, password), "Registered and signed in.")} className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">Register</button>
      </div>
      {msg ? <p role="status" className="text-sm font-medium text-primary-strong">{msg}</p> : null}
    </div>
  );
}
