import{initializeApp}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import{getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,updateProfile,signOut,sendPasswordResetEmail}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import{getFirestore,collection,doc,getDoc,getDocs,setDoc,addDoc,updateDoc,deleteDoc,query,where,orderBy,limit,serverTimestamp,getCountFromServer,startAfter}from"https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const app=initializeApp({apiKey:"AIzaSyCJEFSeSaOu-ZU3mElDBJsL2JvoLE9mpRI",authDomain:"katsina-monitor.firebaseapp.com",projectId:"katsina-monitor",storageBucket:"katsina-monitor.firebasestorage.app",messagingSenderId:"797978564569",appId:"1:797978564569:web:39c8aa6921f58913dbebc8"});
const auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s),P=new URLSearchParams(location.search),main=$("#main");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CATS=["Katsina","Northern Nigeria","Nigeria","World","Politics","Security","Business & Economy","Education","Health","Technology","Culture & Heritage","Sports","Opinion & Analysis","Investigations","Fact-Check","Features & Interviews","Videos"];
const TL={opinion:"Opinion","fact-check":"Fact-Check",feature:"Feature"};
const img=(u,w=800)=>u&&u.startsWith("https://res.cloudinary.com/")?u.replace("/upload/",`/upload/f_auto,q_auto,w_${w}/`):"";
const yt=u=>(String(u||"").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)||[])[1];
const fd=t=>{const d=t?.toDate?t.toDate():t?.seconds?new Date(t.seconds*1000):null;return d?d.toLocaleDateString("en-NG",{day:"numeric",month:"short",year:"numeric"}):""};
const say=(t,ok)=>{const m=$("#m");if(m){m.textContent=t;m.className=ok?"ok":"err"}};
const up=async f=>{const d=new FormData();d.append("file",f);d.append("upload_preset","katsina-monitor");const r=await fetch("https://api.cloudinary.com/v1_1/tzkzkyvi/image/upload",{method:"POST",body:d});const j=await r.json();if(!j.secure_url)throw new Error(j.error?.message||"Photo upload failed");return j.secure_url};
const form=()=>`<form id="cf" class="stack"><input id="cn" placeholder="Your name" required maxlength="100"><input id="ce" type="email" placeholder="Your email" required maxlength="150"><textarea id="cm" placeholder="Your message" required maxlength="2000" rows="6"></textarea><button>Send</button><p id="m"></p></form>`;
const PG={
about:["About Us","<p>Katsina Monitor is a digital news platform delivering accurate, timely and responsible coverage of local, national and global events, with a focus on Katsina State and Northern Nigeria.</p><p>We cover politics, security, business, education, health, technology, culture and community affairs. Opinion pieces and fact-checks are always labelled, and corrections are published openly.</p>"],
contact:["Contact Us","<p>Send us a news tip, a correction or a question. Our newsroom reads every message.</p>"+form()],
advertise:["Advertise With Us","<p>Reach readers across Katsina and Northern Nigeria. Tell us about your business and what you want to promote, and we will reply with options.</p>"+form()],
privacy:["Privacy Policy","<p>When you create an account we store your name and email address. Your likes and comments are linked to your account and comments are public. Messages sent through our forms are seen only by our editors.</p><p>Accounts and data are processed by Google Firebase, photos are served by Cloudinary, and videos are played through YouTube's privacy-enhanced player. We do not sell your data. To delete your account or comments, contact us through the Contact page.</p>"],
terms:["Terms & Conditions","<p>By using Katsina Monitor you agree to use it lawfully. Comments must be respectful; abusive, hateful, defamatory or unlawful comments will be removed and accounts may be suspended.</p><p>Articles, photos and graphics belong to Katsina Monitor or their credited owners and may not be republished without permission. Opinion pieces reflect their authors' views. We may update these terms at any time.</p>"]};
let user=null,role=null,signing=false,first=true;
const staff=()=>["admin","author"].includes(role);
const card=(id,a)=>`<a class="card" href="article.html?id=${id}">${img(a.imageUrl,600)?`<img loading="lazy" src="${img(a.imageUrl,600)}" alt="">`:""}<div><span class="tag${a.breaking?" red":""}">${a.breaking?"Breaking":esc(TL[a.type]||a.category)}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><small>${esc(a.authorName)} · ${fd(a.createdAt)}</small></div></a>`;
function shell(){
$("#top").innerHTML=`<div class="bar"><a class="logo" href="index.html"><img src="katsina-monitor.png" alt="Katsina Monitor"></a><form class="sf" action="index.html"><input name="q" placeholder="Search news" aria-label="Search news" required maxlength="80"></form><div class="acct">${user?`${staff()?'<a href="admin.html">Write</a>':""}<span>${esc(user.displayName||user.email)}</span><a href="#" id="lo">Log out</a>`:'<a href="auth.html">Log in / Sign up</a>'}</div></div><nav>${CATS.map(c=>`<a href="index.html?c=${encodeURIComponent(c)}">${esc(c)}</a>`).join("")}</nav>`;
$("#bot").innerHTML=`<div class="wrap"><p>${Object.keys(PG).map(k=>`<a href="page.html?p=${k}">${PG[k][0]}</a>`).join(" · ")}</p><p>© ${new Date().getFullYear()} Katsina Monitor</p></div>`;
if($("#lo"))$("#lo").onclick=async e=>{e.preventDefault();await signOut(auth);location.href="index.html"}}
async function search(q){main.innerHTML=`<h1>Search: ${esc(q)}</h1><div class="grid" id="g"><p>Searching...</p></div>`;
let all=null;try{all=JSON.parse(sessionStorage.kmIdx||"null");if(all&&Date.now()-all.t>3e5)all=null}catch(e){}
if(!all){try{const s=await getDocs(query(collection(db,"articles"),where("status","==","published"),orderBy("createdAt","desc"),limit(150)));
all={t:Date.now(),a:s.docs.map(d=>{const a=d.data();return{id:d.id,title:a.title,summary:a.summary,category:a.category,type:a.type,breaking:a.breaking,imageUrl:a.imageUrl,authorName:a.authorName,createdAt:{seconds:a.createdAt?.seconds}}})};
try{sessionStorage.kmIdx=JSON.stringify(all)}catch(e){}}catch(e){console.error(e);$("#g").innerHTML="<p>Search is unavailable. Please try again.</p>";return}}
const w=q.toLowerCase().split(/\s+/).filter(Boolean);
const r=all.a.filter(a=>{const h=(a.title+" "+a.summary+" "+a.category).toLowerCase();return w.every(x=>h.includes(x))});
$("#g").innerHTML=r.length?r.map(a=>card(a.id,a)).join(""):"<p>No articles found. Try different words.</p>"}
const pages={
async home(){const q0=(P.get("q")||"").trim();if(q0){document.title="Search: "+q0+" | Katsina Monitor";return search(q0)}
const c=CATS.includes(P.get("c"))?P.get("c"):null,A=collection(db,"articles"),N=12;
const base=[where("status","==","published"),...(c?[where("category","==",c)]:[]),orderBy("createdAt","desc")];
main.innerHTML=`<h1>${esc(c||"Latest News")}</h1><div class="grid" id="g"></div><p style="text-align:center"><button id="lm" hidden>Load more</button></p>`;
let last=null,any=false;
const more=async()=>{const b=$("#lm");b.disabled=true;let s;try{s=await getDocs(query(A,...base,...(last?[startAfter(last)]:[]),limit(N)))}catch(e){console.error(e);$("#g").insertAdjacentHTML("beforeend","<p>Could not load articles. Please refresh.</p>");return}
if(s.size)any=true;$("#g").insertAdjacentHTML("beforeend",s.docs.map(d=>card(d.id,d.data())).join(""));last=s.docs.at(-1)||last;
if(!any)$("#g").innerHTML="<p>No articles yet.</p>";b.hidden=s.size<N;b.disabled=false};
$("#lm").onclick=more;await more()},
async article(){const id=P.get("id");let r;try{r=await getDoc(doc(db,"articles",id))}catch(e){}
if(!r?.exists()){main.innerHTML="<p>Article not found.</p>";return}
const a=r.data(),v=yt(a.videoUrl),im=img(a.imageUrl,1200);document.title=a.title+" | Katsina Monitor";
const su=`https://katsinamonitor.com/article.html?id=${id}`,sx=encodeURIComponent(a.title+" - Katsina Monitor"),sl=encodeURIComponent(su);
main.innerHTML=`<article><span class="tag${a.breaking?" red":""}">${a.breaking?"Breaking":esc(TL[a.type]||a.category)}</span><h1>${esc(a.title)}</h1><p class="meta">By ${esc(a.authorName)} · ${fd(a.createdAt)} · <a href="index.html?c=${encodeURIComponent(a.category)}">${esc(a.category)}</a></p>${im?`<img class="hero" src="${im}" alt="">${a.imageCaption?`<div class="cap">${esc(a.imageCaption)}</div>`:""}`:""}${v?`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${v}" title="Video" loading="lazy" allow="accelerometer;encrypted-media;picture-in-picture;fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`:""}<div class="body">${String(a.body).split(/\n{2,}/).map(t=>`<p>${esc(t)}</p>`).join("")}</div></article>
<div class="sh"><b>Share:</b> <a target="_blank" rel="noopener" href="https://wa.me/?text=${sx}%0A${sl}">WhatsApp</a> <a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${sl}">Facebook</a> <a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${sx}&url=${sl}">X</a> <a href="#" id="cp">Copy link</a> <a href="#" id="ns" hidden>More</a></div><section id="eng"><button id="lk">♡ 0</button><h2>Comments</h2>${user?`<form id="cf2" class="stack"><textarea id="ct" placeholder="Write a comment" required maxlength="1000" rows="3"></textarea><button>Post comment</button><p id="m"></p></form>`:`<p><a href="auth.html?next=${encodeURIComponent("article.html?id="+id)}">Log in or sign up</a> to like and comment.</p>`}<div id="cl"></div></section>`;
const cr=collection(db,"articles",id,"comments"),lr=collection(db,"articles",id,"likes");
const loadL=async()=>{const n=(await getCountFromServer(lr)).data().count,m=user?(await getDoc(doc(lr,user.uid))).exists():false;$("#lk").textContent=`${m?"♥":"♡"} ${n}`;$("#lk").dataset.m=m?"1":""};
const loadC=async()=>{const s=await getDocs(query(cr,orderBy("createdAt","asc"),limit(100)));$("#cl").innerHTML=s.docs.map(d=>{const c=d.data();return`<div class="cm"><b>${esc(c.name)}</b> <small>${fd(c.createdAt)}</small>${user&&(c.uid===user.uid||role==="admin")?` <a href="#" data-c="${d.id}">Delete</a>`:""}<p>${esc(c.text)}</p></div>`}).join("")||"<p>No comments yet.</p>"};
$("#lk").onclick=async()=>{if(!user){location.href="auth.html?next="+encodeURIComponent("article.html?id="+id);return}const r=doc(lr,user.uid);try{await($("#lk").dataset.m?deleteDoc(r):setDoc(r,{createdAt:serverTimestamp()}))}catch(e){}loadL()};
$("#cl").onclick=async e=>{if(e.target.dataset.c){e.preventDefault();if(confirm("Delete this comment?")){await deleteDoc(doc(cr,e.target.dataset.c));loadC()}}};
if(user)$("#cf2").onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector("button");b.disabled=true;try{await addDoc(cr,{uid:user.uid,name:user.displayName||"Reader",text:$("#ct").value.trim(),createdAt:serverTimestamp()});$("#ct").value="";say("")}catch(x){say("Could not post your comment.")}b.disabled=false;loadC()};
$("#cp").onclick=async e=>{e.preventDefault();try{await navigator.clipboard.writeText(su);e.target.textContent="Link copied"}catch(x){prompt("Copy this link:",su)}};if(navigator.share){$("#ns").hidden=false;$("#ns").onclick=e=>{e.preventDefault();navigator.share({title:a.title,url:su}).catch(()=>{})}}
loadL();loadC()},
auth(){let nx=P.get("next")||"";if(!/^[\w-]+\.html(\?[\w=&-]*)?$/.test(nx))nx="index.html";let su=false;
main.innerHTML=`<div class="box"><h1 id="t">Log in</h1><form id="f" class="stack"><input id="n" placeholder="Full name" maxlength="80" hidden><input id="e" type="email" placeholder="Email" required autocomplete="email"><input id="p" type="password" placeholder="Password (min. 6 characters)" required minlength="6" autocomplete="current-password"><button>Continue</button><p id="m"></p></form><p><a href="#" id="sw">Create an account</a> · <a href="#" id="fg">Forgot password?</a></p></div>`;
$("#sw").onclick=e=>{e.preventDefault();su=!su;$("#n").hidden=!su;$("#n").required=su;$("#t").textContent=su?"Sign up":"Log in";e.target.textContent=su?"I already have an account":"Create an account"};
$("#fg").onclick=async e=>{e.preventDefault();const m=$("#e").value;if(!m)return say("Enter your email first.");try{await sendPasswordResetEmail(auth,m)}catch(x){}say("If an account exists for that email, a reset link has been sent.",1)};
$("#f").onsubmit=async e=>{e.preventDefault();try{if(su){signing=true;const c=await createUserWithEmailAndPassword(auth,$("#e").value,$("#p").value),name=$("#n").value.trim();await updateProfile(c.user,{displayName:name});await setDoc(doc(db,"users",c.user.uid),{email:c.user.email,name,role:"reader"})}else await signInWithEmailAndPassword(auth,$("#e").value,$("#p").value);location.href=nx}catch(x){signing=false;say(x.message.replace("Firebase: ","").replace(/\(auth\/.*\)\.?/,"").trim()||"Something went wrong.")}}},
page(){const p=PG[P.get("p")]||PG.about;document.title=p[0]+" | Katsina Monitor";main.innerHTML=`<article><h1>${p[0]}</h1>${p[1]}</article>`;
if($("#cf"))$("#cf").onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector("button");b.disabled=true;try{await addDoc(collection(db,"messages"),{name:$("#cn").value.trim(),email:$("#ce").value.trim(),subject:p[0],message:$("#cm").value.trim(),createdAt:serverTimestamp()});e.target.reset();say("Thank you. Your message has been sent.",1)}catch(x){say("Could not send your message. Try again.")}b.disabled=false}},
async admin(){if(!user){location.href="auth.html?next=admin.html";return}
if(!staff()){main.innerHTML="<h1>Author access only</h1><p>Your account is a reader account. Ask the editor to upgrade it.</p>";return}
let editId=null,cur=null;const A=collection(db,"articles"),isA=role==="admin";
main.innerHTML=`<h1>Publish news</h1><form id="af" class="stack"><input id="ti" placeholder="Headline" required maxlength="200"><textarea id="su" placeholder="Summary (1-2 sentences)" required maxlength="300" rows="2"></textarea><div class="row"><select id="ca">${CATS.map(c=>`<option>${esc(c)}</option>`).join("")}</select><select id="ty"><option value="news">News</option><option value="opinion">Opinion</option><option value="fact-check">Fact-Check</option><option value="feature">Feature</option></select><select id="st"><option value="published">Publish now</option><option value="draft">Save as draft</option></select></div><label><input type="checkbox" id="br"> Breaking news</label><textarea id="bo" placeholder="Article text. Leave a blank line between paragraphs." required rows="14"></textarea><label>Photo (optional, max 5 MB) <input type="file" id="im" accept="image/jpeg,image/png,image/webp"></label><input id="ic" placeholder="Photo caption and credit" maxlength="200"><input id="vu" placeholder="YouTube link (optional)"><div class="row"><button>Save</button><button type="button" id="cx" hidden>Cancel edit</button></div><p id="m"></p></form><h2>${isA?"All articles":"Your articles"}</h2><div id="ls"></div>${isA?'<h2>Messages</h2><div id="ms"></div>':""}`;
let rows=[];
const list=async()=>{const s=await getDocs(isA?query(A,orderBy("createdAt","desc"),limit(50)):query(A,where("authorUid","==",user.uid),limit(50)));
rows=s.docs.sort((a,b)=>(b.data().createdAt?.seconds||9e9)-(a.data().createdAt?.seconds||9e9));
$("#ls").innerHTML=rows.map(d=>{const a=d.data();return`<div class="li"><span><b>${esc(a.title)}</b> <small>${esc(a.status)} · ${esc(a.category)}</small></span><span><a href="article.html?id=${d.id}">View</a> <a href="#" data-e="${d.id}">Edit</a> <a href="#" data-d="${d.id}">Delete</a></span></div>`}).join("")||"<p>No articles yet.</p>"};
const msgs=async()=>{if(!isA)return;const s=await getDocs(query(collection(db,"messages"),orderBy("createdAt","desc"),limit(30)));$("#ms").innerHTML=s.docs.map(d=>{const m=d.data();return`<div class="li"><span><b>${esc(m.name)}</b> (${esc(m.email)}) · ${esc(m.subject)}<br>${esc(m.message)}</span><a href="#" data-m="${d.id}">Delete</a></div>`}).join("")||"<p>No messages.</p>"};
const reset=()=>{$("#af").reset();editId=cur=null;$("#cx").hidden=true};
main.onclick=async e=>{const t=e.target.dataset;if(!t.e&&!t.d&&!t.m)return;e.preventDefault();
if(t.e){const d=rows.find(x=>x.id===t.e),a=d.data();editId=d.id;cur=a;$("#ti").value=a.title;$("#su").value=a.summary;$("#ca").value=a.category;$("#ty").value=a.type;$("#st").value=a.status;$("#br").checked=!!a.breaking;$("#bo").value=a.body;$("#ic").value=a.imageCaption||"";$("#vu").value=a.videoUrl||"";$("#cx").hidden=false;say("Editing. Choose a new photo only if you want to replace the current one.",1);scrollTo(0,0)}
if(t.d&&confirm("Delete this article?")){await deleteDoc(doc(db,"articles",t.d));list()}
if(t.m&&confirm("Delete this message?")){await deleteDoc(doc(db,"messages",t.m));msgs()}};
$("#cx").onclick=()=>{reset();say("")};
$("#af").onsubmit=async e=>{e.preventDefault();const b=$("#af button");b.disabled=true;say("Saving...",1);try{
const f=$("#im").files[0],v=$("#vu").value.trim();if(f&&f.size>5242880)throw new Error("The photo is over 5 MB.");if(v&&!yt(v))throw new Error("That is not a valid YouTube link.");
const d={title:$("#ti").value.trim(),summary:$("#su").value.trim(),category:$("#ca").value,type:$("#ty").value,status:$("#st").value,breaking:$("#br").checked,body:$("#bo").value.trim(),imageCaption:$("#ic").value.trim(),videoUrl:v,imageUrl:f?await up(f):(cur?.imageUrl||""),updatedAt:serverTimestamp()};
if(editId)await updateDoc(doc(db,"articles",editId),d);else await addDoc(A,{...d,authorUid:user.uid,authorName:user.displayName||user.email,createdAt:serverTimestamp()});
reset();say("Saved.",1);list()}catch(x){say(x.message)}b.disabled=false};
list();msgs()}};
onAuthStateChanged(auth,async u=>{if(signing)return;user=u;role=null;if(u){try{role=(await getDoc(doc(db,"users",u.uid))).data()?.role||"reader"}catch(e){role="reader"}}
shell();if(first){first=false;await pages[document.body.dataset.page]()}});
