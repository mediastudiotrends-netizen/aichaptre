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
  component: BensonLife,
});

type Room = "living" | "kitchen" | "bedroom" | "bathroom" | "shop";
type Outfit = "classic" | "pajamas" | "astronaut" | "winter" | "summer";

const OUTFIT_KEY = "aic_benson_outfit";

const OUTFITS: { id: Outfit; nameKey: string; cost: number; badgeColor: string }[] = [
  { id: "classic", nameKey: "classic_benson", cost: 0, badgeColor: "bg-primary text-primary-foreground" },
  { id: "pajamas", nameKey: "pajamas", cost: 15, badgeColor: "bg-indigo-600 text-white" },
  { id: "astronaut", nameKey: "astronaut", cost: 25, badgeColor: "bg-sky-600 text-white" },
  { id: "winter", nameKey: "winter_coat", cost: 20, badgeColor: "bg-blue-600 text-white" },
  { id: "summer", nameKey: "summer_wear", cost: 15, badgeColor: "bg-amber-600 text-white" },
];

const FOODS = [
  { id: "milk", nameKey: "food_milk", fill: 20, cost: 5, color: "bg-blue-500/15 text-blue-600" },
  { id: "fish", nameKey: "food_fish", fill: 35, cost: 10, color: "bg-cyan-500/15 text-cyan-600" },
  { id: "apple", nameKey: "food_apple", fill: 15, cost: 4, color: "bg-emerald-500/15 text-emerald-600" },
  { id: "cake", nameKey: "food_cake", fill: 40, cost: 12, color: "bg-pink-500/15 text-pink-600" },
];

function BensonLife() {
  const { t, lang, dir } = useI18n();

  const [room, setRoom] = useState<Room>("living");
  const [points, setPoints] = useState(0);

  // Benson Stats (0 - 100)
  const [hunger, setHunger] = useState(80);
  const [energy, setEnergy] = useState(85);
  const [happiness, setHappiness] = useState(90);
  const [cleanliness, setCleanliness] = useState(85);

  // States
  const [isSleeping, setIsSleeping] = useState(false);
  const [eating, setEating] = useState(false);
  const [petted, setPetted] = useState(false);
  const [bubbles, setBubbles] = useState<{ id: number; x: number; y: number }[]>([]);

  // Speech Bubble & Voice
  const [speechText, setSpeechText] = useState("");
  const [talking, setTalking] = useState(false);
  const speechTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Outfits
  const [outfit, setOutfit] = useState<Outfit>("classic");
  const [ownedOutfits, setOwnedOutfits] = useState<Outfit[]>(["classic"]);

  const loadPoints = async () => {
    const { points: p } = await getRewards();
    setPoints(p);
  };

  useEffect(() => {
    loadPoints();
    const unsub = subscribeRewards(() => loadPoints());

    const savedOutfit = (localStorage.getItem(OUTFIT_KEY) as Outfit) || "classic";
    setOutfit(savedOutfit);

    try {
      const storedOwned = JSON.parse(localStorage.getItem("aic_owned_outfits") || '["classic"]');
      if (Array.isArray(storedOwned)) setOwnedOutfits(storedOwned);
    } catch {
      // ignore
    }

    return () => {
      unsub();
      stopSpeaking();
    };
  }, []);

  // Show speech bubble and voice talk
  const say = (messageKey: string) => {
    const text = t(messageKey);
    setSpeechText(text);
    if (speechTimeoutRef.current) clearTimeout(speechTimeoutRef.current);
    speechTimeoutRef.current = setTimeout(() => {
      setSpeechText("");
    }, 4500);

    setTalking(true);
    speak(text, "alloy", lang).finally(() => {
      setTalking(false);
    });
  };

  // Petting Benson
  const handlePetBenson = () => {
    if (isSleeping) {
      toast.info(t("benson_sleepy"));
      return;
    }
    setPetted(true);
    setHappiness((h) => Math.min(100, h + 8));
    say("benson_happy");
    setTimeout(() => {
      setPetted(false);
    }, 600);
  };

  // Kitchen: Feed Benson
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

  // Bedroom: Sleep toggle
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

  // Bathroom: Shower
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
    setTimeout(() => {
      setBubbles([]);
    }, 2500);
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
          onClick={() => {
            if (isSleeping) setIsSleeping(false);
            setRoom("living");
          }}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "living" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <Home className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_living")}</span>
        </button>

        <button
          onClick={() => {
            if (isSleeping) setIsSleeping(false);
            setRoom("kitchen");
          }}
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
          onClick={() => {
            if (isSleeping) setIsSleeping(false);
            setRoom("bathroom");
          }}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "bathroom" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <Bath className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_bathroom")}</span>
        </button>

        <button
          onClick={() => {
            if (isSleeping) setIsSleeping(false);
            setRoom("shop");
          }}
          className={`flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-bold transition-all ${
            room === "shop" ? "bg-primary text-primary-foreground shadow-glow scale-102" : "hover:bg-muted"
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          <span className="truncate max-w-[55px]">{t("room_shop")}</span>
        </button>
      </div>

      {/* Main 3D House Stage Area */}
      <div className="relative overflow-hidden rounded-3xl border shadow-2xl transition-colors duration-700 bg-card">
        {/* Top Stats Strip */}
        <div className="relative z-20 p-3 grid grid-cols-4 gap-2 text-[11px] border-b border-black/10 bg-black/20 backdrop-blur-md">
          <StatBar label={t("hunger")} val={hunger} color="bg-amber-500" />
          <StatBar label={t("energy")} val={energy} color="bg-emerald-500" />
          <StatBar label={t("happiness")} val={happiness} color="bg-pink-500" />
          <StatBar label={t("cleanliness")} val={cleanliness} color="bg-cyan-500" />
        </div>

        {/* 3D Perspective Room Backgrounds */}
        <div className="relative h-72 sm:h-84 w-full flex items-end justify-center pb-3 overflow-hidden">
          {/* LIVING ROOM BACKGROUND */}
          {room === "living" && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-b from-amber-100 via-amber-50 to-amber-200/90 dark:from-stone-900 dark:via-stone-900 dark:to-stone-950" />
              {/* Sunlit Window with hill view */}
              <div className="absolute top-5 left-6 w-24 h-28 rounded-t-full border-4 border-amber-300 bg-sky-200 shadow-md overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-sky-400 to-sky-200">
                  <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-yellow-300 shadow-glow" />
                  <div className="absolute bottom-0 inset-x-0 h-8 bg-emerald-500/80 rounded-t-xl" />
                </div>
                <div className="absolute inset-y-0 left-1/2 w-0.5 bg-amber-400" />
                <div className="absolute inset-x-0 top-1/2 h-0.5 bg-amber-400" />
              </div>
              {/* Framed picture on wall */}
              <div className="absolute top-7 right-7 w-16 h-14 rounded-lg border-2 border-amber-700 bg-amber-50 p-1 shadow-md flex items-center justify-center">
                <Heart className="h-6 w-6 text-pink-500 fill-pink-500" />
              </div>
              {/* Parquet Wood Floor with Persian Round Rug */}
              <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-amber-900 via-amber-800 to-amber-700 border-t-2 border-amber-600 shadow-inner">
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-64 h-16 rounded-[100%] bg-gradient-to-r from-red-700 via-rose-600 to-red-700 border-2 border-amber-300/60 shadow-lg opacity-85" />
              </div>
            </div>
          )}

          {/* KITCHEN BACKGROUND */}
          {room === "kitchen" && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-b from-emerald-100 via-teal-50 to-emerald-200/90 dark:from-stone-900 dark:via-stone-900 dark:to-stone-950" />
              {/* Kitchen Cabinets at top */}
              <div className="absolute top-0 inset-x-0 h-10 bg-emerald-800/80 border-b-2 border-emerald-900 flex justify-around items-center px-4">
                <div className="h-5 w-14 rounded bg-emerald-700/80 border border-emerald-600" />
                <div className="h-5 w-14 rounded bg-emerald-700/80 border border-emerald-600" />
                <div className="h-5 w-14 rounded bg-emerald-700/80 border border-emerald-600" />
              </div>
              {/* Refrigerator silhouette */}
              <div className="absolute top-14 left-5 w-20 h-32 rounded-t-xl border-2 border-slate-300 bg-gradient-to-b from-slate-100 to-slate-200 shadow-md p-1.5">
                <div className="h-0.5 w-full bg-slate-300 my-2" />
                <div className="h-5 w-1.5 rounded-full bg-slate-400 ms-1" />
              </div>
              {/* Kitchen Tiled Floor */}
              <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-stone-800 via-stone-700 to-stone-600 border-t-2 border-emerald-500/50 shadow-inner">
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-64 h-16 rounded-[100%] bg-gradient-to-r from-teal-800 via-emerald-700 to-teal-800 border-2 border-emerald-300/40 opacity-80" />
              </div>
            </div>
          )}

          {/* BEDROOM BACKGROUND */}
          {room === "bedroom" && (
            <div className="absolute inset-0 pointer-events-none">
              <div
                className={`absolute inset-0 transition-colors duration-700 ${
                  isSleeping
                    ? "bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900"
                    : "bg-gradient-to-b from-indigo-200 via-purple-100 to-indigo-300/90 dark:from-indigo-950 dark:via-purple-950 dark:to-slate-950"
                }`}
              />
              {/* Starry Night Window */}
              <div className="absolute top-5 left-6 w-24 h-28 rounded-t-full border-4 border-indigo-400 bg-slate-900 shadow-md overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-indigo-950 to-slate-900">
                  <Moon className="absolute top-2 right-2 h-7 w-7 text-amber-200 fill-amber-200" />
                  <div className="absolute top-4 left-3 h-1 w-1 rounded-full bg-white animate-ping" />
                  <div className="absolute top-12 right-5 h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  <div className="absolute top-8 left-8 h-1 w-1 rounded-full bg-amber-100" />
                </div>
              </div>
              {/* Bed Headboard with Lamp */}
              <div className="absolute top-12 right-6 flex flex-col items-center">
                <div
                  className={`h-8 w-10 rounded-t-full border border-amber-300 ${
                    isSleeping ? "bg-amber-300/20" : "bg-amber-200 shadow-glow"
                  }`}
                />
                <div className="h-7 w-2 bg-amber-800" />
                <div className="h-3 w-8 rounded-t bg-amber-900" />
              </div>
              {/* Bedroom Floor with Cozy Bed blanket */}
              <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-indigo-950 via-indigo-900 to-slate-800 border-t-2 border-indigo-500/40">
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-64 h-16 rounded-[100%] bg-gradient-to-r from-purple-800 via-indigo-700 to-purple-800 border-2 border-indigo-300/40 opacity-80" />
              </div>
            </div>
          )}

          {/* BATHROOM BACKGROUND */}
          {room === "bathroom" && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-b from-cyan-200 via-sky-100 to-blue-200/90 dark:from-sky-950 dark:via-cyan-950 dark:to-blue-950" />
              {/* Large Bathroom Mirror */}
              <div className="absolute top-5 left-1/2 -translate-x-1/2 w-32 h-20 rounded-2xl border-4 border-cyan-400 bg-sky-100/60 shadow-lg backdrop-blur-sm">
                <div className="absolute inset-2 rounded-xl bg-gradient-to-tr from-cyan-200/40 to-white/60" />
              </div>
              {/* White Bathtub Rim Silhouette */}
              <div className="absolute bottom-10 left-5 right-5 h-16 rounded-3xl border-4 border-white bg-gradient-to-b from-cyan-100 to-white shadow-xl opacity-70" />
              {/* Bathroom Floor with Plush Mat */}
              <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-cyan-900 via-sky-800 to-cyan-700 border-t-2 border-cyan-400/50">
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-60 h-14 rounded-2xl bg-cyan-400/80 border border-white shadow-md opacity-85" />
              </div>
            </div>
          )}

          {/* SHOP BACKGROUND */}
          {room === "shop" && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-b from-purple-100 via-violet-50 to-purple-200/90 dark:from-purple-950 dark:via-violet-950 dark:to-stone-950" />
              {/* Boutique Clothing Shelves */}
              <div className="absolute top-4 inset-x-8 h-12 rounded-xl border-2 border-purple-300 bg-purple-200/50 flex items-center justify-around px-4">
                <ShoppingBag className="h-5 w-5 text-purple-600" />
                <Sparkles className="h-5 w-5 text-amber-500" />
                <ShoppingBag className="h-5 w-5 text-purple-600" />
              </div>
              {/* Boutique Spotlight Floor */}
              <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-stone-900 via-purple-950 to-stone-800 border-t-2 border-purple-400/40">
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-60 h-16 rounded-[100%] bg-gradient-to-r from-purple-700 via-amber-500/40 to-purple-700 border-2 border-amber-300/40 shadow-glow" />
              </div>
            </div>
          )}

          {/* Night Zzz for Sleeping */}
          {isSleeping && room === "bedroom" && (
            <div className="absolute inset-0 pointer-events-none z-30">
              <div className="absolute top-10 right-14 text-amber-200 text-xs font-bold animate-bounce">
                Zzz...
              </div>
              <div className="absolute top-16 right-20 text-amber-300 text-sm font-bold animate-pulse">
                Zzz
              </div>
            </div>
          )}

          {/* Soap Bubbles for Bathroom */}
          {room === "bathroom" &&
            bubbles.map((b) => (
              <div
                key={b.id}
                style={{ left: `${b.x}%`, top: `${b.y}%` }}
                className="absolute z-30 h-8 w-8 rounded-full bg-cyan-300/50 border-2 border-white shadow-lg animate-pulse"
              />
            ))}

          {/* Speech Bubble */}
          {speechText && !isSleeping && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-[85%] rounded-2xl bg-card border px-4 py-2 text-center text-xs font-extrabold text-foreground shadow-xl animate-in zoom-in-90">
              {speechText}
            </div>
          )}

          {/* Benson Character Box with Real Clothes Overlay */}
          <div
            onClick={handlePetBenson}
            className={`relative z-20 cursor-pointer transition-all duration-300 ${
              petted ? "scale-105 -translate-y-2" : ""
            } ${isSleeping ? "opacity-90 translate-y-3" : ""}`}
          >
            {/* Benson Cat Mascot */}
            <div className="relative h-44 sm:h-48 w-44 sm:w-48 flex items-center justify-center">
              <img
                src={bensonImg}
                alt="Benson"
                className={`h-full w-full object-contain transition-transform duration-200 ${
                  eating ? "scale-110 rotate-3" : talking ? "scale-105" : ""
                }`}
              />

              {/* REAL CLOTHING OVERLAYS ON BENSON */}
              <BensonOutfitVisual outfit={outfit} />
            </div>

            {/* Eating Effect */}
            {eating && (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 flex items-center justify-center rounded-full bg-amber-500 text-white px-2.5 py-0.5 text-[10px] font-black shadow-lg animate-bounce z-30">
                Nom Nom!
              </div>
            )}
          </div>

          {/* Richard the Kitten (In Living Room) */}
          {room === "living" && (
            <div
              onClick={() => {
                say("benson_happy");
                speak("Meow!", "alloy", lang);
              }}
              className="absolute bottom-5 right-6 z-20 cursor-pointer flex flex-col items-center hover:scale-110 transition-transform"
            >
              <div className="relative h-14 w-14">
                <img src={bensonImg} alt="Richard" className="h-full w-full object-contain scale-75" />
                {/* Richard's cute little green bowtie */}
                <div className="absolute top-[48%] left-1/2 -translate-x-1/2 w-3 h-2 bg-emerald-500 rounded-sm" />
              </div>
              <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-sm">
                {t("richard_kitten") || "ريتشارد"}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Interactive Controls per Room */}
        <div className="p-3.5 border-t bg-card/90">
          {/* Living Room: Pet & Talk */}
          {room === "living" && (
            <div className="flex items-center justify-around gap-2">
              <button
                onClick={handlePetBenson}
                className="flex items-center gap-1.5 rounded-2xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-glow"
              >
                <Heart className="h-4 w-4 fill-current" /> {t("pet_benson")}
              </button>
              <button
                onClick={() => say("benson_happy")}
                className="flex items-center gap-1.5 rounded-2xl border bg-card px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
              >
                <Volume2 className="h-4 w-4 text-primary" /> {t("listen_benson")}
              </button>
            </div>
          )}

          {/* Kitchen: Feed Foods */}
          {room === "kitchen" && (
            <div>
              <div className="mb-2 text-center text-xs font-extrabold text-muted-foreground">
                {t("feed_benson")}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {FOODS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => feed(f)}
                    disabled={points < f.cost}
                    className={`flex flex-col items-center justify-center rounded-2xl p-2 text-center transition-all ${
                      f.color
                    } border hover:scale-105 disabled:opacity-50`}
                  >
                    <span className="text-xs font-extrabold">{t(f.nameKey)}</span>
                    <span className="mt-1 text-[10px] font-bold">
                      +{f.fill}% | {f.cost} {t("points")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bedroom: Sleep Toggle */}
          {room === "bedroom" && (
            <div className="flex flex-col items-center justify-center gap-2">
              <button
                onClick={toggleSleep}
                className={`flex items-center gap-2 rounded-2xl px-6 py-3 text-xs font-extrabold shadow-lg transition-transform hover:scale-105 ${
                  isSleeping
                    ? "bg-amber-500 text-white"
                    : "bg-indigo-600 text-white shadow-glow"
                }`}
              >
                {isSleeping ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{isSleeping ? t("wake_up") : t("put_to_sleep")}</span>
              </button>
            </div>
          )}

          {/* Bathroom: Shower Button */}
          {room === "bathroom" && (
            <div className="flex justify-center">
              <button
                onClick={wash}
                className="flex items-center gap-2 rounded-2xl bg-cyan-600 px-6 py-3 text-xs font-extrabold text-white shadow-glow hover:opacity-90"
              >
                <Droplets className="h-4 w-4" />
                <span>{t("wash_benson")}</span>
              </button>
            </div>
          )}

          {/* Shop: Outfits Purchase & Dress Up */}
          {room === "shop" && (
            <div>
              <div className="mb-2 text-center text-xs font-extrabold text-muted-foreground">
                {t("change_outfit")}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {OUTFITS.map((o) => {
                  const owned = ownedOutfits.includes(o.id);
                  const active = outfit === o.id;
                  return (
                    <button
                      key={o.id}
                      onClick={() => buyOutfit(o)}
                      className={`flex flex-col items-center justify-center rounded-2xl p-2 text-center border transition-all ${
                        active
                          ? "border-primary bg-primary/10 shadow-glow"
                          : "hover:bg-muted"
                      }`}
                    >
                      <span className="text-[11px] font-extrabold truncate max-w-[55px]">
                        {t(o.nameKey)}
                      </span>
                      <span className="mt-1 text-[10px] font-bold text-muted-foreground">
                        {owned ? (
                          <span className="text-emerald-600 flex items-center justify-center gap-0.5">
                            <Check className="h-3 w-3" />
                          </span>
                        ) : (
                          `${o.cost} ${t("points")}`
                        )}
                      </span>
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

// REAL VISUAL CLOTHING OVERLAY COMPONENT FOR BENSON
function BensonOutfitVisual({ outfit }: { outfit: Outfit }) {
  if (outfit === "classic") {
    return (
      <div className="absolute top-[48%] left-1/2 -translate-x-1/2 z-20 pointer-events-none drop-shadow-md">
        <svg viewBox="0 0 80 40" className="w-12 h-6">
          <polygon points="10,5 35,20 10,35" fill="#dc2626" stroke="#991b1b" strokeWidth="2" />
          <polygon points="12,10 32,20 12,30" fill="#ef4444" />
          <polygon points="70,5 45,20 70,35" fill="#dc2626" stroke="#991b1b" strokeWidth="2" />
          <polygon points="68,10 48,20 68,30" fill="#ef4444" />
          <ellipse cx="40" cy="20" rx="8" ry="8" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2" />
          <ellipse cx="38" cy="18" rx="3" ry="3" fill="#fca5a5" />
        </svg>
      </div>
    );
  }

  if (outfit === "pajamas") {
    return (
      <>
        {/* Nightcap with stars and dangling pom-pom */}
        <div className="absolute -top-[12%] left-1/2 -translate-x-[42%] z-20 pointer-events-none drop-shadow-lg">
          <svg viewBox="0 0 120 100" className="w-24 h-20">
            <path
              d="M 25 80 Q 20 40, 50 20 Q 80 5, 105 35 Q 110 50, 95 65 Q 80 80, 25 80 Z"
              fill="#6366f1"
              stroke="#4338ca"
              strokeWidth="2.5"
            />
            <circle cx="50" cy="40" r="3" fill="#fbbf24" />
            <circle cx="75" cy="30" r="3.5" fill="#fbbf24" />
            <circle cx="65" cy="55" r="2.5" fill="#fbbf24" />
            <ellipse cx="60" cy="80" rx="40" ry="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            <circle cx="105" cy="40" r="9" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
          </svg>
        </div>

        {/* Pajamas Robe with buttons and stripes */}
        <div className="absolute top-[49%] left-1/2 -translate-x-1/2 w-[68%] z-20 pointer-events-none drop-shadow-md">
          <svg viewBox="0 0 140 100" className="w-full h-auto">
            <path
              d="M 25 10 C 45 5, 95 5, 115 10 C 130 35, 125 75, 115 90 C 95 95, 45 95, 25 90 C 15 75, 10 35, 25 10 Z"
              fill="#818cf8"
              stroke="#4f46e5"
              strokeWidth="2.5"
            />
            <path
              d="M 45 10 L 45 92 M 65 10 L 65 94 M 85 10 L 85 94 M 105 10 L 105 92"
              stroke="#c7d2fe"
              strokeWidth="3"
              strokeDasharray="3 2"
            />
            <polygon points="40,10 70,32 50,12" fill="#c7d2fe" stroke="#4f46e5" strokeWidth="1.5" />
            <polygon points="100,10 70,32 90,12" fill="#c7d2fe" stroke="#4f46e5" strokeWidth="1.5" />
            <circle cx="70" cy="45" r="3" fill="#fef08a" stroke="#ca8a04" strokeWidth="1" />
            <circle cx="70" cy="65" r="3" fill="#fef08a" stroke="#ca8a04" strokeWidth="1" />
          </svg>
        </div>
      </>
    );
  }

  if (outfit === "astronaut") {
    return (
      <>
        {/* Astronaut Glass Helmet Visor */}
        <div className="absolute -top-[14%] left-1/2 -translate-x-1/2 z-20 pointer-events-none drop-shadow-xl">
          <svg viewBox="0 0 180 160" className="w-36 h-32">
            <ellipse cx="90" cy="80" rx="82" ry="72" fill="none" stroke="#e2e8f0" strokeWidth="8" />
            <ellipse cx="90" cy="80" rx="78" ry="68" fill="none" stroke="#38bdf8" strokeWidth="2.5" opacity="0.6" />
            <ellipse
              cx="90"
              cy="80"
              rx="74"
              ry="64"
              fill="#0284c7"
              fillOpacity="0.22"
              stroke="#7dd3fc"
              strokeWidth="2"
            />
            <ellipse cx="65" cy="55" rx="25" ry="12" fill="#ffffff" fillOpacity="0.45" transform="rotate(-25 65 55)" />
            <line x1="165" y1="70" x2="180" y2="45" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="180" cy="45" r="4.5" fill="#ef4444" />
          </svg>
        </div>

        {/* Space Suit Chest Pack with control lights */}
        <div className="absolute top-[48%] left-1/2 -translate-x-1/2 w-[72%] z-20 pointer-events-none drop-shadow-md">
          <svg viewBox="0 0 150 110" className="w-full h-auto">
            <path
              d="M 20 15 C 45 8, 105 8, 130 15 C 145 40, 140 85, 125 100 C 100 108, 50 108, 25 100 C 10 85, 5 40, 20 15 Z"
              fill="#f8fafc"
              stroke="#94a3b8"
              strokeWidth="3"
            />
            <path d="M 45 14 Q 75 28 105 14" stroke="#0284c7" strokeWidth="4" fill="none" />
            <rect x="48" y="32" width="54" height="42" rx="8" fill="#e2e8f0" stroke="#0284c7" strokeWidth="2" />
            <circle cx="62" cy="46" r="4" fill="#22c55e" />
            <circle cx="75" cy="46" r="4" fill="#eab308" />
            <circle cx="88" cy="46" r="4" fill="#ef4444" />
            <rect x="58" y="58" width="34" height="8" rx="4" fill="#0369a1" />
            <line x1="18" y1="45" x2="35" y2="40" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
            <line x1="132" y1="45" x2="115" y2="40" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>
      </>
    );
  }

  if (outfit === "winter") {
    return (
      <>
        {/* Winter Knitted Beanie with Pom-pom */}
        <div className="absolute -top-[12%] left-1/2 -translate-x-1/2 z-20 pointer-events-none drop-shadow-lg">
          <svg viewBox="0 0 130 90" className="w-26 h-20">
            <path d="M 25 70 C 25 25, 105 25, 105 70 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="2.5" />
            <rect x="20" y="62" width="90" height="18" rx="6" fill="#1e3a8a" stroke="#172554" strokeWidth="2" />
            <path d="M 40 40 Q 65 30 90 40" stroke="#ffffff" strokeWidth="3" strokeDasharray="3 3" fill="none" />
            <circle cx="65" cy="22" r="11" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
          </svg>
        </div>

        {/* Winter Puffer Coat with Scarf */}
        <div className="absolute top-[46%] left-1/2 -translate-x-1/2 w-[74%] z-20 pointer-events-none drop-shadow-md">
          <svg viewBox="0 0 150 115" className="w-full h-auto">
            <path
              d="M 20 25 C 45 18, 105 18, 130 25 C 145 50, 140 90, 125 105 C 100 112, 50 112, 25 105 C 10 90, 5 50, 20 25 Z"
              fill="#2563eb"
              stroke="#1d4ed8"
              strokeWidth="2.5"
            />
            <path d="M 22 55 Q 75 62 128 55 M 24 80 Q 75 88 126 80" stroke="#1e40af" strokeWidth="3" fill="none" />
            <path
              d="M 32 18 C 50 28, 100 28, 118 18 C 122 32, 108 42, 75 40 C 42 42, 28 32, 32 18 Z"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth="2"
            />
            <polygon points="80,38 102,40 108,82 86,80" fill="#dc2626" stroke="#991b1b" strokeWidth="2" />
            <line x1="88" y1="80" x2="88" y2="86" stroke="#fef08a" strokeWidth="2" />
            <line x1="96" y1="81" x2="96" y2="87" stroke="#fef08a" strokeWidth="2" />
            <line x1="104" y1="81" x2="104" y2="87" stroke="#fef08a" strokeWidth="2" />
          </svg>
        </div>
      </>
    );
  }

  if (outfit === "summer") {
    return (
      <>
        {/* Cool Sunglasses */}
        <div className="absolute top-[28%] left-1/2 -translate-x-1/2 z-20 pointer-events-none drop-shadow-md">
          <svg viewBox="0 0 110 45" className="w-24 h-10">
            <path d="M 45 18 Q 55 12 65 18" stroke="#1e293b" strokeWidth="3" fill="none" />
            <ellipse cx="30" cy="22" rx="20" ry="14" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
            <line x1="18" y1="14" x2="38" y2="28" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
            <ellipse cx="80" cy="22" rx="20" ry="14" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
            <line x1="68" y1="14" x2="88" y2="28" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          </svg>
        </div>

        {/* Tropical Summer Hawaiian Shirt */}
        <div className="absolute top-[50%] left-1/2 -translate-x-1/2 w-[70%] z-20 pointer-events-none drop-shadow-md">
          <svg viewBox="0 0 140 100" className="w-full h-auto">
            <path
              d="M 22 12 C 45 6, 95 6, 118 12 C 132 35, 126 78, 116 92 C 95 98, 45 98, 24 92 C 14 78, 8 35, 22 12 Z"
              fill="#f59e0b"
              stroke="#d97706"
              strokeWidth="2.5"
            />
            <path d="M 40 40 Q 50 30 60 42 Q 50 52 40 40 Z" fill="#10b981" />
            <path d="M 85 45 Q 95 32 105 48 Q 95 58 85 45 Z" fill="#10b981" />
            <circle cx="50" cy="70" r="5" fill="#ef4444" />
            <circle cx="92" cy="72" r="5" fill="#3b82f6" />
            <polygon points="45,10 70,34 52,12" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
            <polygon points="95,10 70,34 88,12" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
          </svg>
        </div>
      </>
    );
  }

  return null;
}

function StatBar({ label, val, color }: { label: string; val: number; color: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-[10px] font-extrabold text-foreground">
        <span>{label}</span>
        <span>{val}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/20">
        <div className={`h-full transition-all duration-500 ${color}`} style={{ width: `${val}%` }} />
      </div>
    </div>
  );
}
