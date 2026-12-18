import { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import { Lock, KeyRound, Fingerprint, ScanFace } from "lucide-react";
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
  const [locked, setLocked] = useState(true);
  const [ready, setReady] = useState(false);
  const [hasPass, setHasPass] = useState(false);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setHasPass(L.hasPassword(accountId));
    setReady(true);
  }, [accountId]);

  const open = () => {
    setPw("");
    setConfirm("");
    setLocked(false);
    onUnlock?.();
  };

  const setupPassword = async () => {
    if (pw.length < L.MIN_PASSWORD) {
      toast.error(t("password_too_short") || "كلمة المرور قصيرة جداً");
      return false;
    }
    if (pw !== confirm) {
      toast.error(t("passwords_mismatch") || "كلمتا المرور غير متطابقتين");
      return false;
    }
    await L.setPassword(pw, accountId);
    setHasPass(true);
    return true;
  };

  const handlePasswordSubmit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!hasPass) {
        const ok = await setupPassword();
        if (ok) open();
      } else {
        const ok = await L.checkPassword(pw, accountId);
        if (ok) {
          open();
        } else {
          toast.error(t("wrong_pin") || "رمز غير صحيح");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async () => {
    if (busy) return;
    if (next.length < L.MIN_PASSWORD) {
      toast.error(t("password_too_short") || "كلمة المرور قصيرة جداً");
      return;
    }
    setBusy(true);
    try {
      const ok = await L.checkPassword(pw, accountId);
      if (!ok) {
        toast.error(t("wrong_pin") || "رمز غير صحيح");
        return;
      }
      await L.setPassword(next, accountId);
      setPw("");
      setNext("");
      toast.success(t("password_changed") || "تم تغيير كلمة المرور بنجاح");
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
        if (!pw) {
          toast.error(t("pin_required") || "يرجى إدخال كلمة المرور لتسجيل البصمة أو الوجه");
          return;
        }
        const ok = await L.checkPassword(pw, accountId);
        if (!ok) {
          toast.error(t("wrong_pin") || "رمز غير صحيح");
          return;
        }
        await L.registerBiometric(t("parent_dashboard") || "لوحة ولي الأمر", pw, accountId);
        toast.success(t("save") || "تم تسجيل البصمة بنجاح");
      }

      const verified = await L.verifyBiometric(accountId);
      if (verified) {
        open();
      } else {
        toast.error(t("biometric_failed") || "تعذر التحقق من البصمة أو الوجه");
      }
    } catch {
      toast.error(t("biometric_failed") || "تعذر التحقق");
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
          <button
            className={`${buttonClass} flex items-center gap-2`}
            onClick={() => {
              setLocked(true);
              setPw("");
              setNext("");
            }}
          >
            <Lock className="h-4 w-4" /> {t("lock_again") || "قفل اللوحة مجدداً"}
          </button>

          <div className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-bold">
              <KeyRound className="h-5 w-5 text-primary" />
              {t("change_password") || "تغيير كلمة المرور"}
            </h2>
            <input
              type="password"
              aria-label={t("current_password") || "كلمة المرور الحالية"}
              placeholder={t("current_password") || "كلمة المرور الحالية"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className={fieldClass}
            />
            <input
              type="password"
              aria-label={t("new_password") || "كلمة المرور الجديدة"}
              placeholder={t("new_password") || "كلمة المرور الجديدة"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className={fieldClass}
            />
            <button
              disabled={busy || !pw || !next}
              onClick={handleChangePassword}
              className={buttonClass}
            >
              {t("save") || "حفظ"}
            </button>

            <div className="pt-2">
              <h2 className="font-bold">{t("biometric_setup") || "إعدادات البصمة والوجه"}</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={biometricAction}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <Fingerprint className="h-5 w-5" />
                  <span>{t("biometric_fingerprint") || "تسجيل البصمة"}</span>
                </button>
                <button
                  type="button"
                  onClick={biometricAction}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <ScanFace className="h-5 w-5" />
                  <span>{t("biometric_face") || "تسجيل الوجه"}</span>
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

        <h1 className="text-lg font-extrabold">
          {t(hasPass ? "parent_lock_title" : "set_pin_title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t(hasPass ? "parent_lock_sub" : "set_pin_sub")}
        </p>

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
            autoComplete={hasPass ? "current-password" : "new-password"}
            placeholder={t("pin") || "كلمة المرور"}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            className={fieldClass}
          />
          {!hasPass && (
            <input
              type="password"
              aria-label={t("confirm_password")}
              autoComplete="new-password"
              placeholder={t("confirm_password") || "تأكيد كلمة المرور"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={fieldClass}
            />
          )}
          <button
            disabled={busy || !pw}
            type="submit"
            className={`${buttonClass} w-full`}
          >
            {t(hasPass ? "unlock" : "save")}
          </button>
        </form>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t">
          <button
            type="button"
            onClick={biometricAction}
            className={`${buttonClass} flex items-center justify-center gap-2`}
          >
            <Fingerprint className="h-5 w-5 shrink-0" />
            <span>{t("biometric_fingerprint") || "بصمة الإصبع"}</span>
          </button>
          <button
            type="button"
            onClick={biometricAction}
            className={`${buttonClass} flex items-center justify-center gap-2`}
          >
            <ScanFace className="h-5 w-5 shrink-0" />
            <span>{t("biometric_face") || "مسح الوجه"}</span>
          </button>
        </div>

        <p className="text-xs text-muted-foreground">{t("pin_local_note")}</p>
      </section>
    </div>
  );
}
