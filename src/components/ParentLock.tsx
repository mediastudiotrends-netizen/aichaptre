import { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import { Lock, Unlock, KeyRound, Fingerprint, ScanFace, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import * as L from "@/lib/parent-lock";

export function ParentLock({
  accountId,
  onUnlock,
  children,
}: {
  accountId?: string;
  onUnlock?: () => void;
  children?: React.ReactNode;
}) {
  const { t } = useI18n();
  const storageKey = `parent_lock_active_${accountId || "default"}`;

  const [isEnabled, setIsEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [hasPass, setHasPass] = useState(false);
  const [hasBio, setHasBio] = useState(false);
  const [pw, setPw] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const passwordExists = L.hasPassword(accountId);
    const bioExists = L.hasBiometric(accountId);
    const activeState = localStorage.getItem(storageKey) === "true";

    setHasPass(passwordExists);
    setHasBio(bioExists);
    setIsEnabled(activeState);

    if ((passwordExists || bioExists) && activeState) {
      setLocked(true);
    } else {
      setLocked(false);
      onUnlock?.();
    }
    setReady(true);
  }, [accountId, storageKey]);

  const open = () => {
    setPw("");
    setLocked(false);
    onUnlock?.();
  };

  const handleEnableLock = () => {
    if (!hasPass && !hasBio) {
      toast.error("يرجى تعيين كلمة مرور أو تسجيل البصمة/الوجه أولاً");
      return;
    }
    localStorage.setItem(storageKey, "true");
    setIsEnabled(true);
    setLocked(true);
    setPw("");
    setNext("");
    toast.success("تم تفعيل قفل الوالدين");
  };

  const handleDisableLock = () => {
    localStorage.setItem(storageKey, "false");
    setIsEnabled(false);
    toast.success("تم إيقاف القفل");
  };

  const handlePasswordSubmit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await L.checkPassword(pw, accountId);
      if (ok) {
        open();
      } else {
        toast.error(t("wrong_pin") || "رمز غير صحيح");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSetOrChangePassword = async () => {
    if (busy) return;
    if (next.length < L.MIN_PASSWORD) {
      toast.error(t("password_too_short") || "كلمة المرور قصيرة جداً");
      return;
    }
    setBusy(true);
    try {
      if (hasPass) {
        const ok = await L.checkPassword(pw, accountId);
        if (!ok) {
          toast.error(t("wrong_pin") || "رمز غير صحيح");
          return;
        }
      }
      await L.setPassword(next, accountId);
      setHasPass(true);
      setPw("");
      setNext("");
      toast.success("تم حفظ كلمة المرور. اضغط على (تفعيل القفل الآن) لتشغيله");
    } finally {
      setBusy(false);
    }
  };

  const biometricAction = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await L.biometricSupported())) {
        toast.error(t("biometric_unsupported") || "جهازك لا يدعم المصادقة البيومترية");
        return;
      }

      if (!L.hasBiometric(accountId)) {
        const fallbackSecret = pw || "biometric_auth_secret";
        await L.registerBiometric(
          t("parent_dashboard") || "لوحة ولي الأمر",
          fallbackSecret,
          accountId
        );
        setHasBio(true);
        toast.success("تم تسجيل البصمة/الوجه بنجاح! اضغط على (تفعيل القفل الآن) لتشغيله");
        return;
      }

      const verified = await L.verifyBiometric(accountId);
      if (verified) {
        open();
      } else {
        toast.error(t("biometric_failed") || "تعذر التحقق من البصمة أو الوجه");
      }
    } catch {
      toast.error(t("biometric_failed") || "تعذر التحقق من البصمة أو الوجه");
    } finally {
      setBusy(false);
    }
  };

  const fieldClass =
    "w-full min-w-0 rounded-2xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30";
  const buttonClass =
    "min-h-11 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-95 disabled:opacity-50";

  if (!ready) return <p className="p-6 text-center">{t("loading")}</p>;

  if (!locked) {
    return (
      <div>
        <section className="mx-auto max-w-4xl space-y-4 px-4 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-4 shadow-card">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`h-5 w-5 ${isEnabled ? "text-green-500" : "text-muted-foreground"}`}
              />
              <span className="text-sm font-bold">
                {isEnabled ? "حالة القفل: مفعّل" : "حالة القفل: غير مفعّل"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {(hasPass || hasBio) && !isEnabled && (
                <button
                  type="button"
                  onClick={handleEnableLock}
                  className={`${buttonClass} flex items-center gap-2`}
                >
                  <Lock className="h-4 w-4" /> تفعيل القفل الآن
                </button>
              )}

              {isEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setLocked(true);
                      setPw("");
                      setNext("");
                    }}
                    className={`${buttonClass} flex items-center gap-2`}
                  >
                    <Lock className="h-4 w-4" /> {t("lock_again") || "قفل اللوحة مجدداً"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDisableLock}
                    className="min-h-11 rounded-2xl border px-4 py-3 text-sm font-bold text-destructive hover:bg-destructive/10"
                  >
                    <Unlock className="inline h-4 w-4 ml-1" /> إيقاف التفعيل
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-bold">
              <KeyRound className="h-5 w-5 text-primary" />
              {hasPass
                ? t("change_password") || "تغيير كلمة المرور"
                : t("set_pin_title") || "تعيين كلمة مرور (اختياري)"}
            </h2>
            {hasPass && (
              <input
                type="password"
                aria-label={t("current_password") || "كلمة المرور الحالية"}
                placeholder={t("current_password") || "كلمة المرور الحالية"}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                className={fieldClass}
              />
            )}
            <input
              type="password"
              aria-label={t("new_password") || "كلمة المرور الجديدة"}
              placeholder={t("new_password") || "كلمة المرور الجديدة"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className={fieldClass}
            />
            <button
              type="button"
              disabled={busy || (hasPass && !pw) || !next}
              onClick={handleSetOrChangePassword}
              className={buttonClass}
            >
              {t("save") || "حفظ"}
            </button>

            <div className="pt-2">
              <h2 className="font-bold">
                {t("biometric_setup") || "إعدادات البصمة والوجه (مباشر بدون كلمة مرور)"}
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={biometricAction}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <Fingerprint className="h-5 w-5" />
                  <span>{hasBio ? "البصمة مسجلة ✓" : t("biometric_fingerprint") || "تسجيل البصمة"}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={biometricAction}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <ScanFace className="h-5 w-5" />
                  <span>{hasBio ? "الوجه مسجل ✓" : t("biometric_face") || "تسجيل الوجه"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-[55vh] items-center justify-center p-4">
      <section className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-5 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="h-7 w-7" />
        </div>

        <h1 className="text-lg font-extrabold">{t("parent_lock_title")}</h1>
        <p className="text-sm text-muted-foreground">{t("parent_lock_sub")}</p>

        {hasPass && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void handlePasswordSubmit();
            }}
          >
            <input
              type="password"
              aria-label={t("pin")}
              autoComplete="current-password"
              placeholder={t("pin") || "كلمة المرور"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className={fieldClass}
            />
            <button
              disabled={busy || !pw}
              type="submit"
              className={`${buttonClass} w-full`}
            >
              {t("unlock")}
            </button>
          </form>
        )}

        {hasBio && (
          <div className={`grid grid-cols-2 gap-2 ${hasPass ? "pt-2 border-t" : ""}`}>
            <button
              type="button"
              disabled={busy}
              onClick={biometricAction}
              className={`${buttonClass} flex items-center justify-center gap-2`}
            >
              <Fingerprint className="h-5 w-5 shrink-0" />
              {t("biometric_fingerprint") || "بصمة الإصبع"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={biometricAction}
              className={`${buttonClass} flex items-center justify-center gap-2`}
            >
              <ScanFace className="h-5 w-5 shrink-0" />
              {t("biometric_face") || "مسح الوجه"}
            </button>
          </div>
        )}
        <p className="text-xs text-muted-foreground">{t("pin_local_note")}</p>
      </section>
    </div>
  );
}
