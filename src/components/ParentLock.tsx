import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { Lock, ShieldCheck, KeyRound, Fingerprint, ScanFace } from "lucide-react";
import { toast } from "sonner";
import * as L from "@/lib/parent-lock";

const inputCls = "w-full rounded-2xl border bg-input/40 px-4 py-3 outline-none focus:border-primary";

// Lock screen guarding the parent dashboard. Nothing leaves the device.
export function ParentLock({ children }: { children: ReactNode }) {
  const { t, dir } = useI18n();
  const [ready, setReady] = useState(false);
  const [hasPw, setHasPw] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [bio, setBio] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setHasPw(L.hasPassword());
    setUnlocked(L.isUnlocked());
    setBio(L.hasBiometric());
    setReady(true);
  }, []);

  const open = () => { L.markUnlocked(); setUnlocked(true); setPw(""); setPw2(""); setError(""); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
    if (!hasPw) {
      if (pw.length < L.MIN_PASSWORD) return setError(t("password_too_short"));
      if (pw !== pw2) return setError(t("passwords_mismatch"));
      await L.setPassword(pw);
      setHasPw(true);
      toast.success(t("pin_saved"));
      return open();
    }
    if (await L.checkPassword(pw)) open();
    else { setError(t("wrong_pin")); setPw(""); }
    } catch { setError(t("lock_error")); }
    finally { setBusy(false); }
  };

  const useBio = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    if (await L.verifyBiometric()) open();
    else setError(t("biometric_failed"));
    setBusy(false);
  };

  if (!ready) return null;

  if (unlocked) {
    return (
      <div>
        <div className="mx-auto flex max-w-4xl justify-end px-5 pt-5">
          <button onClick={() => { L.lock(); setUnlocked(false); }} className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-muted">
            <Lock className="h-3.5 w-3.5" /> {t("lock_again")}
          </button>
        </div>
        {children}
        <SecurityPanel bio={bio} setBio={setBio} />
      </div>
    );
  }

  return (
    <div dir={dir} className="flex min-h-[70vh] items-center justify-center p-5">
      <div className="w-full max-w-sm rounded-3xl border bg-card p-7 text-center shadow-glow">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow">
          {hasPw ? <Lock className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
        </div>
        <h1 className="text-xl font-extrabold">{hasPw ? t("parent_lock_title") : t("set_pin_title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{hasPw ? t("parent_lock_sub") : t("set_pin_sub")}</p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <input type="password" autoComplete={hasPw ? "current-password" : "new-password"} aria-label={t("pin")} placeholder={t("pin")} value={pw} onChange={(e) => { setPw(e.target.value); setError(""); }} className={inputCls} />
          {!hasPw && (
            <input type="password" autoComplete="new-password" aria-label={t("confirm_password")} placeholder={t("confirm_password")} value={pw2} onChange={(e) => { setPw2(e.target.value); setError(""); }} className={inputCls} />
          )}
          {error && <div className="text-sm font-semibold text-destructive">{error}</div>}
          <button type="submit" disabled={busy} className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground shadow-glow disabled:opacity-50">
            {hasPw ? t("unlock") : t("save")}
          </button>
        </form>

        {hasPw && bio && (
          <button onClick={useBio} disabled={busy} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border-2 py-2.5 font-semibold hover:bg-muted disabled:opacity-50">
            <ScanFace className="h-5 w-5" /> <Fingerprint className="h-5 w-5" /> {t("use_biometric")}
          </button>
        )}

        <div className="mt-5 flex items-start gap-2 rounded-2xl bg-muted/40 p-3 text-start text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> {t("pin_local_note")}
        </div>
      </div>
    </div>
  );
}

function SecurityPanel({ bio, setBio }: { bio: boolean; setBio: (b: boolean) => void }) {
  const { t } = useI18n();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [next2, setNext2] = useState("");
  const [bioPw, setBioPw] = useState("");
  const [supported, setSupported] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { L.biometricSupported().then(setSupported); }, []);

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
    if (!(await L.checkPassword(cur))) return toast.error(t("wrong_pin"));
    if (next.length < L.MIN_PASSWORD) return toast.error(t("password_too_short"));
    if (next !== next2) return toast.error(t("passwords_mismatch"));
    await L.setPassword(next);
    setCur(""); setNext(""); setNext2("");
    toast.success(t("password_changed"));
    } catch { toast.error(t("lock_error")); }
    finally { setBusy(false); }
  };

  const enableBio = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await L.checkPassword(bioPw))) return toast.error(t("wrong_pin"));
      await L.registerBiometric(t("parent_dashboard"), bioPw);
      setBio(true); setBioPw("");
      toast.success(t("biometric_enabled"));
    } catch {
      toast.error(t("biometric_failed"));
    } finally { setBusy(false); }
  };

  const disableBio = async () => {
    if (busy) return;
    if (!(await L.checkPassword(bioPw))) return toast.error(t("wrong_pin"));
    L.removeBiometric(); setBio(false); setBioPw("");
    toast.success(t("biometric_disable"));
  };

  return (
    <div className="mx-auto max-w-4xl px-5 pb-10">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><ShieldCheck className="h-5 w-5" /> {t("security")}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <form onSubmit={change} className="space-y-2 rounded-3xl border bg-card p-5">
          <div className="mb-1 flex items-center gap-2 font-bold"><KeyRound className="h-4 w-4" /> {t("change_password")}</div>
          <input type="password" autoComplete="current-password" aria-label={t("current_password")} placeholder={t("current_password")} value={cur} onChange={(e) => setCur(e.target.value)} className={inputCls} />
          <input type="password" autoComplete="new-password" aria-label={t("new_password")} placeholder={t("new_password")} value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
          <input type="password" autoComplete="new-password" aria-label={t("confirm_password")} placeholder={t("confirm_password")} value={next2} onChange={(e) => setNext2(e.target.value)} className={inputCls} />
          <button type="submit" disabled={busy} className="w-full rounded-full bg-primary py-2.5 font-bold text-primary-foreground disabled:opacity-50">{t("save")}</button>
        </form>

        <div className="space-y-2 rounded-3xl border bg-card p-5">
          <div className="mb-1 flex items-center gap-2 font-bold"><ScanFace className="h-4 w-4" /><Fingerprint className="h-4 w-4" /> {t("biometric_setup")}</div>
          {supported === false ? (
            <>
              <p className="text-sm text-muted-foreground">{t("biometric_unsupported")}</p>
              {bio && <input type="password" autoComplete="current-password" aria-label={t("biometric_confirm_pw")} placeholder={t("pin")} value={bioPw} onChange={e => setBioPw(e.target.value)} className={inputCls} />}
            </>
          ) : (
            <>
              {bio && <p className="text-sm font-semibold text-primary">{t("biometric_enabled")}</p>}
              <p className="text-xs text-muted-foreground">{t("biometric_confirm_pw")}</p>
              <input type="password" autoComplete="current-password" aria-label={t("biometric_confirm_pw")} placeholder={t("pin")} value={bioPw} onChange={(e) => setBioPw(e.target.value)} className={inputCls} />
              <button onClick={enableBio} disabled={busy || !bioPw || supported !== true} className="w-full rounded-full bg-primary py-2.5 font-bold text-primary-foreground disabled:opacity-50">{t(bio ? "biometric_replace" : "biometric_enable")}</button>
            </>
          )}
          {bio && <button onClick={disableBio} disabled={busy || !bioPw} className="w-full rounded-full border py-2.5 font-semibold disabled:opacity-50">{t("biometric_disable")}</button>}
          <p className="rounded-2xl bg-muted/40 p-3 text-xs text-muted-foreground">{t("biometric_device_note")}</p>
        </div>
      </div>
    </div>
  );
}
