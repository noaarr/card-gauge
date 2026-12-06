import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Camera, Check, ChevronRight, ClipboardCheck, ImagePlus, Layers3, LoaderCircle, Plus, ScanLine, Sparkles, X } from "lucide-react";

type CategoryReport = { rating: "clean" | "minor" | "moderate" | "heavy" | "uncertain"; observations: string[] };
type InspectionReport = {
  grade_low: number;
  grade_high: number;
  condition_score: number;
  summary: string;
  categories: { corners: CategoryReport; edges: CategoryReport; surface: CategoryReport; centering: CategoryReport };
};
type CardEntry = { name: string; grade: number; gradeRange?: string; score: number; date: string; frontImage?: string; backImage?: string; report?: InspectionReport };
const categories: { key: keyof InspectionReport["categories"]; title: string }[] = [
  { key: "corners", title: "Corners" },
  { key: "edges", title: "Edges" },
  { key: "surface", title: "Surface" },
  { key: "centering", title: "Centering" },
];
const ratingLabel: Record<CategoryReport["rating"], string> = { clean: "No obvious issue", minor: "Minor wear possible", moderate: "Visible wear", heavy: "Significant wear", uncertain: "Could not assess" };

export default function Index() {
  const [view, setView] = useState<"home" | "grade" | "collection">("home");
  const [cards, setCards] = useState<CardEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem("cardgauge-cards") || "[]"); } catch { return []; }
  });
  const [frontPhoto, setFrontPhoto] = useState<string>();
  const [backPhoto, setBackPhoto] = useState<string>();
  const [result, setResult] = useState<CardEntry>();
  const [name, setName] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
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
    const image = canvas.toDataURL("image/jpeg", 0.82);
    if (side === "front") setFrontPhoto(image);
    else setBackPhoto(image);
    setError("");
  };
  const startNewGrade = () => {
    setResult(undefined);
    setFrontPhoto(undefined);
    setBackPhoto(undefined);
    setName("");
    setError("");
    setView("grade");
  };
  const gradeCard = async () => {
    if (!frontPhoto || !backPhoto || analyzing) return;
    setAnalyzing(true);
    setError("");
    try {
      const response = await fetch("/api/analyze-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frontImage: frontPhoto, backImage: backPhoto }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.statusMessage || body.message || "Photo analysis failed. Please try again.");
      const report = body as InspectionReport;
      const low = Math.max(1, Math.min(10, Math.min(report.grade_low, report.grade_high)));
      const high = Math.max(low, Math.min(10, Math.max(report.grade_low, report.grade_high)));
      const entry = {
        name: name.trim() || "Untitled Pokémon card",
        grade: Math.round((low + high) / 2),
        gradeRange: low === high ? String(low) : `${low}–${high}`,
        score: Math.max(0, Math.min(100, report.condition_score)),
        date: "Just now",
        frontImage: frontPhoto,
        backImage: backPhoto,
        report: { ...report, grade_low: low, grade_high: high },
      };
      setResult(entry);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Photo analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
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
          <section className="relative overflow-hidden rounded-[30px] bg-[#143e40] px-6 py-8 text-white sm:px-10 sm:py-11"><div className="absolute -right-14 -top-20 h-64 w-64 rounded-full border border-white/10" /><div className="absolute -right-2 -top-10 h-40 w-40 rounded-full border border-white/10" /><div className="relative max-w-xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#9de8e7]"><Sparkles size={14} /> AI-ASSISTED CARD REVIEW</div><h1 className="text-[34px] font-black leading-[1.04] tracking-[-1.8px] sm:text-[48px]">See your card<br />more clearly.</h1><p className="mt-4 max-w-md text-[15px] leading-6 text-white/75">Upload front and back photos for possible flaw notes and a cautious grade range.</p><button onClick={startNewGrade} className="mt-7 flex h-12 items-center gap-2 rounded-2xl bg-[#23c1c9] px-5 text-sm font-extrabold text-[#103839] shadow-lg shadow-black/10 transition hover:bg-[#50d3d5]"><ScanLine size={18} /> Analyze a card <ChevronRight size={17} /></button></div></section>
          <section className="mt-8"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#899894]">Your collection</p><h2 className="mt-1 text-[23px] font-extrabold tracking-tight">Recently analyzed</h2></div><button onClick={() => setView("collection")} className="text-sm font-bold text-[#119ca5]">See all →</button></div>{cards.length ? <div className="grid gap-3 sm:grid-cols-3">{cards.slice(0, 3).map((card, i) => <CardTile key={`${card.name}-${i}`} card={card} />)}</div> : <p className="rounded-2xl bg-white p-5 text-sm text-[#71817b]">Your analyzed cards will appear here.</p>}</section>
          <section className="mt-7 flex items-center gap-3 rounded-2xl border border-[#e7e4d8] bg-[#efeee5] p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#15aab2]"><ClipboardCheck size={20} /></span><p className="text-[12px] leading-5 text-[#596e69]">AI observations are estimates, not official grades or authentication. Card photos are sent to OpenAI for analysis.</p></section>
        </>}
        {view === "grade" && <section className="mx-auto max-w-3xl">
          <button onClick={() => { setView("home"); setResult(undefined); }} className="mb-5 text-sm font-bold text-[#68817b]">← Back</button>
          {result ? <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(27,65,58,.07)]">
            <div className="bg-[#153f40] px-6 py-6 text-white sm:px-9"><div className="flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#9de8e7]"><Sparkles size={15} /> CARDGAUGE · AI CONDITION REPORT</div><span className="rounded-full border border-white/20 px-3 py-1 text-[10px] font-bold tracking-wider">ESTIMATE</span></div><h1 className="mt-5 text-2xl font-black tracking-tight">{result.name}</h1><p className="mt-1 text-sm text-white/70">AI-assisted visual inspection</p></div>
            <div className="p-5 sm:p-8"><div className="flex flex-col gap-5 rounded-2xl border border-[#e7ece5] bg-[#fafbf8] p-4 sm:flex-row sm:items-center"><div className="flex gap-2">{([['Front', result.frontImage], ['Back', result.backImage]] as const).map(([label, image]) => <div key={label} className="text-center"><div className="h-28 w-[72px] overflow-hidden rounded-xl border border-[#dce8df] bg-[#e7f2eb]">{image && <img src={image} alt={`${result.name} ${label.toLowerCase()} side`} className="h-full w-full object-cover" />}</div><span className="mt-1 block text-[10px] font-bold text-[#81908a]">{label}</span></div>)}</div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#81908a]">Estimated grade range</p><div className="mt-1 flex items-baseline gap-2"><strong className="text-4xl font-black tracking-[-2px] text-[#147e78]">{result.gradeRange}</strong><span className="text-sm font-semibold text-[#6d8078]">/ 10</span></div><div className="mt-3 flex items-center gap-2 text-sm font-bold">Condition score <span className="rounded-lg bg-[#e5f6f0] px-2.5 py-1 text-[#167a70]">{result.score}/100</span></div></div></div>
            <div className="mt-6 rounded-2xl bg-[#f0f5f0] p-4"><h2 className="text-sm font-extrabold">AI overview</h2><p className="mt-1.5 text-sm leading-6 text-[#536b63]">{result.report?.summary}</p></div>
            <div className="mt-6"><h2 className="text-lg font-extrabold">Flaw breakdown</h2><p className="mt-1 text-xs text-[#809089]">Possible issues observed in the uploaded photos</p><div className="mt-3 space-y-3">{categories.map(({ key, title }) => { const category = result.report?.categories[key]; if (!category) return null; return <article key={key} className="rounded-2xl border border-[#e8ece5] bg-white p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-extrabold">{title}</h3><span className={`rounded-full px-3 py-1 text-xs font-bold ${category.rating === "clean" ? "bg-[#e2f5ee] text-[#167a70]" : category.rating === "uncertain" ? "bg-[#f0efe7] text-[#746748]" : "bg-[#fff0e8] text-[#a75636]"}`}>{ratingLabel[category.rating]}</span></div>{category.observations.length ? <ul className="mt-2 space-y-1">{category.observations.map((observation, index) => <li key={index} className="text-sm leading-5 text-[#657872]">• {observation}</li>)}</ul> : <p className="mt-2 text-sm text-[#657872]">No obvious issue noted in these photos.</p>}</article>; })}</div></div>
            <p className="mt-5 rounded-2xl border border-[#e7e4d8] bg-[#f7f5ee] p-4 text-xs leading-5 text-[#657872]">AI can miss subtle defects or mistake glare and print details for damage. Use this as a second opinion only—not official grading, authentication, or an offer of value.</p>
            <div className="mt-5 flex gap-3"><button onClick={saveCard} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#153f40] font-bold text-white"><Check size={17} /> Save report</button><button onClick={startNewGrade} className="rounded-2xl border border-[#dce5df] px-4 font-bold">New</button></div>
            </div>
          </div> : <>
            <div className="text-xs font-bold uppercase tracking-[.16em] text-[#11a3aa]">PHOTO INSPECTION · FRONT + BACK</div><h1 className="mt-2 text-3xl font-black tracking-tight">Add both sides</h1><p className="mt-2 text-sm leading-6 text-[#71817b]">Use bright, even light, avoid glare, and make sure the full card is visible.</p>
            <label className="mt-5 block text-sm font-bold">Card name <span className="font-normal text-[#93a099]">(optional)</span></label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pikachu VMAX" className="mt-2 h-12 w-full rounded-2xl border border-[#e2e8e2] bg-white px-4 text-sm outline-none focus:border-[#13b7c1] sm:max-w-md" />
            <div className="mt-5 grid gap-3 sm:grid-cols-2">{([['Front', frontPhoto, frontInputRef, setFrontPhoto], ['Back', backPhoto, backInputRef, setBackPhoto]] as const).map(([side, image, ref, setImage]) => <div key={side}><input ref={ref} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => { void addPhoto(event.target.files?.[0], side.toLowerCase() as "front" | "back"); }} /><button type="button" onClick={() => ref.current?.click()} className="relative flex min-h-56 w-full items-center justify-center overflow-hidden rounded-[22px] border-2 border-dashed border-[#b8d7d1] bg-[#edf6f1] text-center">{image ? <><img src={image} alt={`${side} side of card`} className="absolute inset-0 h-full w-full object-contain" /><span onClick={(event) => { event.stopPropagation(); setImage(undefined); }} className="absolute right-2 top-2 rounded-full bg-white p-2 text-[#284b48] shadow"><X size={15} /></span><span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#284b48]">{side} ready</span></> : <span className="px-4"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#14aab2] shadow-sm"><Camera size={23} /></span><span className="mt-3 block text-sm font-bold">Take or choose {side.toLowerCase()} photo</span><span className="mt-1 block text-xs text-[#83948d]">JPEG, PNG, or WebP</span></span>}</button></div>)}</div>
            <p className="mt-4 text-xs leading-5 text-[#76867f]">Your two photos will be sent to OpenAI to generate the report. Avoid including people or personal information in the images.</p>
            {error && <div role="alert" className="mt-4 rounded-2xl border border-[#e9c2b0] bg-[#fff1e9] p-4 text-sm leading-5 text-[#8e452d]">{error}</div>}
            <button disabled={!frontPhoto || !backPhoto || analyzing} onClick={() => { void gradeCard(); }} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#153f40] text-sm font-bold text-white shadow-sm transition hover:bg-[#205757] disabled:cursor-not-allowed disabled:opacity-40">{analyzing ? <><LoaderCircle size={17} className="animate-spin" /> Reviewing both photos…</> : <><Sparkles size={17} /> Analyze card photos</>}</button>
            <p className="mt-3 text-center text-xs text-[#8a9891]">AI observations and grades are estimates and can be wrong.</p>
          </>}
        </section>}
        {view === "collection" && <section><button onClick={() => setView("home")} className="mb-5 text-sm font-bold text-[#68817b]">← Back</button><div className="flex items-end justify-between"><div><div className="text-xs font-bold uppercase tracking-[.16em] text-[#11a3aa]">YOUR CARDS</div><h1 className="mt-1 text-3xl font-black tracking-tight">Collection</h1></div><button onClick={startNewGrade} className="grid h-11 w-11 place-items-center rounded-2xl bg-[#153f40] text-white"><Plus size={21} /></button></div>{cards.length ? <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cards.map((card, i) => <CardTile key={`${card.name}-${i}`} card={card} />)}</div> : <div className="mt-8 rounded-3xl bg-white p-10 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#e7f6f1] text-[#13aab2]"><ImagePlus size={28} /></div><h2 className="mt-4 text-xl font-extrabold">Your collection starts here</h2><p className="mt-2 text-sm text-[#71817b]">Analyze your first card to see it here.</p><button onClick={startNewGrade} className="mt-5 rounded-2xl bg-[#153f40] px-5 py-3 text-sm font-bold text-white">Analyze a card</button></div>}</section>}
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e5e5dc] bg-[#fffefa]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"><div className="mx-auto grid h-[66px] max-w-lg grid-cols-3"><NavButton active={view === "home"} label="Home" icon={<Layers3 size={19} />} onClick={() => setView("home")} /><NavButton active={view === "grade"} label="Analyze" icon={<ScanLine size={19} />} onClick={startNewGrade} /><NavButton active={view === "collection"} label="Collection" icon={<ClipboardCheck size={19} />} onClick={() => setView("collection")} /></div></nav>
    </main>
  );
}
function NavButton({ active, label, icon, onClick }: { active: boolean; label: string; icon: ReactNode; onClick: () => void }) { return <button onClick={onClick} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold ${active ? "text-[#0d999f]" : "text-[#87938e]"}`}>{icon}{label}</button>; }
function CardTile({ card }: { card: CardEntry }) { return <article className="flex items-center gap-3 rounded-[22px] border border-[#eeece4] bg-white p-3.5 shadow-[0_3px_14px_rgba(35,66,54,.035)]"><div className="grid h-[68px] w-[52px] shrink-0 place-items-center overflow-hidden rounded-[10px] border border-[#e0e9df] bg-[#e7f2eb] text-[#49a2a0]">{card.frontImage ? <img src={card.frontImage} alt={`${card.name} front`} className="h-full w-full object-cover" /> : <div className="flex flex-col items-center gap-1 text-[#579c96]"><Layers3 size={18} /><span className="text-[7px] font-bold uppercase tracking-wider">Card</span></div>}</div><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold">{card.name}</h3><p className="mt-1 text-xs text-[#8a9891]">Grade estimate {card.gradeRange ?? card.grade} · Score {card.score}</p></div><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e0f5ef] text-lg font-black text-[#167a70]">{card.grade}</div></article>; }
