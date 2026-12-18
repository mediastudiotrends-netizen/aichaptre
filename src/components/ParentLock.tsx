import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { Lock, KeyRound, Fingerprint, ScanFace } from "lucide-react";
import { toast } from "sonner";
import * as L from "@/lib/parent-lock";

// Unlock belongs only to this mounted visit, never to browser session storage.
export function ParentLock({ accountId, onUnlock, children }: {
  accountId?: string; onUnlock?: () => void; children?: React.ReactNode;
}) {
  const { t } = useI18n();
  const [locked, setLocked] = useState(true);
  const [ready, setReady] = useState(false);
  const [hasPass, setHasPass] = useState(false);
  const [bio, setBio] = useState(false);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    setHasPass(L.hasPassword(accountId));
    setBio(L.hasBiometric(accountId));
    setReady(true);
    return () => { active.current = false; };
  }, [accountId]);

  const open = () => {
    if (!active.current) return;
    setPw(""); setConfirm(""); setLocked(false); onUnlock?.();
  };
  const setup = async () => {
    if (pw.length < L.MIN_PASSWORD) { toast.error(t("password_too_short")); return false; }
    if (pw !== confirm) { toast.error(t("passwords_mismatch")); return false; }
    await L.setPassword(pw, accountId);
    if (active.current) setHasPass(true);
    return true;
  };
  const passwordAction = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!hasPass) { if (await setup()) open(); }
      else if (await L.checkPassword(pw, accountId)) open();
      else toast.error(t("wrong_pin"));
    } catch { toast.error(t("lock_error")); }
    finally { if (active.current) setBusy(false); }
  };
  const biometricAction = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await L.biometricSupported())) { toast.error(t("biometric_unsupported")); return; }
      if (!L.hasBiometric(accountId)) {
        if (!hasPass && !(await setup())) return;
        if (!(await L.checkPassword(pw, accountId))) { toast.error(t("wrong_pin")); return; }
        await L.registerBiometric(t("parent_dashboard"), pw, accountId);
        if (active.current) { setBio(true); setPw(""); setConfirm(""); }
      }
      // Registration alone is not an assertion. Always verify before opening.
      if (await L.verifyBiometric(accountId)) open();
      else toast.error(t("biometric_failed"));
    } catch { toast.error(t("biometric_failed")); }
    finally { if (active.current) setBusy(false); }
  };
  const changePassword = async () => {
    if (busy) return;
    if (next.length < L.MIN_PASSWORD) { toast.error(t("password_too_short")); return; }
    setBusy(true);
    try {
      if (!(await L.checkPassword(pw, accountId))) { toast.error(t("wrong_pin")); return; }
      await L.setPassword(next, accountId);
      setPw(""); setNext(""); toast.success(t("password_changed"));
    } catch { toast.error(t("lock_error")); }
    finally { if (active.current) setBusy(false); }
  };
  const field = "w-full min-w-0 rounded-2xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30";
  const button = "min-h-11 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50";
  const biometricButtons = (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" disabled={busy} onClick={biometricAction} className={`${button} flex items-center justify-center gap-2`}>
        <Fingerprint className="h-5 w-5 shrink-0" /> {t("biometric_fingerprint")}
      </button>
      <button type="button" disabled={busy} onClick={biometricAction} className={`${button} flex items-center justify-center gap-2`}>
        <ScanFace className="h-5 w-5 shrink-0" /> {t("biometric_face")}
      </button>
    </div>
  );
  if (!ready) return <p className="p-6 text-center">{t("loading")}</p>;
  if (!locked) return (
    <div>
      <section className="mx-auto max-w-4xl space-y-4 px-4 pt-5">
        <button className={`${button} flex items-center gap-2`} onClick={() => { setLocked(true); setPw(""); setNext(""); }}>
          <Lock className="h-4 w-4" /> {t("lock_again")}
        </button>
        <div className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
          <h2 className="flex items-center gap-2 font-bold"><KeyRound className="h-5 w-5" />{t("change_password")}</h2>
          <input type="password" autoComplete="current-password" aria-label={t("current_password")} placeholder={t("current_password")} value={pw} onChange={e => setPw(e.target.value)} className={field} />
          <input type="password" autoComplete="new-password" aria-label={t("new_password")} placeholder={t("new_password")} value={next} onChange={e => setNext(e.target.value)} className={field} />
          <button disabled={busy || !pw || !next} onClick={changePassword} className={button}>{t("save")}</button>
          <h2 className="font-bold">{t("biometric_setup")}</h2>
          <p className="text-xs text-muted-foreground">{t("biometric_confirm_pw")}</p>
          {biometricButtons}
          {bio && <button className="min-h-11 rounded-2xl border px-4 text-sm" disabled={busy} onClick={() => { L.removeBiometric(accountId); setBio(false); }}>{t("biometric_disable")}</button>}
          <p className="text-xs text-muted-foreground">{t("biometric_device_note")}</p>
        </div>
      </section>
      {children}
    </div>
  );
  return (
    <div className="flex min-h-[55vh] items-center justify-center p-4">
      <section className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-5 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Lock className="h-7 w-7" /></div>
        <h1 className="text-lg font-extrabold">{t(hasPass ? "parent_lock_title" : "set_pin_title")}</h1>
        <p className="text-sm text-muted-foreground">{t(hasPass ? "parent_lock_sub" : "set_pin_sub")}</p>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); void passwordAction(); }}>
          <input type="password" autoComplete={hasPass ? "current-password" : "new-password"} aria-label={t("pin")} placeholder={t("pin")} value={pw} onChange={e => setPw(e.target.value)} className={field} />
          {!hasPass && <input type="password" autoComplete="new-password" aria-label={t("confirm_password")} placeholder={t("confirm_password")} value={confirm} onChange={e => setConfirm(e.target.value)} className={field} />}
          <button disabled={busy || !pw} type="submit" className={`${button} w-full`}>{t(hasPass ? "unlock" : "save")}</button>
        </form>
        {biometricButtons}
        {(!hasPass || !bio) && <p className="text-xs text-muted-foreground">{t("biometric_confirm_pw")}</p>}
        <p className="text-xs text-muted-foreground">{t("biometric_device_note")}</p>
        <p className="text-xs text-muted-foreground">{t("pin_local_note")}</p>
      </section>
    </div>
  );
}
