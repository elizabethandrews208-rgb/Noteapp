var $=function(i){return document.getElementById(i)};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function load(){try{var v=JSON.parse(localStorage.getItem("notes_v1")||"null");return Array.isArray(v)?v:null}catch(e){return null}}
function persist(){try{localStorage.setItem("notes_v1",JSON.stringify(notes))}catch(e){}}

var notes=load()||[
  {id:"n1",title:"Welcome 👋",body:"This is your notes app.\n\n• Tap “New note” to add one\n• Pin important notes to the top\n• Pick a colour to organise\n• Everything saves automatically on this device",color:1,pinned:true,updated:Date.now()},
  {id:"n2",title:"Shopping list",body:"Rice\nVegetable oil\nSugar\nBottled water",color:0,pinned:false,updated:Date.now()-3600000}];
var cur=null,saveT=null,lastDel=null,undoT=null;

function ago(t){
  var s=(Date.now()-t)/1000;
  if(s<60)return "Just now";if(s<3600)return Math.floor(s/60)+" min ago";if(s<86400)return Math.floor(s/3600)+" h ago";
  return new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"});
}
function find(id){return notes.filter(function(n){return n.id===id})[0]}
function sorted(){
  var q=$("search").value.trim().toLowerCase();
  return notes.filter(function(n){return !q||(n.title+" "+n.body).toLowerCase().indexOf(q)>-1})
    .sort(function(a,b){return (b.pinned-a.pinned)||(b.updated-a.updated)});
}
function renderList(){
  var l=sorted();
  $("list").innerHTML=l.length?l.map(function(n){
    return '<button class="item c'+n.color+(n.id===cur?' on':'')+'" data-id="'+n.id+'"><b>'+(n.pinned?'📌 ':'')+esc(n.title||"Untitled")+'</b><p>'+esc(n.body||"No text")+'</p><small>'+ago(n.updated)+'</small></button>';
  }).join(""):'<p class="count" style="padding:20px">'+($("search").value?"No notes match your search.":"No notes yet.")+'</p>';
  $("count").textContent=notes.length+" note"+(notes.length===1?"":"s");
}
function open(id){
  var n=find(id);cur=id;
  if(!n){$("edit").hidden=true;$("empty").hidden=false;renderList();return}
  $("empty").hidden=true;$("edit").hidden=false;
  $("title").value=n.title;$("body").value=n.body;paintEditor(n);
  $("app").dataset.view="edit";renderList();
}
function paintEditor(n){
  $("edit").className="edit c"+n.color;
  document.querySelectorAll(".dot").forEach(function(d){d.classList.toggle("on",+d.dataset.c===n.color)});
  $("pin").style.background=n.pinned?"var(--sel)":"";
  var w=(n.body.trim().match(/\S+/g)||[]).length;$("words").textContent=w+" word"+(w===1?"":"s");
}
$("colors").innerHTML=[0,1,2,3,4].map(function(c){return '<button class="dot" data-c="'+c+'" style="background:var(--c'+c+')" aria-label="Colour '+(c+1)+'"></button>'}).join("");
$("colors").addEventListener("click",function(e){var d=e.target.closest(".dot");if(!d)return;var n=find(cur);n.color=+d.dataset.c;n.updated=Date.now();persist();paintEditor(n);renderList()});

function newNote(){
  var n={id:uid(),title:"",body:"",color:0,pinned:false,updated:Date.now()};
  notes.unshift(n);persist();$("search").value="";open(n.id);$("title").focus();
}
function edited(){
  var n=find(cur);if(!n)return;
  n.title=$("title").value;n.body=$("body").value;n.updated=Date.now();
  $("saved").textContent="Saving…";clearTimeout(saveT);
  saveT=setTimeout(function(){persist();$("saved").textContent="Saved";renderList()},400);
  paintEditor(n);
}
$("title").addEventListener("input",edited);$("body").addEventListener("input",edited);

$("pin").onclick=function(){var n=find(cur);n.pinned=!n.pinned;persist();paintEditor(n);renderList()};
$("del").onclick=function(){
  var n=find(cur);if(!n)return;
  lastDel={n:n,i:notes.indexOf(n)};notes=notes.filter(function(x){return x.id!==cur});persist();
  cur=null;open(null);$("app").dataset.view="list";
  $("toastMsg").textContent="Note deleted";$("toast").hidden=false;clearTimeout(undoT);undoT=setTimeout(function(){$("toast").hidden=true;lastDel=null},6000);
};
$("undo").onclick=function(){
  if(!lastDel)return;notes.splice(lastDel.i,0,lastDel.n);persist();$("toast").hidden=true;var id=lastDel.n.id;lastDel=null;renderList();open(id);
};
$("list").addEventListener("click",function(e){var b=e.target.closest(".item");if(b)open(b.dataset.id)});
$("new").onclick=newNote;
$("back").onclick=function(){$("app").dataset.view="list";renderList()};
$("search").addEventListener("input",renderList);
document.addEventListener("keydown",function(e){
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("search").focus()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="b"&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();newNote()}
});

/* menu: export / import backup */
$("menu").onclick=function(e){e.stopPropagation();$("more").hidden=!$("more").hidden};
document.addEventListener("click",function(e){if(!e.target.closest("#more"))$("more").hidden=true});
$("export").onclick=function(){
  var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)],{type:"application/json"}));
  a.download="notes-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();a.remove();$("more").hidden=true;
};
$("importBtn").onclick=function(){$("importFile").click()};
$("importFile").onchange=function(e){
  var f=e.target.files[0];if(!f)return;var r=new FileReader();
  r.onload=function(){
    try{var d=JSON.parse(r.result);if(!Array.isArray(d))throw 0;
      var have={};notes.forEach(function(n){have[n.id]=1});
      d.forEach(function(n){if(n&&typeof n==="object"&&!have[n.id])notes.push({id:String(n.id||uid()),title:String(n.title||""),body:String(n.body||""),color:Math.min(4,Math.max(0,+n.color||0)),pinned:!!n.pinned,updated:+n.updated||Date.now()})});
      persist();renderList();$("toastMsg").textContent="Backup imported";$("toast").hidden=false;$("undo").hidden=true;setTimeout(function(){$("toast").hidden=true;$("undo").hidden=false},2500)
    }catch(x){alert("That file isn’t a valid notes backup.")}
  };r.readAsText(f);e.target.value="";$("more").hidden=true;
};
$("theme").onclick=function(){
  var r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==="dark":matchMedia("(prefers-color-scheme:dark)").matches;
  r.dataset.theme=dark?"light":"dark";
};
persist();renderList();
if(window.matchMedia("(min-width:721px)").matches&&notes.length)open(sorted()[0].id);