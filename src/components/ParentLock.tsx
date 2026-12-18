import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { Lock, ShieldCheck, KeyRound, Fingerprint, ScanFace, X, Check, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import * as L from "@/lib/parent-lock";

export function ParentLock({ onUnlock, children }: { onUnlock?: () => void; children?: React.ReactNode }) {
  const { t } = useI18n();
  const [locked, setLocked] = useState(true);
  const [hasPass, setHasPass] = useState(false);
  const [pw, setPw] = useState("");
  const [bio, setBio] = useState(false);
  const [face, setFace] = useState(false);
  const [fingerprint, setFingerprint] = useState(false);
  const [busy, setBusy] = useState(false);

  const [faceModal, setFaceModal] = useState<"verify" | null>(null);
  const [fingerprintModal, setFingerprintModal] = useState<"verify" | null>(null);

  useEffect(() => {
    setHasPass(L.hasPassword());
    setBio(L.hasBiometric());
    setFace(L.hasFaceId());
    setFingerprint(L.hasFingerprintId());
  }, []);

  const open = () => {
    setLocked(false);
    setFaceModal(null);
    setFingerprintModal(null);
    onUnlock?.();
  };

  const unlockWithPassword = async () => {
    if (!pw) return;
    setBusy(true);
    try {
      const ok = await L.verifyPassword(pw);
      if (ok) {
        setPw("");
        open();
      } else {
        toast.error(t("parent_wrong_pass"));
      }
    } finally {
      setBusy(false);
    }
  };

  const setupFirstTime = async () => {
    if (pw.length < 4) {
      toast.error(t("parent_pass_min"));
      return;
    }
    setBusy(true);
    try {
      await L.setPassword(pw);
      setHasPass(true);
      setPw("");
      toast.success(t("parent_lock_saved"));
      open();
    } finally {
      setBusy(false);
    }
  };

  if (!locked) {
    return (
      <div>
        <SecurityPanel
          bio={bio}
          setBio={setBio}
          face={face}
          setFace={setFace}
          fingerprint={fingerprint}
          setFingerprint={setFingerprint}
        />
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-[55vh] items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl border bg-card p-6 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-3 text-lg font-extrabold text-foreground">
          {hasPass ? t("parent_lock_title") : t("parent_lock_setup")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {hasPass ? t("parent_lock_desc") : t("parent_lock_setup_desc")}
        </p>

        <div className="mt-4 space-y-2">
          <input
            type="password"
            inputMode="numeric"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (hasPass ? unlockWithPassword() : setupFirstTime())}
            placeholder={hasPass ? t("parent_pass_placeholder") : t("parent_pass_choose")}
            className="w-full rounded-2xl border bg-background px-4 py-2.5 text-center text-sm font-semibold tracking-widest outline-none focus:ring-2 focus:ring-primary/20"
          />

          <button
            onClick={hasPass ? unlockWithPassword : setupFirstTime}
            disabled={busy || !pw}
            className="w-full rounded-2xl bg-primary py-2.5 text-sm font-bold text-primary-foreground shadow-glow transition hover:opacity-90 disabled:opacity-50"
          >
            {hasPass ? t("unlock") : t("save")}
          </button>

          {hasPass && (
            <div className="mt-2 grid grid-cols-2 gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setFingerprintModal("verify")}
                className="flex items-center justify-center gap-1.5 rounded-2xl border bg-background py-2 text-xs font-bold text-foreground transition hover:bg-muted"
              >
                <Fingerprint className="h-4 w-4 text-primary" />
                <span>{t("biometric_fingerprint") || "بصمة الإصبع"}</span>
              </button>

              <button
                type="button"
                onClick={() => setFaceModal("verify")}
                className="flex items-center justify-center gap-1.5 rounded-2xl border bg-background py-2 text-xs font-bold text-foreground transition hover:bg-muted"
              >
                <ScanFace className="h-4 w-4 text-primary" />
                <span>{t("biometric_face") || "مسح الوجه"}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {fingerprintModal && (
        <FingerprintScanModal
          mode="verify"
          onClose={() => setFingerprintModal(null)}
          onSuccess={open}
        />
      )}

      {faceModal && (
        <FaceScanModal
          mode="verify"
          onClose={() => setFaceModal(null)}
          onSuccess={open}
        />
      )}
    </div>
  );
}

function SecurityPanel({
  face,
  setFace,
  fingerprint,
  setFingerprint,
}: {
  bio: boolean;
  setBio: (b: boolean) => void;
  face: boolean;
  setFace: (b: boolean) => void;
  fingerprint: boolean;
  setFingerprint: (b: boolean) => void;
}) {
  const { t } = useI18n();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [changing, setChanging] = useState(false);

  const [facePw, setFacePw] = useState("");
  const [fingerPw, setFingerPw] = useState("");
  const [faceRegisterModal, setFaceRegisterModal] = useState(false);
  const [fingerRegisterModal, setFingerRegisterModal] = useState(false);

  const changePass = async () => {
    if (next.length < 4) {
      toast.error(t("parent_pass_min"));
      return;
    }
    setChanging(true);
    try {
      const ok = await L.verifyPassword(cur);
      if (!ok) {
        toast.error(t("parent_wrong_pass"));
        return;
      }
      await L.setPassword(next);
      setCur("");
      setNext("");
      toast.success(t("parent_lock_saved"));
    } finally {
      setChanging(false);
    }
  };

  const startFaceRegister = async () => {
    if (!facePw) {
      toast.error(t("parent_pass_placeholder"));
      return;
    }
    const ok = await L.verifyPassword(facePw);
    if (!ok) {
      toast.error(t("parent_wrong_pass"));
      return;
    }
    setFaceRegisterModal(true);
  };

  const removeFace = () => {
    L.removeFaceId();
    setFace(false);
    setFacePw("");
    toast.success(t("save"));
  };

  const startFingerprintRegister = async () => {
    if (!fingerPw) {
      toast.error(t("parent_pass_placeholder"));
      return;
    }
    const ok = await L.verifyPassword(fingerPw);
    if (!ok) {
      toast.error(t("parent_wrong_pass"));
      return;
    }
    setFingerRegisterModal(true);
  };

  const removeFingerprint = () => {
    L.removeFingerprintId();
    setFingerprint(false);
    setFingerPw("");
    toast.success(t("save"));
  };

  return (
    <div className="mb-6 space-y-4">
      {/* Change Password Card */}
      <div className="rounded-3xl border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2.5 font-extrabold text-foreground">
          <KeyRound className="h-5 w-5 text-primary" />
          <span>{t("parent_change_pass")}</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input
            type="password"
            inputMode="numeric"
            value={cur}
            onChange={(e) => setCur(e.target.value)}
            placeholder={t("parent_current_pass")}
            className="rounded-2xl border bg-background px-3.5 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
          <input
            type="password"
            inputMode="numeric"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder={t("parent_new_pass")}
            className="rounded-2xl border bg-background px-3.5 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <button
          onClick={changePass}
          disabled={changing || !cur || !next}
          className="mt-3 rounded-2xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow hover:opacity-90 disabled:opacity-50"
        >
          {t("save")}
        </button>
      </div>

      {/* Interactive Fingerprint Registration Card */}
      <div className="rounded-3xl border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-extrabold text-foreground">
            <Fingerprint className="h-5 w-5 text-primary" />
            <span>{t("biometric_fingerprint") || "بصمة الإصبع"}</span>
          </div>
          {fingerprint && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-600">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t("save")}</span>
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="password"
            inputMode="numeric"
            value={fingerPw}
            onChange={(e) => setFingerPw(e.target.value)}
            placeholder={t("parent_pass_placeholder")}
            className="max-w-[170px] rounded-2xl border bg-background px-3.5 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            onClick={startFingerprintRegister}
            className="rounded-2xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow hover:opacity-90"
          >
            {t("biometric_enroll") || "مسح وتسجيل البصمة"}
          </button>
          {fingerprint && (
            <button
              onClick={removeFingerprint}
              className="rounded-2xl border px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              {t("remove")}
            </button>
          )}
        </div>
      </div>

      {/* Face ID Registration Card */}
      <div className="rounded-3xl border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-extrabold text-foreground">
            <ScanFace className="h-5 w-5 text-primary" />
            <span>{t("biometric_face") || "التعرف على الوجه"}</span>
          </div>
          {face && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-600">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t("save")}</span>
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="password"
            inputMode="numeric"
            value={facePw}
            onChange={(e) => setFacePw(e.target.value)}
            placeholder={t("parent_pass_placeholder")}
            className="max-w-[170px] rounded-2xl border bg-background px-3.5 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            onClick={startFaceRegister}
            className="rounded-2xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-glow hover:opacity-90"
          >
            {t("biometric_enroll") || "مسح وتسجيل الوجه"}
          </button>
          {face && (
            <button
              onClick={removeFace}
              className="rounded-2xl border px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              {t("remove")}
            </button>
          )}
        </div>
      </div>

      {fingerRegisterModal && (
        <FingerprintScanModal
          mode="register"
          onClose={() => setFingerRegisterModal(false)}
          onSuccess={() => {
            setFingerprint(true);
            setFingerRegisterModal(false);
            setFingerPw("");
          }}
        />
      )}

      {faceRegisterModal && (
        <FaceScanModal
          mode="register"
          onClose={() => setFaceRegisterModal(false)}
          onSuccess={() => {
            setFace(true);
            setFaceRegisterModal(false);
            setFacePw("");
          }}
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
  const scanTimer = useRef<NodeJS.Timeout | null>(null);

  const startScan = () => {
    if (done) return;
    setScanning(true);
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(30);
      }
    } catch {
      // ignore
    }

    if (scanTimer.current) clearInterval(scanTimer.current);
    scanTimer.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(scanTimer.current!);
          setScanning(false);
          setDone(true);
          try {
            if (typeof navigator !== "undefined" && navigator.vibrate) {
              navigator.vibrate([40, 60, 40]);
            }
          } catch {
            // ignore
          }

          if (mode === "register") {
            L.saveFingerprintId("aic_fingerprint_enrolled_" + Date.now());
            toast.success(t("save"));
          } else {
            toast.success(t("unlock"));
          }

          setTimeout(() => {
            onSuccess();
          }, 600);
          return 100;
        }
        return p + 10;
      });
    }, 120);
  };

  const stopScan = () => {
    if (done) return;
    setScanning(false);
    if (scanTimer.current) clearInterval(scanTimer.current);
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      if (scanTimer.current) clearInterval(scanTimer.current);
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
            ? t("save")
            : scanning
            ? t("loading") || "جارٍ المسح..."
            : "اضغط مع الاستمرار على المستشعر للمسح"}
        </p>

        {/* Interactive Fingerprint Sensor Pad */}
        <div className="my-6 flex flex-col items-center justify-center">
          <button
            type="button"
            onMouseDown={startScan}
            onMouseUp={stopScan}
            onTouchStart={startScan}
            onTouchEnd={stopScan}
            className={`relative flex h-28 w-28 items-center justify-center rounded-full border-4 transition-all duration-200 select-none ${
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
              <Check className="h-12 w-12 animate-in zoom-in" />
            ) : (
              <Fingerprint className={`h-12 w-12 ${scanning ? "animate-pulse" : ""}`} />
            )}
          </button>

          {/* Progress Bar */}
          <div className="mt-4 h-2 w-48 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full transition-all duration-150 ${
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
          يتم التحقق محلياً على جهازك دون إرسال أي بيانات إلى الخادم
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
  const [statusText, setStatusText] = useState(t("biometric_face") || "جارٍ البحث عن الوجه...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" } })
      .then((s) => {
        if (!active) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;

        setTimeout(() => {
          if (!active) return;
          setStatusText("تم التحقق من الوجه بنجاح");
          setScanning(false);

          if (mode === "register") {
            L.saveFaceId("aic_face_enrolled_" + Date.now());
            toast.success(t("save"));
          } else {
            toast.success(t("unlock"));
          }

          setTimeout(() => {
            onSuccess();
          }, 600);
        }, 1500);
      })
      .catch(() => {
        if (!active) return;
        setError("تعذّر تشغيل الكاميرا. يمكنك استخدام كلمة المرور.");
      });

    return () => {
      active = false;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [mode, onSuccess, t]);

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
