import { useRef, useState } from "react";
import { Camera, Check, ChevronRight, ClipboardCheck, ImagePlus, Layers3, Plus, ScanLine, Sparkles, Upload, X } from "lucide-react";

type CardEntry = { name: string; grade: number; score: number; date: string; image?: string };
const initialCards: CardEntry[] = [
  { name: "Pikachu · 151", grade: 9, score: 92, date: "Today" },
  { name: "Charizard ex", grade: 8, score: 84, date: "Yesterday" },
  { name: "Mewtwo · Promo", grade: 7, score: 76, date: "Jun 12" },
];
const checks = ["Corners look sharp", "Edges have minimal whitening", "Surface is clean and scratch-free", "Centering looks balanced"];

export default function Index() {
  const [view, setView] = useState<"home" | "grade" | "collection">("home");
  const [cards, setCards] = useState<CardEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem("cardgauge-cards") || "null") || initialCards; } catch { return initialCards; }
  });
  const [photo, setPhoto] = useState<string>();
  const [checked, setChecked] = useState<boolean[]>([true, true, false, true]);
  const [result, setResult] = useState<CardEntry>();
  const [name, setName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const addPhoto = (file?: File) => { if (file) setPhoto(URL.createObjectURL(file)); };
  const gradeCard = () => {
    const score = Math.min(99, 70 + checked.filter(Boolean).length * 6 + (photo ? 5 : 0));
    const entry = { name: name.trim() || "Untitled Pokémon card", grade: Math.max(1, Math.min(10, Math.round(score / 10))), score, date: "Just now", image: photo };
    setResult(entry); setView("grade");
  };
  const saveCard = () => {
    if (!result) return;
    const updated = [result, ...cards]; setCards(updated); localStorage.setItem("cardgauge-cards", JSON.stringify(updated)); setView("collection"); setResult(undefined); setPhoto(undefined); setName("");
  };

  return <main className="min-h-screen bg-[#f7f5ee] text-[#173c3d]">
    <header className="sticky top-0 z-10 border-b border-[#e7e5dc] bg-[#f7f5ee]/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-5xl items-center justify-between px-5">
        <button onClick={() => setView("home")} className="flex items-center gap-2.5" aria-label="CardGauge home"><span className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#13b7c1] text-white shadow-sm"><Layers3 size={22}/></span><span className="text-[19px] font-black tracking-[-.7px]">card<span className="text-[#11aab5]">gauge</span></span></button>
        <button onClick={() => setView("collection")} className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-bold shadow-sm"><Layers3 size={16} className="text-[#11aab5]"/>{cards.length} cards</button>
      </div>
    </header>
    <div className="mx-auto max-w-5xl px-5 pb-28 pt-7 sm:px-8 sm:pt-10">
      {view === "home" && <>
        <section className="relative overflow-hidden rounded-[30px] bg-[#143e40] px-6 py-8 text-white sm:px-10 sm:py-11">
          <div className="absolute -right-14 -top-20 h-64 w-64 rounded-full border border-white/10"/><div className="absolute -right-2 -top-10 h-40 w-40 rounded-full border border-white/10"/>
          <div className="relative max-w-xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#9de8e7]"><Sparkles size={14}/> YOUR POCKET GRADING BUDDY</div><h1 className="text-[34px] font-black leading-[1.04] tracking-[-1.8px] sm:text-[48px]">Every card has<br/>a story. <span className="text-[#57d5d4]">See yours.</span></h1><p className="mt-4 max-w-md text-[15px] leading-6 text-white/75">Get a quick condition check and estimated grade for your Pokémon cards.</p><button onClick={() => {setResult(undefined);setView("grade");}} className="mt-7 flex h-12 items-center gap-2 rounded-2xl bg-[#23c1c9] px-5 text-sm font-extrabold text-[#103839] shadow-lg shadow-black/10 transition hover:bg-[#50d3d5]"><ScanLine size={18}/> Grade a card <ChevronRight size={17}/></button></div>
        </section>
        <section className="mt-8"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#899894]">Your collection</p><h2 className="mt-1 text-[23px] font-extrabold tracking-tight">Recently graded</h2></div><button onClick={() => setView("collection")} className="text-sm font-bold text-[#119ca5]">See all <span aria-hidden>→</span></button></div>
          <div className="grid gap-3 sm:grid-cols-3">{cards.slice(0,3).map((card,i)=><CardTile key={`${card.name}-${i}`} card={card}/>)}</div>
        </section>
        <section className="mt-7 flex items-center gap-3 rounded-2xl border border-[#e7e4d8] bg-[#efeee5] p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#15aab2]"><ClipboardCheck size={20}/></span><p className="text-[12px] leading-5 text-[#596e69]">Your estimate is a helpful guide, not an official grade or authentication. Photo quality and lighting can affect results.</p></section>
      </>}
      {view === "grade" && <section className="mx-auto max-w-2xl">
        <button onClick={() => {setView("home");setResult(undefined);}} className="mb-5 flex items-center gap-1 text-sm font-bold text-[#68817b]">← Back</button>
        {result ? <div className="rounded-[28px] bg-white p-6 shadow-[0_8px_30px_rgba(27,65,58,.07)] sm:p-9"><div className="flex items-start justify-between"><div><div className="text-xs font-bold uppercase tracking-[.16em] text-[#11a3aa]">ESTIMATED RESULT</div><h1 className="mt-2 text-3xl font-black tracking-tight">Looking good!</h1></div><span className="grid h-16 w-16 place-items-center rounded-[20px] bg-[#dcf6f2] text-3xl font-black text-[#137c78]">{result.grade}</span></div><p className="mt-2 text-sm text-[#71817b]">{result.name}</p><div className="mt-7 rounded-2xl bg-[#f2f7f4] p-5"><div className="flex items-center justify-between"><span className="text-sm font-bold">Condition score</span><strong className="text-xl">{result.score}<span className="text-sm text-[#80918a"> / 100</span></strong></div><div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#dce7e1]"><div className="h-full rounded-full bg-[#18b5b8]" style={{width:`${result.score}%`}}/></div><p className="mt-4 text-sm leading-6 text-[#657872]">Based on your checklist{photo ? " and the submitted photo" : ""}. Inspect centering, corners, edges, and surface in bright, even light for the best estimate.</p></div><div className="mt-5 flex gap-3"><button onClick={saveCard} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#153f40] font-bold text-white"><Check size={17}/> Save to collection</button><button onClick={() => {setResult(undefined);setPhoto(undefined);setName("");}} className="rounded-2xl border border-[#dce5df] px-4 font-bold">New</button></div><p className="mt-4 text-center text-xs text-[#8a9891]">Unofficial estimate only — not affiliated with PSA or Pokémon.</p></div> : <>
          <div className="text-xs font-bold uppercase tracking-[.16em] text-[#11a3aa]">CARD CHECK · 01 / 02</div><h1 className="mt-2 text-3xl font-black tracking-tight">Let’s take a closer look</h1><p className="mt-2 text-sm leading-6 text-[#71817b]">Add a clear photo and check what you can see. Your estimate gets better with good lighting.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2"><div><label className="mb-2 block text-sm font-bold">Card name <span className="font-normal text-[#93a099]">(optional)</span></label><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Pikachu VMAX" className="h-12 w-full rounded-2xl border border-[#e2e8e2] bg-white px-4 text-sm outline-none focus:border-[#13b7c1]"/><div className="mt-4"><label className="mb-2 block text-sm font-bold">Card photo</label><input ref={inputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e=>addPhoto(e.target.files?.[0])}/><button onClick={()=>inputRef.current?.click()} className="relative flex min-h-44 w-full items-center justify-center overflow-hidden rounded-[22px] border-2 border-dashed border-[#b8d7d1] bg-[#edf6f1] text-center">{photo?<><img src={photo} alt="Selected card" className="absolute inset-0 h-full w-full object-contain"/><span onClick={e=>{e.stopPropagation();setPhoto(undefined);}} className="absolute right-2 top-2 rounded-full bg-white p-2 text-[#284b48] shadow"><X size={15}/></span></>:<span className="px-4"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#14aab2] shadow-sm"><Camera size={23}/></span><span className="mt-3 block text-sm font-bold">Take a photo or upload</span><span className="mt-1 block text-xs text-[#83948d]">Front of card · bright, even light</span></span>}</button></div></div>
          <div><h2 className="text-sm font-bold">Quick condition checklist</h2><p className="mt-1 text-xs text-[#87958e]">Tap what looks true for your card</p><div className="mt-3 space-y-2">{checks.map((item,i)=><button key={item} onClick={()=>setChecked(checked.map((v,j)=>j===i?!v:v))} className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left text-sm font-medium transition ${checked[i]?"border-[#b8e3dc] bg-[#e7f6f1]":"border-[#e8e9e1] bg-white"}`}><span className={`grid h-5 w-5 place-items-center rounded-md border ${checked[i]?"border-[#13aeb3] bg-[#13aeb3] text-white":"border-[#cbd6cf] bg-white"}`}>{checked[i]&&<Check size={13}/>}</span>{item}</button>)}</div><div className="mt-4 rounded-2xl bg-[#f0efe7] p-3 text-xs leading-5 text-[#657872]">Tip: Check both the front and back edges. Small flaws can be easy to miss!</div></div></div><button onClick={gradeCard} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#153f40] text-sm font-bold text-white shadow-sm transition hover:bg-[#205757]"><Sparkles size={17}/> Get my estimate</button><p className="mt-3 text-center text-xs text-[#8a9891]">This is a collector’s estimate, not professional grading.</p>
        </>}
      </section>}
      {view === "collection" && <section><button onClick={()=>setView("home")} className="mb-5 text-sm font-bold text-[#68817b]">← Back</button><div className="flex items-end justify-between"><div><div className="text-xs font-bold uppercase tracking-[.16em] text-[#11a3aa]">YOUR CARDS</div><h1 className="mt-1 text-3xl font-black tracking-tight">Collection</h1></div><button onClick={()=>{setResult(undefined);setView("grade");}} className="grid h-11 w-11 place-items-center rounded-2xl bg-[#153f40] text-white"><Plus size={21}/></button></div>{cards.length?<div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cards.map((card,i)=><CardTile key={`${card.name}-${i}`} card={card}/>)}</div>:<div className="mt-8 rounded-3xl bg-white p-10 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#e7f6f1] text-[#13aab2]"><ImagePlus size={28}/></div><h2 className="mt-4 text-xl font-extrabold">Your collection starts here</h2><p className="mt-2 text-sm text-[#71817b]">Grade your first card to see it here.</p><button onClick={()=>setView("grade")} className="mt-5 rounded-2xl bg-[#153f40] px-5 py-3 text-sm font-bold text-white">Grade a card</button></div>}</section>}
    </div>
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e5e5dc] bg-[#fffefa]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"><div className="mx-auto grid h-[66px] max-w-lg grid-cols-3"><NavButton active={view==="home"} label="Home" icon={<Layers3 size={19}/>} onClick={()=>setView("home")}/><NavButton active={view==="grade"} label="Grade" icon={<ScanLine size={19}/>} onClick={()=>{setResult(undefined);setView("grade");}}/><NavButton active={view==="collection"} label="Collection" icon={<ClipboardCheck size={19}/>} onClick={()=>setView("collection")}/></div></nav>
  </main>;
}
function NavButton({active,label,icon,onClick}:{active:boolean;label:string;icon:React.ReactNode;onClick:()=>void}){return <button onClick={onClick} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold ${active?"text-[#0d999f]":"text-[#87938e]"}`}>{icon}{label}</button>}
function CardTile({card}:{card:CardEntry}){return <article className="flex items-center gap-3 rounded-[22px] border border-[#eeece4] bg-white p-3.5 shadow-[0_3px_14px_rgba(35,66,54,.035)]"><div className="grid h-[62px] w-[50px] shrink-0 place-items-center overflow-hidden rounded-[10px] border border-[#e0e9df] bg-[#e7f2eb] text-[#49a2a0]">{card.image?<img src={card.image} alt="" className="h-full w-full object-cover"/>:<Layers3 size={22}/>}</div><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold">{card.name}</h3><p className="mt-1 text-xs text-[#8a9891]">{card.date} · Score {card.score}</p></div><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e0f5ef] text-lg font-black text-[#167a70">{card.grade}</div></article>}
