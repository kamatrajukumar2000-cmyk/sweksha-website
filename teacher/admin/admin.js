import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const SUPABASE_URL = "https://xotqafgkubodqpirfpfb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_BDsby1luWPSrviDTYNT83g_Y6eMqLpf";
const ADMIN_EMAIL = "kamatrajukumar2000@gmail.com";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);
const state = { rows: [], filter: "all", selected: null };
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const prettyStatus = (s) => ({new:"New",contacted:"Contacted","in_progress":"In progress",completed:"Completed",closed:"Closed",rejected:"Rejected"}[s] || s || "New");
const prettyType = (s) => s === "teacher_registration" ? "Teacher Registration" : "Student Request";
const dateText = (v) => v ? new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(v)) : "—";

function showApp(user) {
  $("loginView").classList.add("hidden");
  $("appView").classList.remove("hidden");
  $("adminEmail").textContent = user.email || ADMIN_EMAIL;
}
function showLogin() {
  $("appView").classList.add("hidden");
  $("loginView").classList.remove("hidden");
}
function message(text, good=false) {
  $("authMessage").textContent = text;
  $("authMessage").style.color = good ? "#16734e" : "#a13b35";
}
async function loadEnquiries() {
  $("loading").classList.remove("hidden");
  $("errorBox").classList.add("hidden");
  $("enquiryRows").innerHTML = "";
  const { data, error } = await supabase.from("enquiries")
    .select("id,name,email,whatsapp,subject,message,status,created_at,updated_at,department,service_category,source_page,enquiry_type,admin_notes")
    .in("enquiry_type", ["teacher_registration","teacher_request"])
    .order("created_at", { ascending: false }).limit(500);
  $("loading").classList.add("hidden");
  if (error) {
    $("errorBox").textContent = "Could not load enquiries: " + error.message;
    $("errorBox").classList.remove("hidden");
    return;
  }
  state.rows = data || [];
  updateStats();
  renderRows();
}
function updateStats() {
  const teachers = state.rows.filter(r=>r.enquiry_type==="teacher_registration").length;
  const students = state.rows.filter(r=>r.enquiry_type==="teacher_request").length;
  $("totalCount").textContent = state.rows.length;
  $("newCount").textContent = state.rows.filter(r=>(r.status||"new")==="new").length;
  $("teacherCount").textContent = teachers;
  $("studentCount").textContent = students;
}
function renderRows() {
  const query = $("searchInput").value.trim().toLowerCase();
  const status = $("statusFilter").value;
  const rows = state.rows.filter(r => {
    const matchesType = state.filter==="all" || r.enquiry_type===state.filter;
    const haystack = [r.name,r.whatsapp,r.email,r.subject,r.message,r.service_category].join(" ").toLowerCase();
    return matchesType && (!query || haystack.includes(query)) && (status==="all" || (r.status||"new")===status);
  });
  $("enquiryRows").innerHTML = rows.map(r => `<tr>
    <td><strong>${escapeHtml(r.name)}</strong><small>${escapeHtml(r.whatsapp || r.email || "No contact")}</small></td>
    <td><span class="type-pill">${prettyType(r.enquiry_type)}</span></td>
    <td><strong>${escapeHtml(r.subject || r.service_category || "Enquiry")}</strong><small>${escapeHtml((r.message||"").replace(/\s+/g," ").slice(0,75))}${(r.message||"").length>75?"…":""}</small></td>
    <td>${dateText(r.created_at)}</td>
    <td><span class="status-pill ${escapeHtml(r.status||"new")}">${prettyStatus(r.status||"new")}</span></td>
    <td><button class="view-btn" data-open="${r.id}">View / Edit</button></td>
  </tr>`).join("");
  $("resultCount").textContent = rows.length + " records";
  $("noResults").classList.toggle("hidden", rows.length>0);
  document.querySelectorAll("[data-open]").forEach(btn=>btn.addEventListener("click",()=>openRecord(Number(btn.dataset.open))));
}
function addDetail(label,value,wide=false) {
  return `<div class="detail-item ${wide?"wide":""}"><label>${escapeHtml(label)}</label><p>${escapeHtml(value || "—")}</p></div>`;
}
function openRecord(id) {
  const r=state.rows.find(x=>Number(x.id)===id);
  if(!r)return;
  state.selected=r;
  $("detailTitle").textContent = r.name || "Enquiry";
  $("detailContent").innerHTML =
    addDetail("Enquiry type",prettyType(r.enquiry_type))+
    addDetail("Phone / WhatsApp",r.whatsapp)+
    addDetail("Email",r.email)+
    addDetail("Received",dateText(r.created_at))+
    addDetail("Subject",r.subject)+
    addDetail("Department",r.department)+
    addDetail("Service category",r.service_category)+
    addDetail("Source page",r.source_page)+
    addDetail("Full message",r.message,true);
  $("recordStatus").value=r.status||"new";
  $("adminNotes").value=r.admin_notes||"";
  $("saveMessage").textContent="";
  $("detailModal").classList.remove("hidden");
}
async function saveRecord() {
  if(!state.selected)return;
  const btn=$("saveRecord");
  btn.disabled=true;btn.textContent="Saving…";
  const changes={status:$("recordStatus").value,admin_notes:$("adminNotes").value.trim(),updated_at:new Date().toISOString()};
  const {data,error}=await supabase.from("enquiries").update(changes).eq("id",state.selected.id).select("id,status,admin_notes,updated_at").single();
  btn.disabled=false;btn.textContent="Save changes";
  if(error){$("saveMessage").textContent="Save failed: "+error.message;return;}
  state.rows=state.rows.map(r=>r.id===state.selected.id?{...r,...data}:r);
  state.selected={...state.selected,...data};
  $("saveMessage").textContent="Changes saved successfully.";
  $("saveMessage").style.color="#16734e";
  updateStats();renderRows();
}
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();message("Signing in…",true);
  const email=$("email").value.trim().toLowerCase();
  if(email!==ADMIN_EMAIL){message("This email is not authorised for the admin panel.");return;}
  const {data,error}=await supabase.auth.signInWithPassword({email,password:$("password").value});
  if(error){message(error.message);return;}
  if((data.user?.email||"").toLowerCase()!==ADMIN_EMAIL){await supabase.auth.signOut();message("This account is not authorised.");return;}
  showApp(data.user);await loadEnquiries();
});
$("forgotBtn").addEventListener("click",async()=>{
  const email=$("email").value.trim().toLowerCase();
  if(email!==ADMIN_EMAIL){message("Enter the authorised admin email first.");return;}
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.href});
  message(error?error.message:"Password reset link sent. Check the admin email inbox.",!error);
});
$("resetForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const password=$("newPassword").value;
  if(password.length<10){message("Use at least 10 characters.");return;}
  const {error}=await supabase.auth.updateUser({password});
  message(error?error.message:"Password updated. You can continue to the admin panel.",!error);
  if(!error){$("resetForm").classList.add("hidden");const {data}=await supabase.auth.getUser();if(data.user?.email?.toLowerCase()===ADMIN_EMAIL){showApp(data.user);await loadEnquiries();}}
});
$("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();state.rows=[];showLogin();});
$("refreshBtn").addEventListener("click",loadEnquiries);
$("searchInput").addEventListener("input",renderRows);
$("statusFilter").addEventListener("change",renderRows);
document.querySelectorAll("[data-filter]").forEach(btn=>btn.addEventListener("click",()=>{
  state.filter=btn.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(b=>b.classList.toggle("active",b===btn));
  $("pageTitle").textContent=state.filter==="teacher_registration"?"Teacher Registrations":state.filter==="teacher_request"?"Student Requests":"Overview";
  $("listTitle").textContent=state.filter==="teacher_registration"?"Teacher Registrations":state.filter==="teacher_request"?"Student Requests":"Recent Teacher & Student Enquiries";
  renderRows();
}));
$("closeModal").addEventListener("click",()=>$("detailModal").classList.add("hidden"));
$("detailModal").addEventListener("click",e=>{if(e.target===$("detailModal"))$("detailModal").classList.add("hidden");});
$("saveRecord").addEventListener("click",saveRecord);

supabase.auth.onAuthStateChange((event,session)=>{
  if(event==="PASSWORD_RECOVERY"){$("resetForm").classList.remove("hidden");message("Choose a new password.",true);return;}
  if(session?.user && session.user.email?.toLowerCase()===ADMIN_EMAIL){
    showApp(session.user);
  } else if(!session) showLogin();
});
const {data:{session}}=await supabase.auth.getSession();
if(session?.user?.email?.toLowerCase()===ADMIN_EMAIL){showApp(session.user);await loadEnquiries();}
else showLogin();

const jewelleryAdmin={view:null,listings:[],inquiries:[]};
async function loadJewelleryAdmin(){
 $("jewelleryAdminLoading").classList.remove("hidden");$("jewelleryAdminError").classList.add("hidden");
 const table=jewelleryAdmin.view==="inquiries"?"jewellery_inquiries":"jewellery_listings";
 const {data,error}=await supabase.from(table).select("*").order("created_at",{ascending:false}).limit(500);
 $("jewelleryAdminLoading").classList.add("hidden");
 if(error){$("jewelleryAdminError").textContent="Could not load jewellery records: "+error.message;$("jewelleryAdminError").classList.remove("hidden");return;}
 if(table==="jewellery_listings")jewelleryAdmin.listings=data||[];else jewelleryAdmin.inquiries=data||[];renderJewelleryAdmin();
}
function renderJewelleryAdmin(){
 const isInq=jewelleryAdmin.view==="inquiries",all=isInq?jewelleryAdmin.inquiries:jewelleryAdmin.listings,q=$("jewelleryAdminSearch").value.trim().toLowerCase(),status=$("jewelleryAdminStatus").value;
 const rows=all.filter(r=>(status==="all"||r.status===status)&&JSON.stringify(r).toLowerCase().includes(q));
 $("jewelleryAdminTitle").textContent=isInq?"Jewellery Buyer Enquiries":"Jewellery Seller Listings";
 $("jewelleryAdminHead").innerHTML=isInq?"<tr><th>BUYER</th><th>SELECTED ITEM</th><th>REQUIREMENT / PHOTO</th><th>RECEIVED</th><th>STATUS</th><th>ACTION</th></tr>":"<tr><th>PHOTO</th><th>COLLECTION</th><th>SELLER</th><th>DETAILS / PRICE</th><th>SUBMITTED</th><th>STATUS / ACTION</th></tr>";
 $("jewelleryAdminRows").innerHTML=rows.map(r=>{
  if(isInq){const photo=r.reference_image_url?"<a href='"+escapeHtml(r.reference_image_url)+"' target='_blank' rel='noopener'>View buyer photo</a>":"No photo",item=r.listing_title?escapeHtml(r.listing_title)+"<small class='admin-record-note'>Listing #"+escapeHtml(r.listing_id||"Reference")+"</small>":"Custom requirement";
   return "<tr><td><strong>"+escapeHtml(r.buyer_name)+"</strong><small class='admin-record-note'>"+escapeHtml(r.buyer_phone)+"</small>"+(r.buyer_email?"<small class='admin-record-note'>"+escapeHtml(r.buyer_email)+"</small>":"")+"</td><td>"+item+"</td><td><span class='admin-record-note'>"+escapeHtml(r.requirement)+"</span>"+photo+"</td><td>"+dateText(r.created_at)+"</td><td><span class='status-pill "+escapeHtml(r.status)+"'>"+escapeHtml(prettyStatus(r.status))+"</span></td><td><div class='admin-actions'><select data-inquiry-status='"+r.id+"'><option value='new'>New</option><option value='contacted'>Contacted</option><option value='in_progress'>In progress</option><option value='completed'>Completed</option><option value='closed'>Closed</option><option value='rejected'>Rejected</option></select><button data-save-inquiry='"+r.id+"'>Save</button><a href='https://wa.me/"+escapeHtml(String(r.buyer_phone).replace(/[^0-9]/g,""))+"' target='_blank' rel='noopener'>WhatsApp</a></div></td></tr>";
  }
  const image=(r.image_urls||[]).map((u,i)=>"<a href='"+escapeHtml(u)+"' target='_blank' rel='noopener'><img class='admin-thumb' src='"+escapeHtml(u)+"' alt='Jewellery photo "+(i+1)+"'></a>").join(""),price=r.price!=null?"₹"+Number(r.price).toLocaleString("en-IN"):"Not provided",detail=[r.category,r.material,r.diamond_type,r.metal_purity,r.weight,r.size_details].filter(Boolean).map(escapeHtml).join(" · ");
  return "<tr><td>"+image+(r.image_urls?.length>1?"<small class='admin-record-note'>+"+(r.image_urls.length-1)+" more photos</small>":"")+"</td><td><strong>"+escapeHtml(r.title)+"</strong><small class='admin-record-note'>"+escapeHtml(r.description||"")+"</small></td><td>"+escapeHtml(r.seller_name)+"<small class='admin-record-note'>"+escapeHtml(r.seller_phone)+"</small><small class='admin-record-note'>"+escapeHtml(r.seller_email||"")+"</small><small class='admin-record-note'>"+escapeHtml(r.city||"")+"</small></td><td>"+price+(r.negotiable?" · Negotiable":"")+"<small class='admin-record-note'>"+detail+"</small></td><td>"+dateText(r.created_at)+"</td><td><span class='status-pill "+escapeHtml(r.status)+"'>"+escapeHtml(r.status)+"</span><div class='admin-actions'>"+(r.status==="pending"?"<button data-approve-jewel='"+r.id+"'>Approve</button><button class='reject' data-reject-jewel='"+r.id+"'>Reject</button>":"")+"<select data-listing-status='"+r.id+"'><option value='pending'>Pending</option><option value='approved'>Approved</option><option value='rejected'>Rejected</option><option value='sold'>Sold</option></select><button data-save-listing='"+r.id+"'>Save</button></div></td></tr>";
 }).join("");
 rows.forEach(r=>{const sel=document.querySelector("[data-inquiry-status='"+r.id+"']")||document.querySelector("[data-listing-status='"+r.id+"']");if(sel)sel.value=r.status;});
 $("jewelleryAdminCount").textContent=rows.length+" records";
}
async function saveJewelleryStatus(table,id,status){
 const changes={status,updated_at:new Date().toISOString()};if(table==="jewellery_listings"&&status==="approved")changes.approved_at=new Date().toISOString();
 const {error}=await supabase.from(table).update(changes).eq("id",id);if(error){$("jewelleryAdminError").textContent="Update failed: "+error.message;$("jewelleryAdminError").classList.remove("hidden");return;}await loadJewelleryAdmin();
}
document.querySelectorAll("[data-jewellery-view]").forEach(btn=>btn.addEventListener("click",()=>{
 jewelleryAdmin.view=btn.dataset.jewelleryView;document.querySelectorAll("[data-jewellery-view]").forEach(b=>b.classList.toggle("active",b===btn));document.querySelectorAll("[data-filter]").forEach(b=>b.classList.remove("active"));
 document.querySelector(".main .panel").classList.add("hidden");$("jewelleryAdminPanel").classList.remove("hidden");$("pageTitle").textContent=btn.dataset.jewelleryView==="inquiries"?"Jewellery Buyer Enquiries":"Jewellery Listings";$("jewelleryAdminStatus").value="all";$("jewelleryAdminSearch").value="";loadJewelleryAdmin();
}));
document.querySelectorAll("[data-filter]").forEach(btn=>btn.addEventListener("click",()=>{$("jewelleryAdminPanel").classList.add("hidden");document.querySelector(".main .panel").classList.remove("hidden");document.querySelectorAll("[data-jewellery-view]").forEach(b=>b.classList.remove("active"));}));
$("jewelleryAdminRefresh").addEventListener("click",loadJewelleryAdmin);$("jewelleryAdminSearch").addEventListener("input",renderJewelleryAdmin);$("jewelleryAdminStatus").addEventListener("change",renderJewelleryAdmin);
$("jewelleryAdminRows").addEventListener("click",e=>{const a=e.target.closest("[data-approve-jewel]"),r=e.target.closest("[data-reject-jewel]"),i=e.target.closest("[data-save-inquiry]"),l=e.target.closest("[data-save-listing]");if(a)saveJewelleryStatus("jewellery_listings",Number(a.dataset.approveJewel),"approved");if(r)saveJewelleryStatus("jewellery_listings",Number(r.dataset.rejectJewel),"rejected");if(i){const id=Number(i.dataset.saveInquiry);saveJewelleryStatus("jewellery_inquiries",id,document.querySelector("[data-inquiry-status='"+id+"']").value);}if(l){const id=Number(l.dataset.saveListing);saveJewelleryStatus("jewellery_listings",id,document.querySelector("[data-listing-status='"+id+"']").value);}});
