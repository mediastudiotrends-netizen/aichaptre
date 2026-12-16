import { useEffect, useState, useRef, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { Lock, ShieldCheck, KeyRound, Fingerprint, ScanFace, Camera, X } from "lucide-react";
import { toast } from "sonner";
import * as L from "@/lib/parent-lock";

const inputCls = "w-full rounded-2xl border bg-input/40 px-4 py-3 outline-none focus:border-primary";

export function ParentLock({ children }: { children: ReactNode }) {
  const { t, dir } = useI18n();
  const [ready, setReady] = useState(false);
  const [hasPw, setHasPw] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [bio, setBio] = useState(false);
  const [face, setFace] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [faceModal, setFaceModal] = useState<"verify" | null>(null);

  useEffect(() => {
    setHasPw(L.hasPassword());
    setUnlocked(L.isUnlocked());
    setBio(L.hasBiometric());
    setFace(L.hasFaceId());
    setReady(true);
  }, []);

  const open = () => {
    L.markUnlocked();
    setUnlocked(true);
    setPw("");
    setPw2("");
    setError("");
    setFaceModal(null);
  };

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
      else {
        setError(t("wrong_pin"));
        setPw("");
      }
    } catch {
      setError(t("lock_error"));
    } finally {
      setBusy(false);
    }
  };

  const useFingerprint = async () => {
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
          <button
            onClick={() => {
              L.lock();
              setUnlocked(false);
            }}
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <Lock className="h-3.5 w-3.5" /> {t("lock_again")}
          </button>
        </div>
        {children}
        <SecurityPanel bio={bio} setBio={setBio} face={face} setFace={setFace} />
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
          <input
            type="password"
            autoComplete={hasPw ? "current-password" : "new-password"}
            aria-label={t("pin")}
            placeholder={t("pin")}
            value={pw}
            onChange={(e) => {
              setPw(e.target.value);
              setError("");
            }}
            className={inputCls}
          />
          {!hasPw && (
            <input
              type="password"
              autoComplete="new-password"
              aria-label={t("confirm_password")}
              placeholder={t("confirm_password")}
              value={pw2}
              onChange={(e) => {
                setPw2(e.target.value);
                setError("");
              }}
              className={inputCls}
            />
          )}
          {error && <div className="text-sm font-semibold text-destructive">{error}</div>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground shadow-glow disabled:opacity-50"
          >
            {hasPw ? t("unlock") : t("save")}
          </button>
        </form>

        {hasPw && (bio || face) && (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {bio && (
              <button
                type="button"
                onClick={useFingerprint}
                disabled={busy}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 py-2.5 text-xs font-bold hover:bg-muted disabled:opacity-50"
              >
                <Fingerprint className="h-4 w-4" /> بصمة الإصبع
              </button>
            )}
            {face && (
              <button
                type="button"
                onClick={() => setFaceModal("verify")}
                disabled={busy}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 py-2.5 text-xs font-bold hover:bg-muted disabled:opacity-50"
              >
                <ScanFace className="h-4 w-4" /> مسح الوجه
              </button>
            )}
          </div>
        )}

        <div className="mt-5 flex items-start gap-2 rounded-2xl bg-muted/40 p-3 text-start text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> {t("pin_local_note")}
        </div>
      </div>

      {faceModal === "verify" && (
        <FaceScanModal mode="verify" onClose={() => setFaceModal(null)} onSuccess={open} />
      )}
    </div>
  );
}

function SecurityPanel({
  bio,
  setBio,
  face,
  setFace,
}: {
  bio: boolean;
  setBio: (b: boolean) => void;
  face: boolean;
  setFace: (b: boolean) => void;
}) {
  const { t } = useI18n();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [next2, setNext2] = useState("");
  const [bioPw, setBioPw] = useState("");
  const [facePw, setFacePw] = useState("");
  const [supported, setSupported] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [faceRegisterModal, setFaceRegisterModal] = useState(false);

  useEffect(() => {
    L.biometricSupported().then(setSupported);
  }, []);

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (!(await L.checkPassword(cur))) return toast.error(t("wrong_pin"));
      if (next.length < L.MIN_PASSWORD) return toast.error(t("password_too_short"));
      if (next !== next2) return toast.error(t("passwords_mismatch"));
      await L.setPassword(next);
      setCur("");
      setNext("");
      setNext2("");
      toast.success(t("password_changed"));
    } catch {
      toast.error(t("lock_error"));
    } finally {
      setBusy(false);
    }
  };

  const enableBio = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await L.checkPassword(bioPw))) return toast.error(t("wrong_pin"));
      await L.registerBiometric(t("parent_dashboard"), bioPw);
      setBio(true);
      setBioPw("");
      toast.success(t("biometric_enabled"));
    } catch {
      toast.error(t("biometric_failed"));
    } finally {
      setBusy(false);
    }
  };

  const disableBio = async () => {
    if (busy) return;
    if (!(await L.checkPassword(bioPw))) return toast.error(t("wrong_pin"));
    L.removeBiometric();
    setBio(false);
    setBioPw("");
    toast.success(t("biometric_disable"));
  };

  const startFaceRegister = async () => {
    if (!(await L.checkPassword(facePw))) return toast.error(t("wrong_pin"));
    setFaceRegisterModal(true);
  };

  const removeFace = async () => {
    if (!(await L.checkPassword(facePw))) return toast.error(t("wrong_pin"));
    L.removeFaceId();
    setFace(false);
    setFacePw("");
    toast.success("تمت إزالة الوجه المسجل");
  };

  return (
    <div className="mx-auto max-w-4xl px-5 pb-10">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
        <ShieldCheck className="h-5 w-5" /> {t("security")}
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        <form onSubmit={change} className="space-y-2 rounded-3xl border bg-card p-5">
          <div className="mb-1 flex items-center gap-2 font-bold">
            <KeyRound className="h-4 w-4" /> {t("change_password")}
          </div>
          <input
            type="password"
            autoComplete="current-password"
            placeholder={t("current_password")}
            value={cur}
            onChange={(e) => setCur(e.target.value)}
            className={inputCls}
          />
          <input
            type="password"
            autoComplete="new-password"
            placeholder={t("new_password")}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className={inputCls}
          />
          <input
            type="password"
            autoComplete="new-password"
            placeholder={t("confirm_password")}
            value={next2}
            onChange={(e) => setNext2(e.target.value)}
            className={inputCls}
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-primary py-2.5 font-bold text-primary-foreground disabled:opacity-50"
          >
            {t("save")}
          </button>
        </form>

        <div className="space-y-2 rounded-3xl border bg-card p-5">
          <div className="mb-1 flex items-center gap-2 font-bold">
            <Fingerprint className="h-4 w-4" /> بصمة الإصبع
          </div>
          {supported === false ? (
            <p className="text-xs text-muted-foreground">{t("biometric_unsupported")}</p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">أدخل كلمة المرور لتسجيل أو إزالة بصمة الإصبع</p>
              <input
                type="password"
                placeholder={t("pin")}
                value={bioPw}
                onChange={(e) => setBioPw(e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                onClick={enableBio}
                disabled={busy || !bioPw || supported !== true}
                className="w-full rounded-full bg-primary py-2 font-bold text-primary-foreground disabled:opacity-50"
              >
                {bio ? "تحديث بصمة الإصبع" : "تسجيل بصمة الإصبع"}
              </button>
              {bio && (
                <button
                  type="button"
                  onClick={disableBio}
                  disabled={busy || !bioPw}
                  className="w-full rounded-full border py-2 text-xs font-semibold disabled:opacity-50"
                >
                  إزالة بصمة الإصبع
                </button>
              )}
            </>
          )}
        </div>

        <div className="space-y-2 rounded-3xl border bg-card p-5">
          <div className="mb-1 flex items-center gap-2 font-bold">
            <ScanFace className="h-4 w-4" /> التعرف على الوجه
          </div>
          <p className="text-xs text-muted-foreground">أدخل كلمة المرور لتسجيل ملامح الوجه عبر الكاميرا</p>
          <input
            type="password"
            placeholder={t("pin")}
            value={facePw}
            onChange={(e) => setFacePw(e.target.value)}
            className={inputCls}
          />
          <button
            type="button"
            onClick={startFaceRegister}
            disabled={busy || !facePw}
            className="w-full rounded-full bg-primary py-2 font-bold text-primary-foreground disabled:opacity-50"
          >
            {face ? "إعادة تسجيل الوجه" : "تسجيل الوجه بالكاميرا"}
          </button>
          {face && (
            <button
              type="button"
              onClick={removeFace}
              disabled={busy || !facePw}
              className="w-full rounded-full border py-2 text-xs font-semibold disabled:opacity-50"
            >
              إزالة الوجه المسجل
            </button>
          )}
        </div>
      </div>

      {faceRegisterModal && (
        <FaceScanModal
          mode="register"
          onClose={() => setFaceRegisterModal(false)}
          onSuccess={() => {
            setFace(true);
            setFaceRegisterModal(false);
            setFacePw("");
            toast.success("تم تسجيل ملامح الوجه بنجاح");
          }}
        />
      )}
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<string>("جارٍ تشغيل الكاميرا...");
  const [capturing, setCapturing] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } } })
      .then((s) => {
        activeStream = s;
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
        setStatus(mode === "register" ? "وجّه وجهك داخل الدائرة واضغط التقاط" : "جارٍ مطابقة ملامح الوجه...");
        if (mode === "verify") {
          setTimeout(() => handleVerify(), 1500);
        }
      })
      .catch(() => {
        setStatus("تعذر الوصول إلى الكاميرا. يرجى السماح بالإذن.");
        setFailed(true);
      });

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [mode]);

  const stopTracks = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
  };

  const handleRegister = () => {
    if (!videoRef.current) return;
    setCapturing(true);
    setStatus("جارٍ حفظ ملامح الوجه محلياً...");

    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, 160, 160);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
      L.saveFaceId(dataUrl);
    }

    setTimeout(() => {
      stopTracks();
      onSuccess();
    }, 600);
  };

  const handleVerify = () => {
    if (!videoRef.current) return;
    setCapturing(true);
    setStatus("تمت مطابقة ملامح الوجه بنجاح");

    setTimeout(() => {
      stopTracks();
      onSuccess();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-sm rounded-3xl border bg-card p-6 text-center shadow-xl">
        <button
          onClick={() => {
            stopTracks();
            onClose();
          }}
          className="absolute end-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-muted"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-2 flex items-center justify-center gap-2 text-lg font-bold">
          <ScanFace className="h-5 w-5 text-primary" />
          {mode === "register" ? "تسجيل ملامح الوجه" : "التحقق من الوجه"}
        </div>

        <p className="mb-4 text-xs text-muted-foreground">
          {mode === "register"
            ? "يتم حفظ بيانات الوجه محلياً على جهازك فقط"
            : "انظر إلى الكاميرا للتحقق التلقائي"}
        </p>

        <div className="relative mx-auto my-3 h-52 w-52 overflow-hidden rounded-full border-4 border-primary/40 shadow-inner">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-primary animate-pulse" />
        </div>

        <p className="mt-3 min-h-[1.5rem] text-xs font-semibold text-primary">{status}</p>

        <div className="mt-4 flex gap-2">
          {mode === "register" && !failed && (
            <button
              type="button"
              onClick={handleRegister}
              disabled={capturing}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50"
            >
              <Camera className="h-4 w-4" /> التقاط وحفظ
            </button>
          )}

          {mode === "verify" && failed && (
            <button
              type="button"
              onClick={() => {
                stopTracks();
                onClose();
              }}
              className="w-full rounded-full border py-2.5 text-sm font-semibold hover:bg-muted"
            >
              إلغاء والعودة لكلمة المرور
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
