import React, { useEffect, useState } from "react";
import { Plus, Search, Users, BriefcaseBusiness, X, Save, RefreshCw, Archive, CalendarDays } from "lucide-react";

const emptyClient = { display_name: "", email: "", phone: "", notes: "", status: "active" };
const emptyCase = { case_title: "", case_number: "", client_id: "", case_type: "", jurisdiction: "Karnataka", status: "active", summary: "", filing_date: "", next_hearing_date: "", assigned_lawyer: "" };

export default function ClientsCases({ supabase, org, user, page }) {
  const clientsPage = page === "clients";
  const [clients, setClients] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(clientsPage ? emptyClient : emptyCase);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");


  async function loadRecords() {
    setLoading(true); setError("");
    try {
      const [clientRes, caseRes] = await Promise.all([
        supabase.from("clients").select("id,organization_id,display_name,email,phone,notes,status,created_at,updated_at").eq("organization_id", org.id).order("created_at", { ascending: false }),
        supabase.from("cases").select("id,organization_id,client_id,case_title,case_number,case_type,jurisdiction,status,summary,filing_date,next_hearing_date,assigned_lawyer,created_at,updated_at,clients(display_name)").eq("organization_id", org.id).order("created_at", { ascending: false })
      ]);
      if (clientRes.error) throw clientRes.error;
      if (caseRes.error) throw caseRes.error;
      setClients(clientRes.data || []); setCases(caseRes.data || []);
    } catch (err) { setError(err.message || "Could not load records."); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadRecords(); }, [supabase, org.id, page]);

  function openNew() { setEditingId(null); setForm(clientsPage ? { ...emptyClient } : { ...emptyCase }); setError(""); setNotice(""); setFormOpen(true); }
  function openEdit(item) {
    setEditingId(item.id); setError(""); setNotice("");
    setForm(clientsPage
      ? { display_name: item.display_name || "", email: item.email || "", phone: item.phone || "", notes: item.notes || "", status: item.status || "active" }
      : { case_title: item.case_title || "", case_number: item.case_number || "", client_id: item.client_id || "", case_type: item.case_type || "", jurisdiction: item.jurisdiction || "Karnataka", status: item.status || "active", summary: item.summary || "", filing_date: item.filing_date || "", next_hearing_date: item.next_hearing_date || "", assigned_lawyer: item.assigned_lawyer || "" });
    setFormOpen(true);
  }
  async function saveRecord(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const payload = clientsPage
        ? { ...form, display_name: form.display_name.trim(), organization_id: org.id, ...(editingId ? {} : { created_by: user.id }) }
        : { ...form, case_title: form.case_title.trim(), client_id: form.client_id || null, organization_id: org.id, ...(editingId ? {} : { created_by: user.id }), filing_date: form.filing_date || null, next_hearing_date: form.next_hearing_date || null };
      const table = clientsPage ? "clients" : "cases";
      const result = editingId
        ? await supabase.from(table).update(payload).eq("id", editingId).eq("organization_id", org.id)
        : await supabase.from(table).insert(payload);
      if (result.error) throw result.error;
      setFormOpen(false); setNotice(clientsPage ? "Client record saved." : "Case record saved."); await loadRecords();
    } catch (err) { setError(err.message || "Save failed. Please try again."); }
    finally { setSaving(false); }
  }
  async function changeStatus(item, status) {
    setError(""); setNotice("");
    try {
      const { error: updateError } = await supabase.from(clientsPage ? "clients" : "cases").update({ status }).eq("id", item.id).eq("organization_id", org.id);
      if (updateError) throw updateError;
      setNotice("Status updated."); await loadRecords();
    } catch (err) { setError(err.message || "Status update failed."); }
  }
  const records = (clientsPage ? clients : cases).filter(item => {
    const searchable = clientsPage ? [item.display_name, item.email, item.phone] : [item.case_title, item.case_number, item.case_type, item.jurisdiction, item.clients?.display_name, item.assigned_lawyer];
    return searchable.filter(Boolean).join(" ").toLowerCase().includes(search.trim().toLowerCase());
  });
  const activeClients = clients;
  const activeCases = cases.filter(c => c.status === "active");
  const upcoming = cases.filter(c => c.next_hearing_date && c.status !== "closed" && c.status !== "archived");

  return <div className="content subpage cc-page">
    <div className="cc-heading"><div><div className="eyebrow">FIRM MANAGEMENT · SUPABASE DATABASE</div><h1>{clientsPage ? <>Your <em>clients.</em></> : <>Your <em>cases.</em></>}</h1><p className="welcome-copy">{clientsPage ? "Maintain client profiles and link them to legal matters." : "Manage matters, status, court details and hearing dates."}</p></div><button className="cc-primary" onClick={openNew}><Plus size={16}/>{clientsPage ? "Add client" : "Create case"}</button></div>
    <div className="cc-stats"><div><span className="cc-stat-icon"><Users size={17}/></span><b>{activeClients.length}</b><small>Active clients</small></div><div><span className="cc-stat-icon"><BriefcaseBusiness size={17}/></span><b>{activeCases.length}</b><small>Active cases</small></div><div><span className="cc-stat-icon"><CalendarDays size={17}/></span><b>{upcoming.length}</b><small>Cases with hearing dates</small></div></div>
    {notice && <div className="cc-notice">{notice}</div>}{error && <div className="cc-error">{error}</div>}
    <div className="cc-list-toolbar"><div className="cc-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={clientsPage ? "Search clients by name, email or phone…" : "Search cases, case number, client, lawyer…"}/></div><button className="cc-refresh" onClick={loadRecords} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>
    {loading ? <div className="cc-empty"><RefreshCw size={21}/>Loading records…</div> : records.length === 0 ? <div className="cc-empty"><div className="cc-empty-icon">{clientsPage ? <Users size={25}/> : <BriefcaseBusiness size={25}/>}</div><b>{search ? "No matching records" : clientsPage ? "No clients yet" : "No cases yet"}</b><p>{search ? "Try another search." : clientsPage ? "Create a client profile to start linking matters." : "Create your first case and link it to a client."}</p>{!search && <button className="cc-primary" onClick={openNew}><Plus size={16}/>{clientsPage ? "Add first client" : "Create first case"}</button>}</div> : <div className="cc-record-list">{records.map(item => <article className="cc-record" key={item.id}>
      <div className="cc-record-icon">{clientsPage ? <Users size={18}/> : <BriefcaseBusiness size={18}/>}</div><div className="cc-record-main"><div className="cc-record-title"><b>{clientsPage ? item.display_name : item.case_title}</b><span className={`cc-status ${item.status}`}>{item.status}</span></div>
      {clientsPage ? <div className="cc-record-meta">{item.email || "Email not provided"}{item.phone ? ` · ${item.phone}` : ""}</div> : <div className="cc-record-meta">{item.case_number || "Case number not entered"} · {item.case_type || "Type not specified"} · Client: {item.clients?.display_name || "Not linked"}</div>}
      {!clientsPage && <div className="cc-record-meta">{item.jurisdiction || "Jurisdiction not set"}{item.assigned_lawyer ? ` · Lawyer: ${item.assigned_lawyer}` : " · Lawyer not assigned"}{item.next_hearing_date ? ` · Hearing: ${item.next_hearing_date}` : " · Hearing date not set"}</div>}
      {clientsPage && item.notes && <p className="cc-record-notes">{item.notes}</p>}
      </div><div className="cc-record-actions"><button onClick={() => openEdit(item)}>{"Edit"}</button><select aria-label="Update status" value={item.status || (clientsPage ? "active" : "active")} onChange={e=>changeStatus(item,e.target.value)}>{(clientsPage ? ["active","archived"] : ["active","pending","closed","archived"]).map(s=><option key={s} value={s}>{s}</option>)}</select></div>
    </article>)}</div>}
    {formOpen && <div className="cc-modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)setFormOpen(false);}}><section className="cc-modal" role="dialog" aria-modal="true" aria-labelledby="cc-form-title"><div className="cc-modal-head"><div><span className="section-kicker">{editingId ? "UPDATE RECORD" : "NEW RECORD"}</span><h2 id="cc-form-title">{clientsPage ? "Client profile" : "Case details"}</h2></div><button className="cc-close" type="button" onClick={()=>setFormOpen(false)}><X size={18}/></button></div><form className="cc-form" onSubmit={saveRecord}>
      {clientsPage ? <><label className="field"><span>CLIENT NAME *</span><input required maxLength={200} value={form.display_name} onChange={e=>setForm({...form,display_name:e.target.value})} placeholder="Full name or company name"/></label><div className="cc-form-row"><label className="field"><span>EMAIL</span><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="email@example.com"/></label><label className="field"><span>PHONE</span><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Phone number"/></label></div><label className="field"><span>NOTES</span><textarea rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Optional internal client notes"/></label><label className="field"><span>STATUS</span><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="active">Active</option><option value="archived">Archived</option></select></label></>
      : <><label className="field"><span>CASE / MATTER TITLE *</span><input required maxLength={240} value={form.case_title} onChange={e=>setForm({...form,case_title:e.target.value})} placeholder="Matter title"/></label><div className="cc-form-row"><label className="field"><span>CASE NUMBER</span><input value={form.case_number} onChange={e=>setForm({...form,case_number:e.target.value})} placeholder="Court case number, if assigned"/></label><label className="field"><span>CASE TYPE</span><input value={form.case_type} onChange={e=>setForm({...form,case_type:e.target.value})} placeholder="Civil, criminal, property…"/></label></div><label className="field"><span>LINK CLIENT</span><select value={form.client_id} onChange={e=>setForm({...form,client_id:e.target.value})}><option value="">— No client linked —</option>{activeClients.map(c=><option key={c.id} value={c.id}>{c.display_name}{c.status === "archived" ? " (archived)" : ""}</option>)}</select></label><div className="cc-form-row"><label className="field"><span>JURISDICTION / COURT</span><input value={form.jurisdiction} onChange={e=>setForm({...form,jurisdiction:e.target.value})} placeholder="Court or jurisdiction"/></label><label className="field"><span>STATUS</span><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{["active","pending","closed","archived"].map(s=><option key={s} value={s}>{s}</option>)}</select></label></div><div className="cc-form-row"><label className="field"><span>FILING DATE</span><input type="date" value={form.filing_date} onChange={e=>setForm({...form,filing_date:e.target.value})}/></label><label className="field"><span>NEXT HEARING DATE</span><input type="date" value={form.next_hearing_date} onChange={e=>setForm({...form,next_hearing_date:e.target.value})}/></label></div><label className="field"><span>ASSIGNED LAWYER</span><input value={form.assigned_lawyer} onChange={e=>setForm({...form,assigned_lawyer:e.target.value})} placeholder="Lawyer name"/></label><label className="field"><span>CASE SUMMARY</span><textarea rows={3} value={form.summary} onChange={e=>setForm({...form,summary:e.target.value})} placeholder="Short matter summary"/></label></>}
      {error && <div className="cc-error">{error}</div>}<div className="cc-form-actions"><button className="cc-secondary" type="button" onClick={()=>setFormOpen(false)}>Cancel</button><button className="cc-primary" disabled={saving}><Save size={15}/>{saving ? "Saving…" : "Save record"}</button></div>
    </form></section></div>}
    <p className="cc-security-note"><Archive size={13}/> Records are stored in your firm's Supabase workspace. Archiving preserves the record rather than deleting it.</p>
  </div>;
}
