import React, { useState } from "react";
import { supabase, supabaseConfigured } from "./lib/supabase.js";
import ClientsCases from "./ClientsCases.jsx";
import { createRoot } from "react-dom/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Scale, ShieldCheck, Swords, Search, BookOpen, Gavel, FileText, Sparkles,
  ArrowUpRight, ChevronRight, Menu, X, Upload, History, Bookmark, Globe2,
  AlertTriangle, CheckCircle2, Library, FileSearch, PanelRight, Plus, ExternalLink,
  Landmark, Clock3, BriefcaseBusiness, ClipboardCheck, Mic, MicOff, CalendarDays, ListChecks, Wand2, Save, RotateCcw, ChevronDown, Building2, LockKeyhole, Users, LogOut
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

const intakeQuestions = [
  { id:"parties", title:"Who is involved?", prompt:"Describe the parties by role (for example, buyer, seller, landlord, tenant, complainant, respondent). Avoid names unless essential." },
  { id:"events", title:"What happened, in order?", prompt:"Add the key events in chronological order, including approximate dates." },
  { id:"stage", title:"Where does the matter stand now?", prompt:"Is this pre-litigation, at police station, investigation, notice stage, filed in court, hearing, trial, appeal, or another stage?" },
  { id:"goal", title:"What outcome are you seeking?", prompt:"What would a practical resolution look like? What do you want the court, authority, or other party to do?" },
  { id:"evidence", title:"What documents or evidence do you have?", prompt:"List documents, messages, recordings, witnesses, receipts, photographs, orders, or other evidence—and what is still missing." },
  { id:"deadlines", title:"Important dates and deadlines", prompt:"Mention next hearing, notice dates, limitation concerns, deadlines in orders, or dates you are unsure about. Verify exact dates from official documents." },
  { id:"disputes", title:"What facts are disputed or unclear?", prompt:"What does the other side say, what do you disagree with, and what facts need confirmation?" },
  { id:"priorSteps", title:"What has already been done?", prompt:"List notices, complaints, applications, meetings, filings, orders, settlements, or earlier advice already received." }
];
const extraQuestionsByCategory = {
  Criminal:[{id:"criminalPolice",title:"Police / criminal process",prompt:"Was an FIR/complaint registered, any notice or summons received, arrest/bail involved, or investigation underway? Include only what you know."},{id:"criminalWitness",title:"Witnesses and safety concerns",prompt:"Identify witness roles and any immediate safety, retaliation, or evidence-preservation concerns."}],
  Civil:[{id:"civilClaim",title:"Claim amount and basis",prompt:"If there is a money claim or damages, explain how the amount is calculated and what supports it."},{id:"civilNotice",title:"Notice or settlement attempts",prompt:"Were demands, notices, settlement offers, or mediation attempts made? Summarize the outcome."}],
  Property:[{id:"propertyDocs",title:"Property records",prompt:"Which title deeds, tax records, survey/sketches, possession records, or encumbrance details are available?"},{id:"propertyPossession",title:"Possession and site status",prompt:"Who currently possesses/uses the property? Describe any construction, boundary, or access issue."}],
  Family:[{id:"familyChildren",title:"Children / dependants",prompt:"If relevant, mention children/dependants, their needs, current care arrangement, and any safety concerns."},{id:"familyFinancial",title:"Financial circumstances",prompt:"Summarize income, expenses, assets, liabilities, and financial support relevant to the dispute."}],
  Commercial:[{id:"commercialContract",title:"Business documents",prompt:"List contracts, purchase orders, invoices, account statements, partnership records, or company documents relevant to the dispute."},{id:"commercialLoss",title:"Business impact",prompt:"Explain the financial or operational impact and how it is documented."}],
  Consumer:[{id:"consumerPurchase",title:"Purchase / service details",prompt:"What was purchased or promised, when, from whom, and what went wrong?"},{id:"consumerComplaint",title:"Complaint and resolution attempts",prompt:"What complaint was raised, with whom, and what response/refund/replacement was offered?"}],
  Employment:[{id:"employmentTerms",title:"Employment terms",prompt:"Summarize role, contract/policy, joining/termination dates, and relevant HR communications."},{id:"employmentRecords",title:"Work and pay records",prompt:"List payslips, attendance, emails, performance records, complaint records, and amounts claimed."}],
  Constitutional:[{id:"constitutionalAuthority",title:"Authority and decision challenged",prompt:"Identify the public authority, decision/action/omission, and when it occurred."},{id:"constitutionalRepresentation",title:"Representations and responses",prompt:"Were representations, appeals, or complaints submitted? List dates and responses."}],
  "Cyber / IT":[{id:"cyberTransactions",title:"Digital trail",prompt:"List transaction IDs, platforms, timestamps, URLs, device/account access details, and evidence you still have. Do not paste passwords or OTPs."},{id:"cyberReports",title:"Reporting and account protection",prompt:"Was the incident reported to the bank/platform/cybercrime portal/police? Note report numbers and actions taken."}],
  "Other / Not sure":[{id:"otherDocuments",title:"Relevant records",prompt:"What paperwork, messages, notices, or official records relate to the issue?"},{id:"otherUrgency",title:"Urgency or immediate concern",prompt:"Is there any urgent deadline, ongoing harm, or immediate action you are concerned about?"}]
};
function tasksFromReport(report){
  const lines = String(report || "").split(/\n/).map(line=>line.trim());
  const candidates = lines.filter(line=>/^[-*]\s+(?:\[\s*\]|\[x\])?/.test(line) || /^\d+[.)]\s+/.test(line));
  return candidates.map((line,i)=>({id:`task-${Date.now()}-${i}`,text:line.replace(/^[-*]\s+(?:\[\s*\]|\[x\])?/,"").replace(/^\d+[.)]\s+/,"").trim(),done:false})).filter(t=>t.text.length>5).slice(0,12);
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

function AuthScreen(){
  const [tab,setTab]=useState("login"); const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [firmName,setFirmName]=useState(""); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState("");
  const submit=async(e)=>{e.preventDefault();setBusy(true);setError("");setMessage("");try{
    if(tab==="signup"){const {error}=await supabase.auth.signUp({email,password,options:{data:{full_name:"",organization_name:firmName}}});if(error)throw error;setMessage("Account created. If email confirmation is enabled, verify your email before signing in.");setTab("login");}
    else if(tab==="reset"){const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});if(error)throw error;setMessage("Password reset instructions have been sent if this email is registered.");}
    else {const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;}
  }catch(err){setError(err.message||"Authentication request failed.");}finally{setBusy(false);}};
  return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><div className="brand-mark"><Scale size={24}/></div><div><b>nyaya<span>ai</span></b><small>LEGAL INTELLIGENCE</small></div></div><div className="auth-intro"><div className="eyebrow"><ShieldCheck size={14}/> SECURE WORKSPACE</div><h1>{tab==="signup"?"Create your account":tab==="reset"?"Reset password":"Welcome back."}</h1><p>{tab==="signup"?"Start a private legal workspace for your firm.":tab==="reset"?"Enter your email to receive password reset instructions.":"Sign in to continue to your cases and research."}</p></div><form onSubmit={submit} className="auth-form"><label className="field"><span>EMAIL ADDRESS</span><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>{tab!=="reset"&&<label className="field"><span>PASSWORD</span><input type="password" required minLength={8} autoComplete={tab==="signup"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>}{tab==="signup"&&<label className="field"><span>LAW FIRM / ORGANIZATION NAME</span><input value={firmName} required onChange={e=>setFirmName(e.target.value)} placeholder="Your firm name"/></label>}<button className="auth-submit" disabled={busy}>{busy?"Please wait…":tab==="signup"?"Create account":tab==="reset"?"Send reset link":"Sign in"}<ArrowUpRight size={17}/></button>{error&&<div className="auth-message error">{error}</div>}{message&&<div className="auth-message success">{message}</div>}</form><div className="auth-switch">{tab==="login"?<>New to NyayaAI? <button onClick={()=>{setTab("signup");setMessage("");setError("");}}>Create account</button><button className="forgot-link" onClick={()=>{setTab("reset");setMessage("");setError("");}}>Forgot password?</button></>:<button onClick={()=>{setTab("login");setMessage("");setError("");}}>Back to sign in</button>}</div><div className="auth-foot"><LockKeyhole size={13}/> Credentials are handled by Supabase Auth. AI provider keys remain server-side.</div></div></div>;
}
function OrganizationSetup({user,onCreated,error:authError}){
  const [name,setName]=useState(user.user_metadata?.organization_name||""); const [busy,setBusy]=useState(false); const [error,setError]=useState(authError||"");
  const create=async(e)=>{e.preventDefault();setBusy(true);setError("");try{const {data:org,error:orgErr}=await supabase.from("organizations").insert({name:name.trim(),owner_user_id:user.id}).select("id,name").single();if(orgErr)throw orgErr;onCreated({id:org.id,name:org.name,role:"firm_admin"});}catch(err){setError(err.message||"Could not create organization.");}finally{setBusy(false);}};
  return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><div className="brand-mark"><Scale size={24}/></div><div><b>nyaya<span>ai</span></b><small>LEGAL INTELLIGENCE</small></div></div><div className="auth-intro"><div className="eyebrow"><Building2 size={14}/> WORKSPACE SETUP</div><h1>Set up your firm.</h1><p>Create an organization to securely group your cases and team members.</p></div><form className="auth-form" onSubmit={create}><label className="field"><span>LAW FIRM / ORGANIZATION NAME</span><input required value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Rao & Associates"/></label><button className="auth-submit" disabled={busy}>{busy?"Creating workspace…":"Create workspace"}<ArrowUpRight size={17}/></button>{error&&<div className="auth-message error">{error}</div>}</form><button className="auth-switch signout-switch" onClick={()=>supabase.auth.signOut()}>Sign out</button><div className="auth-foot"><LockKeyhole size={13}/> Your organization membership is protected by database policies.</div></div></div>;
}
function SetupScreen(){return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><div className="brand-mark"><Scale size={24}/></div><div><b>nyaya<span>ai</span></b><small>LEGAL INTELLIGENCE</small></div></div><div className="auth-intro"><h1>Connect your database.</h1><p>Set up Supabase and add the two public frontend environment variables before starting Phase 1.</p></div><div className="setup-steps"><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code><p>Copy <b>.env.example</b> to <b>.env.local</b>, fill in your Supabase project URL and publishable/anon key, then restart the dev server.</p></div><div className="auth-foot"><LockKeyhole size={13}/> Do not place the service-role key in frontend environment variables.</div></div></div>}


function App() {
  const [authSession,setAuthSession] = useState(null);
  const [authLoading,setAuthLoading] = useState(true);
  const [orgContext,setOrgContext] = useState(null);
  const [orgLoading,setOrgLoading] = useState(false);
  const [authError,setAuthError] = useState("");
  React.useEffect(()=>{
    if(!supabaseConfigured){setAuthLoading(false);return;}
    supabase.auth.getSession().then(({data})=>{setAuthSession(data.session||null);setAuthLoading(false);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setAuthSession(session||null);setOrgContext(null);});
    return ()=>subscription.unsubscribe();
  },[]);
  React.useEffect(()=>{
    if(!authSession){setOrgContext(null);return;}
    setOrgLoading(true);setAuthError("");
    supabase.from("organization_members").select("organization_id, role, organizations(id,name)").eq("user_id",authSession.user.id).limit(1).maybeSingle()
      .then(({data,error})=>{if(error){setAuthError(error.message);setOrgContext(null);}else if(data){setOrgContext({id:data.organization_id,name:data.organizations?.name,role:data.role});}else setOrgContext(null);setOrgLoading(false);});
  },[authSession]);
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
  const [workspaceMenuOpen,setWorkspaceMenuOpen] = useState(false);
  const [profileMenuOpen,setProfileMenuOpen] = useState(false);
  const [profileDialogOpen,setProfileDialogOpen] = useState(false);
  const [progressCases,setProgressCases] = useState([]);
  const [progressCaseId,setProgressCaseId] = useState("");
  const [progressLoadedCaseId,setProgressLoadedCaseId] = useState("");
  const [progressLoading,setProgressLoading] = useState(false);
  const [progressSaveStatus,setProgressSaveStatus] = useState("Select a case to begin.");
  const [progressTitle,setProgressTitle] = useState("");
  const [progressCategory,setProgressCategory] = useState("Criminal");
  const [progressJurisdiction,setProgressJurisdiction] = useState("Karnataka");
  const [progressFacts,setProgressFacts] = useState("");
  const [progressAnswers,setProgressAnswers] = useState({});
  const [hearingNotes,setHearingNotes] = useState("");
  const [hearingUpdates,setHearingUpdates] = useState([]);
  const [progressTasks,setProgressTasks] = useState([]);
  const [progressReport,setProgressReport] = useState("");
  const [progressBusy,setProgressBusy] = useState(false);
  const [progressError,setProgressError] = useState("");
  const [listening,setListening] = useState(false);
  const activeQuestionnaire = [...intakeQuestions,...(extraQuestionsByCategory[progressCategory] || [])];
  const answeredCount = activeQuestionnaire.filter(q=>(progressAnswers[q.id] || "").trim()).length;
  const questionnairePct = Math.round(answeredCount/activeQuestionnaire.length*100);
  const progressionFacts = [progressFacts, ...activeQuestionnaire.filter(q=>(progressAnswers[q.id]||"").trim()).map(q=>`${q.title}: ${progressAnswers[q.id]}`)].filter(Boolean).join("\n\n");

  React.useEffect(()=>{
    if(!orgContext?.id || page!=="progression") return;
    let cancelled=false;
    (async()=>{
      setProgressLoading(true); setProgressError(""); setProgressSaveStatus("Loading your cases…");
      const {data,error:caseError}=await supabase.from("cases").select("id,case_title,case_type,jurisdiction,summary,status,clients(display_name)").eq("organization_id",orgContext.id).order("created_at",{ascending:false});
      if(cancelled)return;
      if(caseError){setProgressError(caseError.message);setProgressSaveStatus("Could not load cases.");setProgressLoading(false);return;}
      const rows=(data||[]).filter(c=>c.status!=="archived"); setProgressCases(rows);
      if(!rows.length){setProgressCaseId("");setProgressLoadedCaseId("");setProgressSaveStatus("Create a case first in Cases.");setProgressLoading(false);return;}
      if(!rows.some(c=>c.id===progressCaseId)) setProgressCaseId(rows[0].id);
      setProgressLoading(false);
    })();
    return ()=>{cancelled=true;};
  },[orgContext?.id,page]);


  React.useEffect(()=>{
    if(!progressCaseId || !orgContext?.id || page!=="progression") return;
    let cancelled=false;
    (async()=>{
      setProgressLoadedCaseId("");setProgressLoading(true);setProgressSaveStatus("Loading saved case progression…");setProgressError("");setHearingNotes("");setProgressReport("");
      const [profileRes,updatesRes,tasksRes]=await Promise.all([
        supabase.from("case_progression_profiles").select("title,category,jurisdiction,initial_summary,questionnaire,updated_at").eq("case_id",progressCaseId).eq("organization_id",orgContext.id).maybeSingle(),
        supabase.from("case_hearing_updates").select("id,hearing_notes,ai_summary,created_at").eq("case_id",progressCaseId).eq("organization_id",orgContext.id).order("created_at",{ascending:false}),
        supabase.from("case_progression_tasks").select("id,hearing_update_id,task_text,completed,created_at").eq("case_id",progressCaseId).eq("organization_id",orgContext.id).order("created_at",{ascending:false})
      ]);
      if(cancelled)return;
      const loadError=profileRes.error||updatesRes.error||tasksRes.error;
      if(loadError){setProgressError(loadError.message);setProgressSaveStatus("Could not load saved progression.");setProgressLoading(false);return;}
      const selected=progressCases.find(c=>c.id===progressCaseId);
      const profile=profileRes.data||{};
      setProgressTitle(profile.title||selected?.case_title||"");setProgressCategory(profile.category||selected?.case_type||"Criminal");setProgressJurisdiction(profile.jurisdiction||selected?.jurisdiction||"Karnataka");setProgressFacts(profile.initial_summary||selected?.summary||"");setProgressAnswers(profile.questionnaire||{});
      const updates=(updatesRes.data||[]).map(u=>({id:u.id,date:u.created_at,notes:u.hearing_notes,summary:u.ai_summary}));setHearingUpdates(updates);
      setProgressTasks((tasksRes.data||[]).map(t=>({id:t.id,hearingUpdateId:t.hearing_update_id,text:t.task_text,done:t.completed,createdAt:t.created_at})));
      setProgressReport(updates[0]?.summary||"");setProgressLoadedCaseId(progressCaseId);setProgressSaveStatus("Saved to Supabase · Autosave ready");setProgressLoading(false);
    })();
    return ()=>{cancelled=true;};
  },[progressCaseId,orgContext?.id,page,progressCases]);


  React.useEffect(()=>{
    if(!progressCaseId || progressLoadedCaseId!==progressCaseId || progressLoading || page!=="progression") return;
    setProgressSaveStatus("Saving…");
    const timer=setTimeout(async()=>{
      const payload={case_id:progressCaseId,organization_id:orgContext.id,title:progressTitle,category:progressCategory,jurisdiction:progressJurisdiction,initial_summary:progressFacts,questionnaire:progressAnswers,updated_by:authSession.user.id};
      const {error:saveError}=await supabase.from("case_progression_profiles").upsert(payload,{onConflict:"case_id"});
      setProgressSaveStatus(saveError?`Save failed: ${saveError.message}`:"Saved to Supabase · Autosave complete");
      if(saveError)setProgressError(saveError.message);
    },700);
    return ()=>clearTimeout(timer);
  },[progressCaseId,progressLoadedCaseId,progressLoading,page,progressTitle,progressCategory,progressJurisdiction,progressFacts,progressAnswers,orgContext?.id,authSession?.user?.id]);

  const runHearingFollowup = async () => {
    setProgressError("");
    if (hearingNotes.trim().length<20) { setProgressError("Add at least a short hearing update (20 characters or more) before analysis."); return; }
    setProgressBusy(true);
    try {
      const {data:{session}}=await supabase.auth.getSession(); if(!session) throw new Error("Your session has expired. Please sign in again."); const res=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({taskType:"hearing_followup",provider,mode,caseType:progressCategory,jurisdiction:progressJurisdiction,incidentDate,extraContext,caseTitle:progressTitle,caseFacts:progressionFacts,hearingUpdate:hearingNotes,previousUpdates:hearingUpdates.slice(0,3).map(u=>u.summary||u.notes),facts:`CASE CONTEXT:
${progressionFacts}

TODAY’S HEARING UPDATE:
${hearingNotes}`})});
      const raw=await res.text(); let data; try{data=raw?JSON.parse(raw):{};}catch{throw new Error(`Server returned an unreadable response (HTTP ${res.status}). ${raw.slice(0,180)}`);}
      if(!res.ok)throw new Error(data.error||`Hearing follow-up failed (HTTP ${res.status}).`);
      const {data:storedUpdate,error:storeUpdateError}=await supabase.from("case_hearing_updates").insert({case_id:progressCaseId,organization_id:orgContext.id,hearing_notes:hearingNotes,ai_summary:data.answer,created_by:authSession.user.id}).select("id,hearing_notes,ai_summary,created_at").single();
      if(storeUpdateError) throw new Error(`AI analysis completed, but the hearing record could not be saved: ${storeUpdateError.message}`);
      const extractedTasks=tasksFromReport(data.answer);
      let storedTasks=[];
      if(extractedTasks.length){
        const taskPayload=extractedTasks.map(t=>({case_id:progressCaseId,organization_id:orgContext.id,hearing_update_id:storedUpdate.id,task_text:t.text,completed:false,created_by:authSession.user.id}));
        const {data:taskRows,error:taskInsertError}=await supabase.from("case_progression_tasks").insert(taskPayload).select("id,hearing_update_id,task_text,completed,created_at");
        if(taskInsertError) throw new Error(`Hearing update saved, but checklist tasks failed to save: ${taskInsertError.message}`);
        storedTasks=taskRows||[];
      }
      const update={id:storedUpdate.id,date:storedUpdate.created_at,notes:storedUpdate.hearing_notes,summary:storedUpdate.ai_summary};
      setHearingUpdates(prev=>[update,...prev]); setProgressReport(data.answer); setProgressTasks(prev=>[...storedTasks.map(t=>({id:t.id,hearingUpdateId:t.hearing_update_id,text:t.task_text,done:t.completed,createdAt:t.created_at})),...prev]); setHearingNotes(""); setProgressSaveStatus("Hearing update and analysis saved to Supabase");
    }catch(err){setProgressError(err.message||"Could not analyse the hearing update.");}
    finally{setProgressBusy(false);}
  };

  const startDictation = () => {
    const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SpeechRecognition){setProgressError("Voice-to-text is not supported in this browser. Try Chrome or type your hearing notes.");return;}
    setProgressError(""); const recognition=new SpeechRecognition(); recognition.lang="en-IN"; recognition.continuous=true; recognition.interimResults=true;
    recognition.onresult=(event)=>{let finalText="";for(let i=event.resultIndex;i<event.results.length;i++){if(event.results[i].isFinal)finalText+=event.results[i][0].transcript;}if(finalText)setHearingNotes(prev=>`${prev}${prev?" ":""}${finalText.trim()}`);};
    recognition.onerror=(event)=>{setListening(false);setProgressError(`Voice input stopped (${event.error}). You can continue by typing.`);};
    recognition.onend=()=>setListening(false); recognition.start(); setListening(true); window.__nyayaRecognition=recognition;
  };
  const stopDictation=()=>{window.__nyayaRecognition?.stop();setListening(false);};
  const resetProgression=async()=>{if(!progressCaseId||!window.confirm("Reset the questionnaire answers and case summary for this case? Hearing history and action tasks will be kept."))return;const selected=progressCases.find(c=>c.id===progressCaseId);setProgressTitle(selected?.case_title||progressTitle);setProgressCategory(selected?.case_type||"Criminal");setProgressJurisdiction(selected?.jurisdiction||"Karnataka");setProgressFacts("");setProgressAnswers({});setHearingNotes("");setProgressSaveStatus("Resetting questionnaire…");const {error:upsertError}=await supabase.from("case_progression_profiles").upsert({case_id:progressCaseId,organization_id:orgContext.id,title:selected?.case_title||progressTitle,category:selected?.case_type||"Criminal",jurisdiction:selected?.jurisdiction||"Karnataka",initial_summary:"",questionnaire:{},updated_by:authSession.user.id},{onConflict:"case_id"});if(upsertError){setProgressError(upsertError.message);setProgressSaveStatus("Reset save failed.");}else setProgressSaveStatus("Questionnaire reset · hearing history and tasks retained");};

  const analyse = async () => {
    setError(""); setAnswer("");
    if (facts.trim().length < 30) { setError("Please describe the case in at least 30 characters."); return; }
    setLoading(true);
    try {
      const {data:{session}}=await supabase.auth.getSession(); if(!session) throw new Error("Your session has expired. Please sign in again.");
      const res = await fetch("/api/analyze", {
        method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${session.access_token}`},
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
    {id:"clients",label:"Clients",icon:Users},
    {id:"cases",label:"Cases",icon:FileText},
    {id:"progression",label:"Move case forward",icon:ClipboardCheck},
    {id:"library",label:"Legal library",icon:Library},
    {id:"precedents",label:"Precedent research",icon:Gavel},
    {id:"saved",label:"Research history",icon:History}
  ];

  if(!supabaseConfigured) return <SetupScreen/>;
  if(authLoading) return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><Scale size={28}/><b>nyaya<span>ai</span></b></div><p>Checking your secure session…</p></div></div>;
  if(!authSession) return <AuthScreen/>;
  if(orgLoading) return <div className="auth-screen"><div className="auth-card"><p>Loading your workspace…</p></div></div>;
  if(!orgContext) return <OrganizationSetup user={authSession.user} onCreated={setOrgContext} error={authError}/>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"open":""}`}>
      <div className="brand"><div className="brand-mark"><Scale size={22}/></div><div><b>nyaya<span>ai</span></b><small>LEGAL INTELLIGENCE</small></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="workspace-switcher-wrap"><button type="button" className="workspace-chip workspace-chip-button" title="Return to workspace home" aria-label="Return to workspace home" onClick={()=>{setPage("workspace");setMobileNav(false);setWorkspaceMenuOpen(false);}}><span className="live-dot"/> LAWYER WORKSPACE <ChevronRight size={14}/></button><button type="button" className="workspace-menu-toggle" aria-label="Workspace options" title="Workspace options" onClick={()=>setWorkspaceMenuOpen(v=>!v)}><ChevronRight size={14}/></button>{workspaceMenuOpen&&<div className="workspace-dropdown"><button type="button" onClick={()=>{setPage("workspace");setMobileNav(false);setWorkspaceMenuOpen(false);}}>Go to workspace home</button><span>{orgContext?.name||"Current organization"}</span></div>}</div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(n=><button key={n.id} className={`nav-item ${page===n.id?"active":""}`} onClick={()=>{setPage(n.id);setMobileNav(false);}}><n.icon size={18}/>{n.label}{n.id==="workspace"&&<span className="nav-pip"/>}</button>)}
      <div className="nav-label library-label">RESEARCH TOOLS</div>
      <button className="nav-item" onClick={()=>setPage("library")}><BookOpen size={18}/>Bare Acts & statutes</button>
      <button className="nav-item" onClick={()=>setPage("precedents")}><Landmark size={18}/>Judgement finder</button>
      <div className="sidebar-bottom"><div className="secure-card"><div className="secure-icon"><ShieldCheck size={17}/></div><b>Private by design</b><p>Keep client details confidential. Avoid entering unnecessary personal identifiers.</p></div><div className="profile"><div className="avatar">{(authSession.user.email||"U").slice(0,1).toUpperCase()}</div><div><b>{authSession.user.email||"Signed in"}</b><small>{orgContext?.name||"Organization"} · {orgContext?.role||"member"}</small></div><button className="logout-button" title="Log out of Nyaya AI" onClick={()=>supabase.auth.signOut()}><LogOut size={15}/> Log out</button></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><button className="menu-button" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb"><button type="button" className="breadcrumb-home" onClick={()=>setPage("workspace")} title="Return to workspace home">Workspace</button> <ChevronRight size={14}/> <b>{nav.find(n=>n.id===page)?.label || "Research"}</b></div><div className="top-actions"><span className="status"><i/> AI RESEARCH READY</span><button className="icon-button" title="Research library" onClick={()=>setPage("library")}><Library size={18}/></button><div className="profile-menu-wrap"><button type="button" className="top-avatar profile-avatar-button" title="Account menu" aria-label="Open account menu" aria-expanded={profileMenuOpen} onClick={()=>setProfileMenuOpen(v=>!v)}>LA</button>{profileMenuOpen&&<div className="account-dropdown"><button type="button" onClick={()=>{setProfileMenuOpen(false);setProfileDialogOpen(true);}}><Users size={15}/> Profile</button><button type="button" onClick={()=>{setPage("workspace");setProfileMenuOpen(false);setMobileNav(false);}}><BriefcaseBusiness size={15}/> Workspace</button><button type="button" className="account-logout" onClick={()=>supabase.auth.signOut()}><LogOut size={15}/> Logout</button></div>}</div></div></header>
      {profileDialogOpen&&<div className="profile-modal-backdrop" onClick={()=>setProfileDialogOpen(false)}><section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title" onClick={e=>e.stopPropagation()}><div className="profile-modal-head"><div className="top-avatar profile-modal-avatar">LA</div><div><h2 id="profile-modal-title">Profile</h2><p>Signed-in account details</p></div><button type="button" className="profile-modal-close" aria-label="Close profile" onClick={()=>setProfileDialogOpen(false)}><X size={17}/></button></div><div className="profile-modal-details"><div><small>Email</small><b>{authSession.user.email||"Not available"}</b></div><div><small>Organization</small><b>{orgContext?.name||"Not set"}</b></div><div><small>Role</small><b>{orgContext?.role||"Member"}</b></div></div><button type="button" className="profile-modal-done" onClick={()=>setProfileDialogOpen(false)}>Close</button></section></div>}

      {page==="workspace" && <div className="content">
        <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR INDIAN LAW RESEARCH DESK</div><h1>Good research.<br/><em>Stronger arguments.</em></h1><p className="welcome-copy">Analyse facts, discover applicable laws and find relevant precedents — all in one focused workspace.</p></div><div className="welcome-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-scale"><Scale size={54}/></div><span className="art-tag tag-top">ACTS & SECTIONS</span><span className="art-tag tag-bottom">CASE PRECEDENTS</span></div></section>
        <section className="progression-cta" role="button" tabIndex={0} onClick={()=>{if(facts.trim()){setProgressFacts(facts);setProgressCategory(caseType);setProgressJurisdiction(jurisdiction);if(selectedScenario)setProgressTitle(selectedScenario);}setPage("progression");}} onKeyDown={e=>{if(e.key==="Enter"){if(facts.trim()){setProgressFacts(facts);setProgressCategory(caseType);setProgressJurisdiction(jurisdiction);if(selectedScenario)setProgressTitle(selectedScenario);}setPage("progression");}}}><div className="progression-cta-icon"><ClipboardCheck size={23}/></div><div className="progression-cta-copy"><span className="section-kicker">CASE MANAGEMENT</span><h3>Move my case forward</h3><p>Resume your case questions, record today's hearing, and get a next-step plan with a materials checklist.</p></div><span className="progression-cta-go"><ArrowUpRight size={18}/></span></section>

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

      {page==="progression"&&<div className="content subpage progression-page">
  <div className="eyebrow"><ClipboardCheck size={14}/> CASE MANAGEMENT WORKSPACE</div><h1>Move your case <em>forward.</em></h1><p className="welcome-copy">Select a saved case to continue its questionnaire, record hearings and keep next-step plans together in Supabase. Questionnaire answers autosave; hearing notes are saved when analysed.</p>
  <div className="progression-toolbar"><div className="saved-indicator"><Save size={15}/> {progressSaveStatus}</div><button className="progress-reset" onClick={resetProgression} disabled={!progressCaseId||progressLoading}><RotateCcw size={14}/> Reset questionnaire</button></div>
  <div className="progression-case-card"><label className="field"><span>SELECT EXISTING CASE</span><select value={progressCaseId} disabled={progressLoading||progressCases.length===0} onChange={e=>{setProgressCaseId(e.target.value);setProgressLoadedCaseId("");}}><option value="">{progressCases.length?"Choose a case…":"No cases available — create one in Cases first"}</option>{progressCases.map(c=><option key={c.id} value={c.id}>{c.case_title}{c.case_number?` · ${c.case_number}`:""}{c.clients?.display_name?` — ${c.clients.display_name}`:""}</option>)}</select></label>{progressLoading&&<div className="cc-notice">Loading saved case information…</div>}{progressCaseId&&progressLoadedCaseId===progressCaseId&&<div className="saved-indicator"><Save size={14}/> Case progression loaded from database</div>}<div className="progression-case-head"><div><span className="section-kicker">CASE PROFILE</span><h2>{progressTitle.trim()||"Untitled case"}</h2><p>Case profile and questionnaire progress</p></div><div className="progress-ring" style={{"--progress":`${questionnairePct}%`}}><b>{questionnairePct}%</b><small>complete</small></div></div>
    <div className="progression-profile-grid"><label className="field"><span>CASE / MATTER NAME</span><input disabled={!progressCaseId||progressLoading} value={progressTitle} onChange={e=>setProgressTitle(e.target.value)} placeholder="e.g. Property possession matter"/></label><label className="field"><span>CASE CATEGORY</span><select disabled={!progressCaseId||progressLoading} value={progressCategory} onChange={e=>{setProgressCategory(e.target.value);}}>{Object.keys(incidentCatalog).map(c=><option key={c}>{c}</option>)}</select></label><label className="field"><span>JURISDICTION</span><select disabled={!progressCaseId||progressLoading} value={progressJurisdiction} onChange={e=>setProgressJurisdiction(e.target.value)}>{["Karnataka","Maharashtra","Delhi","Tamil Nadu","Telangana","Kerala","Uttar Pradesh","West Bengal","Other / Not sure"].map(x=><option key={x}>{x}</option>)}</select></label></div>
    <label className="field progression-field"><span>INITIAL CASE SUMMARY <small>OPTIONAL</small></span><textarea disabled={!progressCaseId||progressLoading} value={progressFacts} onChange={e=>setProgressFacts(e.target.value)} rows={3} placeholder="Briefly describe the case to carry into follow-up analysis..."/></label>
  </div>
  {!progressCaseId&&<div className="cc-notice">To use Case Progression, create a case first under <b>Cases</b>, then select it here. Your progression records will be saved against that case.</div>}
  <section className="progression-section"><div className="progression-section-head"><div><span className="section-kicker">STEP 01 · CONTINUE INTAKE</span><h2>Case questionnaire</h2><p>Only answer what you know. Unanswered items can be completed later.</p></div><div className="progress-mini"><b>{answeredCount}/{activeQuestionnaire.length}</b><span>answered</span></div></div><div className="progress-bar"><span style={{width:`${questionnairePct}%`}}/></div><div className="question-grid">{activeQuestionnaire.map((q,i)=><label className={`question-card ${progressAnswers[q.id]?.trim()?"answered":""}`} key={q.id}><div className="question-card-top"><span className="question-index">{String(i+1).padStart(2,"0")}</span>{progressAnswers[q.id]?.trim()&&<CheckCircle2 size={16} className="question-check"/>}</div><b>{q.title}</b><small>{q.prompt}</small><textarea rows={3} disabled={!progressCaseId||progressLoading} value={progressAnswers[q.id]||""} onChange={e=>setProgressAnswers(prev=>({...prev,[q.id]:e.target.value}))} placeholder="Your answer (optional)"/></label>)}</div></section>
  <section className="progression-section hearing-section"><div className="progression-section-head"><div><span className="section-kicker">STEP 02 · HEARING UPDATE</span><h2>What happened in court today?</h2><p>Dictate or type what you heard. Review your notes before sending them for AI analysis.</p></div></div><div className="hearing-input-card"><div className="voice-helper"><div className={`voice-icon ${listening?"active":""}`}><Mic size={22}/></div><div><b>{listening?"Listening… speak naturally":"Record a hearing update"}</b><small>Voice dictation uses your browser's speech recognition. Support varies by browser and device.</small></div><button className={`voice-button ${listening?"recording":""}`} onClick={listening?stopDictation:startDictation}>{listening?<><MicOff size={16}/> Stop dictation</>:<><Mic size={16}/> Start voice input</>}</button></div><textarea className="hearing-notes" rows={6} disabled={!progressCaseId||progressLoading} value={hearingNotes} onChange={e=>setHearingNotes(e.target.value)} placeholder="Example: The judge asked the respondent to file objections. Our counsel requested time to review the documents. The next date was given, but I need to confirm the exact date from the order sheet…"/><div className="hearing-actions"><span className="privacy-note"><ShieldCheck size={15}/> Avoid recording other people's private conversations without permission. Confirm transcription before analysis.</span><button className="analyse-button" onClick={runHearingFollowup} disabled={progressBusy||!progressCaseId||progressLoading}>{progressBusy?<><span className="spinner"/> Analysing update…</>:<>Analyse hearing & recommend next steps <Wand2 size={16}/></>}</button></div>{progressError&&<div className="error-box"><AlertTriangle size={16}/>{progressError}</div>}</div></section>
  {progressReport&&<section className="progression-section"><div className="progression-section-head"><div><span className="section-kicker">STEP 03 · NEXT-STEP PLAN</span><h2>Recommended actions & materials</h2><p>AI suggestions based on your case notes and hearing update. Verify deadlines and directions against the official order. Saved to your selected case.</p></div></div><article className="markdown-report progression-report"><ReactMarkdown remarkPlugins={[remarkGfm]}>{formatLegalReport(progressReport)}</ReactMarkdown></article>{progressTasks.length>0&&<div className="task-board"><div className="task-board-head"><ListChecks size={18}/><h3>Action checklist</h3><span>{progressTasks.filter(t=>t.done).length}/{progressTasks.length} done</span></div>{progressTasks.map(task=><label key={task.id} className={`task-row ${task.done?"done":""}`}><input type="checkbox" checked={task.done} onChange={async e=>{const nextDone=e.target.checked;setProgressTasks(prev=>prev.map(t=>t.id===task.id?{...t,done:nextDone}:t));const {error:taskError}=await supabase.from("case_progression_tasks").update({completed:nextDone}).eq("id",task.id).eq("case_id",progressCaseId).eq("organization_id",orgContext.id);if(taskError){setProgressError(taskError.message);setProgressTasks(prev=>prev.map(t=>t.id===task.id?{...t,done:!nextDone}:t));}}}/><span>{task.text}</span></label>)}</div>}</section>}
  {hearingUpdates.length>0&&<section className="progression-section timeline-section"><div className="progression-section-head"><div><span className="section-kicker">CASE MEMORY · SAVED IN SUPABASE</span><h2>Hearing timeline</h2></div></div><div className="timeline-list">{hearingUpdates.map(update=><article className="timeline-item" key={update.id}><div className="timeline-dot"/><div className="timeline-content"><div className="timeline-date"><CalendarDays size={14}/>{new Date(update.date).toLocaleString()}</div><b>Hearing update</b><p>{update.notes}</p><details><summary>View AI next-step analysis</summary><article className="markdown-report"><ReactMarkdown remarkPlugins={[remarkGfm]}>{formatLegalReport(update.summary)}</ReactMarkdown></article></details></div></article>)}</div></section>}
</div>}

      {(page==="clients" || page==="cases") && <ClientsCases supabase={supabase} org={orgContext} user={authSession.user} page={page} />}

{page==="library"&&<div className="content subpage"><div className="eyebrow"><Library size={14}/> LEGAL KNOWLEDGE BASE</div><h1>Indian law <em>library.</em></h1><p className="welcome-copy">A starting collection of core Indian statutes. Open official repositories to verify the current text, amendments and commencement details.</p><div className="library-notice"><AlertTriangle size={18}/><span><b>V1 library status:</b> This is a curated launch index, not yet a licensed, exhaustive database of every Indian Act or commentary. Exact book-page references require a specified edition or uploaded copy.</span></div><div className="law-grid library-grid">{laws.map(l=><a className="law-card" href={l.url} target="_blank" rel="noreferrer" key={l.short}><BookCover item={l}/><div className="law-info"><span>{l.type}</span><b>{l.title}</b><small>Official source / repository <ExternalLink size={12}/></small></div></a>)}</div><div className="source-panel"><h3><Globe2 size={18}/> Trusted research starting points</h3><a href="https://www.indiacode.nic.in/" target="_blank" rel="noreferrer">India Code — Central and state legislation <ExternalLink size={14}/></a><a href="https://www.sci.gov.in/" target="_blank" rel="noreferrer">Supreme Court of India — Judgements and orders <ExternalLink size={14}/></a><a href="https://judgments.ecourts.gov.in/" target="_blank" rel="noreferrer">eCourts — Judgement search <ExternalLink size={14}/></a><a href="https://www.livelaw.in/" target="_blank" rel="noreferrer">LiveLaw — Legal news and case developments <ExternalLink size={14}/></a><a href="https://www.barandbench.com/" target="_blank" rel="noreferrer">Bar & Bench — Legal reporting <ExternalLink size={14}/></a></div></div>}

      {page==="precedents"&&<div className="content subpage"><div className="eyebrow"><Gavel size={14}/> CASE LAW RESEARCH</div><h1>Find the <em>precedent.</em></h1><p className="welcome-copy">Use Case Analysis to identify precedents against your fact pattern. These official and discovery portals are available for independent follow-up.</p><div className="precedent-grid">{[{name:"Supreme Court of India",desc:"Official Supreme Court judgements, orders and cause lists.",url:"https://www.sci.gov.in/"},{name:"eCourts Judgements",desc:"Search judgements across participating Indian courts.",url:"https://judgments.ecourts.gov.in/"},{name:"Indian Kanoon",desc:"Broad legal search and case-law discovery.",url:"https://indiankanoon.org/"},{name:"High Court of Karnataka",desc:"Karnataka High Court website and case information.",url:"https://karnatakajudiciary.kar.nic.in/"}].map(x=><a className="precedent-card" href={x.url} target="_blank" rel="noreferrer"><div className="precedent-icon"><Landmark/></div><b>{x.name}</b><p>{x.desc}</p><span>Visit research portal <ArrowUpRight size={14}/></span></a>)}</div><div className="library-notice"><AlertTriangle size={18}/><span>Always check whether a judgement is still good law, whether it is binding in the relevant court hierarchy, and whether later decisions have distinguished or overruled it.</span></div></div>}

      {page==="saved"&&<div className="content subpage"><div className="eyebrow"><History size={14}/> YOUR RECENT WORK</div><h1>Research <em>history.</em></h1><p className="welcome-copy">Recent analyses from this browser session. V1.0 does not yet sync case files across devices or persist them to a secure account.</p>{history.length===0?<div className="empty-state"><History size={30}/><b>No research reports yet</b><p>Your completed case analyses will appear here during this session.</p><button className="analyse-button" onClick={()=>setPage("workspace")}>Start a case analysis <ChevronRight size={16}/></button></div>:<div className="history-list">{history.map((h,i)=><div className="history-item"><div className="history-icon">{h.mode==="defensive"?<ShieldCheck/>:<Swords/>}</div><div><b>{h.facts}{h.facts.length>=110?"…":""}</b><small>{h.mode.toUpperCase()} · {h.date}</small></div><span className="history-badge">{h.mode}</span></div>)}</div>}</div>}

      <footer className="footer"><span>© 2026 NyayaAI · V1.0</span><span>Built for legal research in India</span><span>AI-assisted · Verify before reliance</span></footer>
    </main>
  </div>
}

createRoot(document.getElementById("root")).render(<App/>);