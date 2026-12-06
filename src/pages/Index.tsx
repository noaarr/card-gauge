import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Camera, Check, ChevronRight, ClipboardCheck, ImagePlus, Layers3, Plus, ScanLine, Sparkles, X } from "lucide-react";

type Assessment = { title: string; detail: string; score: number };
type CardEntry = { name: string; grade: number; gradeRange?: string; score: number; date: string; frontImage?: string; backImage?: string; assessments?: Assessment[] };
type Category = { title: string; hint: string; options: { label: string; description: string }[] };
const categories: Category[] = [
  { title: "Corners", hint: "Check all four corners on both sides.", options: [{ label: "Sharp", description: "No visible wear" }, { label: "Light wear", description: "Tiny whitening" }, { label: "Worn", description: "Visible whitening or softening" }, { label: "Damaged", description: "Bends, creases, or heavy wear" }] },
  { title: "Edges", hint: "Look for white spots, chips, or fraying along every edge.", options: [{ label: "Clean", description: "No visible whitening" }, { label: "Tiny spots", description: "A few small white specks" }, { label: "Whitening", description: "Several visible white areas" }, { label: "Chipped", description: "Heavy whitening or edge damage" }] },
  { title: "Surface", hint: "Tilt under a light to spot scratches, dents, and print lines.", options: [{ label: "Clean", description: "No visible marks" }, { label: "Minor", description: "Faint hairline marks" }, { label: "Marked", description: "Clear scratches or small dents" }, { label: "Damaged", description: "Crease, dent, peeling, or major marks" }] },
  { title: "Centering", hint: "Compare the left/right and top/bottom borders on the front.", options: [{ label: "Even", description: "About 55/45 or better" }, { label: "Slightly off", description: "Around 60/40" }, { label: "Off-center", description: "Around 65/35" }, { label: "Very off", description: "Worse than about 70/30" }] },
];

export default function Index() {
  const [view, setView] = useState<"home" | "grade" | "collection">("home");
  const [cards, setCards] = useState<CardEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem("cardgauge-cards") || "[]"); } catch { return []; }
  });
  const [frontPhoto, setFrontPhoto] = useState<string>();
  const [backPhoto, setBackPhoto] = useState<string>();
  const [ratings, setRatings] = useState<(number | null)[]>([null, null, null, null]);
  const [result, setResult] = useState<CardEntry>();
  const [name, setName] = useState("");
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const addPhoto = async (file: File | undefined, side: "front" | "back") => {
    if (!file) return;
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const photo = canvas.toDataURL("image/jpeg", 0.82);
    if (side === "front") setFrontPhoto(photo);
    else setBackPhoto(photo);
  };
  const startNewGrade = () => {
    setResult(undefined);
    setFrontPhoto(undefined);
    setBackPhoto(undefined);
    setRatings([null, null, null, null]);
    setName("");
    setView("grade");
  };
  const gradeCard = () => {
    if (ratings.some((rating) => rating === null)) return;
    const values = ratings as number[];
    const quality = values.map((value) => 3 - value);
    const average = quality.reduce((sum, value) => sum + value, 0) / quality.length;
    const worstWear = Math.max(...values);
    const raw = 1 + average * 3 - (worstWear === 3 ? 1.2 : worstWear === 2 ? 0.6 : worstWear === 1 ? 0.2 : 0);
    const low = Math.max(1, Math.min(9, Math.floor(raw - 0.55)));
    const high = Math.max(low, Math.min(9, Math.ceil(raw + 0.25)));
    const assessments = categories.map((category, index) => ({ title: category.title, detail: category.options[values[index]].label, score: Math.round(((3 - values[index]) / 3) * 100) }));
    const score = Math.round(assessments.reduce((sum, assessment) => sum + assessment.score, 0) / assessments.length);
    setResult({ name: name.trim() || "Untitled Pokémon card", grade: Math.round((low + high) / 2), gradeRange: low === high ? String(low) : `${low}–${high}`, score, date: "Just now", frontImage: frontPhoto, backImage: backPhoto, assessments });
  };
  const saveCard = () => {
    if (!result) return;
    const updated = [result, ...cards];
    setCards(updated);
    localStorage.setItem("cardgauge-cards", JSON.stringify(updated));
    setView("collection");
    setResult(undefined);
    setFrontPhoto(undefined);
    setBackPhoto(undefined);
    setRatings([null, null, null, null]);
    setName("");
  };

  return (
    <main className="min-h-screen bg-[#f7f5ee] text-[#173c3d]">
      <header className="sticky top-0 z-10 border-b border-[#e7e5dc] bg-[#f7f5ee]/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-5xl items-center justify-between px-5">
          <button onClick={() => setView("home")} className="flex items-center gap-2.5" aria-label="CardGauge home"><span className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#13b7c1] text-white shadow-sm"><Layers3 size={22} /></span><span className="text-[19px] font-black tracking-[-.7px]">card<span className="text-[#11aab5]">gauge</span></span></button>
          <button onClick={() => setView("collection")} className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-bold shadow-sm"><Layers3 size={16} className="text-[#11aab5]" />{cards.length} cards</button>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-5 pb-28 pt-7 sm:px-8 sm:pt-10">
        {view === "home" && <>
          <section className="relative overflow-hidden rounded-[30px] bg-[#143e40] px-6 py-8 text-white sm:px-10 sm:py-11"><div className="absolute -right-14 -top-20 h-64 w-64 rounded-full border border-white/10" /><div className="absolute -right-2 -top-10 h-40 w-40 rounded-full border border-white/10" /><div className="relative max-w-xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#9de8e7]"><Sparkles size={14} /> POCKET CARD INSPECTION</div><h1 className="text-[34px] font-black leading-[1.04] tracking-[-1.8px] sm:text-[48px]">Grade with<br />a closer look.</h1><p className="mt-4 max-w-md text-[15px] leading-6 text-white/75">Inspect corners, edges, surface, and centering. Get a condition score and a cautious grade range.</p><button onClick={startNewGrade} className="mt-7 flex h-12 items-center gap-2 rounded-2xl bg-[#23c1c9] px-5 text-sm font-extrabold text-[#103839] shadow-lg shadow-black/10 transition hover:bg-[#50d3d5]"><ScanLine size={18} /> Inspect a card <ChevronRight size={17} /></button></div></section>
          <section className="mt-8"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#899894]">Your collection</p><h2 className="mt-1 text-[23px] font-extrabold tracking-tight">Recently inspected</h2></div><button onClick={() => setView("collection")} className="text-sm font-bold text-[#119ca5]">See all →</button></div>{cards.length ? <div className="grid gap-3 sm:grid-cols-3">{cards.slice(0, 3).map((card, i) => <CardTile key={`${card.name}-${i}`} card={card} />)}</div> : <p className="rounded-2xl bg-white p-5 text-sm text-[#71817b]">Your inspected cards will appear here.</p>}</section>
          <section className="mt-7 flex items-center gap-3 rounded-2xl border border-[#e7e4d8] bg-[#efeee5] p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#15aab2]"><ClipboardCheck size={20} /></span><p className="text-[12px] leading-5 text-[#596e69]">Manual estimate only: choose the closest condition for each area. Photos stay on this device and aren’t analyzed.</p></section>
        </>}
        {view === "grade" && <section className="mx-auto max-w-3xl">
          <button onClick={() => { setView("home"); setResult(undefined); }} className="mb-5 text-sm font-bold text-[#68817b]">← Back</button>
          {result ? <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(27,65,58,.07)]">
            <div className="bg-[#153f40] px-6 py-6 text-white sm:px-9"><div className="flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#9de8e7]"><ClipboardCheck size={15} /> CARDGAUGE · INSPECTION REPORT</div><span className="rounded-full border border-white/20 px-3 py-1 text-[10px] font-bold tracking-wider">UNOFFICIAL</span></div><h1 className="mt-5 text-2xl font-black tracking-tight">{result.name}</h1><p className="mt-1 text-sm text-white/70">Manual condition estimate</p></div>
            <div className="p-5 sm:p-8"><div className="flex flex-col gap-5 rounded-2xl border border-[#e7ece5] bg-[#fafbf8] p-4 sm:flex-row sm:items-center"><div className="flex gap-2">{([['Front', result.frontImage], ['Back', result.backImage]] as const).map(([label, image]) => <div key={label} className="text-center"><div className="h-28 w-[72px] overflow-hidden rounded-xl border border-[#dce8df] bg-[#e7f2eb]">{image ? <img src={image} alt={`${result.name} ${label.toLowerCase()} side`} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[#4caaa5]"><Layers3 size={22} /></div>}</div><span className="mt-1 block text-[10px] font-bold text-[#81908a]">{label}</span></div>)}</div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#81908a]">Estimated grade range</p><div className="mt-1 flex items-baseline gap-2"><strong className="text-4xl font-black tracking-[-2px] text-[#147e78]">{result.gradeRange ?? result.grade}</strong><span className="text-sm font-semibold text-[#6d8078]">/ 10</span></div><div className="mt-3 flex items-center gap-2 text-sm font-bold">Condition score <span className="rounded-lg bg-[#e5f6f0] px-2.5 py-1 text-[#167a70]">{result.score}/100</span></div></div></div>
              <div className="mt-6"><h2 className="text-lg font-extrabold">Four-point breakdown</h2><p className="mt-1 text-xs text-[#809089]">Your selected condition for each area</p><div className="mt-4 space-y-4">{(result.assessments ?? []).map((assessment) => <div key={assessment.title}><div className="flex items-center justify-between gap-3 text-sm"><span className="font-bold text-[#425c55]">{assessment.title}</span><span className="text-xs font-semibold text-[#657872]">{assessment.detail}</span></div><div className="mt-2 h-2 rounded-full bg-[#edf0e9]"><div className="h-full rounded-full bg-[#24b6a8]" style={{ width: `${assessment.score}%` }} /></div></div>)}</div></div>
              <div className="mt-6 rounded-2xl bg-[#f0f5f0] p-4"><h2 className="text-sm font-extrabold">How to read this estimate</h2><p className="mt-1.5 text-xs leading-5 text-[#657872]">{(result.assessments ?? []).some((assessment) => assessment.score < 67) ? "At least one category has visible wear; that weaker area can limit a professional grade even when the rest looks strong." : "No major wear was reported in your selections, but subtle flaws can be easy to miss."} This is a manual guide only, not official grading, authentication, or an offer of value.</p></div>
              <div className="mt-5 flex gap-3"><button onClick={saveCard} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#153f40] font-bold text-white"><Check size={17} /> Save report</button><button onClick={startNewGrade} className="rounded-2xl border border-[#dce5df] px-4 font-bold">New</button></div>
            </div>
          </div> : <>
            <div className="text-xs font-bold uppercase tracking-[.16em] text-[#11a3aa]">CARD INSPECTION · FRONT + BACK</div><h1 className="mt-2 text-3xl font-black tracking-tight">Inspect each part</h1><p className="mt-2 text-sm leading-6 text-[#71817b]">Choose the closest condition for every category. Be conservative: one flaw can matter more than several clean areas.</p>
            <label className="mt-5 block text-sm font-bold">Card name <span className="font-normal text-[#93a099]">(optional)</span></label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pikachu VMAX" className="mt-2 h-12 w-full rounded-2xl border border-[#e2e8e2] bg-white px-4 text-sm outline-none focus:border-[#13b7c1] sm:max-w-md" />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">{categories.map((category, index) => <section key={category.title} className="rounded-[22px] border border-[#e5e9e1] bg-white p-4"><div className="flex items-start justify-between gap-2"><div><h2 className="font-extrabold">{category.title}</h2><p className="mt-1 text-xs leading-5 text-[#7a8a82]">{category.hint}</p></div><span className="rounded-lg bg-[#f0f5f0] px-2 py-1 text-xs font-bold text-[#54716a]">{ratings[index] === null ? "Rate" : `${Math.round(((3 - (ratings[index] ?? 0)) / 3) * 100)}%`}</span></div><div className="mt-3 grid grid-cols-2 gap-2">{category.options.map((option, optionIndex) => <button key={option.label} onClick={() => setRatings(ratings.map((rating, i) => i === index ? optionIndex : rating))} className={`min-h-[65px] rounded-xl border px-3 py-2 text-left transition ${ratings[index] === optionIndex ? "border-[#16aeb5] bg-[#e5f7f2] ring-1 ring-[#16aeb5]" : "border-[#e7ebe5] bg-[#fcfcf9] hover:border-[#a8d7ce]"}`}><span className="block text-xs font-bold">{option.label}</span><span className="mt-1 block text-[10px] leading-4 text-[#71817b]">{option.description}</span></button>)}</div></section>)}</div>
            <section className="mt-6 rounded-[22px] border border-[#e5e9e1] bg-white p-4"><h2 className="font-extrabold">Photos for your record</h2><p className="mt-1 text-xs text-[#7a8a82]">Photos stay in this browser and don’t affect the estimate.</p><div className="mt-3 grid grid-cols-2 gap-3">{([['Front', frontPhoto, frontInputRef, setFrontPhoto], ['Back', backPhoto, backInputRef, setBackPhoto]] as const).map(([side, image, ref, setImage]) => <div key={side}><input ref={ref} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => { void addPhoto(event.target.files?.[0], side.toLowerCase() as "front" | "back"); }} /><button type="button" onClick={() => ref.current?.click()} className="relative flex min-h-32 w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#b8d7d1] bg-[#edf6f1] text-center">{image ? <><img src={image} alt={`${side} side of card`} className="absolute inset-0 h-full w-full object-contain" /><span onClick={(event) => { event.stopPropagation(); setImage(undefined); }} className="absolute right-2 top-2 rounded-full bg-white p-2 text-[#284b48] shadow"><X size={15} /></span></> : <span className="px-2"><Camera size={20} className="mx-auto text-[#14aab2]" /><span className="mt-2 block text-xs font-bold">Add {side.toLowerCase()} photo</span></span>}</button></div>)}</div></section>
            <button disabled={ratings.some((rating) => rating === null)} onClick={gradeCard} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#153f40] text-sm font-bold text-white shadow-sm transition hover:bg-[#205757] disabled:cursor-not-allowed disabled:opacity-40"><Sparkles size={17} /> Get condition estimate</button><p className="mt-3 text-center text-xs text-[#8a9891]">All four categories are required. Manual guide only; photos aren’t analyzed.</p>
          </>}
        </section>}
        {view === "collection" && <section><button onClick={() => setView("home")} className="mb-5 text-sm font-bold text-[#68817b]">← Back</button><div className="flex items-end justify-between"><div><div className="text-xs font-bold uppercase tracking-[.16em] text-[#11aab5]">YOUR CARDS</div><h1 className="mt-1 text-3xl font-black tracking-tight">Collection</h1></div><button onClick={startNewGrade} className="grid h-11 w-11 place-items-center rounded-2xl bg-[#153f40] text-white"><Plus size={21} /></button></div>{cards.length ? <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cards.map((card, i) => <CardTile key={`${card.name}-${i}`} card={card} />)}</div> : <div className="mt-8 rounded-3xl bg-white p-10 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#e7f6f1] text-[#13aab2]"><ImagePlus size={28} /></div><h2 className="mt-4 text-xl font-extrabold">Your collection starts here</h2><p className="mt-2 text-sm text-[#71817b]">Inspect your first card to see it here.</p><button onClick={startNewGrade} className="mt-5 rounded-2xl bg-[#153f40] px-5 py-3 text-sm font-bold text-white">Inspect a card</button></div>}</section>}
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e5e5dc] bg-[#fffefa]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"><div className="mx-auto grid h-[66px] max-w-lg grid-cols-3"><NavButton active={view === "home"} label="Home" icon={<Layers3 size={19} />} onClick={() => setView("home")} /><NavButton active={view === "grade"} label="Inspect" icon={<ScanLine size={19} />} onClick={startNewGrade} /><NavButton active={view === "collection"} label="Collection" icon={<ClipboardCheck size={19} />} onClick={() => setView("collection")} /></div></nav>
    </main>
  );
}
function NavButton({ active, label, icon, onClick }: { active: boolean; label: string; icon: ReactNode; onClick: () => void }) { return <button onClick={onClick} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold ${active ? "text-[#0d999f]" : "text-[#87938e]"}`}>{icon}{label}</button>; }
function CardTile({ card }: { card: CardEntry }) { return <article className="flex items-center gap-3 rounded-[22px] border border-[#eeece4] bg-white p-3.5 shadow-[0_3px_14px_rgba(35,66,54,.035)]"><div className="grid h-[68px] w-[52px] shrink-0 place-items-center overflow-hidden rounded-[10px] border border-[#e0e9df] bg-[#e7f2eb] text-[#49a2a0]">{card.frontImage ? <img src={card.frontImage} alt={`${card.name} front`} className="h-full w-full object-cover" /> : <div className="flex flex-col items-center gap-1 text-[#579c96]"><Layers3 size={18} /><span className="text-[7px] font-bold uppercase tracking-wider">Card</span></div>}</div><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold">{card.name}</h3><p className="mt-1 text-xs text-[#8a9891]">Grade estimate {card.gradeRange ?? card.grade} · Score {card.score}</p></div><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e0f5ef] text-lg font-black text-[#167a70]">{card.grade}</div></article>; }
