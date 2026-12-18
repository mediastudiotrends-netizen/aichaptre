import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import {
  ArrowLeft,
  Utensils,
  Bed,
  Bath,
  ShoppingBag,
  Home,
  Volume2,
  Heart,
  Trophy,
  Sparkles,
  Moon,
  Sun,
  Droplets,
  CircleDot,
  Check,
} from "lucide-react";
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

const OUTFITS: { id: Outfit; nameKey: string; cost: number; badgeColor: string }[] = [
  { id: "classic", nameKey: "classic_benson", cost: 0, badgeColor: "bg-primary text-primary-foreground" },
  { id: "pajamas", nameKey: "pajamas", cost: 15, badgeColor: "bg-indigo-600 text-white" },
  { id: "astronaut", nameKey: "astronaut", cost: 25, badgeColor: "bg-cyan-600 text-white" },
  { id: "winter", nameKey: "winter_coat", cost: 20, badgeColor: "bg-sky-600 text-white" },
  { id: "summer", nameKey: "summer_wear", cost: 15, badgeColor: "bg-amber-600 text-white" },
];

const FOODS = [
  { id: "milk", nameKey: "food_milk", cost: 5, fill: 20 },
  { id: "fish", nameKey: "food_fish", cost: 10, fill: 35 },
  { id: "apple", nameKey: "food_apple", cost: 5, fill: 15 },
  { id: "cake", nameKey: "food_cake", cost: 15, fill: 45 },
];

function BensonLifeGame() {
  const { t, lang, dir } = useI18n();
  const [room, setRoom] = useState<Room>("living");
  const [points, setPoints] = useState(0);
  const [outfit, setOutfit] = useState<Outfit>("classic");
  const [ownedOutfits, setOwnedOutfits] = useState<string[]>(["classic"]);

  // Stats (0 - 100)
  const [energy, setEnergy] = useState(85);
  const [hunger, setHunger] = useState(70);
  const [happiness, setHappiness] = useState(90);
  const [cleanliness, setCleanliness] = useState(80);

  // States for animations
  const [talking, setTalking] = useState(false);
  const [petted, setPetted] = useState(false);
  const [eating, setEating] = useState(false);
  const [isSleeping, setIsSleeping] = useState(false);
  const [bubbles, setBubbles] = useState<{ id: number; x: number; y: number }[]>([]);
  const [yarnPosition, setYarnPosition] = useState({ x: 0, rotate: 0 });
  const [speechText, setSpeechText] = useState<string>("");

  const speechTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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
    return () => { unsub(); stopSpeaking(); };
  }, []);

  // Show speech bubble and voice talk
  const say = (messageKey: string) => {
    const text = t(messageKey);
    setSpeechText(text);
    if (speechTimeoutRef.current) clearTimeout(speechTimeoutRef.current);
    speechTimeoutRef.current = setTimeout(() => { setSpeechText(""); }, 4500);

    setTalking(true);
    speak(text, "alloy", lang, () => { setTalking(false); }, () => { setTalking(false); });
  };

  // Petting Benson (Talking Tom interaction)
  const handlePetBenson = () => {
    if (isSleeping) {
      toast.info(t("benson_sleepy"));
      return;
    }
    setPetted(true);
    setHappiness((h) => Math.min(100, h + 8));
    say("benson_happy");
    setTimeout(() => { setPetted(false); }, 600);
  };

  // Petting Richard the Kitten
  const handlePetRichard = () => {
    setHappiness((h) => Math.min(100, h + 10));
    toast.success(t("richard_cat"));
    speak("Meow!", "alloy", lang);
  };

  // Play with yarn ball
  const handlePlayYarn = () => {
    setYarnPosition((prev) => ({
      x: prev.x === 0 ? 55 : prev.x === 55 ? -50 : 0,
      rotate: prev.rotate + 180,
    }));
    setHappiness((h) => Math.min(100, h + 12));
    setPetted(true);
    setTimeout(() => { setPetted(false); }, 500);
  };

  // Feeding Benson with eating animation
  const feed = async (item: typeof FOODS[number]) => {
    if (isSleeping) {
      toast.info(t("benson_sleepy"));
      return;
    }
    if (hunger >= 100) {
      say("benson_happy");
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

    setEating(true);
    setHunger((h) => Math.min(100, h + item.fill));
    loadPoints();

    setTimeout(() => {
      setEating(false);
      say("benson_happy");
    }, 1200);
  };

  // Bedroom: Sleep / Wake up toggle
  const toggleSleep = () => {
    if (isSleeping) {
      setIsSleeping(false);
      say("benson_happy");
    } else {
      setIsSleeping(true);
      setEnergy(100);
      stopSpeaking();
      setSpeechText("");
    }
  };

  // Bathroom: Shower with water bubbles
  const wash = () => {
    if (isSleeping) return;
    setCleanliness(100);
    setHappiness((h) => Math.min(100, h + 5));
    const newBubbles = Array.from({ length: 6 }).map((_, i) => ({
      id: Date.now() + i,
      x: Math.floor(Math.random() * 80) + 10,
      y: Math.floor(Math.random() * 60) + 20,
    }));
    setBubbles(newBubbles);
    toast.success(t("wash_benson"));
    setTimeout(() => { setBubbles([]); }, 2500);
  };

  // Choose or buy outfit
  const chooseOutfit = (id: Outfit) => {
    setOutfit(id);
    localStorage.setItem(OUTFIT_KEY, id);
    window.dispatchEvent(new CustomEvent("aic:outfit-changed", { detail: { outfit: id } }));
    toast.success(t(OUTFITS.find((o) => o.id === id)?.nameKey || "classic_benson"));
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
    <div dir={dir} className="mx-auto max-w-lg px-4 py-4 sm:py-6 select-none">
      {/* Top Header Bar */}
      <div className="mb-3 flex items-center justify-between">
        <Link
          to="/games"
          className="flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5 text-xs font-bold shadow-sm hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" /> {t("back")}
        </Link>
        <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-extrabold text-primary shadow-sm">
          <Trophy className="h-4 w-4" /> {points} {t("points")}
        </div>
      </div>

      {/* 5 Rooms 3D Tabs */}
      <div className="mb-3 grid grid-cols-5 gap-1.5 rounded-2xl border bg-card/90 p-1.5 shadow-md text-center">
        <button
          onClick={() => { if (isSleeping) setIsSleeping(false); setRoom("living"); }}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "living" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <Home className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_living")}</span>
        </button>

        <button
          onClick={() => { if (isSleeping) setIsSleeping(false); setRoom("kitchen"); }}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "kitchen" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <Utensils className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_kitchen")}</span>
        </button>

        <button
          onClick={() => setRoom("bedroom")}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "bedroom" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <Bed className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_bedroom")}</span>
        </button>

        <button
          onClick={() => { if (isSleeping) setIsSleeping(false); setRoom("bathroom"); }}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "bathroom" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <Bath className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_bathroom")}</span>
        </button>

        <button
          onClick={() => { if (isSleeping) setIsSleeping(false); setRoom("shop"); }}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "shop" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_shop")}</span>
        </button>
      </div>

      {/* Main 3D Perspective Stage */}
      <div
        className={`relative overflow-hidden rounded-3xl border transition-colors duration-700 shadow-2xl ${
          isSleeping && room === "bedroom"
            ? "bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 border-indigo-900 text-white"
            : room === "living"
            ? "bg-gradient-to-b from-amber-500/15 via-orange-500/10 to-amber-900/20 border-amber-300/40"
            : room === "kitchen"
            ? "bg-gradient-to-b from-emerald-500/15 via-teal-500/10 to-stone-900/20 border-emerald-300/40"
            : room === "bedroom"
            ? "bg-gradient-to-b from-indigo-500/15 via-purple-500/10 to-indigo-950/20 border-indigo-300/40"
            : room === "bathroom"
            ? "bg-gradient-to-b from-cyan-500/15 via-sky-500/10 to-blue-950/20 border-cyan-300/40"
            : "bg-gradient-to-b from-violet-500/15 via-purple-500/10 to-slate-900/20"
        }`}
      >
        {/* Status Indicators Top Strip */}
        <div className="p-3.5 grid grid-cols-4 gap-2 text-[11px] border-b border-black/5 bg-black/10 backdrop-blur-sm">
          <StatBar label={t("hunger")} val={hunger} color="bg-amber-500" />
          <StatBar label={t("energy")} val={energy} color="bg-emerald-500" />
          <StatBar label={t("happiness")} val={happiness} color="bg-pink-500" />
          <StatBar label={t("cleanliness")} val={cleanliness} color="bg-cyan-500" />
        </div>

        {/* 3D Stage Area */}
        <div className="relative h-72 sm:h-80 w-full flex items-end justify-center pb-4 overflow-hidden">
          {/* Night Stars and Moon for Bedroom */}
          {isSleeping && room === "bedroom" && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-4 left-6 flex items-center gap-1.5 text-amber-200">
                <Moon className="h-6 w-6 animate-pulse" />
              </div>
              <div className="absolute top-8 right-12 text-amber-100 text-xs font-bold animate-bounce">Zzz...</div>
              <div className="absolute top-16 right-20 text-amber-200 text-sm font-bold animate-pulse">Zzz</div>
            </div>
          )}

          {/* Floating Soap Bubbles for Bathroom */}
          {room === "bathroom" &&
            bubbles.map((b) => (
              <div
                key={b.id}
                style={{ left: `${b.x}%`, top: `${b.y}%` }}
                className="absolute h-7 w-7 rounded-full bg-cyan-300/40 border border-white/60 shadow-lg animate-pulse"
              />
            ))}

          {/* Speech Bubble */}
          {speechText && !isSleeping && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[85%] rounded-2xl bg-card border px-4 py-2 text-center text-xs font-extrabold text-foreground shadow-xl animate-in zoom-in-90">
              {speechText}
            </div>
          )}

          {/* 3D Floor Shadow */}
          <div className="absolute bottom-2 h-8 w-44 rounded-full bg-black/25 blur-md" />

          {/* Benson Character Box */}
          <div
            onClick={handlePetBenson}
            className={`relative z-10 cursor-pointer transition-all duration-300 ${
              petted ? "scale-105 -translate-y-2" : ""
            } ${isSleeping ? "opacity-90 translate-y-3" : ""}`}
          >
            <img
              src={bensonImg}
              alt="Benson"
              className={`h-40 sm:h-44 w-auto object-contain transition-transform duration-200 ${
                eating ? "scale-110 rotate-3" : talking ? "scale-105" : ""
              }`}
            />

            {/* Visual Outfit Badge on Benson */}
            <div
              className={`absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md ${
                OUTFITS.find((o) => o.id === outfit)?.badgeColor || "bg-primary text-primary-foreground"
              }`}
            >
              {t(OUTFITS.find((o) => o.id === outfit)?.nameKey || "classic_benson")}
            </div>

            {/* Eating chewing effect */}
            {eating && (
              <div className="absolute top-10 left-1/2 -translate-x-1/2 flex items-center justify-center rounded-full bg-amber-500/90 text-white px-2 py-0.5 text-[10px] font-black shadow-lg animate-bounce">
                Nom Nom!
              </div>
            )}
          </div>

          {/* Richard the Kitten (In Living Room) */}
          {room === "living" && !isSleeping && (
            <div
              onClick={handlePetRichard}
              className="absolute right-6 sm:right-10 bottom-3 z-10 flex flex-col items-center cursor-pointer transition hover:scale-110 active:scale-95"
            >
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-500/30 p-1 shadow-md">
                <img src={bensonImg} alt="Richard" className="h-12 w-12 object-contain" />
              </div>
              <span className="mt-1 rounded-full bg-card/90 px-2 py-0.5 text-[9px] font-black text-foreground border shadow-sm">
                {t("richard_cat")}
              </span>
            </div>
          )}

          {/* Cat Yarn Ball Toy (In Living Room) */}
          {room === "living" && !isSleeping && (
            <div
              onClick={handlePlayYarn}
              style={{
                transform: `translateX(${yarnPosition.x}px) rotate(${yarnPosition.rotate}deg)`,
              }}
              className="absolute left-8 sm:left-12 bottom-4 z-10 cursor-pointer transition-transform duration-500 active:scale-125"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-rose-600 to-pink-400 border-2 border-white shadow-lg">
                <CircleDot className="h-6 w-6 text-white" />
              </div>
            </div>
          )}
        </div>

        {/* Room Interactive Control Deck */}
        <div className="p-4 border-t border-black/10 bg-card/95 backdrop-blur-md">
          {/* LIVING ROOM */}
          {room === "living" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black">{t("room_living")}</div>
                <div className="text-[11px] text-muted-foreground">{t("richard_cat")}</div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => say("benson_happy")}
                  className="flex items-center justify-center gap-2 rounded-xl border bg-muted/30 py-2.5 text-xs font-bold hover:bg-muted"
                >
                  <Volume2 className="h-4 w-4 text-primary" /> {t("talk_benson")}
                </button>
                <button
                  onClick={handlePlayYarn}
                  className="flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow"
                >
                  <Sparkles className="h-4 w-4" /> {t("play_yarn")}
                </button>
              </div>
            </div>
          )}

          {/* KITCHEN */}
          {room === "kitchen" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black">{t("feed_benson")}</div>
                <div className="text-[11px] text-muted-foreground">{hunger} / 100</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {FOODS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => feed(f)}
                    className="flex items-center justify-between rounded-xl border bg-card p-2.5 text-start text-xs font-bold shadow-sm transition hover:border-primary active:scale-98"
                  >
                    <span className="truncate">{t(f.nameKey)}</span>
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-black text-primary">
                      {f.cost} {t("points")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* BEDROOM */}
          {room === "bedroom" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black">{t("room_bedroom")}</div>
                <div className="text-[11px] text-muted-foreground">{energy} / 100</div>
              </div>
              <button
                onClick={toggleSleep}
                className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold shadow-md transition active:scale-98 ${
                  isSleeping
                    ? "bg-amber-500 text-slate-950 shadow-glow"
                    : "bg-indigo-600 text-white shadow-glow"
                }`}
              >
                {isSleeping ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {isSleeping ? t("wake_up") : t("sleep_benson")}
              </button>
            </div>
          )}

          {/* BATHROOM */}
          {room === "bathroom" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black">{t("room_bathroom")}</div>
                <div className="text-[11px] text-muted-foreground">{cleanliness} / 100</div>
              </div>
              <button
                onClick={wash}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-600 py-3 text-xs font-extrabold text-white shadow-glow transition active:scale-98"
              >
                <Droplets className="h-4 w-4" /> {t("wash_benson")}
              </button>
            </div>
          )}

          {/* SHOP */}
          {room === "shop" && (
            <div className="space-y-2.5">
              <div className="text-xs font-black">{t("room_shop")}</div>
              <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto pe-1">
                {OUTFITS.map((item) => {
                  const owned = ownedOutfits.includes(item.id);
                  const active = outfit === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => buyOutfit(item)}
                      className={`flex items-center justify-between rounded-xl border p-2 text-start text-xs font-bold transition ${
                        active ? "border-primary bg-primary/10" : "bg-card hover:border-primary/50"
                      }`}
                    >
                      <span className="truncate">{t(item.nameKey)}</span>
                      <div className="flex items-center gap-2">
                        {owned ? (
                          <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-600">
                            {active && <Check className="h-3.5 w-3.5" />}
                            {active ? t("saved") : t("open_drawing")}
                          </span>
                        ) : (
                          <span className="text-[10px] font-black text-primary">
                            {item.cost} {t("points")}
                          </span>
                        )}
                      </div>
                    </button>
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

function StatBar({ label, val, color }: { label: string; val: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[10px] font-black opacity-90">
        <span className="truncate">{label}</span>
        <span>{val}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/20">
        <div className={`h-full ${color} transition-all duration-500`} style={{ width: `${val}%` }} />
      </div>
    </div>
  );
}
