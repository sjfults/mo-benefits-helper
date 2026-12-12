/* Benefits paperwork helper: app logic.
 * Depends on js/config.js and js/i18n.js (t, N, i18n), loaded first.
 */
{
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fmtDate=s=>{if(!s)return '';const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(i18n.lang,{month:'short',day:'numeric',year:'numeric'})};
const fmtTime=iso=>iso?new Date(iso).toLocaleString(i18n.lang,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
const toast=m=>{const el=document.createElement('div');el.className='toast';el.textContent=m;el.setAttribute('role','status');document.body.append(el);setTimeout(()=>el.remove(),2600)};
const copy=async txt=>{try{await navigator.clipboard.writeText(txt);toast(t('Copied'))}catch{toast(t('Copy was blocked. Select the text and copy it yourself.'))}};
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

/* ---------- profile schema ---------- */
const SECTIONS=[
 ['about',N('About you')],['contact',N('Contact and address')],['household',N('Household')],['money',N('Income, money and expenses')],['health',N('Health, disability and work history')],['kids',N('Children, pregnancy and child care')],['home',N('Housing and utilities')]];
const YN=['',N('No'),N('Yes')];
const F=[
 // key,label,section,type,options-or-hint,sensitive
 ['first',N('First name'),'about','text'],['middle',N('Middle name'),'about','text'],['last',N('Last name'),'about','text'],
 ['otherNames',N('Other names used (maiden, previous)'),'about','text',N('Leave blank if none')],
 ['dob',N('Date of birth'),'about','date'],['ssn',N('Social Security number'),'about','ssn',N('9 digits'),1],
 ['sex',N('Sex on ID documents'),'about','select',['',N('Female'),N('Male'),'X']],
 ['height',N('Height'),'about','text',N('For the state ID, like 5 ft 6 in')],['weight',N('Weight (lbs)'),'about','text'],['eyes',N('Eye color'),'about','text'],
 ['citizen',N('U.S. citizen?'),'about','select',['',N('Yes'),N('No, lawful permanent resident'),N('No, other immigration status')]],
 ['alien',N('Immigration document number'),'about','text',N('Only if not a U.S. citizen'),1],
 ['lang',N('Preferred language'),'about','text'],
 ['phone',N('Phone'),'contact','tel'],['email',N('Email'),'contact','email'],
 ['street',N('Street address'),'contact','text'],['apt',N('Apartment or unit'),'contact','text'],['city',N('City'),'contact','text'],['zip',N('ZIP code'),'contact','text'],['county',N('County (or St. Louis City)'),'contact','text'],
 ['mailing',N('Mailing address, if different'),'contact','text'],['homeless',N('Do you currently have no fixed home?'),'contact','select',YN],
 ['marital',N('Marital status'),'household','select',['',N('Single'),N('Married'),N('Separated'),N('Divorced'),N('Widowed')]],
 ['employed',N('Are you working now?'),'money','select',['',N('Yes, full time'),N('Yes, part time'),N('Self-employed'),N('No')]],
 ['employer',N('Current employer name'),'money','text'],['employerPhone',N('Employer phone'),'money','tel'],
 ['bank',N('Total money in bank accounts and pay cards today ($)'),'money','number'],
 ['vehicle',N('Vehicles owned (year, make, model)'),'money','text'],
 ['childSupportPaid',N('Child support you pay each month ($)'),'money','number'],
 ['insurance',N('Current health insurance'),'health','select',['',N('None'),'Medicare','MO HealthNet',N('Through a job'),N('Marketplace'),N('Other')]],
 ['disabled',N('Do you have a disability or health condition that limits work?'),'health','select',YN],
 ['conditions',N('Conditions that limit your ability to work'),'health','textarea',N('In your own words')],
 ['unableSince',N('Date you became unable to work'),'health','date'],
 ['meds',N('Current medications'),'health','textarea'],
 ['pregnant',N('Are you pregnant?'),'kids','select',YN],['dueDate',N('Due date'),'kids','date'],
 ['breastfeeding',N('Breastfeeding or gave birth in the last 6 months?'),'kids','select',YN],
 ['ccReason',N('Why you need child care'),'kids','select',['',N('Working'),N('Looking for work'),N('School or job training'),N('Disability'),N('Homeless'),N('Other')]],
 ['ccSchedule',N('Your work or school schedule'),'kids','textarea',N('Days and hours')],
 ['ccProvider',N('Child care provider (if you have one)'),'kids','text'],['ccCost',N('Child care cost per month ($)'),'kids','number'],
 ['housing',N('Housing situation'),'home','select',['',N('Renting'),N('Own home'),N('Living with others'),N('Shelter'),N('No fixed home')]],
 ['rent',N('Rent or mortgage per month ($)'),'home','number'],['landlord',N('Landlord name and phone'),'home','text'],
 ['heatSource',N('Main heating source'),'home','select',['',N('Natural gas'),N('Electric'),N('Propane'),N('Fuel oil'),N('Wood'),N('Other')]],
 ['utilityCo',N('Heating company'),'home','text',N('Like Spire or Ameren Missouri')],['utilityAcct',N('Heating account number'),'home','text','',1],
 ['elecCo',N('Electric company'),'home','text'],['elecAcct',N('Electric account number'),'home','text','',1],
 ['utilities',N('Utility bills per month, total ($)'),'home','number'],
 ['disconnect',N('Have a shut-off or disconnect notice?'),'home','select',YN],
];
const FM=Object.fromEntries(F.map(f=>[f[0],{key:f[0],label:f[1],sec:f[2],type:f[3],opt:f[4],sens:f[5]}]));
const LISTS={
 members:{label:N('People who live with you'),add:N('Add a person'),sec:'household',fields:[['name',N('Full name')],['rel',N('Relationship to you')],['dob',N('Date of birth'),'date'],['ssn',N('SSN'),'ssn'],['citizen',N('U.S. citizen?'),'select',YN],['buysFood',N('Buys and cooks food with you?'),'select',YN]]},
 incomes:{label:N('Income (everyone in the household)'),add:N('Add income'),sec:'money',fields:[['who',N('Whose income')],['source',N('Source'),'select',['',N('Job'),N('Self-employment'),N('Social Security / SSI'),N('Child support'),N('Unemployment'),N('Pension'),N('Other')]],['amount',N('Amount ($)'),'number'],['freq',N('How often'),'select',['',N('Weekly'),N('Every 2 weeks'),N('Twice a month'),N('Monthly'),N('Yearly')]]]},
 providers:{label:N('Doctors, clinics and hospitals'),add:N('Add a provider'),sec:'health',fields:[['name',N('Name')],['phone',N('Phone'),'tel'],['address',N('Address')],['dates',N('Dates seen')],['why',N('What for')]]},
 jobs:{label:N('Jobs in the last 5 years'),add:N('Add a job'),sec:'health',fields:[['title',N('Job title')],['employer',N('Employer')],['from',N('From'),'date'],['to',N('To'),'date'],['hours',N('Hours per week')],['pay',N('Pay rate')],['duties',N('Main duties')]]},
};
const listFilled=(p,k)=>(p[k]||[]).some(r=>Object.keys(r).some(x=>x!=='id'&&r[x]));

/* ---------- document types ---------- */
const DOCS={
 birth:N('Birth certificate (certified copy)'),passport:N('U.S. passport'),immig:N('Immigration document (green card, I-94)'),ssnCard:N('Social Security card'),photoId:N('Photo ID'),
 residency:N('Proof of address (lease, mail, utility bill)'),lease:N('Lease or rent receipt'),paystub:N('Pay stubs (last 30 days)'),selfEmp:N('Self-employment records or tax return'),
 benefitLetter:N('Benefit award letters (SSA, unemployment, child support)'),bank:N('Bank or pay card statements'),utilBill:N('Utility or fuel bill'),disconnect:N('Disconnect / shut-off notice'),
 schedule:N('Work or school schedule'),ccBill:N('Child care bill or receipt'),medical:N('Medical records or doctor statement'),w2:N('W-2 or tax return'),childBirth:N('Children’s birth certificates'),childSsn:N('Children’s Social Security cards'),
 nameChange:N('Marriage license, divorce decree or court order (name change)'),pregnancy:N('Proof of pregnancy'),
};

/* ---------- programs (sources checked Dec 12 2026) ---------- */
const P=[
 {id:'id',name:N('Missouri state ID (nondriver)'),agency:N('Missouri Department of Revenue'),
  fields:['first','middle','last','dob','ssn','sex','height','weight','eyes','street','city','zip','county','citizen'],
  docs:[['birth|passport|immig',N('Proof of identity and lawful status: certified U.S. birth certificate (hospital copies not accepted), U.S. passport, or immigration document')],['ssnCard|w2|paystub',N('Proof of Social Security number showing your name and SSN (signed card if 18+, not laminated)')],['residency|lease|utilBill',N('Proof of Missouri address: 2 from different sources for a REAL ID, 1 for a non-REAL ID card. No P.O. boxes.')],['nameChange',N('If your name differs from your birth certificate: marriage license, divorce decree, or court order'),p=>p.otherNames]],
  how:N('Apply in person at a Missouri license office. Bring the original documents.'),
  links:[[N('Required documents (DOR)'),'https://dor.mo.gov/driver-license/issuance/id-requirements.html'],[N('Licensing checklist'),'https://dor.mo.gov/driver-license/issuance/required-documents-checklist.html']]},
 {id:'cc',name:N('Child care subsidy'),agency:N('Missouri DESE, Office of Childhood'),
  fields:['first','last','dob','ssn','phone','email','street','city','zip','county','marital','members','incomes','ccReason','ccSchedule','ccProvider','employer'],
  docs:[['paystub|selfEmp',N('Proof of income for the last 30 days (or Employment Verification Form MO 500-3563 / Self-Employment Ledger MO 500-3565)')],['schedule',N('Work, school or training schedule')],['childBirth',N('Children’s birth certificates')]],
  how:N('Apply online at the Missouri Child Care portal, or on the paper Application for Child Care Subsidy. Family Support Division will call for an interview. Children under 13 (or older with special needs); income at or below 150% of the federal poverty level.'),
  links:[[N('Apply online'),'https://childcare.mo.gov/parent/s/programs'],[N('Do I qualify?'),'https://childcare.mo.gov/parent/s/eligibility-checker'],[N('Program page'),'https://dese.mo.gov/childhood/child-care-subsidy/families']],phone:'573-415-8605'},
 {id:'ssi',name:N('SSI / SSDI disability'),agency:N('Social Security Administration'),
  fields:['first','last','otherNames','dob','ssn','citizen','alien','phone','street','city','zip','marital','members','incomes','bank','vehicle','housing','rent','disabled','conditions','unableSince','meds','providers','jobs'],
  docs:[['birth',N('Proof of age: birth certificate (originals or certified copies, no photocopies)')],['passport|birth|immig',N('Proof of citizenship or immigration status')],['w2',N('W-2s or self-employment tax return for last year')],['paystub|benefitLetter',N('Pay stubs and award letters (income)')],['bank',N('Bank statements and other resources')],['lease',N('Lease, rent receipt or deed (living arrangement)')],['medical',N('Medical records, doctor reports, test results')]],
  how:N('Apply online for SSDI and most adult SSI claims, or call Social Security to make an appointment. Contact them early: the date you first contact SSA can count as your filing date.'),
  links:[[N('Apply online for disability'),'https://www.ssa.gov/applyfordisability/'],[N('SSI documents you may need'),'https://www.ssa.gov/ssi/text-documents-ussi.htm']],phone:'1-800-772-1213'},
 {id:'mhn',name:N('MO HealthNet (Medicaid)'),agency:N('Missouri Dept. of Social Services, FSD'),
  fields:['first','last','dob','ssn','citizen','alien','phone','email','street','city','zip','county','marital','members','incomes','insurance','disabled','pregnant','employed','employer'],
  docs:[['photoId|birth|passport',N('Identity')],['birth|passport|immig',N('Citizenship or immigration status')],['paystub|selfEmp|benefitLetter',N('Proof of income')],['pregnancy',N('Proof of pregnancy, if pregnant'),p=>p.pregnant==='Yes']],
  how:N('Apply online, by phone, or with paper form IM-1SSL (add IM-1ABDS if 65+, blind, disabled, on Medicare, or in a care facility). Upload documents at mydssupload.mo.gov, fax 573-526-9400, or mail to FSD, P.O. Box 2700, Jefferson City, MO 65102.'),
  alerts:[N('Starting January 1, 2027, adults 19 to 64 covered by Medicaid expansion must show 80 hours a month of work, school or volunteering (or $580 a month in income) unless exempt. Expansion adults renew every 6 months.'),N('Missouri is moving to a new portal, DSS Connect, in 2027. Applications saved but not submitted on the old portal must be submitted by December 18, 2026.')],
  links:[[N('Apply online'),'https://mydssapp.mo.gov'],[N('How to apply (DSS)'),'https://dss.mo.gov/healthcare/apply'],[N('Work requirement screener'),'https://mydss.mo.gov/hr1/community-engagement-screener']],phone:'855-373-9994'},
 {id:'snap',name:N('SNAP (food assistance)'),agency:N('Missouri Dept. of Social Services, FSD'),
  fields:['first','last','dob','ssn','citizen','phone','street','city','zip','county','members','incomes','bank','rent','utilities','ccCost','childSupportPaid','employed','employer'],
  docs:[['photoId',N('Identity')],['paystub|selfEmp|benefitLetter',N('Proof of income')],['lease',N('Proof of rent or mortgage')],['utilBill',N('Utility bills')],['bank',N('Bank or pay card balances')],['ccBill',N('Child care costs, if you pay any'),p=>+p.ccCost>0]],
  how:N('Apply online or with form FS-1. FSD will schedule an interview. Upload documents at mydssupload.mo.gov, fax 573-526-9400, or mail to FSD, P.O. Box 2700, Jefferson City, MO 65102.'),
  alerts:[N('Since October 1, 2026, new SNAP applications need proof of shelter costs, child care costs, and bank balances. Your own statement is no longer enough.')],
  links:[[N('Apply online'),'https://mydssapp.mo.gov'],[N('Accepted documents'),'https://dss.mo.gov/verify'],[N('Upload documents'),'https://mydssupload.mo.gov']],phone:'855-373-4636'},
 {id:'wic',name:'WIC',agency:N('Missouri Dept. of Health and Senior Services'),
  fields:['first','last','dob','phone','street','city','zip','county','members','incomes','pregnant','dueDate','breastfeeding','insurance'],
  docs:[['photoId',N('ID for you and each child')],['residency|lease|utilBill',N('Proof of address')],['paystub|benefitLetter',N('Proof of income (or proof of SNAP, MO HealthNet or TANF, which qualifies you automatically)')],['pregnancy',N('Proof of pregnancy, if pregnant'),p=>p.pregnant==='Yes']],
  how:N('There is no online application. Call your local WIC agency to make an appointment; bring the documents and your children. For pregnant, breastfeeding and postpartum women, infants, and children under 5, at or below 185% of poverty.'),
  links:[[N('How to apply'),'https://health.mo.gov/living/families/wic/eligibility_income.php']],phone:'800-392-8209'},
 {id:'liheap',name:N('LIHEAP (energy assistance)'),agency:N('Missouri Dept. of Social Services, FSD'),
  fields:['first','last','dob','ssn','phone','street','city','zip','county','members','incomes','bank','heatSource','utilityCo','utilityAcct','elecCo','elecAcct','disconnect','housing'],
  docs:[['utilBill',N('Copy of your utility or fuel bill')],['disconnect',N('Any disconnect notices'),p=>p.disconnect==='Yes'],['paystub|selfEmp|benefitLetter',N('Last month’s household income (not needed if you get SNAP)')],['bank',N('Last month’s statement for each checking, savings or pay card account')]],
  how:N('Apply online, or mail the paper application to your local contracted agency. Decisions can take up to 30 days. Keep paying your bills if you can. In a heating or cooling crisis, call your local agency.'),
  links:[[N('Apply online'),'https://mydss.mo.gov/utility-assistance'],[N('Client checklist'),'https://dss.mo.gov/pdfs/liheap-client-checklist.pdf']],phone:'855-373-4636'},
 {id:'hcv',name:N('Section 8 Housing Choice Voucher'),agency:N('Your local public housing authority'),
  fields:['first','last','dob','ssn','phone','email','street','city','zip','members','incomes','bank','disabled','housing','rent'],
  docs:[['photoId',N('Photo ID for adults')],['ssnCard|childSsn',N('Social Security cards for everyone')],['birth|childBirth',N('Birth certificates for everyone')],['paystub|benefitLetter|selfEmp',N('Proof of income')],['bank',N('Bank statements and assets')]],
  how:N('Apply to each housing authority whose waitlist is open. You can only get on a closed list when it reopens. Report changes in income or household within 10 business days after applying.'),
  alerts:[N('St. Louis Housing Authority’s Section 8 waitlist is closed as of December 2026 (only the elderly-only list is open). Check other housing authorities too.')],
  links:[[N('St. Louis Housing Authority: apply'),'https://www.slha.org/find-a-home/apply-for-housing/'],[N('HUD: rental help in Missouri'),'https://hud.gov/states/missouri/renting']],phone:'314-531-4770'},
];
const STAT=[N('Not started'),N('Gathering info'),N('Ready to submit'),N('Submitted'),N('Interview scheduled'),N('More info requested'),N('Waitlisted'),N('Approved'),N('Denied')];
const statPill=s=>s==='Approved'?'ok':s==='Denied'?'bad':(s==='More info requested'||s==='Ready to submit')?'hi':'';

/* ---------- storage + crypto ---------- */
const enc=new TextEncoder(),dec=new TextDecoder();
const mem=new Map();let idb=null;
const tx=(mode,fn)=>new Promise(r=>{try{const s=idb.transaction('kv',mode).objectStore('kv');const q=fn(s);q.onsuccess=()=>r(q.result);q.onerror=()=>r(undefined)}catch{r(undefined)}});
const openDB=()=>new Promise(r=>{try{const q=indexedDB.open('mo-benefits-helper',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const kvGet=k=>idb?tx('readonly',s=>s.get(k)):Promise.resolve(mem.get(k));
const kvSet=(k,v)=>{mem.set(k,v);return idb?tx('readwrite',s=>s.put(v,k)):Promise.resolve()};
const kvDel=k=>{mem.delete(k);return idb?tx('readwrite',s=>s.delete(k)):Promise.resolve()};
const kvClear=()=>{mem.clear();return idb?tx('readwrite',s=>s.clear()):Promise.resolve()};
const kvKeys=()=>idb?tx('readonly',s=>s.getAllKeys()).then(k=>k||[]):Promise.resolve([...mem.keys()]);
const ITER=600000; // PBKDF2-SHA256; older vaults store their own count in meta.iter
let KEY=null;
async function derive(pass,salt,iter){const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter||310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(bytes,key=KEY){const iv=crypto.getRandomValues(new Uint8Array(12));return {iv,ct:new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes))}}
async function unseal(o,key=KEY){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.iv},key,o.ct))}

/* ---------- state ---------- */
let S=null;      // {profile, apps, docs:[{id,name,mime,size,tags,added}], shares, sync}
let demo=false;
const blank=()=>({profile:{members:[],incomes:[],providers:[],jobs:[]},apps:{},docs:[],shares:[],sync:{}});
let saveT=null;
function save(){if(demo||!KEY)return;clearTimeout(saveT);saveT=setTimeout(async()=>{await kvSet('data',await seal(enc.encode(JSON.stringify(S))));Drive.changed()},300)}
async function putDocBytes(id,bytes){if(demo){mem.set('doc:'+id,{raw:bytes});return}await kvSet('doc:'+id,await seal(bytes))}
async function getDocBytes(id){const m=mem.get('doc:'+id);if(m&&m.raw)return m.raw;const o=await kvGet('doc:'+id);if(!o)return null;if(o.raw)return o.raw;return unseal(o)}

/* ---------- encrypted backup (file and Google Drive share this format) ---------- */
const BACKUP_NAME='mo-benefits-helper-backup.json';
async function makeBackup(){
 const keys=await kvKeys();const recs={};
 for(const k of keys){const v=await kvGet(k);if(!v)continue;recs[k]=k==='meta'?{salt:b64(v.salt),iter:v.iter||310000,check:{iv:b64(v.check.iv),ct:b64(v.check.ct)}}:{iv:b64(v.iv),ct:b64(v.ct)}}
 return JSON.stringify({app:'mo-benefits-helper',v:1,made:new Date().toISOString(),recs});
}
function parseBackup(text){const o=JSON.parse(text);if(o.app!=='mo-benefits-helper'||!o.recs||!o.recs.meta)throw new Error('not a backup');return o}
async function restoreBackup(o,pw){ // throws if the passcode is wrong
 const m=o.recs.meta;const salt=unb64(m.salt);const key=await derive(pw,salt,m.iter);
 const check={iv:unb64(m.check.iv),ct:unb64(m.check.ct)};await unseal(check,key);
 await kvClear();
 await kvSet('meta',{salt,iter:m.iter,check});
 for(const [k,v] of Object.entries(o.recs))if(k!=='meta')await kvSet(k,{iv:unb64(v.iv),ct:unb64(v.ct)});
 KEY=key;const d=await kvGet('data');S=d?JSON.parse(dec.decode(await unseal(d))):blank();
}

/* ---------- Google Drive sync (optional; needs APP_CONFIG.googleClientId) ----------
 * Uses the drive.appdata scope: the backup lives in a hidden app folder in the
 * person's own Drive. It is the same encrypted file as "Back up to a file", so
 * Google only ever sees ciphertext.
 */
const Drive=(()=>{
 const cid=(window.APP_CONFIG||{}).googleClientId;
 const SCOPE='https://www.googleapis.com/auth/drive.appdata';
 let token=null,exp=0,client=null,timer=null,busy=false,loadP=null;
 const enabled=()=>!!cid;
 const connected=()=>!!token&&Date.now()<exp;
 function load(){return loadP||(loadP=new Promise((res,rej)=>{if(window.google&&google.accounts)return res();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=res;s.onerror=()=>{loadP=null;rej(new Error(t('Could not reach Google.')))};document.head.append(s)}))}
 async function signIn(prompt){await load();return new Promise((res,rej)=>{client=google.accounts.oauth2.initTokenClient({client_id:cid,scope:SCOPE,callback:r=>{if(r.error)return rej(new Error(r.error));token=r.access_token;exp=Date.now()+(r.expires_in-60)*1000;res()},error_callback:e=>rej(new Error(e&&e.type||'popup'))});client.requestAccessToken({prompt:prompt??''})})}
 async function api(url,opt={}){const r=await fetch(url,{...opt,headers:{Authorization:'Bearer '+token,...(opt.headers||{})}});if(!r.ok)throw new Error('Drive '+r.status);return r}
 async function find(){const q=encodeURIComponent(`name='${BACKUP_NAME}' and trashed=false`);const r=await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime,size)&orderBy=modifiedTime desc`);return (await r.json()).files[0]||null}
 async function upload(body){
  const f=await find();
  const meta=f?{}:{name:BACKUP_NAME,parents:['appDataFolder'],mimeType:'application/json'};
  const url=f?`https://www.googleapis.com/upload/drive/v3/files/${f.id}?uploadType=resumable`:'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable';
  const start=await api(url,{method:f?'PATCH':'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/json'},body:JSON.stringify(meta)});
  const loc=start.headers.get('Location');if(!loc)throw new Error('no upload url');
  const done=await fetch(loc,{method:'PUT',headers:{'Content-Type':'application/json'},body});if(!done.ok)throw new Error('Drive '+done.status);
 }
 async function backupNow(){if(busy||demo||!KEY)return;busy=true;try{if(!connected())await signIn('');await upload(await makeBackup());S.sync.drive=new Date().toISOString();S.sync.driveOn=true;await kvSet('data',await seal(enc.encode(JSON.stringify(S))))}finally{busy=false}}
 return {
  enabled,connected,signIn,
  async connect(){await signIn('consent');await backupNow()},
  backupNow,
  changed(){if(!enabled()||!S||!S.sync||!S.sync.driveOn||!connected())return;clearTimeout(timer);timer=setTimeout(()=>backupNow().then(()=>{if(location.hash==='#privacy')route()}).catch(()=>{}),20000)},
  async fetchBackup(){await signIn('');const f=await find();if(!f)return null;const r=await api(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`);return {text:await r.text(),when:f.modifiedTime}},
  async remove(){if(!connected())await signIn('');const f=await find();if(f)await api(`https://www.googleapis.com/drive/v3/files/${f.id}`,{method:'DELETE'});try{google.accounts.oauth2.revoke(token,()=>{})}catch{}token=null;S.sync={};save()},
  forget(){token=null;exp=0},
 };
})();

/* ---------- caseworker sharing (end-to-end encrypted, no server) ----------
 * A caseworker has an ECDH P-256 key pair; the public half is their
 * "caseworker code". A client encrypts a status-only update to that code, and
 * only the caseworker's device can open it. The private key lives inside the
 * caseworker's own encrypted vault (S.cw.priv).
 */
const b64u=u8=>b64(u8).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=s=>unb64(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4));
const ECDH={name:'ECDH',namedCurve:'P-256'};
async function shareKey(priv,pub){const bits=await crypto.subtle.deriveBits({name:'ECDH',public:pub},priv,256);const hk=await crypto.subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),info:enc.encode('mobh-share-v1')},hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function makeCaseworker(name,org){const kp=await crypto.subtle.generateKey(ECDH,true,['deriveBits']);const pub=new Uint8Array(await crypto.subtle.exportKey('raw',kp.publicKey));return {on:true,name,org,priv:await crypto.subtle.exportKey('jwk',kp.privateKey),code:`CW1.${b64u(pub)}.${b64u(enc.encode([name,org].filter(Boolean).join(', ')))}`,clients:{}}}
function parseCwCode(code){const m=String(code).trim().match(/^CW1\.([\w-]{80,90})\.([\w-]*)$/);if(!m)return null;let label='';try{label=dec.decode(unb64u(m[2]))}catch{}return {pub:unb64u(m[1]),label}}
async function sealUpdate(cwCode,payload){const c=parseCwCode(cwCode);const pub=await crypto.subtle.importKey('raw',c.pub,ECDH,false,[]);const eph=await crypto.subtle.generateKey(ECDH,true,['deriveBits']);const key=await shareKey(eph.privateKey,pub);const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(payload))));const ep=new Uint8Array(await crypto.subtle.exportKey('raw',eph.publicKey));const out=new Uint8Array(65+12+ct.length);out.set(ep);out.set(iv,65);out.set(ct,77);return 'MOBH1.'+b64u(out)}
async function openUpdate(pkg){const m=String(pkg).replace(/\s+/g,'').match(/MOBH1\.([\w-]+)/);if(!m)throw new Error('format');const u=unb64u(m[1]);const priv=await crypto.subtle.importKey('jwk',S.cw.priv,ECDH,false,['deriveBits']);const ep=await crypto.subtle.importKey('raw',u.slice(0,65),ECDH,false,[]);const key=await shareKey(priv,ep);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(65,77)},key,u.slice(77))))}
const daysAgo=iso=>Math.floor((Date.now()-new Date(iso))/864e5);
function attention(c){const why=[];const td=today();
 for(const a of c.apps||[]){const pr=P.find(p=>p.id===a.id);const pn=pr?t(pr.name):a.id;
  if(a.status==='More info requested')why.push(t('{program}: more info requested',{program:pn}));
  if(a.nextDate&&a.nextDate<td)why.push(t('{program}: next step was due {date}',{program:pn,date:fmtDate(a.nextDate)}));
  else if(a.nextDate&&(new Date(a.nextDate)-new Date(td))/864e5<=7)why.push(t('{program}: {step} on {date}',{program:pn,step:a.next||t('next step'),date:fmtDate(a.nextDate)}))}
 if(c.sent&&daysAgo(c.sent)>=14)why.push(t('No update in {n} days',{n:daysAgo(c.sent)}));
 return why}

/* ---------- live sync (optional; needs the Worker API in src/worker.js) ----------
 * Same locked update codes as above, delivered through a mailbox on the
 * server instead of copy and paste. The server stores only ciphertext.
 */
const hexHash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',typeof s==='string'?enc.encode(s):s))].map(x=>x.toString(16).padStart(2,'0')).join('');
function buildPayload(ids,inc,phone){return {v:1,cid:S.clientId,name:name()||t('Client'),phone:phone?S.profile.phone||'':'',sent:new Date().toISOString(),apps:ids.map(id=>{const a=appOf(id);return {id,status:a.status,next:a.next,nextDate:a.nextDate,conf:inc?a.conf:''}})}}
function importUpdate(u,slot){if(!u||!u.cid)throw new Error('bad');const old=S.cw.clients[u.cid];if(old&&old.sent>=u.sent)return false;S.cw.clients[u.cid]={...(old||{}),name:u.name,phone:u.phone,apps:u.apps,sent:u.sent,received:new Date().toISOString(),...(slot?{slot}:{})};return true}
const Live=(()=>{let ok=null,pushT=null,pullT=null,checking=false;
 const avail=()=>ok===true;
 async function probe(){if(ok!==null)return ok;try{const r=await fetch('/api/health',{cache:'no-store'});ok=r.ok&&(await r.json()).sync===true}catch{ok=false}return ok}
 const mboxOf=code=>hexHash(parseCwCode(code).pub);
 async function register(){if(!S||!S.cw||!avail())return false;if(!S.cw.token)S.cw.token=b64u(crypto.getRandomValues(new Uint8Array(32)));const mb=await mboxOf(S.cw.code);
  const r=await fetch(`/api/mailbox/${mb}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({tokenHash:await hexHash(S.cw.token)})});if(r.ok){S.cw.live=true;S.cw.mbox=mb;save()}return r.ok}
 async function send(cw){S.clientId=S.clientId||uid();const ids=P.map(p=>p.id).filter(id=>appOf(id).status!=='Not started');const mb=await mboxOf(cw.code);
  const pkg=await sealUpdate(cw.code,buildPayload(ids,cw.conf,cw.phone));
  const r=await fetch(`/api/mailbox/${mb}/updates`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({slot:await hexHash(S.clientId+':'+mb),pkg})});
  cw.err=r.ok?'':r.status===404?'notlive':'failed';if(r.ok)cw.lastSent=new Date().toISOString();return r.ok}
 async function pushAll(){if(!avail()||demo||!S||!S.caseworkers)return;for(const cw of S.caseworkers.filter(c=>c.live)){try{await send(cw)}catch{cw.err='failed'}}save()}
 async function pull(){if(!avail()||!S||!S.cw||!S.cw.live||checking)return 0;checking=true;let n=0;
  try{const r=await fetch(`/api/mailbox/${S.cw.mbox}/updates?since=${S.cw.since||0}`,{headers:{authorization:'Bearer '+S.cw.token},cache:'no-store'});
   if(r.status===404||r.status===403){S.cw.live=false;save();return 0}if(!r.ok)return 0;const j=await r.json();
   for(const it of j.items){try{if(importUpdate(await openUpdate(it.pkg),it.slot))n++}catch{}}
   S.cw.since=j.now-5*60e3; // KV lists can lag a little, so look back a few minutes; older copies are ignored
   S.cw.checked=new Date().toISOString();save()}catch{}finally{checking=false}return n}
 async function forget(slot){if(!avail()||!S.cw||!S.cw.live||!slot)return;try{await fetch(`/api/mailbox/${S.cw.mbox}/updates/${slot}`,{method:'DELETE',headers:{authorization:'Bearer '+S.cw.token}})}catch{}}
 function changed(){clearTimeout(pushT);pushT=setTimeout(pushAll,1500)}
 function watch(){if(pullT&&location.hash==='#caseload')return;clearInterval(pullT);pullT=null;if(location.hash!=='#caseload'||!S||!S.cw||!S.cw.live)return;const go=()=>pull().then(n=>{if(n){toast(t('{n} new updates',{n}));route()}else if(location.hash==='#caseload'){const el=$('#liveChecked');if(el)el.textContent=fmtTime(S.cw.checked)}});go();pullT=setInterval(()=>{if(location.hash!=='#caseload'||!S){clearInterval(pullT);pullT=null;return}go()},60e3)}
 function stop(){clearInterval(pullT);pullT=null}
 return {probe,avail,register,send,pushAll,pull,forget,changed,watch,stop};
})();
Live.probe().then(v=>{if(v&&S&&['#share','#caseload'].includes(location.hash))route()});

/* ---------- voice ---------- */
let dict=null,SR=window.SpeechRecognition||window.webkitSpeechRecognition,cur=null;
const voiceOK=()=>!!(dict||SR);
function setVoiceClass(){document.body.classList.toggle('voice',voiceOK())}
setVoiceClass();
(async()=>{try{if(window.claude&&claude.use){dict=await claude.use('dictation');if(dict){dict.onFinal(({text})=>cur&&cur.final(text));dict.onPartial(({text})=>cur&&cur.partial&&cur.partial(text));dict.onState(({state})=>{if(state!=='listening'&&cur){cur.end();cur=null}})}setVoiceClass();route()}}catch{}})();
function listen(h){ // h:{final,partial,end}
 stopListen();cur=h;
 if(dict){dict.start().catch(e=>{toast(e&&String(e.message||e).includes('not_granted')?t('Microphone not allowed. You can type instead.'):t('Could not start the microphone.'));h.end();cur=null});return}
 if(SR){const r=new SR();r.lang=i18n.speech;r.interimResults=true;r.onresult=e=>{let fin='',part='';for(const x of e.results)(x.isFinal?fin+=x[0].transcript:part+=x[0].transcript);if(part&&h.partial)h.partial(part);if(fin)h.final(fin)};r.onerror=()=>toast(t('Could not hear you. You can type instead.'));r.onend=()=>{if(cur===h){h.end();cur=null}};h._r=r;try{r.start()}catch{h.end();cur=null}}
}
function stopListen(){if(!cur)return;const h=cur;if(dict)dict.stop().catch(()=>{});else if(h._r)h._r.stop()}
function say(text){try{if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=i18n.speech;u.rate=.95;speechSynthesis.speak(u)}catch{}}

/* spoken-answer cleanup (English and Spanish number words) */
const NUMW={zero:0,oh:0,o:0,one:1,two:2,three:3,four:4,for:4,five:5,six:6,seven:7,eight:8,ate:8,nine:9,cero:0,uno:1,un:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9};
function spokenDigits(s){return s.toLowerCase().split(/[\s,.-]+/).map(w=>w in NUMW?NUMW[w]:w).join(' ').replace(/(\d)\s+(?=\d)/g,'$1')}
function normalize(f,s){
 s=s.trim().replace(/[.]$/,'');
 if(f.type==='ssn'){const d=spokenDigits(s).replace(/\D/g,'');return d.length===9?`${d.slice(0,3)}-${d.slice(3,5)}-${d.slice(5)}`:d}
 if(f.type==='tel'){const d=spokenDigits(s).replace(/\D/g,'');return d.length===10?`${d.slice(0,3)}-${d.slice(3,6)}-${d.slice(6)}`:d}
 if(f.type==='number')return spokenDigits(s).replace(/[^\d.]/g,'');
 if(f.type==='date'){const m=s.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);const dt=m?new Date(+m[3]<100?1900+ +m[3]:+m[3],m[1]-1,+m[2]):new Date(s.replace(/(\d+)(st|nd|rd|th)/,'$1'));if(isNaN(dt))return '';return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`}
 if(f.type==='select'){const lo=s.toLowerCase();const o=f.opt.filter(Boolean);const hit=o.find(x=>lo.includes(x.toLowerCase())||lo.includes(t(x).toLowerCase()));if(hit)return hit;
  const w=a=>new RegExp(`(?<!\\p{L})(${a.join('|')})(?!\\p{L})`,'u');const yes=w(['yes','yeah','yep','i am','i do','sí','si','claro',t('yes').toLowerCase()]),no=w(['no','nope','not',"don't",t('no').toLowerCase()]);
  return (yes.test(lo)?o.find(x=>x.startsWith('Yes')):no.test(lo)?o.find(x=>x.startsWith('No')):null)||''}
 if(f.type==='email')return s.toLowerCase().replace(/\s+(at|arroba)\s+/,'@').replace(/\s+(dot|punto)\s+/g,'.').replace(/\s/g,'');
 return s.charAt(0).toUpperCase()+s.slice(1);
}

/* ---------- readiness ---------- */
const val=(p,k)=>LISTS[k]?listFilled(p,k):!!(p[k]&&String(p[k]).trim());
const docHas=tags=>S.docs.some(d=>d.tags.some(x=>tags.split('|').includes(x)));
function ready(pr){const p=S.profile;const fs=pr.fields;const fOK=fs.filter(k=>val(p,k)).length;const ds=pr.docs.filter(d=>!d[2]||d[2](p));const dOK=ds.filter(d=>docHas(d[0])).length;return {fOK,fT:fs.length,dOK,dT:ds.length,pct:Math.round(100*(fOK+dOK)/(fs.length+ds.length||1)),ds}}
const appOf=id=>S.apps[id]||(S.apps[id]={status:'Not started',log:[],conf:'',next:'',nextDate:'',notes:''});
const answers=(f,d)=>t('{a} of {b} answers',{a:f,b:d});
const docsOf=(f,d)=>t('{a} of {b} documents',{a:f,b:d});

/* ---------- views ---------- */
const V={};
const name=()=>[S.profile.first,S.profile.last].filter(Boolean).join(' ');
V.home=()=>{
 const rows=P.map(pr=>{const r=ready(pr),a=appOf(pr.id);return `<a class="card" href="#app-${pr.id}" style="text-decoration:none;display:block"><div class="row"><h3 style="margin:0" class="sp">${esc(t(pr.name))}</h3><span class="pill ${statPill(a.status)}">${esc(t(a.status))}</span></div><p class="hint" style="margin:.3em 0">${esc(t(pr.agency))}</p><div class="bar" aria-label="${esc(t('{n}% ready',{n:r.pct}))}"><i style="width:${r.pct}%"></i></div><p class="hint" style="margin:.4em 0 0">${answers(r.fOK,r.fT)} · ${docsOf(r.dOK,r.dT)}${a.nextDate?` · ${esc(t('next: {date}',{date:fmtDate(a.nextDate)}))}`:''}</p></a>`}).join('');
 const filled=F.filter(f=>val(S.profile,f[0])).length;
 const due=P.map(pr=>({pr,a:appOf(pr.id)})).filter(x=>x.a.nextDate).sort((a,b)=>a.a.nextDate.localeCompare(b.a.nextDate));
 return `<div class="band"><h1>${name()?esc(t('Hi {name}.',{name:S.profile.first}))+' ':''}${esc(t('Fill it in once, use it everywhere.'))}</h1>
 <p style="max-width:60ch">${t('Your profile has <b>{a} of {b}</b> answers and you have <b>{n}</b> documents saved. Every application below fills itself in from them.',{a:filled,b:F.length,n:S.docs.length})}</p>
 <div class="row"><a href="#talk"><button class="pri">${esc(t('Answer questions out loud or by typing'))}</button></a><a href="#documents"><button>${esc(t('Add a document'))}</button></a></div></div>
 ${due.length?`<section class="sec"><h2>${esc(t('Coming up'))}</h2><ul class="chk">${due.map(x=>`<li><b class="m">•</b><span><b>${esc(fmtDate(x.a.nextDate))}</b> · ${esc(t(x.pr.name))}: ${esc(x.a.next||t('Follow up'))}</span></li>`).join('')}</ul></section>`:''}
 <section class="sec"><h2>${esc(t('Your applications'))}</h2><div class="grid">${rows}</div></section>`;
};

function fieldHTML(f,v,id){
 const sens=f.sens?' autocomplete="off"':'';
 let input;
 if(f.type==='select')input=`<select id="${id}" data-k="${f.key}">${f.opt.map(o=>`<option${o===v?' selected':''} value="${esc(o)}">${o?esc(t(o)):esc(t('Choose…'))}</option>`).join('')}</select>`;
 else if(f.type==='textarea')input=`<textarea id="${id}" data-k="${f.key}">${esc(v)}</textarea>`;
 else input=`<input id="${id}" data-k="${f.key}" type="${f.type==='ssn'?'password':f.type==='number'?'text':f.type}" inputmode="${f.type==='number'||f.type==='ssn'?'numeric':'text'}" value="${esc(v)}"${sens}>`;
 return `<div class="field"><label for="${id}">${esc(t(f.label))}${f.opt&&f.type!=='select'?` <span class="hint">${esc(t(f.opt))}</span>`:''}</label><div class="wrap">${input}<button class="mic" type="button" data-mic="${id}" aria-label="${esc(t('Speak your answer for {label}',{label:t(f.label)}))}" title="${esc(t('Speak'))}">🎤</button>${f.type==='ssn'?`<button type="button" class="sm" data-reveal="${id}">${esc(t('Show'))}</button>`:''}</div></div>`;
}
function listHTML(k){const L=LISTS[k];const rows=S.profile[k]||[];
 return `<div><h3>${esc(t(L.label))}</h3>${rows.map((r,i)=>`<div class="mem"><div class="f2">${L.fields.map(([fk,lab,type,opt])=>fieldHTML({key:`${k}.${i}.${fk}`,label:lab,type:type||'text',opt},r[fk]||'',`f-${k}-${i}-${fk}`)).join('')}</div><button class="sm ghost" data-del="${k}.${i}">${esc(t('Remove'))}</button></div>`).join('')}<button class="sm" data-add="${k}">${esc(t(L.add))}</button></div>`}
V.profile=()=>`<h1>${esc(t('My profile'))}</h1><p class="hint">${esc(t('Saved automatically, encrypted on this device. Tap 🎤 next to any box to speak your answer.'))}</p>
 <div class="scroll row" style="margin:12px 0 20px">${SECTIONS.map(([s,l])=>`<a href="#profile" data-jump="sec-${s}" class="pill">${esc(t(l))}</a>`).join('')}</div>
 ${SECTIONS.map(([s,l])=>`<section class="sec" id="sec-${s}"><h2>${esc(t(l))}</h2><div class="f2">${F.filter(f=>f[2]===s).map(f=>fieldHTML(FM[f[0]],S.profile[f[0]]||'',`f-${f[0]}`)).join('')}</div>${Object.keys(LISTS).filter(k=>LISTS[k].sec===s).map(k=>`<div style="margin-top:20px">${listHTML(k)}</div>`).join('')}</section>`).join('')}`;

const docOpts=skip=>Object.entries(DOCS).filter(([k])=>!(skip||[]).includes(k)).map(([k,v])=>`<option value="${k}">${esc(t(v))}</option>`).join('');
V.documents=()=>`<h1>${esc(t('Documents'))}</h1><p style="max-width:65ch">${esc(t('Upload each document once. Tag what it proves, and every application that needs that proof will use it. Photos of paper documents are fine.'))}</p>
 <div class="card" style="margin:16px 0"><div class="f2"><div><label for="upType">${esc(t('What is it?'))}</label><select id="upType">${docOpts()}</select></div><div><label for="upFile">${esc(t('File (photo or PDF)'))}</label><input id="upFile" type="file" accept="image/*,application/pdf"></div></div><p class="hint">${esc(t('It is encrypted before it is saved on this device.'))}</p><button class="pri" id="upBtn">${esc(t('Save document'))}</button></div>
 ${S.docs.length?`<div class="scroll"><table><thead><tr><th>${esc(t('Document'))}</th><th>${esc(t('Counts as'))}</th><th>${esc(t('Used by'))}</th><th></th></tr></thead><tbody>${S.docs.map(d=>`<tr><td><b>${esc(d.name)}</b><br><span class="hint">${esc(fmtDate(d.added))} · ${Math.ceil(d.size/1024)} KB</span></td><td>${d.tags.map(x=>`<span class="pill">${esc(t(DOCS[x]||x))}</span>`).join(' ')}<br><select class="sm" data-tag="${d.id}" aria-label="${esc(t('Also counts as…'))}" style="margin-top:6px;min-height:36px"><option value="">${esc(t('+ Also counts as…'))}</option>${docOpts(d.tags)}</select></td><td>${P.filter(pr=>pr.docs.some(x=>x[0].split('|').some(y=>d.tags.includes(y)))).map(pr=>esc(t(pr.name))).join(', ')||'—'}</td><td><div class="row"><button class="sm" data-view="${d.id}">${esc(t('View'))}</button><button class="sm ghost" data-rm="${d.id}">${esc(t('Delete'))}</button></div></td></tr>`).join('')}</tbody></table></div>`:`<p class="note">${esc(t('No documents yet. A good first one is your ID or a recent utility bill.'))}</p>`}`;

function answer(k){const p=S.profile;
 if(LISTS[k]){const rows=(p[k]||[]).filter(r=>Object.keys(r).some(x=>x!=='id'&&r[x]));return rows.length?rows.map(r=>LISTS[k].fields.map(([fk,,ty])=>r[fk]?(ty==='ssn'?t('SSN on file'):ty==='date'?fmtDate(r[fk]):ty==='select'?t(r[fk]):r[fk]):'').filter(Boolean).join(', ')).join(' | '):''}
 const f=FM[k],v=p[k];if(!v)return '';return f.type==='date'?fmtDate(v):f.type==='select'?t(v):v}
const mask=(k,v)=>FM[k]&&FM[k].sens&&v?'•••'+String(v).slice(-4):v;
const labelOf=k=>t(FM[k]?FM[k].label:LISTS[k].label);
V.app=id=>{const pr=P.find(x=>x.id===id);if(!pr)return V.applications();const r=ready(pr),a=appOf(id);
 return `<p><a href="#applications">← ${esc(t('All applications'))}</a></p><h1>${esc(t(pr.name))}</h1><p class="hint">${esc(t(pr.agency))}</p>
 ${(pr.alerts||[]).map(x=>`<p class="note warn">${esc(t(x))}</p>`).join('')}
 <div class="band"><div class="row"><div class="sp"><div class="bar"><i style="width:${r.pct}%"></i></div><p style="margin:.4em 0 0"><b>${esc(t('{n}% ready',{n:r.pct}))}</b> · ${answers(r.fOK,r.fT)} · ${docsOf(r.dOK,r.dT)}</p></div><button class="pri" data-packet="${id}">${esc(t('Get my filled-in packet'))}</button></div></div>
 <section class="sec"><h2>${esc(t('How to apply'))}</h2><p style="max-width:70ch">${esc(t(pr.how))}</p><div class="row">${pr.links.map(([l,u])=>`<a href="${u}" target="_blank" rel="noopener"><button class="sm">${esc(t(l))} ↗</button></a>`).join('')}</div>${pr.phone?`<p>${esc(t('Phone'))}: <b>${esc(pr.phone)}</b></p>`:''}</section>
 <section class="sec"><h2>${esc(t('Your answers for this application'))}</h2><p class="hint">${esc(t("Use Copy to paste each answer into the agency's online form. Missing answers link to your profile."))}</p>
 ${pr.fields.map(k=>{const v=answer(k);return `<div class="ans"><span>${esc(labelOf(k))}</span><span class="v ${v?'':'miss'}">${v?esc(mask(k,v)):esc(t('Missing'))}</span>${v?`<button class="sm" data-copy="${k}">${esc(t('Copy'))}</button>`:`<a href="#profile" data-jump="${FM[k]?'f-'+k:'sec-'+LISTS[k].sec}"><button class="sm">${esc(t('Fill in'))}</button></a>`}</div>`}).join('')}</section>
 <section class="sec"><h2>${esc(t('Documents checklist'))}</h2><ul class="chk">${r.ds.map(d=>{const have=S.docs.filter(x=>x.tags.some(y=>d[0].split('|').includes(y)));return `<li><b class="m ${have.length?'yes':'no'}">${have.length?'✓':'✗'}</b><span>${esc(t(d[1]))}${have.length?`<br><span class="hint">${esc(t('Using: {files}',{files:have.map(h=>h.name).join(', ')}))}</span>`:` <a href="#documents">${esc(t('Upload'))}</a>`}</span></li>`}).join('')}</ul></section>
 <section class="sec"><h2>${esc(t('Track this application'))}</h2><div class="f2">
  <div><label for="st">${esc(t('Status'))}</label><select id="st">${STAT.map(s=>`<option value="${esc(s)}"${s===a.status?' selected':''}>${esc(t(s))}</option>`).join('')}</select></div>
  <div><label for="conf">${esc(t('Confirmation or case number'))}</label><input id="conf" value="${esc(a.conf)}"></div>
  <div><label for="nx">${esc(t('Next step'))}</label><input id="nx" value="${esc(a.next)}" placeholder="${esc(t('Like: phone interview'))}"></div>
  <div><label for="nxd">${esc(t('Next step date'))}</label><input id="nxd" type="date" value="${esc(a.nextDate)}"></div></div>
  <div style="margin-top:14px"><label for="nt">${esc(t('Notes'))}</label><textarea id="nt">${esc(a.notes)}</textarea></div>
  <div class="row" style="margin-top:12px"><button class="pri" data-track="${id}">${esc(t('Save update'))}</button></div>
  ${a.log.length?`<h3 style="margin-top:20px">${esc(t('History'))}</h3><ul class="chk">${a.log.slice().reverse().map(l=>`<li><b class="m">•</b><span><b>${esc(fmtDate(l.d))}</b> · ${esc(logText(l))}</span></li>`).join('')}</ul>`:''}</section>`};
const logText=l=>l.k==='status'?t('Status: {s}',{s:t(l.s)}):l.k==='next'?(l.date?t('Next step: {step} on {date}',{step:l.step||t('follow up'),date:fmtDate(l.date)}):t('Next step: {step}',{step:l.step||t('follow up')})):(l.t||'');
V.applications=()=>`<h1>${esc(t('Applications'))}</h1><div class="scroll"><table class="stack"><thead><tr><th>${esc(t('Program'))}</th><th>${esc(t('Ready'))}</th><th>${esc(t('Status'))}</th><th>${esc(t('Next step'))}</th></tr></thead><tbody>${P.map(pr=>{const r=ready(pr),a=appOf(pr.id);return `<tr><td><a href="#app-${pr.id}"><b>${esc(t(pr.name))}</b></a></td><td>${r.pct}%</td><td><span class="pill ${statPill(a.status)}">${esc(t(a.status))}</span></td><td>${esc(a.next)}${a.nextDate?` (${esc(fmtDate(a.nextDate))})`:''}</td></tr>`}).join('')}</tbody></table></div>`;

/* talk-through interview */
let tq=0,speakNext=false;
const QS=()=>F.map(f=>FM[f[0]]).filter(f=>!(f.key==='alien'&&S.profile.citizen==='Yes')&&!(['conditions','unableSince','meds'].includes(f.key)&&S.profile.disabled!=='Yes')&&!(f.key==='dueDate'&&S.profile.pregnant!=='Yes')&&!(['employer','employerPhone'].includes(f.key)&&(!S.profile.employed||S.profile.employed==='No')));
V.talk=()=>{const qs=QS();const todo=qs.filter(f=>!val(S.profile,f.key));if(!todo.length)return `<div class="talk"><h1>${esc(t("You've answered everything"))}</h1><p>${t('Your profile is complete. You can still edit any answer in <a href="#profile">My profile</a>, or add people, income and doctors there.')}</p></div>`;
 tq=Math.min(tq,todo.length-1);const f=todo[tq];
 return `<div class="talk"><p class="hint">${esc(t('Question {n} of {total}',{n:qs.length-todo.length+1,total:qs.length}))} · ${esc(t(SECTIONS.find(s=>s[0]===f.sec)[1]))}</p>
 <div class="bar"><i style="width:${Math.round(100*(qs.length-todo.length)/qs.length)}%"></i></div>
 <p class="q" id="tqText">${esc(t(f.label).replace(/\?$/,''))}?</p>${f.opt&&f.type!=='select'?`<p class="hint">${esc(t(f.opt))}</p>`:''}
 ${voiceOK()?`<div class="row" style="margin:10px 0"><button class="bigmic pri" id="talkMic">🎤<br>${esc(t('Tap to talk'))}</button><button class="sm" id="readQ">${esc(t('Read question aloud'))}</button></div><p class="hint" id="heard" aria-live="polite"></p>`:`<p class="note">${esc(t("Voice input isn't available in this browser. Type your answer below. Chrome, Edge and Safari support it."))}</p>`}
 ${fieldHTML(f,S.profile[f.key]||'','talkIn')}
 <div class="row" style="margin-top:14px"><button class="pri" id="talkSave">${esc(t('Save and next'))}</button><button id="talkSkip">${esc(t('Skip for now'))}</button></div></div>`};

V.share=()=>{const roles=[N('Caseworker'),N('Family member'),N('Friend'),N('Legal aid'),N('Other')];const cws=S.caseworkers||[];const progs=P.map(pr=>`<label style="font-weight:400;display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:22px;min-height:22px" data-shp="${pr.id}" ${appOf(pr.id).status!=='Not started'?'checked':''}> ${esc(t(pr.name))}</label>`).join('');
 return `<h1>${esc(t('Share progress'))}</h1><p style="max-width:65ch">${esc(t('Share where your applications stand. Updates list only programs, statuses, dates and next steps. They never include your SSN, income, account numbers or documents.'))}</p>
 <p style="margin:14px 0 6px"><b>${esc(t('Include these applications'))}</b></p><div class="f2" style="margin-bottom:8px">${progs}</div>
 <label style="font-weight:400;display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="shConf" style="width:22px;min-height:22px"> ${esc(t('Include confirmation and case numbers'))}</label>
 <section class="sec" style="margin-top:24px"><h2>${esc(t('Send to your caseworker'))}</h2>
 <div class="card"><p>${esc(t('Your caseworker gives you a caseworker code. Paste it here once. The update code this makes is locked so only your caseworker can open it. Send it by text or email.'))}</p>
 ${cws.length?`<label for="cwPick">${esc(t('Caseworker'))}</label><select id="cwPick">${cws.map((c,i)=>`<option value="${i}">${esc(c.label||t('Caseworker'))}</option>`).join('')}<option value="new">${esc(t('Someone new…'))}</option></select>`:''}
 <div id="cwNewBox"${cws.length?' class="hidden"':''} style="margin-top:10px"><label for="cwCode">${esc(t('Caseworker code'))}</label><textarea id="cwCode" placeholder="CW1.…" style="min-height:60px"></textarea></div>
 <label style="font-weight:400;display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="shPhone" style="width:22px;min-height:22px"> ${esc(t('Include my phone number so they can call me'))}</label>
 ${Live.avail()?`<label style="font-weight:400;display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="cwLive" checked style="width:22px;min-height:22px"> ${esc(t('Keep this caseworker updated automatically whenever my applications change'))}</label>`:''}
 <div class="row" style="margin-top:14px"><button class="pri" id="cwMake">${esc(Live.avail()?t('Connect and send update'):t('Make secure update code'))}</button></div><div id="cwOut"></div>
 ${cws.length?`<h3 style="margin-top:20px">${esc(t('Your caseworkers'))}</h3><ul class="chk">${cws.map((c,i)=>`<li><b class="m">${c.live?'✓':'•'}</b><span class="sp"><b>${esc(c.label||t('Caseworker'))}</b><br><span class="hint">${c.live?(c.err==='notlive'?esc(t('Waiting for your caseworker to turn on live updates. Send them the update code for now.')):c.err?esc(t('The last automatic update did not go through. It will try again next time.')):esc(c.lastSent?t('Updates automatically · last sent {time}',{time:fmtTime(c.lastSent)}):t('Updates automatically'))):esc(t('Updates only when you send a code'))}</span></span>${Live.avail()?`<button class="sm" data-cwlive="${i}">${esc(c.live?t('Stop automatic updates'):t('Update automatically'))}</button>`:''}<button class="sm ghost" data-cwrm="${i}">${esc(t('Remove'))}</button></li>`).join('')}</ul>`:''}
 </div></section>
 <section class="sec"><h2>${esc(t('Summary for family or a friend'))}</h2>
 <div class="card"><div class="f2"><div><label for="shWho">${esc(t('Who is it for?'))}</label><input id="shWho" placeholder="${esc(t('Like: my sister Dana'))}"></div><div><label for="shRole">${esc(t('Their role'))}</label><select id="shRole">${roles.map(r=>`<option value="${esc(r)}">${esc(t(r))}</option>`).join('')}</select></div></div>
 <p class="hint">${esc(t('This is plain text that anyone can read.'))}</p><div class="row" style="margin-top:10px"><button id="shMake">${esc(t('Make summary'))}</button></div></div>
 <div id="shOut"></div></section>
 ${S.shares.length?`<h2 style="margin-top:24px">${esc(t('Shared before'))}</h2><ul class="chk">${S.shares.slice().reverse().map(s=>`<li><b class="m">•</b><span><b>${esc(s.who)}</b> (${esc(t(s.role))}) · ${esc(fmtDate(s.d))} · ${esc(t('{n} applications',{n:s.n}))}</span></li>`).join('')}</ul>`:''}
 <p style="margin-top:28px" class="hint">${S.cw&&S.cw.on?`<a href="#caseload">${esc(t('Go to my caseload'))}</a>`:`${esc(t('Are you a caseworker or navigator?'))} <button class="sm ghost" id="cwEnable">${esc(t('Turn on caseworker tools'))}</button>`}</p>`};

V.caseload=()=>{if(!S.cw||!S.cw.on)return V.share();const cs=Object.entries(S.cw.clients||{}).map(([id,c])=>({id,...c,why:attention(c)}));
 const q=(caseQ||'').toLowerCase();const shown=cs.filter(c=>!q||c.name.toLowerCase().includes(q)).sort((a,b)=>(b.why.length>0)-(a.why.length>0)||(a.name||'').localeCompare(b.name||''));
 const att=cs.filter(c=>c.why.length);
 const nextOf=c=>(c.apps||[]).filter(a=>a.nextDate).sort((a,b)=>a.nextDate.localeCompare(b.nextDate))[0];
 return `<h1>${esc(t('My caseload'))}</h1><p class="hint">${esc(S.cw.name)}${S.cw.org?' · '+esc(S.cw.org):''} · ${esc(t('{n} clients',{n:cs.length}))}</p>
 <div class="band"><div class="row"><div class="sp"><h2 style="margin:0">${esc(t('Needs attention'))}</h2><p style="margin:.3em 0 0">${att.length?esc(t('{n} clients need a follow-up.',{n:att.length})):esc(t('Nobody needs a follow-up right now.'))}</p></div></div>
  ${att.length?`<ul class="chk" style="margin-top:10px">${att.map(c=>`<li><b class="m no">!</b><span><button class="ghost sm" data-client="${esc(c.id)}" style="padding:0;min-height:0">${esc(c.name)}</button><br><span class="hint">${c.why.map(esc).join(' · ')}</span></span></li>`).join('')}</ul>`:''}</div>
 ${Live.avail()?`<p class="note">${S.cw.live?`${esc(t('Live updates are on. New updates from clients appear here by themselves.'))} ${esc(t('Last checked:'))} <span id="liveChecked">${esc(fmtTime(S.cw.checked))}</span> <button class="sm" id="livePull">${esc(t('Check now'))}</button>`:`${esc(t('Turn on live updates so clients’ updates arrive here without copy and paste.'))} <button class="sm pri" id="liveOn">${esc(t('Turn on live updates'))}</button>`}</p>`:''}
 <section class="sec"><h2>${esc(t('Add an update by hand'))}</h2><div class="card"><label for="upkg">${esc(t('Paste the update code your client sent'))}</label><textarea id="upkg" placeholder="MOBH1.…" style="min-height:70px"></textarea><div class="row" style="margin-top:10px"><button class="pri" id="cwImport">${esc(t('Open update'))}</button></div></div></section>
 <section class="sec"><h2>${esc(t('Clients'))}</h2>${cs.length?`<input id="caseQ" type="search" placeholder="${esc(t('Search by name'))}" aria-label="${esc(t('Search by name'))}" value="${esc(caseQ)}" style="max-width:360px;margin-bottom:12px">
  <div class="scroll"><table class="stack"><thead><tr><th>${esc(t('Client'))}</th><th>${esc(t('Applications'))}</th><th>${esc(t('Next step'))}</th><th>${esc(t('Last update'))}</th></tr></thead><tbody>${shown.map(c=>{const n=nextOf(c);return `<tr><td><button class="ghost sm" data-client="${esc(c.id)}" style="padding:0;min-height:0;text-align:start"><b>${esc(c.name)}</b></button>${c.why.length?' <span class="pill bad">!</span>':''}</td><td>${(c.apps||[]).filter(a=>a.status!=='Not started').map(a=>{const pr=P.find(p=>p.id===a.id);return `<span class="pill ${statPill(a.status)}" title="${esc(t(a.status))}">${esc(pr?t(pr.name).replace(/ \(.*/,''):a.id)}: ${esc(t(a.status))}</span>`}).join(' ')}</td><td>${n?`${esc(n.next||'')} ${esc(fmtDate(n.nextDate))}`:'—'}</td><td>${esc(c.sent?fmtDate(c.sent.slice(0,10)):'')}</td></tr>`}).join('')}</tbody></table></div>`:`<p class="note">${esc(t('No clients yet. Give clients your caseworker code below; when they send you an update code, paste it above.'))}</p>`}</section>
 <section class="sec"><h2>${esc(t('Your caseworker code'))}</h2><p style="max-width:70ch">${esc(t('Give this code to each client (text, email or printed). It is not secret: it can only lock updates for you, not open anything. Only this device, with your passcode, can open the updates.'))}</p><pre class="share" style="overflow-wrap:anywhere">${esc(S.cw.code)}</pre><div class="row"><button class="pri" id="cwCopyCode">${esc(t('Copy my code'))}</button></div>
 <p class="note">${esc(t('Helping someone in person? Use their phone and their passcode. Nothing about them is stored on your device unless they send you an update.'))}</p>
 <p class="note warn">${esc(t('Your caseload is stored only on this device, encrypted with your passcode. Save a backup file on the Privacy and backup page so you do not lose it.'))}</p></section>`};
let caseQ='';
function clientDlg(id){const c=S.cw.clients[id];showDlg(`<h2>${esc(c.name)}</h2><p class="hint">${esc(t('Last update: {date}',{date:fmtTime(c.sent)}))}${c.phone?` · ${esc(t('Phone'))}: <b>${esc(c.phone)}</b>`:''}</p>
 <div class="scroll"><table><tbody>${(c.apps||[]).map(a=>{const pr=P.find(p=>p.id===a.id);return `<tr><td><b>${esc(pr?t(pr.name):a.id)}</b>${a.conf?`<br><span class="hint">${esc(t('case # {n}',{n:a.conf}))}</span>`:''}</td><td><span class="pill ${statPill(a.status)}">${esc(t(a.status))}</span></td><td>${esc(a.next||'')}${a.nextDate?` · ${esc(fmtDate(a.nextDate))}`:''}</td></tr>`}).join('')}</tbody></table></div>
 <label for="cNote" style="margin-top:14px">${esc(t('Your notes (only on your device)'))}</label><textarea id="cNote">${esc(c.notes||'')}</textarea>
 <div class="row" style="margin-top:12px"><button class="pri" id="cSave">${esc(t('Save notes'))}</button><button id="dNo">${esc(t('Close'))}</button><span class="sp"></span><button class="ghost sm" id="cDel">${esc(t('Remove client'))}</button></div>`);
 $('#cSave').onclick=()=>{c.notes=$('#cNote').value;save();toast(t('Saved'));closeDlg()};
 $('#cDel').onclick=()=>{if($('#cDel').dataset.sure){Live.forget(c.slot);delete S.cw.clients[id];save();closeDlg();route()}else{$('#cDel').dataset.sure=1;$('#cDel').textContent=t('Press again to remove')}};
}

V.privacy=()=>{const dOn=S.sync&&S.sync.driveOn;return `<h1>${esc(t('Privacy and backup'))}</h1><div style="max-width:70ch">
 <p>${esc(t('Everything is kept on this device. Your answers and documents are encrypted with your passcode (AES-256) before they are saved. Nobody, including the people who made this, can read them without your passcode.'))}</p>
 <ul><li>${esc(t('If you forget your passcode, your data cannot be recovered. You would start over.'))}</li><li>${t('On a shared or library computer, press <b>Lock</b> when you finish, and use <b>Erase everything</b> before you leave.')}</li><li>${esc(t('It locks itself after 10 minutes without activity.'))}</li><li>${esc(t("Applications are submitted by you, on the agency's own website, by phone, or in person. This app fills in your answers and checklists; it does not send anything to agencies."))}</li></ul>
 <section class="sec" style="margin-top:28px"><h2>${esc(t('Back up your information'))}</h2>
 <p>${esc(t('A backup keeps your information safe if you lose your phone or clear your browser, and lets you move it to another device. Backups stay encrypted with your passcode, so use a long one that is hard to guess.'))}</p>
 ${demo?`<p class="note">${esc(t('Backups are turned off while you are using sample data.'))}</p>`:`
 <div class="card" style="margin-bottom:14px"><h3>${esc(t('Backup file'))}</h3><p class="hint">${esc(t('Save an encrypted file you can keep on a USB drive or email to yourself. Restore it from the passcode screen on any device.'))}</p><button id="bkFile">${esc(t('Save a backup file'))}</button></div>
 ${Drive.enabled()?`<div class="card"><h3>Google Drive</h3>
  ${dOn?`<p>${esc(t('Backing up to your Google Drive automatically while you are signed in.'))}${S.sync.drive?' '+esc(t('Last backup: {time}',{time:fmtTime(S.sync.drive)})):''}</p><div class="row"><button class="pri" id="drNow">${esc(t('Back up now'))}</button><button id="drOff">${esc(t('Stop and delete the Drive backup'))}</button></div>`
  :`<p class="hint">${esc(t('Keep an encrypted copy in a private app folder in your own Google Drive. Google only stores the locked file and cannot read it. Only this app can see the folder.'))}</p><button class="pri" id="drOn">${esc(t('Connect Google Drive'))}</button>`}
 </div>`:''}`}
 </section>
 <div class="row" style="margin-top:18px"><button id="eraseBtn">${esc(t('Erase everything on this device'))}</button></div></div>`};

/* ---------- router ---------- */
const app=$('#app');
const NAV=[['home',N('Overview')],['talk',N('Talk it through')],['profile',N('My profile')],['documents',N('Documents')],['applications',N('Applications')],['share',N('Share progress')],['caseload',N('Caseload')],['privacy',N('Privacy and backup')]];
function chrome(){
 $('#tabs .in').innerHTML=NAV.filter(([h])=>h!=='caseload'||(S&&S.cw&&S.cw.on)).map(([h,l])=>`<a href="#${h}">${esc(t(l))}</a>`).join('');
 $('#brand').textContent=t('Benefits paperwork helper · Missouri');
 $('#modeTag').textContent=t('Sample data');$('#lockBtn').textContent=t('Lock');
 const langs=i18n.list();const sel=$('#langSel');sel.classList.toggle('hidden',langs.length<2);
 sel.innerHTML=langs.map(l=>`<option value="${l.code}"${l.code===i18n.lang?' selected':''}>${esc(l.name)}</option>`).join('');
 sel.setAttribute('aria-label',t('Language'));
}
function route(){
 chrome();
 if(!S)return;
 const h=(location.hash||'#home').slice(1);
 const base=h.startsWith('app-')?'applications':h;
 document.querySelectorAll('#tabs a').forEach(a=>{if(a.getAttribute('href')==='#'+base)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 app.innerHTML=h.startsWith('app-')?V.app(h.slice(4)):(V[h]||V.home)();
 if(h==='talk'){const i=$('#talkIn');i&&i.focus()}
 if(h==='caseload')Live.watch();else Live.stop();
}
window.addEventListener('hashchange',()=>{stopListen();route();window.scrollTo(0,0)});
$('#langSel').addEventListener('change',e=>{i18n.set(e.target.value);S?route():start()});

/* ---------- events ---------- */
function setPath(k,v){const parts=k.split('.');if(parts.length===1)S.profile[k]=v;else{const [L,i,f]=parts;S.profile[L][+i][f]=v}save()}
app.addEventListener('change',e=>{const el=e.target;
 if(el.id==='cwPick'){$('#cwNewBox').classList.toggle('hidden',el.value!=='new');return}
 if(el.dataset.k&&el.id!=='talkIn')setPath(el.dataset.k,el.value);
 if(el.dataset.tag&&el.value){const d=S.docs.find(x=>x.id===el.dataset.tag);d.tags.push(el.value);save();route()}
});
app.addEventListener('input',e=>{const el=e.target;if(el.id==='caseQ'){caseQ=el.value;route();const q=$('#caseQ');q.focus();q.setSelectionRange(q.value.length,q.value.length);return}if(el.dataset.k&&el.id!=='talkIn'&&el.tagName!=='SELECT')setPath(el.dataset.k,el.value)});
function download(filename,data,type){return (async()=>{if(dl){try{await dl.save({filename,data});return true}catch{toast(t('Download was not completed'));return false}}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;document.body.append(a);a.click();a.remove();return true})()}
app.addEventListener('click',async e=>{const b=e.target.closest('button,a[data-jump]');if(!b)return;const d=b.dataset;
 if(d.jump){e.preventDefault();const go=()=>{const el=document.getElementById(d.jump);if(el){el.scrollIntoView({block:'center'});const i=el.matches('input,select,textarea')?el:el.querySelector('input,select,textarea');i&&i.focus({preventScroll:true})}};if(!location.hash.startsWith('#profile')){location.hash='profile';setTimeout(go,50)}else go();return}
 if(d.mic){const inp=document.getElementById(d.mic);if(cur){stopListen();return}const k=inp.dataset.k;const f=FM[k]||(()=>{const [L,,fk]=k.split('.');const x=LISTS[L].fields.find(z=>z[0]===fk);return {type:x[2]||'text',opt:x[3]}})();b.classList.add('on');const base=inp.tagName==='SELECT'?'':inp.value;
  listen({final:s=>{const v=normalize(f,s);if(inp.tagName==='SELECT'){if(v)inp.value=v}else inp.value=(f.type==='text'||f.type==='textarea')&&base?base+' '+v:v;inp.dispatchEvent(new Event(inp.tagName==='SELECT'?'change':'input',{bubbles:true}));const h=$('#heard');if(h)h.textContent=t('Heard: “{text}”',{text:s})},partial:s=>{const h=$('#heard');if(h)h.textContent='…'+s},end:()=>b.classList.remove('on')});return}
 if(d.reveal){const i=document.getElementById(d.reveal);i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?t('Show'):t('Hide');return}
 if(d.add){S.profile[d.add].push({id:uid()});save();route();return}
 if(d.del){const [L,i]=d.del.split('.');S.profile[L].splice(+i,1);save();route();return}
 if(d.copy){copy(String(answer(d.copy)));return}
 if(d.rm){showDlg(`<h2>${esc(t('Delete this document?'))}</h2><p>${esc(S.docs.find(x=>x.id===d.rm).name)}</p><div class="row"><button class="pri" id="dYes">${esc(t('Delete'))}</button><button id="dNo">${esc(t('Cancel'))}</button></div>`);$('#dYes').onclick=async()=>{S.docs=S.docs.filter(x=>x.id!==d.rm);await kvDel('doc:'+d.rm);save();closeDlg();route()};return}
 if(d.view){const doc=S.docs.find(x=>x.id===d.view);const bytes=await getDocBytes(doc.id);if(!bytes){toast(t('Could not open the file'));return}const url=URL.createObjectURL(new Blob([bytes],{type:doc.mime}));showDlg(`<h2>${esc(doc.name)}</h2>${doc.mime.startsWith('image/')?`<img src="${url}" alt="${esc(doc.name)}" style="max-width:100%">`:`<p><a href="${url}" target="_blank" rel="noopener">${esc(t('Open the PDF'))}</a></p>`}<div class="row" style="margin-top:12px"><button id="dNo">${esc(t('Close'))}</button></div>`);return}
 if(d.packet){packet(d.packet);return}
 if(d.track){const a=appOf(d.track);const ns=$('#st').value;if(ns!==a.status)a.log.push({d:today(),k:'status',s:ns});const nx=$('#nx').value,nxd=$('#nxd').value;if((nx!==a.next||nxd!==a.nextDate)&&(nx||nxd))a.log.push({d:today(),k:'next',step:nx,date:nxd});Object.assign(a,{status:ns,conf:$('#conf').value,next:nx,nextDate:nxd,notes:$('#nt').value});save();Live.changed();toast(t('Saved'));route();return}
 if(b.id==='upBtn'){const file=$('#upFile').files[0];if(!file){toast(t('Choose a file first'));return}if(file.size>15e6){toast(t('That file is over 15 MB'));return}const id=uid();await putDocBytes(id,new Uint8Array(await file.arrayBuffer()));S.docs.push({id,name:file.name,mime:file.type||'application/octet-stream',size:file.size,tags:[$('#upType').value],added:today()});save();toast(t('Document saved'));route();return}
 if(b.id==='talkSave'||b.id==='talkSkip'){const i=$('#talkIn');if(b.id==='talkSave'){if(!i.value.trim()){toast(t('Type or say an answer, or press Skip'));return}setPath(i.dataset.k,i.value)}else tq++;stopListen();route();const q=$('#tqText');if(q&&speakNext)say(q.textContent);return}
 if(b.id==='talkMic'){const m=document.querySelector('[data-mic="talkIn"]');m&&m.click();b.classList.toggle('on',!!cur);return}
 if(b.id==='readQ'){speakNext=true;say($('#tqText').textContent);return}
 if(b.id==='shMake'){const ids=[...document.querySelectorAll('[data-shp]:checked')].map(x=>x.dataset.shp);if(!ids.length){toast(t('Pick at least one application'));return}const who=$('#shWho').value||t('you'),inc=$('#shConf').checked;
  const txt=t('Benefits application update from {from} for {to}',{from:name()||t('me'),to:who})+'\n'+t('As of {date}',{date:fmtDate(today())})+'\n\n'+ids.map(id=>{const pr=P.find(x=>x.id===id),a=appOf(id);return `• ${t(pr.name)}: ${t(a.status)}${inc&&a.conf?` (${t('case # {n}',{n:a.conf})})`:''}${a.next?`\n   ${t('Next:')} ${a.next}${a.nextDate?' · '+fmtDate(a.nextDate):''}`:''}${a.log.length?`\n   ${t('Last update:')} ${fmtDate(a.log[a.log.length-1].d)}`:''}`}).join('\n')+'\n\n'+t('Only statuses are shared here. Contact me for anything else.');
  S.shares.push({who,role:$('#shRole').value,d:today(),n:ids.length});save();
  $('#shOut').innerHTML=`<h2 style="margin-top:24px">${esc(t('Summary'))}</h2><pre class="share" id="shTxt">${esc(txt)}</pre><div class="row"><button class="pri" id="shCopy">${esc(t('Copy summary'))}</button></div>`;$('#shCopy').onclick=()=>copy(txt);return}
 if(b.id==='bkFile'){await kvSet('data',await seal(enc.encode(JSON.stringify(S))));if(await download(`benefits-backup-${today()}.json`,await makeBackup(),'application/json'))toast(t('Backup file saved'));return}
 if(b.id==='drOn'||b.id==='drNow'){b.disabled=true;try{b.id==='drOn'?await Drive.connect():await Drive.backupNow();toast(t('Backed up to Google Drive'))}catch(err){toast(t('Google Drive backup did not finish: {why}',{why:err.message}))}route();return}
 if(b.id==='drOff'){showDlg(`<h2>${esc(t('Stop Google Drive backup?'))}</h2><p>${esc(t('This deletes the backup from your Google Drive. Your information stays on this device.'))}</p><div class="row"><button class="pri" id="dYes">${esc(t('Stop and delete'))}</button><button id="dNo">${esc(t('Cancel'))}</button></div>`);$('#dYes').onclick=async()=>{try{await Drive.remove();toast(t('Drive backup deleted'))}catch(err){toast(err.message)}closeDlg();route()};return}
 if(b.id==='cwMake'){const ids=[...document.querySelectorAll('[data-shp]:checked')].map(x=>x.dataset.shp);if(!ids.length){toast(t('Pick at least one application'));return}
  const pick=$('#cwPick');let code;if(pick&&pick.value!=='new')code=S.caseworkers[+pick.value].code;else code=$('#cwCode').value.trim();
  const c=parseCwCode(code);if(!c){toast(t('That caseworker code doesn’t look right. Ask your caseworker to send it again.'));return}
  S.clientId=S.clientId||uid();S.caseworkers=S.caseworkers||[];if(!S.caseworkers.some(x=>x.code===code))S.caseworkers.push({code,label:c.label,added:today()});
  const inc=$('#shConf').checked,ph=$('#shPhone').checked;const cw=S.caseworkers.find(x=>x.code===code);cw.conf=inc;cw.phone=ph;
  const pkg=await sealUpdate(code,buildPayload(ids,inc,ph));let liveMsg='';
  if($('#cwLive')&&$('#cwLive').checked){cw.live=true;const ok=await Live.send(cw).catch(()=>false);liveMsg=ok?t('Sent. Your caseworker will see it, and future changes will be sent automatically.'):cw.err==='notlive'?t('Your caseworker hasn’t turned on live updates yet. Send them the code below for now; automatic updates will start once they do.'):t('Could not send it right now. Send the code below instead.')}S.shares.push({who:c.label||t('Caseworker'),role:'Caseworker',d:today(),n:ids.length});save();
  $('#cwOut').innerHTML=(liveMsg?`<p class="note">${esc(liveMsg)}</p>`:'')+`<p style="margin-top:14px"><b>${esc(t('Secure update for {who}',{who:c.label||t('your caseworker')}))}</b></p><pre class="share" style="overflow-wrap:anywhere;max-height:160px;overflow:auto">${esc(pkg)}</pre><div class="row"><button class="pri" id="cwCopyPkg">${esc(t('Copy update code'))}</button></div><p class="hint">${esc(t('Paste it into a text or email to your caseworker. Make a new one whenever something changes.'))}</p>`;$('#cwCopyPkg').onclick=()=>copy(pkg);return}
 if(b.id==='liveOn'){b.disabled=true;if(await Live.register()){toast(t('Live updates are on'));route();Live.watch()}else{toast(t('Could not turn on live updates. Try again later.'));b.disabled=false}return}
 if(b.id==='livePull'){b.disabled=true;const n=await Live.pull();toast(n?t('{n} new updates',{n}):t('No new updates'));route();return}
 if(d.cwlive!==undefined){const c=S.caseworkers[+d.cwlive];c.live=!c.live;c.err='';save();if(c.live){await Live.send(c).catch(()=>{});save()}route();return}
 if(d.cwrm!==undefined){S.caseworkers.splice(+d.cwrm,1);save();route();return}
 if(b.id==='cwEnable'){showDlg(`<h2>${esc(t('Turn on caseworker tools'))}</h2><p>${esc(t('You will get a caseworker code to give clients, and a caseload page where you open their updates. Your own profile keeps working as before.'))}</p><form id="cwF"><label for="cwName">${esc(t('Your name'))}</label><input id="cwName" required><label for="cwOrg" style="margin-top:10px">${esc(t('Organization'))}</label><input id="cwOrg" placeholder="Mission: St. Louis"><div class="row" style="margin-top:14px"><button class="pri" type="submit">${esc(t('Turn on'))}</button><button type="button" id="dNo">${esc(t('Cancel'))}</button></div></form>`);
  $('#cwF').onsubmit=async e=>{e.preventDefault();S.cw=await makeCaseworker($('#cwName').value.trim(),$('#cwOrg').value.trim());if(demo)S.cw.clients=sampleClients();else await Live.register().catch(()=>{});save();closeDlg();location.hash='caseload';route()};return}
 if(b.id==='cwCopyCode'){copy(S.cw.code);return}
 if(b.id==='cwImport'){const v=$('#upkg').value;if(!v.trim()){toast(t('Paste an update code first'));return}try{const u=await openUpdate(v);if(!importUpdate(u)){toast(t('You already have this or a newer update from {name}.',{name:S.cw.clients[u.cid].name}));return}save();toast(t('Updated {name}',{name:u.name}));route()}catch{toast(t('This update could not be opened. It may be for a different caseworker, or it was cut off when copied.'))}return}
 if(d.client){clientDlg(d.client);return}
 if(b.id==='eraseBtn'){showDlg(`<h2>${esc(t('Erase everything?'))}</h2><p>${esc(t('This permanently deletes your profile, documents and tracking from this device. It cannot be undone. Backups you saved elsewhere are not touched.'))}</p><div class="row"><button class="pri" id="dYes">${esc(t('Erase everything'))}</button><button id="dNo">${esc(t('Cancel'))}</button></div>`);$('#dYes').onclick=async()=>{await kvClear();location.hash='';location.reload()};return}
});
app.addEventListener('keydown',e=>{if(e.target.id==='talkIn'&&e.key==='Enter'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();$('#talkSave').click()}});

/* dialog */
const dlg=$('#dlg');
function showDlg(h){dlg.innerHTML=h;dlg.showModal();const n=$('#dNo');if(n)n.onclick=closeDlg}
function closeDlg(){dlg.close()}

/* packet */
let dl=null;(async()=>{try{if(window.claude&&claude.use)dl=await claude.use('downloads')}catch{}})();
function packet(id){const pr=P.find(x=>x.id===id),r=ready(pr);
 const lines=pr.fields.map(k=>{const v=answer(k);return `<tr><th>${esc(labelOf(k))}</th><td>${v?esc(v):`<i>${esc(t('Not answered yet'))}</i>`}</td></tr>`}).join('');
 const docs=r.ds.map(d=>{const have=S.docs.filter(x=>x.tags.some(y=>d[0].split('|').includes(y)));return `<li>${have.length?'☑':'☐'} ${esc(t(d[1]))}${have.length?` — ${have.map(h=>esc(h.name)).join(', ')}`:''}</li>`}).join('');
 const html=`<!DOCTYPE html><html lang="${i18n.lang}"><head><meta charset="utf-8"><title>${esc(t(pr.name))}</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#111}th,td{text-align:left;vertical-align:top;padding:6px;border-bottom:1px solid #ccc}th{width:40%}table{border-collapse:collapse;width:100%}h1{margin-bottom:0}</style></head><body><h1>${esc(t(pr.name))}</h1><p>${esc(t(pr.agency))} · ${esc(t('prepared {date} for {name}',{date:fmtDate(today()),name:name()}))}</p><h2>${esc(t('How to apply'))}</h2><p>${esc(t(pr.how))}</p><ul>${pr.links.map(([l,u])=>`<li>${esc(t(l))}: ${u}</li>`).join('')}</ul>${pr.phone?`<p>${esc(t('Phone'))}: ${esc(pr.phone)}</p>`:''}<h2>${esc(t('Your answers'))}</h2><table>${lines}</table><h2>${esc(t('Documents to bring or upload'))}</h2><ul>${docs}</ul><p><small>${esc(t('This sheet contains private information. Keep it safe and shred it when done.'))}</small></p></body></html>`;
 showDlg(`<h2>${esc(t('{program} packet',{program:t(pr.name)}))}</h2><p>${esc(t("Your answers and document checklist on one page, to print or keep beside you while you fill in the agency's form. It includes your full SSN, so keep it private."))}</p><div class="row"><button class="pri" id="pkDl">${esc(t('Download packet'))}</button><button id="pkCopy">${esc(t('Copy as text'))}</button><button id="dNo">${esc(t('Close'))}</button></div>`);
 $('#pkCopy').onclick=()=>{const doc=new DOMParser().parseFromString(html.replace(/<\/(tr|li|p|h1|h2)>/g,'\n$&').replace(/<\/th>/g,': $&'),'text/html');doc.querySelector('style').remove();copy(doc.body.textContent.replace(/\n{3,}/g,'\n\n'))};
 $('#pkDl').onclick=()=>download(`${pr.id}-packet.html`,html,'text/html');
}

/* ---------- lock screen ---------- */
async function start(){
 chrome();
 if(!idb)idb=await openDB();
 const meta=await kvGet('meta');
 const storeNote=idb?'':`<p class="note warn">${esc(t('This browser is not letting the app save data, so anything you enter will be lost when you close the page.'))}</p>`;
 app.innerHTML=`<div class="lock"><div class="card"><h1>${esc(meta?t('Welcome back'):t('Fill in your information once. Use it for every application.'))}</h1>
 ${meta?`<p>${esc(t('Enter your passcode to open your saved information.'))}</p>`:`<p>${esc(t('One profile and one set of documents for state ID, child care, SSI/SSDI, MO HealthNet, Section 8, SNAP, WIC and LIHEAP. Type or speak your answers.'))}</p><p class="hint">${esc(t('Choose a passcode. It encrypts everything on this device. It cannot be recovered if you forget it.'))}</p>`}
 ${storeNote}<form id="lk"><label for="pw">${esc(t('Passcode'))}</label><input id="pw" type="password" autocomplete="${meta?'current-password':'new-password'}" required>${meta?'':`<label for="pw2" style="margin-top:10px">${esc(t('Type it again'))}</label><input id="pw2" type="password" autocomplete="new-password" required>`}
 <p id="lkErr" class="no" role="alert"></p><div class="row"><button class="pri" type="submit">${esc(meta?t('Open'):t('Create my private profile'))}</button></div></form>
 <hr style="margin:20px 0;border:0;border-top:1px solid var(--line)">
 <p class="hint">${esc(t('Just looking? Explore with a made-up person. Nothing is saved.'))}</p><button id="demoBtn">${esc(t('Try it with sample data'))}</button>
 <details style="margin-top:18px"><summary>${esc(t('Restore from a backup'))}</summary><p class="hint">${esc(t('This replaces anything saved on this device with the backup. You will need the passcode the backup was made with.'))}</p>
  <div class="row"><label class="sr" for="rsFile">${esc(t('Backup file'))}</label><input id="rsFile" type="file" accept="application/json,.json">${Drive.enabled()?`<button id="rsDrive">${esc(t('Restore from Google Drive'))}</button>`:''}</div></details>
 ${meta?`<p style="margin-top:14px"><button class="ghost sm" id="forgot">${esc(t('Forgot passcode? Start over'))}</button></p>`:''}</div></div>`;
 $('#lk').onsubmit=async e=>{e.preventDefault();const pw=$('#pw').value;const err=$('#lkErr');
  if(!meta){if(pw.length<8){err.textContent=t('Use at least 8 characters. A short sentence is easy to remember and hard to guess.');return}if(pw!==$('#pw2').value){err.textContent=t('The two passcodes don’t match.');return}err.textContent=t('Setting up…');const salt=crypto.getRandomValues(new Uint8Array(16));KEY=await derive(pw,salt,ITER);await kvSet('meta',{salt,iter:ITER,check:await seal(enc.encode('ok'))});S=blank();save();enter();return}
  err.textContent=t('Checking…');KEY=await derive(pw,meta.salt,meta.iter);try{await unseal(meta.check);const o=await kvGet('data');S=o?JSON.parse(dec.decode(await unseal(o))):blank();S.sync=S.sync||{};enter()}catch{KEY=null;err.textContent=t('That passcode didn’t work.')}};
 $('#demoBtn').onclick=()=>{demo=true;S=sample();enter()};
 $('#rsFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{askRestore(parseBackup(await f.text()),t('Backup file from {date}',{date:fmtTime(JSON.parse(await f.text()).made)}))}catch{toast(t('That file is not a backup from this app.'))}};
 const rd=$('#rsDrive');if(rd)rd.onclick=async()=>{try{const r=await Drive.fetchBackup();if(!r){toast(t('No backup found in this Google Drive.'));return}askRestore(parseBackup(r.text),t('Google Drive backup from {date}',{date:fmtTime(r.when)}),true)}catch(err){toast(t('Could not get the backup: {why}',{why:err.message}))}};
 const fg=$('#forgot');if(fg)fg.onclick=()=>{showDlg(`<h2>${esc(t('Start over?'))}</h2><p>${esc(t('Without the passcode the saved information can’t be opened. Starting over deletes it from this device.'))}</p><div class="row"><button class="pri" id="dYes">${esc(t('Delete and start over'))}</button><button id="dNo">${esc(t('Cancel'))}</button></div>`);$('#dYes').onclick=async()=>{await kvClear();closeDlg();start()}};
}
function askRestore(o,label,fromDrive){
 showDlg(`<h2>${esc(t('Restore this backup?'))}</h2><p>${esc(label)}</p><form id="rsF"><label for="rsPw">${esc(t('Passcode for this backup'))}</label><input id="rsPw" type="password" required autocomplete="current-password"><p id="rsErr" class="no" role="alert"></p><div class="row"><button class="pri" type="submit">${esc(t('Restore'))}</button><button type="button" id="dNo">${esc(t('Cancel'))}</button></div></form>`);
 $('#rsF').onsubmit=async e=>{e.preventDefault();$('#rsErr').textContent=t('Checking…');try{await restoreBackup(o,$('#rsPw').value);S.sync=S.sync||{};if(fromDrive)S.sync.driveOn=true;closeDlg();enter();toast(t('Backup restored'))}catch{$('#rsErr').textContent=t('That passcode didn’t work for this backup.')}};
}
function enter(){$('#tabs').classList.remove('hidden');$('#lockBtn').classList.remove('hidden');$('#modeTag').classList.toggle('hidden',!demo);P.forEach(pr=>appOf(pr.id));route();idle()}
function lock(){stopListen();KEY=null;S=null;demo=false;Drive.forget();$('#tabs').classList.add('hidden');$('#lockBtn').classList.add('hidden');$('#modeTag').classList.add('hidden');dlg.open&&dlg.close();start()}
$('#lockBtn').onclick=lock;
let idleT;function idle(){clearTimeout(idleT);if(S)idleT=setTimeout(lock,10*60e3)}
['click','keydown','input'].forEach(ev=>document.addEventListener(ev,idle,true));

/* ---------- sample person (made up) ---------- */
function sampleClients(){const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};const ago=n=>new Date(Date.now()-n*864e5).toISOString();
 return {c1:{name:'Ray Townsend',phone:'314-555-0177',sent:ago(2),apps:[{id:'ssi',status:'More info requested',next:'Send medical records to SSA',nextDate:d(5)},{id:'snap',status:'Approved'}]},
  c2:{name:'Alicia Moreno',sent:ago(1),apps:[{id:'wic',status:'Interview scheduled',next:'WIC appointment',nextDate:d(3)},{id:'mhn',status:'Submitted'},{id:'cc',status:'Gathering info'}]},
  c3:{name:'Dee Harper',sent:ago(20),apps:[{id:'hcv',status:'Waitlisted'},{id:'liheap',status:'Submitted',next:'Call agency about decision',nextDate:d(-2)}]},
  c4:{name:'Marcus Lee',sent:ago(4),apps:[{id:'id',status:'Approved'},{id:'snap',status:'Submitted',next:'Phone interview',nextDate:d(12)}]}}}
function sample(){const s=blank();Object.assign(s.profile,{first:'Jordan',last:'Ellis',dob:'1991-04-17',ssn:'000-12-3456',sex:'Female',height:'5 ft 5 in',weight:'150',eyes:'Brown',citizen:'Yes',lang:'English',phone:'314-555-0142',email:'jordan.ellis@example.com',street:'4120 Example Ave',apt:'2B',city:'St. Louis',zip:'63116',county:'St. Louis City',homeless:'No',marital:'Single',employed:'Yes, part time',employer:'Corner Market',bank:'212',insurance:'None',disabled:'No',pregnant:'No',breastfeeding:'No',ccReason:'Working',ccSchedule:'Mon to Fri, 8 am to 2 pm',housing:'Renting',rent:'725',heatSource:'Natural gas',utilityCo:'Spire',utilities:'180',disconnect:'Yes'});
 s.profile.members=[{id:uid(),name:'Maya Ellis',rel:'Daughter',dob:'2021-09-02',citizen:'Yes',buysFood:'Yes'},{id:uid(),name:'Leo Ellis',rel:'Son',dob:'2024-02-11',citizen:'Yes',buysFood:'Yes'}];
 s.profile.incomes=[{id:uid(),who:'Jordan',source:'Job',amount:'540',freq:'Every 2 weeks'}];
 s.docs=[{id:'s1',name:'birth-certificate.jpg',mime:'image/svg+xml',size:84000,tags:['birth'],added:'2026-12-01'},{id:'s2',name:'spire-bill-nov.pdf',mime:'image/svg+xml',size:120000,tags:['utilBill','residency'],added:'2026-12-03'},{id:'s3',name:'paystubs-nov.jpg',mime:'image/svg+xml',size:96000,tags:['paystub'],added:'2026-12-05'}];
 const svg=x=>enc.encode(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="380"><rect width="600" height="380" fill="#f2f1ee"/><text x="30" y="60" font-family="sans-serif" font-size="28">Sample document</text><text x="30" y="110" font-family="sans-serif" font-size="20">${x}</text></svg>`);
 s.docs.forEach(d=>mem.set('doc:'+d.id,{raw:svg(d.name)}));
 s.apps={snap:{status:'Interview scheduled',conf:'',next:'Phone interview with FSD',nextDate:'2026-12-18',notes:'',log:[{d:'2026-12-04',k:'status',s:'Submitted'},{d:'2026-12-09',k:'status',s:'Interview scheduled'}]},liheap:{status:'Submitted',conf:'',next:'Watch the mail for a decision letter',nextDate:'2027-01-05',notes:'',log:[{d:'2026-12-06',k:'status',s:'Submitted'}]},cc:{status:'Gathering info',conf:'',next:'Get employer to sign verification form',nextDate:'2026-12-15',notes:'',log:[]}};
 return s}

start();
}
