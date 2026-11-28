import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Scale, ShieldCheck, Swords, Search, BookOpen, Gavel, FileText, Sparkles,
  ArrowUpRight, ChevronRight, Menu, X, Upload, History, Bookmark, Globe2,
  AlertTriangle, CheckCircle2, Library, FileSearch, PanelRight, Plus, ExternalLink,
  Landmark, Clock3, BriefcaseBusiness
} from "lucide-react";
import "./styles.css";

const laws = [
  { short:"BNS", title:"Bharatiya Nyaya Sanhita, 2023", type:"Criminal law", color:"blue", desc:"Substantive offences and punishments", url:"https://www.indiacode.nic.in/" },
  { short:"BNSS", title:"Bharatiya Nagarik Suraksha Sanhita, 2023", type:"Criminal procedure", color:"violet", desc:"Investigation, arrest, bail and trial", url:"https://www.indiacode.nic.in/" },
  { short:"BSA", title:"Bharatiya Sakshya Adhiniyam, 2023", type:"Evidence law", color:"amber", desc:"Relevance, admissibility and proof", url:"https://www.indiacode.nic.in/" },
  { short:"CON", title:"Constitution of India", type:"Constitutional law", color:"green", desc:"Fundamental rights and remedies", url:"https://legislative.gov.in/constitution-of-india/" },
  { short:"CPC", title:"Code of Civil Procedure, 1908", type:"Civil procedure", color:"rose", desc:"Civil suits, interim relief and appeals", url:"https://www.indiacode.nic.in/" },
  { short:"CONTRACT", title:"Indian Contract Act, 1872", type:"Civil & commercial", color:"slate", desc:"Contractual rights and remedies", url:"https://www.indiacode.nic.in/" }
];


const incidentCatalog = {
  Criminal: { icon:"⚖️", desc:"Offences, complaints and criminal procedure", examples:["Assault / physical injury","Theft or snatching","Cheating or fraud","Criminal intimidation / threats","Domestic violence complaint","Breach of trust / misappropriation"] },
  Civil: { icon:"📄", desc:"Disputes, claims and civil remedies", examples:["Money recovery / unpaid dues","Defamation claim","Negligence causing loss","Injunction to stop an act","Breach of agreement","Damages for loss"] },
  Property: { icon:"🏠", desc:"Ownership, possession and property disputes", examples:["Boundary or encroachment dispute","Illegal possession / eviction","Partition among co-owners","Sale deed or title dispute","Rental / landlord-tenant dispute","Property inheritance disagreement"] },
  Family: { icon:"👪", desc:"Marriage, maintenance, custody and family matters", examples:["Divorce or separation","Maintenance claim","Child custody / visitation","Domestic abuse or protection","Dowry-related allegations","Succession among family members"] },
  Commercial: { icon:"💼", desc:"Business, contracts and transactions", examples:["Contract breach","Partnership dispute","Outstanding invoice / payment","Business fraud allegation","Shareholder or director dispute","Non-compete / confidentiality issue"] },
  Consumer: { icon:"🛍️", desc:"Consumer complaints and defective services", examples:["Defective product","Online purchase not delivered","Refund denied","Misleading advertisement","Poor service / deficiency","Unauthorized charge or billing"] },
  Employment: { icon:"🧑‍💼", desc:"Workplace rights and employment disputes", examples:["Wrongful termination","Salary or bonus unpaid","Workplace harassment","Disciplinary action","Employment contract dispute","Non-payment of benefits"] },
  Constitutional: { icon:"🏛️", desc:"Rights, public authorities and remedies", examples:["Fundamental-rights violation","Challenge to government action","Public-service denial","Administrative arbitrariness","Writ / urgent public remedy","Freedom-of-expression dispute"] },
  "Cyber / IT": { icon:"💻", desc:"Digital offences, privacy and online incidents", examples:["UPI / bank cyber-fraud","Phishing link or account takeover","Online harassment / threats","Identity misuse","Social-media impersonation","Data breach or privacy issue"] },
  "Other / Not sure": { icon:"🔎", desc:"Start with a general legal issue", examples:["Unsure which law applies","Multiple types of dispute","Notice received","Police or court process question","Need to assess legal options","Other incident"] }
};
function scenarioStarter(category, example) {
  return `Scenario selected: ${example} (Category: ${category})

Please describe what happened in your own words: who was involved (use roles, not names), what happened and when, what documents or evidence are available, and what outcome you are seeking.`;
}

const reportHeadings = [
  "Executive assessment", "Applicable legislation and sections", "Case-law and landmark precedents",
  "Evidence and fact mapping", "Recommended next steps", "Potential defences", "Conclusion",
  "Relief sought", "Legal issues", "Risk assessment", "Key facts", "Analysis", "Evidence",
  "Procedural steps", "Sources", "Caveats", "Case strategy"
];

function formatLegalReport(raw = "") {
  let text = String(raw).replace(/[\u202f\u00a0]/g, " ").replace(/\r/g, "\n");
  // Normalize legal section symbols into readable text. Models sometimes emit
  // doubled symbols (e.g. "IPC §§ 420") or HTML-escaped variants.
  text = text.replace(/&sect;|&#0*167;|&#x0*a7;/gi, "§");
  text = text.replace(/§{1,2}\s*([\w]+(?:\([^)]*\))?(?:\s*(?:,|\/|and|&)\s*[\w]+(?:\([^)]*\))?)*)/gi, (match, numbers) => {
    const isPlural = /(?:,|\/|\band\b|&)/i.test(numbers);
    return `${isPlural ? "Sections" : "Section"} ${numbers}`;
  });
  // Catch any stray section marks that weren't followed by a parsable number.
  text = text.replace(/§{1,2}/g, "Section");
  // Groq sometimes emits an entire Markdown table as one line, with rows separated by `| |`.
  text = text.split("\n").map(line => {
    if (line.trim().startsWith("|") && line.includes("| |") && !line.includes("\n")) {
      const chunks = line.split(/\|\s*\|/g).map(part => part.trim()).filter(Boolean);
      if (chunks.length >= 3) return chunks.map(part => `| ${part.replace(/^\|+|\|+$/g, "").trim()} |`).join("\n");
    }
    return line;
  }).join("\n");
  text = text.replace(/<br\s*\/?\s*>/gi, "; ").replace(/\n\s*\n\s*\n+/g, "\n\n");
  text = text.split("\n").map(line => {
    const clean = line.trim().replace(/^#+\s*/, "");
    if (reportHeadings.some(h => clean.toLowerCase() === h.toLowerCase())) return `## ${clean}`;
    return line;
  }).join("\n");
  return text.trim();
}

function BookCover({item}) {
  return <div className={`book-cover ${item.color}`}><div className="book-emblem"><Scale size={20}/></div><div className="book-short">{item.short}</div><div className="book-title">{item.title}</div><div className="book-rule"/><div className="book-footer">BARE ACT • INDIA</div></div>;
}

function App() {
  const [mode,setMode] = useState("defensive");
  const [provider,setProvider] = useState("groq");
  const [page,setPage] = useState("workspace");
  const [facts,setFacts] = useState("");
  const [jurisdiction,setJurisdiction] = useState("Karnataka");
  const [incidentDate,setIncidentDate] = useState("");
  const [caseType,setCaseType] = useState("Criminal");
  const [selectedScenario,setSelectedScenario] = useState("");
  const [extraContext,setExtraContext] = useState("");
  const [answer,setAnswer] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [history,setHistory] = useState([]);
  const [mobileNav,setMobileNav] = useState(false);

  const analyse = async () => {
    setError(""); setAnswer("");
    if (facts.trim().length < 30) { setError("Please describe the case in at least 30 characters."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode,provider,facts,jurisdiction,incidentDate,caseType,extraContext})
      });
      const rawResponse = await res.text();
      let data;
      try { data = rawResponse ? JSON.parse(rawResponse) : {}; }
      catch {
        const preview = rawResponse.replace(/\s+/g, " ").slice(0, 180);
        if (/^\s*</i.test(rawResponse) || /<html|<!doctype html/i.test(rawResponse)) {
          throw new Error("NyayaAI received an HTML page instead of a JSON response. This usually means the Netlify function route is not deployed or the function crashed. Redeploy the latest ZIP and check Netlify Functions logs. Response preview: " + preview);
        }
        throw new Error("The server returned an unreadable response (not JSON). Preview: " + preview);
      }
      if (!res.ok) throw new Error(data.error || `Analysis failed (HTTP ${res.status}).`);
      setAnswer(data.answer);
      setHistory(prev => [{mode, facts:facts.slice(0,110), date:new Date().toLocaleString()}, ...prev].slice(0,8));
    } catch(e) { setError(e.message || "Unable to reach NyayaAI. Please try again."); }
    finally { setLoading(false); }
  };

  const nav = [
    {id:"workspace",label:"Case workspace",icon:BriefcaseBusiness},
    {id:"library",label:"Legal library",icon:Library},
    {id:"precedents",label:"Precedent research",icon:Gavel},
    {id:"saved",label:"Research history",icon:History}
  ];

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"open":""}`}>
      <div className="brand"><div className="brand-mark"><Scale size={22}/></div><div><b>nyaya<span>ai</span></b><small>LEGAL INTELLIGENCE</small></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="workspace-chip"><span className="live-dot"/> LAWYER WORKSPACE <ChevronRight size={14}/></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(n=><button key={n.id} className={`nav-item ${page===n.id?"active":""}`} onClick={()=>{setPage(n.id);setMobileNav(false);}}><n.icon size={18}/>{n.label}{n.id==="workspace"&&<span className="nav-pip"/>}</button>)}
      <div className="nav-label library-label">RESEARCH TOOLS</div>
      <button className="nav-item" onClick={()=>setPage("library")}><BookOpen size={18}/>Bare Acts & statutes</button>
      <button className="nav-item" onClick={()=>setPage("precedents")}><Landmark size={18}/>Judgement finder</button>
      <div className="sidebar-bottom"><div className="secure-card"><div className="secure-icon"><ShieldCheck size={17}/></div><b>Private by design</b><p>Keep client details confidential. Avoid entering unnecessary personal identifiers.</p></div><div className="profile"><div className="avatar">LA</div><div><b>Lawyer account</b><small>Personal workspace</small></div><span className="profile-dots">•••</span></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><button className="menu-button" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/> <b>{nav.find(n=>n.id===page)?.label || "Research"}</b></div><div className="top-actions"><span className="status"><i/> AI RESEARCH READY</span><button className="icon-button" title="Research library" onClick={()=>setPage("library")}><Library size={18}/></button><div className="top-avatar">LA</div></div></header>

      {page==="workspace" && <div className="content">
        <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR INDIAN LAW RESEARCH DESK</div><h1>Good research.<br/><em>Stronger arguments.</em></h1><p className="welcome-copy">Analyse facts, discover applicable laws and find relevant precedents — all in one focused workspace.</p></div><div className="welcome-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-scale"><Scale size={54}/></div><span className="art-tag tag-top">ACTS & SECTIONS</span><span className="art-tag tag-bottom">CASE PRECEDENTS</span></div></section>

        <section className="analysis-card">
          <div className="analysis-head"><div><div className="section-kicker">NEW CASE ANALYSIS <span>01 / 03</span></div><h2>How should we examine this case?</h2><p>Enter the facts once. Choose the legal perspective you want to investigate.</p></div><div className="step-icon"><FileSearch size={22}/></div></div>
          <div className="mode-switch">
            <button className={`mode-option defence ${mode==="defensive"?"selected":""}`} onClick={()=>setMode("defensive")}><span className="mode-icon"><ShieldCheck size={21}/></span><span><b>Defensive analysis</b><small>Accused / respondent perspective</small></span>{mode==="defensive"&&<CheckCircle2 className="mode-check" size={18}/>}</button>
            <button className={`mode-option offence ${mode==="offensive"?"selected":""}`} onClick={()=>setMode("offensive")}><span className="mode-icon"><Swords size={21}/></span><span><b>Offensive analysis</b><small>Complainant / claimant perspective</small></span>{mode==="offensive"&&<CheckCircle2 className="mode-check" size={18}/>}</button>
          </div>
          <div className="form-grid">
            <label className="field"><span>AI PROVIDER</span><select value={provider} onChange={e=>setProvider(e.target.value)}><option value="groq">Groq (free tier where available)</option><option value="openai">OpenAI</option><option value="gemini">Google Gemini</option><option value="custom">Custom OpenAI-compatible API</option></select><small>API keys are configured securely on the Netlify server, not in this browser.</small></label>
            <label className="field wide"><span>CASE FACTS <i>*</i></span><textarea value={facts} onChange={e=>setFacts(e.target.value)} placeholder="Describe the incident, allegations, sequence of events, parties' roles and available evidence. You may paste a concise FIR or complaint extract (remove unnecessary personal details)." rows={6}/><small>{facts.length.toLocaleString()} / 18,000 characters</small></label>
            <label className="field"><span>JURISDICTION / STATE</span><select value={jurisdiction} onChange={e=>setJurisdiction(e.target.value)}>{["Karnataka","Maharashtra","Delhi","Tamil Nadu","Telangana","Kerala","Uttar Pradesh","West Bengal","Other / Not sure"].map(x=><option>{x}</option>)}</select></label>
            <label className="field"><span>DATE OF INCIDENT / DISPUTE</span><input type="date" value={incidentDate} onChange={e=>setIncidentDate(e.target.value)}/></label>
            <label className="field"><span>ADDITIONAL CONTEXT <small>OPTIONAL</small></span><input value={extraContext} onChange={e=>setExtraContext(e.target.value)} placeholder="e.g. FIR registered, notice received, matter pending..."/></label>
          </div>
          <section className="incident-picker">
            <div className="picker-heading"><div><span className="picker-eyebrow">CHOOSE A CASE TYPE</span><h3>What kind of matter are you dealing with?</h3><p>Pick a category to see common scenarios. Choose a scenario to add a guided starting prompt to your case facts.</p></div><div className="picker-count">{selectedScenario ? "Scenario selected" : "Choose a category"}</div></div>
            <div className="category-tiles">{Object.entries(incidentCatalog).map(([category,meta])=><button type="button" key={category} className={`category-tile ${caseType===category?"active":""}`} onClick={()=>{setCaseType(category);setSelectedScenario("");}}><span className="category-emoji">{meta.icon}</span><b>{category}</b><small>{meta.desc}</small>{caseType===category&&<span className="category-selected"><CheckCircle2 size={15}/> Selected</span>}</button>)}</div>
            <div className="scenario-area"><div className="scenario-title"><b>Common incidents</b><span>{incidentCatalog[caseType].examples.length} examples for {caseType}</span></div><div className="scenario-cards">{incidentCatalog[caseType].examples.map((example,i)=><button type="button" key={example} className={`scenario-card ${selectedScenario===example?"picked":""}`} onClick={()=>{setSelectedScenario(example);setFacts(scenarioStarter(caseType,example));}}><span className="scenario-number">{String(i+1).padStart(2,"0")}</span><b>{example}</b><span className="scenario-action">Use this example <ChevronRight size={14}/></span></button>)}</div></div>
          </section>
          <div className="analysis-footer"><div className="privacy-note"><ShieldCheck size={16}/> Avoid names, addresses, phone numbers and other identifying client details.</div><button className="analyse-button" onClick={analyse} disabled={loading}>{loading?<><span className="spinner"/> Researching...</>:<>Analyse this case <ArrowUpRight size={17}/></>}</button></div>
          {error&&<div className="error-box"><AlertTriangle size={17}/>{error}</div>}
        </section>

        {loading&&<section className="loading-panel"><div className="loader-orb"><Sparkles/></div><div><b>Researching your case</b><p>Reviewing legal issues, statutory provisions and potentially relevant precedents. This may take a little time.</p></div></section>}
        {answer&&<section className="results-panel"><div className="results-top"><div><div className="section-kicker">RESEARCH REPORT · {mode.toUpperCase()}</div><h2>Your legal research brief</h2></div><button className="outline-button" onClick={()=>window.print()}><FileText size={16}/> Print report</button></div><div className="legal-caveat"><AlertTriangle size={17}/><span>AI-assisted research, not a legal opinion. Independently verify every provision, citation, amendment and source before relying on it in court.</span></div><article className="markdown-report"><ReactMarkdown remarkPlugins={[remarkGfm]}>{formatLegalReport(answer)}</ReactMarkdown></article></section>}

        <section className="quick-links"><div className="section-heading"><div><div className="section-kicker">RESEARCH COLLECTION</div><h2>Start with the law</h2></div><button className="text-link" onClick={()=>setPage("library")}>Explore library <ArrowUpRight size={15}/></button></div><div className="law-grid">{laws.slice(0,4).map((l,i)=><button className="law-card" key={l.short} onClick={()=>setPage("library")}><BookCover item={l}/><div className="law-info"><span>{l.type}</span><b>{l.title}</b><small>Open legal source <ExternalLink size={12}/></small></div></button>)}</div></section>
      </div>}

      {page==="library"&&<div className="content subpage"><div className="eyebrow"><Library size={14}/> LEGAL KNOWLEDGE BASE</div><h1>Indian law <em>library.</em></h1><p className="welcome-copy">A starting collection of core Indian statutes. Open official repositories to verify the current text, amendments and commencement details.</p><div className="library-notice"><AlertTriangle size={18}/><span><b>V1 library status:</b> This is a curated launch index, not yet a licensed, exhaustive database of every Indian Act or commentary. Exact book-page references require a specified edition or uploaded copy.</span></div><div className="law-grid library-grid">{laws.map(l=><a className="law-card" href={l.url} target="_blank" rel="noreferrer" key={l.short}><BookCover item={l}/><div className="law-info"><span>{l.type}</span><b>{l.title}</b><small>Official source / repository <ExternalLink size={12}/></small></div></a>)}</div><div className="source-panel"><h3><Globe2 size={18}/> Trusted research starting points</h3><a href="https://www.indiacode.nic.in/" target="_blank" rel="noreferrer">India Code — Central and state legislation <ExternalLink size={14}/></a><a href="https://www.sci.gov.in/" target="_blank" rel="noreferrer">Supreme Court of India — Judgements and orders <ExternalLink size={14}/></a><a href="https://judgments.ecourts.gov.in/" target="_blank" rel="noreferrer">eCourts — Judgement search <ExternalLink size={14}/></a><a href="https://www.livelaw.in/" target="_blank" rel="noreferrer">LiveLaw — Legal news and case developments <ExternalLink size={14}/></a><a href="https://www.barandbench.com/" target="_blank" rel="noreferrer">Bar & Bench — Legal reporting <ExternalLink size={14}/></a></div></div>}

      {page==="precedents"&&<div className="content subpage"><div className="eyebrow"><Gavel size={14}/> CASE LAW RESEARCH</div><h1>Find the <em>precedent.</em></h1><p className="welcome-copy">Use Case Analysis to identify precedents against your fact pattern. These official and discovery portals are available for independent follow-up.</p><div className="precedent-grid">{[{name:"Supreme Court of India",desc:"Official Supreme Court judgements, orders and cause lists.",url:"https://www.sci.gov.in/"},{name:"eCourts Judgements",desc:"Search judgements across participating Indian courts.",url:"https://judgments.ecourts.gov.in/"},{name:"Indian Kanoon",desc:"Broad legal search and case-law discovery.",url:"https://indiankanoon.org/"},{name:"High Court of Karnataka",desc:"Karnataka High Court website and case information.",url:"https://karnatakajudiciary.kar.nic.in/"}].map(x=><a className="precedent-card" href={x.url} target="_blank" rel="noreferrer"><div className="precedent-icon"><Landmark/></div><b>{x.name}</b><p>{x.desc}</p><span>Visit research portal <ArrowUpRight size={14}/></span></a>)}</div><div className="library-notice"><AlertTriangle size={18}/><span>Always check whether a judgement is still good law, whether it is binding in the relevant court hierarchy, and whether later decisions have distinguished or overruled it.</span></div></div>}

      {page==="saved"&&<div className="content subpage"><div className="eyebrow"><History size={14}/> YOUR RECENT WORK</div><h1>Research <em>history.</em></h1><p className="welcome-copy">Recent analyses from this browser session. V1.0 does not yet sync case files across devices or persist them to a secure account.</p>{history.length===0?<div className="empty-state"><History size={30}/><b>No research reports yet</b><p>Your completed case analyses will appear here during this session.</p><button className="analyse-button" onClick={()=>setPage("workspace")}>Start a case analysis <ChevronRight size={16}/></button></div>:<div className="history-list">{history.map((h,i)=><div className="history-item"><div className="history-icon">{h.mode==="defensive"?<ShieldCheck/>:<Swords/>}</div><div><b>{h.facts}{h.facts.length>=110?"…":""}</b><small>{h.mode.toUpperCase()} · {h.date}</small></div><span className="history-badge">{h.mode}</span></div>)}</div>}</div>}

      <footer className="footer"><span>© 2026 NyayaAI · V1.0</span><span>Built for legal research in India</span><span>AI-assisted · Verify before reliance</span></footer>
    </main>
  </div>
}

createRoot(document.getElementById("root")).render(<App/>);