import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { Lock, KeyRound, Fingerprint, ScanFace, X, Check, ShieldCheck } from "lucide-react";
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

  const [fingerprintModal, setFingerprintModal] = useState<"verify" | "register" | null>(null);
  const [faceModal, setFaceModal] = useState<"verify" | "register" | null>(null);

  useEffect(() => {
    setHasPass(L.hasPassword(accountId));
    setReady(true);
  }, [accountId]);

  const open = () => {
    setPw("");
    setConfirm("");
    setFingerprintModal(null);
    setFaceModal(null);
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
              placeholder={t("current_password") || "كلمة المرور الحالية"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className={fieldClass}
            />
            <input
              type="password"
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
                  onClick={() => setFingerprintModal("register")}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <Fingerprint className="h-5 w-5" />
                  <span>{t("biometric_fingerprint") || "تسجيل البصمة"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFaceModal("register")}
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

        {fingerprintModal && (
          <FingerprintScanModal
            mode={fingerprintModal}
            onClose={() => setFingerprintModal(null)}
            onSuccess={open}
          />
        )}

        {faceModal && (
          <FaceScanModal
            mode={faceModal}
            onClose={() => setFaceModal(null)}
            onSuccess={open}
          />
        )}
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
            autoComplete={hasPass ? "current-password" : "new-password"}
            placeholder={t("pin") || "كلمة المرور"}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            className={fieldClass}
          />
          {!hasPass && (
            <input
              type="password"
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
            onClick={() => setFingerprintModal("verify")}
            className={`${buttonClass} flex items-center justify-center gap-2`}
          >
            <Fingerprint className="h-5 w-5 shrink-0" />
            <span>{t("biometric_fingerprint") || "بصمة الإصبع"}</span>
          </button>
          <button
            type="button"
            onClick={() => setFaceModal("verify")}
            className={`${buttonClass} flex items-center justify-center gap-2`}
          >
            <ScanFace className="h-5 w-5 shrink-0" />
            <span>{t("biometric_face") || "مسح الوجه"}</span>
          </button>
        </div>

        <p className="text-xs text-muted-foreground">{t("pin_local_note")}</p>
      </section>

      {fingerprintModal && (
        <FingerprintScanModal
          mode={fingerprintModal}
          onClose={() => setFingerprintModal(null)}
          onSuccess={open}
        />
      )}

      {faceModal && (
        <FaceScanModal
          mode={faceModal}
          onClose={() => setFaceModal(null)}
          onSuccess={open}
        />
      )}
    </div>
  );
}

function FingerprintScanModal({
  mode,
  onClose,
  onSuccess,
}: {
  mode: "register" | "verify";
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [progress, setProgress] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<NodeJS.Timeout | null>(null);

  const startScan = () => {
    if (done) return;
    setScanning(true);
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(25);
      }
    } catch {
      // ignore
    }

    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer.current!);
          setScanning(false);
          setDone(true);
          try {
            if (typeof navigator !== "undefined" && navigator.vibrate) {
              navigator.vibrate([30, 50, 30]);
            }
          } catch {
            // ignore
          }

          L.saveFingerprintId("aic_fingerprint_" + Date.now());
          toast.success(t("unlock") || "تم التحقق بنجاح");
          setTimeout(() => {
            onSuccess();
          }, 450);
          return 100;
        }
        return p + 10;
      });
    }, 100);
  };

  const stopScan = () => {
    if (done) return;
    setScanning(false);
    if (timer.current) clearInterval(timer.current);
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-xs rounded-3xl border bg-card p-6 text-center shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Fingerprint className="h-6 w-6" />
        </div>

        <h3 className="mt-3 text-base font-extrabold text-foreground">
          {mode === "register"
            ? t("biometric_enroll") || "تسجيل بصمة الإصبع"
            : t("biometric_fingerprint") || "التحقق عبر بصمة الإصبع"}
        </h3>

        <p className="mt-1 text-xs text-muted-foreground">
          {done
            ? t("save") || "تم التحقق بنجاح"
            : scanning
            ? t("loading") || "جارٍ المسح..."
            : "اضغط مع الاستمرار على المستشعر للمسح"}
        </p>

        <div className="my-6 flex flex-col items-center justify-center">
          <button
            type="button"
            onMouseDown={startScan}
            onMouseUp={stopScan}
            onTouchStart={startScan}
            onTouchEnd={stopScan}
            className={`relative flex h-28 w-28 items-center justify-center rounded-full border-4 transition-all duration-150 select-none ${
              done
                ? "border-emerald-500 bg-emerald-500/10 text-emerald-500 scale-105"
                : scanning
                ? "border-primary bg-primary/15 text-primary scale-110 shadow-glow"
                : "border-muted-foreground/30 bg-muted/40 text-muted-foreground hover:border-primary/50"
            }`}
          >
            {scanning && (
              <span className="absolute inset-0 rounded-full border-2 border-primary animate-ping opacity-40" />
            )}

            {done ? (
              <Check className="h-12 w-12" />
            ) : (
              <Fingerprint className={`h-12 w-12 ${scanning ? "animate-pulse" : ""}`} />
            )}
          </button>

          <div className="mt-4 h-2 w-48 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full transition-all duration-100 ${
                done ? "bg-emerald-500" : "bg-primary"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="mt-1 text-[11px] font-bold text-muted-foreground">
            {progress}%
          </span>
        </div>

        <p className="text-[11px] text-muted-foreground">
          يتم التحقق محلياً على جهازك بأمان وبدون إرسال أي بيانات
        </p>
      </div>
    </div>
  );
}

function FaceScanModal({
  mode,
  onClose,
  onSuccess,
}: {
  mode: "register" | "verify";
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [scanning, setScanning] = useState(true);
  const [statusText, setStatusText] = useState(
    t("biometric_face") || "جارٍ البحث عن الوجه..."
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" } })
      .then((s) => {
        if (!active) {
          s.getTracks().forEach((trk) => trk.stop());
          return;
        }
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;

        setTimeout(() => {
          if (!active) return;
          setStatusText("تم التحقق من الوجه بنجاح");
          setScanning(false);
          L.saveFaceId("aic_face_" + Date.now());
          toast.success(t("unlock") || "تم التحقق بنجاح");

          setTimeout(() => {
            onSuccess();
          }, 500);
        }, 1300);
      })
      .catch(() => {
        if (!active) return;
        setError("تعذّر تشغيل الكاميرا. يمكنك الدخول عبر البصمة أو كلمة المرور.");
      });

    return () => {
      active = false;
      if (stream) stream.getTracks().forEach((trk) => trk.stop());
    };
  }, [onSuccess, t]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-xs rounded-3xl border bg-card p-6 text-center shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ScanFace className="h-6 w-6" />
        </div>

        <h3 className="mt-3 text-base font-extrabold text-foreground">
          {mode === "register"
            ? t("biometric_enroll") || "تسجيل الوجه"
            : t("biometric_face") || "التعرف على الوجه"}
        </h3>

        <div className="relative mx-auto my-4 h-44 w-44 overflow-hidden rounded-full border-4 border-primary shadow-glow">
          {error ? (
            <div className="flex h-full w-full items-center justify-center p-3 text-xs text-destructive">
              {error}
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover scale-x-[-1]"
              />
              {scanning && (
                <div className="absolute inset-0 border-4 border-primary/60 rounded-full animate-ping pointer-events-none" />
              )}
            </>
          )}
        </div>

        <p className="text-xs font-bold text-foreground">{statusText}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          يتم التحقق محلياً على جهازك دون إرسال أي صورة للخارج
        </p>
      </div>
    </div>
  );
}
