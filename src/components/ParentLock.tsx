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

  const [locked, setLocked] = useState(true);
  const [ready, setReady] = useState(false);
  const [hasPass, setHasPass] = useState(false);
  const [hasBio, setHasBio] = useState(false);
  const [pw, setPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [currPw, setCurrPw] = useState("");
  const [nextPw, setNextPw] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const passwordExists = L.hasPassword(accountId);
    const bioExists = L.hasBiometric(accountId);

    setHasPass(passwordExists);
    setHasBio(bioExists);
    setLocked(true);
    setReady(true);
  }, [accountId]);

  const open = () => {
    setPw("");
    setConfirmPw("");
    setCurrPw("");
    setNextPw("");
    setLocked(false);
    onUnlock?.();
  };

  const handleFirstTimeSetup = async () => {
    if (busy) return;
    if (pw.length < L.MIN_PASSWORD) {
      toast.error(t("password_too_short") || "كلمة المرور قصيرة جداً (4 أرقام على الأقل)");
      return;
    }
    if (pw !== confirmPw) {
      toast.error(t("password_mismatch") || "كلمتا المرور غير متطابقتين");
      return;
    }
    setBusy(true);
    try {
      await L.setPassword(pw, accountId);
      setHasPass(true);
      toast.success(t("password_saved") || "تم تعيين كلمة المرور بنجاح");
      open();
    } finally {
      setBusy(false);
    }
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

  const handleChangePassword = async () => {
    if (busy) return;
    if (nextPw.length < L.MIN_PASSWORD) {
      toast.error(t("password_too_short") || "كلمة المرور قصيرة جداً");
      return;
    }
    setBusy(true);
    try {
      const ok = await L.checkPassword(currPw, accountId);
      if (!ok) {
        toast.error(t("wrong_pin") || "كلمة المرور الحالية غير صحيحة");
        return;
      }
      await L.setPassword(nextPw, accountId);
      setCurrPw("");
      setNextPw("");
      toast.success(t("password_changed") || "تم تحديث كلمة المرور بنجاح");
    } finally {
      setBusy(false);
    }
  };

  const biometricAction = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await L.biometricSupported())) {
        toast.error(t("biometric_unsupported") || "جهازك لا يدعم المصادقة البيومترية في هذا المتصفح");
        return;
      }

      if (!L.hasBiometric(accountId)) {
        await L.registerBiometric(
          t("parent_dashboard") || "لوحة ولي الأمر",
          "biometric_auth_secret",
          accountId
        );
        setHasBio(true);
        toast.success(t("biometric_registered") || "تم تسجيل البصمة/الوجه بنجاح");
        open();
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

  // لوحة التحكم المفتوحة لولي الأمر
  if (!locked) {
    return (
      <div>
        <section className="mx-auto max-w-4xl space-y-4 px-4 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-4 shadow-card">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-green-500" />
              <span className="text-sm font-bold">
                {t("lock_active") || "حالة القفل: مفعّل وآمن"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setLocked(true);
                setPw("");
              }}
              className={`${buttonClass} flex items-center gap-2`}
            >
              <Lock className="h-4 w-4" /> {t("lock_again") || "قفل اللوحة مجدداً"}
            </button>
          </div>

          <div className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-bold">
              <KeyRound className="h-5 w-5 text-primary" />
              {t("change_password") || "تغيير كلمة المرور"}
            </h2>
            <input
              type="password"
              aria-label={t("current_password") || "كلمة المرور الحالية"}
              placeholder={t("current_password") || "كلمة المرور الحالية"}
              value={currPw}
              onChange={(e) => setCurrPw(e.target.value)}
              className={fieldClass}
            />
            <input
              type="password"
              aria-label={t("new_password") || "كلمة المرور الجديدة"}
              placeholder={t("new_password") || "كلمة المرور الجديدة"}
              value={nextPw}
              onChange={(e) => setNextPw(e.target.value)}
              className={fieldClass}
            />
            <button
              type="button"
              disabled={busy || !currPw || !nextPw}
              onClick={handleChangePassword}
              className={buttonClass}
            >
              {t("save") || "حفظ التغييرات"}
            </button>

            <div className="pt-2">
              <h2 className="font-bold">
                {t("biometric_setup") || "البصمة والوجه"}
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={biometricAction}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <Fingerprint className="h-5 w-5" />
                  <span>{hasBio ? (t("biometric_registered") || "البصمة مسجلة") : (t("biometric_fingerprint") || "تسجيل البصمة")}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={biometricAction}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <ScanFace className="h-5 w-5" />
                  <span>{hasBio ? (t("biometric_registered") || "الوجه مسجل") : (t("biometric_face") || "تسجيل الوجه")}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {children}
      </div>
    );
  }

  // حالة الإعداد لأول مرة عند عدم وجود كلمة مرور
  if (!hasPass) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center p-4">
        <section className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-5 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-7 w-7" />
          </div>

          <h1 className="text-lg font-extrabold">{t("set_pin_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("set_pin_sub") || "عيّن رمزاً أو استخدم البصمة لفتح لوحة ولي الأمر"}</p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={biometricAction}
              className={`${buttonClass} flex items-center justify-center gap-2`}
            >
              <Fingerprint className="h-5 w-5 shrink-0" />
              <span>{t("biometric_fingerprint")}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={biometricAction}
              className={`${buttonClass} flex items-center justify-center gap-2`}
            >
              <ScanFace className="h-5 w-5 shrink-0" />
              <span>{t("biometric_face")}</span>
            </button>
          </div>

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">{t("or") || "أو"}</span></div>
          </div>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void handleFirstTimeSetup();
            }}
          >
            <input
              type="password"
              aria-label="pin"
              placeholder={t("pin") || "كلمة المرور"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className={fieldClass}
            />
            <input
              type="password"
              aria-label="confirm_password"
              placeholder={t("confirm_password") || "تأكيد كلمة المرور"}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className={fieldClass}
            />
            <button
              disabled={busy || !pw || !confirmPw}
              type="submit"
              className={`${buttonClass} w-full`}
            >
              {t("save")}
            </button>
          </form>

          <p className="text-xs text-muted-foreground">{t("pin_local_note")}</p>
        </section>
      </div>
    );
  }

  // شاشة القفل عند العودة ووجود كلمة مرور أو بصمة
  return (
    <div className="flex min-h-[55vh] items-center justify-center p-4">
      <section className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-5 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="h-7 w-7" />
        </div>

        <h1 className="text-lg font-extrabold">{t("parent_lock_title")}</h1>
        <p className="text-sm text-muted-foreground">{t("parent_lock_sub")}</p>

        {/* أزرار البصمة والوجه ظاهرة دائماً في الواجهة */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={biometricAction}
            className={`${buttonClass} flex items-center justify-center gap-2`}
          >
            <Fingerprint className="h-5 w-5 shrink-0" />
            <span>{t("biometric_fingerprint")}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={biometricAction}
            className={`${buttonClass} flex items-center justify-center gap-2`}
          >
            <ScanFace className="h-5 w-5 shrink-0" />
            <span>{t("biometric_face")}</span>
          </button>
        </div>

        <div className="relative my-2">
          <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
          <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">{t("or") || "أو"}</span></div>
        </div>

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

        <p className="text-xs text-muted-foreground">{t("pin_local_note")}</p>
      </section>
    </div>
  );
}
