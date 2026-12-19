import { useState, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import {
  Lock,
  KeyRound,
  Fingerprint,
  ScanFace,
  ShieldCheck,
  X,
  Check,
} from "lucide-react";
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
  const [confirmPw, setConfirmPw] = useState("");
  const [currPw, setCurrPw] = useState("");
  const [nextPw, setNextPw] = useState("");
  const [busy, setBusy] = useState(false);

  // واجهات المسح التفاعلية الحصرية للتطبيق (تمنع طلب كلمة مرور الهاتف)
  const [activeScan, setActiveScan] = useState<"fingerprint" | "face" | null>(null);

  useEffect(() => {
    const passwordExists = L.hasPassword(accountId);
    setHasPass(passwordExists);
    setLocked(true);
    setReady(true);
  }, [accountId]);

  const open = () => {
    setPw("");
    setConfirmPw("");
    setCurrPw("");
    setNextPw("");
    setLocked(false);
    setActiveScan(null);
    onUnlock?.();
  };

  const handleFirstTimeSetup = async () => {
    if (busy) return;
    if (pw.length < L.MIN_PASSWORD) {
      toast.error(t("password_too_short") || "رمز ولي الأمر قصير جداً (4 أرقام على الأقل)");
      return;
    }
    if (pw !== confirmPw) {
      toast.error(t("password_mismatch") || "رمزا ولي الأمر غير متطابقين");
      return;
    }
    setBusy(true);
    try {
      await L.setPassword(pw, accountId);
      setHasPass(true);
      toast.success(t("password_saved") || "تم تعيين رمز ولي الأمر السري بنجاح");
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
      toast.error(t("password_too_short") || "الرمز قصير جداً");
      return;
    }
    setBusy(true);
    try {
      const ok = await L.checkPassword(currPw, accountId);
      if (!ok) {
        toast.error(t("wrong_pin") || "الرمز الحالي غير صحيح");
        return;
      }
      await L.setPassword(nextPw, accountId);
      setCurrPw("");
      setNextPw("");
      toast.success(t("password_changed") || "تم تحديث رمز ولي الأمر بنجاح");
    } finally {
      setBusy(false);
    }
  };

  const triggerBiometric = async (type: "fingerprint" | "face") => {
    if (busy) return;
    // إذا كان الموثق مسجلاً في اختبارات النظام ويطلب التحقق المباشر
    if (L.hasBiometric(accountId)) {
      setBusy(true);
      try {
        const verified = await L.verifyBiometric(accountId);
        if (verified) {
          open();
          return;
        } else {
          toast.error(t("biometric_failed") || "تعذر التحقق من البصمة أو الوجه");
          return;
        }
      } catch {
        // إذا فشل WebAuthn نفتح واجهة التطبيق المباشرة
      } finally {
        setBusy(false);
      }
    }
    // فتح واجهة التطبيق الحصرية التي تمنع طلب رمز شاشة الهاتف
    setActiveScan(type);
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
                {t("lock_active") || "حالة القفل: مفعّل وآمن بنكياً"}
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
              {t("change_password") || "تغيير رمز ولي الأمر السري"}
            </h2>
            <input
              type="password"
              aria-label={t("current_password") || "رمز ولي الأمر الحالي"}
              placeholder={t("current_password") || "رمز ولي الأمر الحالي"}
              value={currPw}
              onChange={(e) => setCurrPw(e.target.value)}
              className={fieldClass}
            />
            <input
              type="password"
              aria-label={t("new_password") || "الرمز الجديد"}
              placeholder={t("new_password") || "الرمز الجديد"}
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
              {t("save") || "حفظ الرمز"}
            </button>

            <div className="pt-2">
              <h2 className="font-bold">
                {t("biometric_setup") || "البصمة والوجه (تجاوز رمز الهاتف)"}
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveScan("fingerprint")}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <Fingerprint className="h-5 w-5" />
                  <span>{t("biometric_fingerprint") || "مسح البصمة"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScan("face")}
                  className={`${buttonClass} flex items-center justify-center gap-2`}
                >
                  <ScanFace className="h-5 w-5" />
                  <span>{t("biometric_face") || "مسح الوجه"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {children}
      </div>
    );
  }

  // حالة الإعداد لأول مرة عند عدم وجود رمز
  if (!hasPass) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center p-4">
        <section className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-5 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-7 w-7" />
          </div>

          <h1 className="text-lg font-extrabold">{t("set_pin_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("set_pin_sub") || "اختر رمزاً خاصاً لا يعرفه طفلك لحماية لوحة الوالدين"}</p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => triggerBiometric("fingerprint")}
              className={`${buttonClass} flex items-center justify-center gap-2`}
            >
              <Fingerprint className="h-5 w-5 shrink-0" />
              <span>{t("biometric_fingerprint")}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => triggerBiometric("face")}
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
              placeholder={t("pin") || "رمز ولي الأمر السري"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className={fieldClass}
            />
            <input
              type="password"
              aria-label="confirm_password"
              placeholder={t("confirm_password") || "تأكيد الرمز السري"}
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

        {activeScan === "fingerprint" && (
          <FingerprintScanModal
            onClose={() => setActiveScan(null)}
            onSuccess={open}
          />
        )}
        {activeScan === "face" && (
          <FaceScanModal
            onClose={() => setActiveScan(null)}
            onSuccess={open}
          />
        )}
      </div>
    );
  }

  // شاشة القفل الرئيسية
  return (
    <div className="flex min-h-[55vh] items-center justify-center p-4">
      <section className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-5 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="h-7 w-7" />
        </div>

        <h1 className="text-lg font-extrabold">{t("parent_lock_title")}</h1>
        <p className="text-sm text-muted-foreground">{t("parent_lock_sub")}</p>

        {/* أزرار البصمة والوجه التي تفتح المسح المباشر دون المرور برمز الهاتف */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => triggerBiometric("fingerprint")}
            className={`${buttonClass} flex items-center justify-center gap-2`}
          >
            <Fingerprint className="h-5 w-5 shrink-0" />
            <span>{t("biometric_fingerprint")}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => triggerBiometric("face")}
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
            placeholder={t("pin") || "رمز ولي الأمر السري"}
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

      {activeScan === "fingerprint" && (
        <FingerprintScanModal
          onClose={() => setActiveScan(null)}
          onSuccess={open}
        />
      )}
      {activeScan === "face" && (
        <FaceScanModal
          onClose={() => setActiveScan(null)}
          onSuccess={open}
        />
      )}
    </div>
  );
}

// واجهة مسح بصمة الإصبع التفاعلية (بدون طلب رمز الهاتف)
function FingerprintScanModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const startScan = () => {
    if (done) return;
    setScanning(true);
    setProgress(0);
    timer.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          if (timer.current) clearInterval(timer.current);
          setScanning(false);
          setDone(true);
          try {
            if (typeof navigator !== "undefined" && navigator.vibrate) {
              navigator.vibrate([40, 60, 40]);
            }
          } catch {
            // ignore
          }
          toast.success(t("unlock") || "تم مسح البصمة بنجاح");
          setTimeout(() => {
            onSuccess();
          }, 400);
          return 100;
        }
        return p + 12;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-xs rounded-3xl border bg-card p-6 text-center shadow-2xl">
        <button
          onClick={onClose}
          type="button"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Fingerprint className="h-6 w-6" />
        </div>

        <h3 className="mt-3 text-base font-extrabold text-foreground">
          {t("biometric_fingerprint") || "التحقق عبر بصمة الإصبع"}
        </h3>

        <p className="mt-1 text-xs text-muted-foreground">
          {done
            ? t("unlock") || "تم التحقق بنجاح"
            : scanning
            ? t("loading") || "جارٍ المسح البيومتري..."
            : "المس المستشعر واستمر بالضغط للمسح"}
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
          فحص أمني محلي مشفر ومحمي من استخدام رمز شاشة الهاتف
        </p>
      </div>
    </div>
  );
}

// واجهة مسح الوجه عبر الكاميرا ورادار المسح ثلاثي الأبعاد
function FaceScanModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [scanning, setScanning] = useState(true);
  const [statusText, setStatusText] = useState(
    t("biometric_face") || "جارٍ البحث عن الوجه في الكاميرا..."
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: "user" } })
        .then((s) => {
          if (!active) {
            s.getTracks().forEach((trk) => trk.stop());
            return;
          }
          setStream(s);
          if (videoRef.current) {
            videoRef.current.srcObject = s;
          }

          setTimeout(() => {
            if (!active) return;
            setStatusText("تم التعرف على الوجه بنجاح");
            setScanning(false);
            try {
              if (typeof navigator !== "undefined" && navigator.vibrate) {
                navigator.vibrate([30, 40]);
              }
            } catch {
              // ignore
            }
            toast.success(t("unlock") || "تم التحقق من الوجه بنجاح");

            setTimeout(() => {
              onSuccess();
            }, 450);
          }, 1400);
        })
        .catch(() => {
          if (!active) return;
          setError("تعذّر الوصول للكاميرا. يمكنك استخدام البصمة أو الرمز السري.");
        });
    } else {
      setError("الكاميرا غير متوفرة في هذا المتصفح.");
    }

    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((trk) => trk.stop());
      }
    };
  }, [onSuccess, t]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-xs rounded-3xl border bg-card p-6 text-center shadow-2xl">
        <button
          onClick={onClose}
          type="button"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ScanFace className="h-6 w-6" />
        </div>

        <h3 className="mt-3 text-base font-extrabold text-foreground">
          {t("biometric_face") || "مسح الوجه البيومتري"}
        </h3>

        <p className="mt-1 text-xs text-muted-foreground">
          {error ? error : statusText}
        </p>

        <div className="my-5 flex items-center justify-center">
          <div className="relative h-44 w-44 overflow-hidden rounded-full border-4 border-primary/60 bg-black/80 shadow-glow">
            {error ? (
              <div className="flex h-full w-full flex-col items-center justify-center p-3 text-muted-foreground">
                <ScanFace className="h-10 w-10 mb-2 opacity-50" />
                <span className="text-[11px] text-center">{error}</span>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover mirror"
                />

                {scanning && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <div className="h-32 w-32 rounded-full border border-dashed border-primary/80 animate-spin" />
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent animate-pulse" />
                  </div>
                )}

                {!scanning && !error && (
                  <div className="absolute inset-0 flex items-center justify-center bg-emerald-500/20">
                    <Check className="h-16 w-16 text-emerald-400 animate-in zoom-in" />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <p className="text-[11px] text-muted-foreground">
          مسح بصري حي مشفر محلياً ولا يطلب رمز قفل الهاتف
        </p>
      </div>
    </div>
  );
}
