import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { ArrowLeft, Sparkles, Utensils, Bed, Bath, ShoppingBag, Home, Volume2, Heart, Zap, ShieldCheck, Trophy, Shirt } from "lucide-react";
import { toast } from "sonner";
import { speak, stopSpeaking } from "@/lib/speak";
import { getRewards, spendPoints, subscribeRewards } from "@/lib/rewards";
import bensonImg from "@/assets/benson.png";

export const Route = createFileRoute("/_authenticated/games/benson-life")({
  component: BensonLifeGame,
});

type Room = "living" | "kitchen" | "bedroom" | "bathroom" | "shop";
type Outfit = "classic" | "pajamas" | "astronaut" | "winter" | "summer";

const OUTFIT_KEY = "aic_benson_outfit";
const OUTFITS: { id: Outfit; nameKey: string; cost: number; color: string }[] = [
  { id: "classic", nameKey: "classic_benson", cost: 0, color: "bg-primary/20 text-primary border-primary" },
  { id: "pajamas", nameKey: "pajamas", cost: 15, color: "bg-indigo-500/20 text-indigo-500 border-indigo-500" },
  { id: "astronaut", nameKey: "astronaut", cost: 25, color: "bg-cyan-500/20 text-cyan-500 border-cyan-500" },
  { id: "winter", nameKey: "winter_coat", cost: 20, color: "bg-blue-500/20 text-blue-500 border-blue-500" },
  { id: "summer", nameKey: "summer_wear", cost: 15, color: "bg-amber-500/20 text-amber-500 border-amber-500" },
];

const FOODS = [
  { id: "milk", name: "الحليب الطازج / Milk", cost: 5, fill: 20 },
  { id: "fish", name: "سمكة ذهبية / Fish", cost: 10, fill: 35 },
  { id: "apple", name: "تفاحة مقرمشة / Apple", cost: 5, fill: 15 },
  { id: "cake", name: "كعكة فراولة / Cake", cost: 15, fill: 45 },
];

function BensonLifeGame() {
  const { t, lang, dir } = useI18n();
  const [room, setRoom] = useState<Room>("living");
  const [points, setPoints] = useState(0);
  const [outfit, setOutfit] = useState<Outfit>("classic");
  const [ownedOutfits, setOwnedOutfits] = useState<string[]>(["classic"]);
  const [energy, setEnergy] = useState(85);
  const [hunger, setHunger] = useState(70);
  const [happiness, setHappiness] = useState(90);
  const [cleanliness, setCleanliness] = useState(80);
  const [talking, setTalking] = useState(false);

  const loadPoints = async () => {
    const r = await getRewards();
    setPoints(r.points);
  };

  useEffect(() => {
    loadPoints();
    const unsub = subscribeRewards(() => { loadPoints(); });
    if (typeof window !== "undefined") {
      const savedOutfit = (localStorage.getItem(OUTFIT_KEY) as Outfit) || "classic";
      setOutfit(savedOutfit);
      try {
        const savedOwned = JSON.parse(localStorage.getItem("aic_owned_outfits") || '["classic"]');
        setOwnedOutfits(savedOwned);
      } catch {
        /* ignore */
      }
    }
    return () => unsub();
  }, []);

  const talk = async (customText?: string) => {
    if (talking) return;
    setTalking(true);
    let speech = customText;
    if (!speech) {
      if (room === "kitchen") speech = lang === "ar" ? "يم يم! طعام لذيذ جداً يا صديقي، شكراً لك" : "Yummy! That food was delicious, thank you my friend";
      else if (room === "bedroom") speech = lang === "ar" ? "أشعر بالنعاس والراحة، طابت ليلتك يا بطل" : "I feel so sleepy and cozy, good night champion";
      else if (room === "bathroom") speech = lang === "ar" ? "الماء منعش وفقاعات الصابون رائعة، أصبحت نظيفاً" : "The bubbles are fun! I feel so fresh and clean";
      else speech = lang === "ar" ? "أنا سعيد بوجودي معك اليوم، أنت أفضل صديق لي" : "I am so happy to play with you today, you are my best friend";
    }
    try {
      await speak(speech, "alloy", lang);
    } catch {
      /* voice fallback */
    } finally {
      setTalking(false);
    }
  };

  const feed = async (f: typeof FOODS[number]) => {
    if (points < f.cost) {
      toast.error(t("not_enough_points"));
      return;
    }
    const paid = await spendPoints(f.cost);
    if (!paid) {
      toast.error(t("not_enough_points"));
      return;
    }
    setHunger((prev) => Math.min(100, prev + f.fill));
    setHappiness((prev) => Math.min(100, prev + 10));
    toast.success(t("feed_benson"));
    talk(lang === "ar" ? "شكراً على هذا الطعام اللذيذ!" : "Thank you for the yummy treat!");
    loadPoints();
  };

  const nap = () => {
    setEnergy(100);
    setHappiness((prev) => Math.min(100, prev + 15));
    toast.success(t("sleep_benson"));
    talk(lang === "ar" ? "استيقظت بنشاط كامل وطاقة عالية!" : "I woke up fully energized and ready to play!");
  };

  const bath = () => {
    setCleanliness(100);
    setHappiness((prev) => Math.min(100, prev + 10));
    toast.success(t("bath_benson"));
    talk(lang === "ar" ? "يا لها من فقاعات صابون رائعة، أصبحت لامعاً!" : "Look at these nice bubbles, I am sparkling clean!");
  };

  const chooseOutfit = (id: Outfit) => {
    setOutfit(id);
    localStorage.setItem(OUTFIT_KEY, id);
    toast.success(t("outfit_applied"));
  };

  const buyOutfit = async (item: typeof OUTFITS[number]) => {
    if (ownedOutfits.includes(item.id)) {
      chooseOutfit(item.id);
      return;
    }
    if (points < item.cost) {
      toast.error(t("not_enough_points"));
      return;
    }
    const paid = await spendPoints(item.cost);
    if (!paid) {
      toast.error(t("not_enough_points"));
      return;
    }
    const nextOwned = [...ownedOutfits, item.id];
    setOwnedOutfits(nextOwned);
    localStorage.setItem("aic_owned_outfits", JSON.stringify(nextOwned));
    chooseOutfit(item.id);
    loadPoints();
  };

  return (
    <div dir={dir} className="mx-auto max-w-lg px-4 py-5 sm:py-6">
      {/* Top Header */}
      <div className="mb-4 flex items-center justify-between">
        <Link to="/games" className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-bold hover:bg-muted">
          <ArrowLeft className="h-4 w-4" /> {t("back")}
        </Link>
        <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-extrabold text-primary">
          <Trophy className="h-4 w-4" /> {points} {t("points")}
        </div>
      </div>

      {/* 5 Rooms Tabs */}
      <div className="mb-4 grid grid-cols-5 gap-1 rounded-2xl border bg-card/80 p-1 shadow-card text-center">
        <button onClick={() => setRoom("living")} className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition ${room === "living" ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted"}`}>
          <Home className="h-4 w-4" /> <span>{t("room_living")}</span>
        </button>
        <button onClick={() => setRoom("kitchen")} className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition ${room === "kitchen" ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted"}`}>
          <Utensils className="h-4 w-4" /> <span>{t("room_kitchen")}</span>
        </button>
        <button onClick={() => setRoom("bedroom")} className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition ${room === "bedroom" ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted"}`}>
          <Bed className="h-4 w-4" /> <span>{t("room_bedroom")}</span>
        </button>
        <button onClick={() => setRoom("bathroom")} className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition ${room === "bathroom" ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted"}`}>
          <Bath className="h-4 w-4" /> <span>{t("room_bathroom")}</span>
        </button>
        <button onClick={() => setRoom("shop")} className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition ${room === "shop" ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted"}`}>
          <ShoppingBag className="h-4 w-4" /> <span>{t("room_shop")}</span>
        </button>
      </div>

      {/* Main Room Viewport */}
      <div className="relative overflow-hidden rounded-3xl border bg-gradient-soft p-5 text-center shadow-card">
        {/* Status Bars */}
        <div className="mb-4 grid grid-cols-4 gap-2 text-[11px]">
          <Bar label={t("hunger")} val={hunger} color="bg-amber-500" />
          <Bar label={t("energy")} val={energy} color="bg-emerald-500" />
          <Bar label={t("happiness")} val={happiness} color="bg-pink-500" />
          <Bar label={t("cleanliness")} val={cleanliness} color="bg-cyan-500" />
        </div>

        {/* Benson Character Box */}
        <div className="relative mx-auto my-3 flex h-48 w-48 items-center justify-center rounded-3xl bg-card/60 p-4 shadow-inner">
          <img src={bensonImg} alt="Benson" className={`h-36 w-36 object-contain transition-transform duration-300 ${talking ? "scale-110" : ""}`} />
          <div className="absolute bottom-2 rounded-full border bg-card/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary shadow">
            {t(OUTFITS.find((o) => o.id === outfit)?.nameKey || "classic_benson")}
          </div>
        </div>

        {/* Speak button */}
        <button onClick={() => talk()} disabled={talking} className="mx-auto mt-2 flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-glow">
          <Volume2 className="h-4 w-4" /> {t("talk_benson")}
        </button>

        {/* Room Specific Controls */}
        <div className="mt-5 rounded-2xl border bg-card/90 p-4 text-start">
          {room === "living" && (
            <div className="space-y-3">
              <div className="text-xs font-extrabold">{t("room_living")}</div>
              <p className="text-xs text-muted-foreground">{t("benson_life_sub")}</p>
              <div className="flex gap-2">
                <button onClick={() => talk()} className="flex-1 rounded-xl border py-2 text-xs font-bold hover:bg-muted">
                  {t("talk_benson")}
                </button>
                <button onClick={() => { setHappiness((h) => Math.min(100, h + 10)); toast.success(t("happiness")); }} className="flex-1 rounded-xl bg-primary/10 py-2 text-xs font-bold text-primary hover:bg-primary/20">
                  <Heart className="inline h-3.5 w-3.5" /> اللعب بالكرة
                </button>
              </div>
            </div>
          )}

          {room === "kitchen" && (
            <div className="space-y-3">
              <div className="text-xs font-extrabold">{t("feed_benson")}</div>
              <div className="grid grid-cols-2 gap-2">
                {FOODS.map((f) => (
                  <button key={f.id} onClick={() => feed(f)} className="flex items-center justify-between rounded-xl border bg-card p-2 text-start text-xs font-semibold hover:border-primary">
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 text-[10px] font-bold text-primary">{f.cost} {t("points")}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {room === "bedroom" && (
            <div className="space-y-3">
              <div className="text-xs font-extrabold">{t("room_bedroom")}</div>
              <p className="text-xs text-muted-foreground">أرح بنسون ليستعيد طاقته الكاملة قبل المغامرة القادمة.</p>
              <button onClick={nap} className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow">
                <Bed className="inline h-4 w-4" /> {t("sleep_benson")}
              </button>
            </div>
          )}

          {room === "bathroom" && (
            <div className="space-y-3">
              <div className="text-xs font-extrabold">{t("room_bathroom")}</div>
              <p className="text-xs text-muted-foreground">استخدم الماء وفقاعات الصابون لتنظيف بنسون.</p>
              <button onClick={bath} className="w-full rounded-xl bg-cyan-600 py-2.5 text-xs font-bold text-white shadow-glow">
                <Bath className="inline h-4 w-4" /> {t("bath_benson")}
              </button>
            </div>
          )}

          {room === "shop" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span>{t("room_shop")} · {t("dress_benson")}</span>
                <span className="text-primary">{points} {t("points")}</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {OUTFITS.map((item) => {
                  const isOwned = ownedOutfits.includes(item.id);
                  const isCurrent = outfit === item.id;
                  return (
                    <div key={item.id} className="flex items-center justify-between rounded-xl border p-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <Shirt className="h-4 w-4 text-muted-foreground" />
                        <span className="font-bold">{t(item.nameKey)}</span>
                      </div>
                      {isCurrent ? (
                        <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary">المظهر الحالي</span>
                      ) : isOwned ? (
                        <button onClick={() => chooseOutfit(item.id)} className="rounded-full border px-3 py-1 text-[11px] font-bold hover:bg-muted">
                          ارتداء
                        </button>
                      ) : (
                        <button onClick={() => buyOutfit(item)} className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground">
                          {t("buy_for_points", { n: item.cost })}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Bar({ label, val, color }: { label: string; val: number; color: string }) {
  return (
    <div className="rounded-xl border bg-card/80 p-1.5 text-center">
      <div className="truncate text-[10px] font-bold text-muted-foreground">{label}</div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(100, Math.max(5, val))}%` }} />
      </div>
    </div>
  );
}
