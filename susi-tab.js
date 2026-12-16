/* 🎓 수시 결과 탭 (흠쌤의 교무실) - 일반 스크립트, file:// · https 모두 호환
 * script.js 가 만든 window.db 를 그대로 사용합니다. 탭을 열 때 SusiTab.open() 이 호출됩니다. */
(function(){
const FS="https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js",COL="susi_results";
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const st=a=>a.s1==="fail"||a.fin==="fail"?"불합격":a.fin==="pass"?"합격":a.fin==="wait"?"예비":"미발표";
const cl=s=>({합격:"pass",불합격:"fail",예비:"wait"}[s]?"susi-"+{합격:"pass",불합격:"fail",예비:"wait"}[s]:"");
const fin=a=>a.s1==="fail"?"불합격":{pass:"합격",fail:"불합격",wait:"예비"}[a.fin]||"";
const s1=a=>({pass:"합격",fail:"불합격"}[a.s1]||""),reg=a=>({yes:"등록",no:"미등록"}[a.reg]||"");
const AB="ABCDEFGHJKMNPQRSTUVWXYZ23456789",gen=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>AB[b%AB.length]).join("");
const rsn=a=>a.rs==="기타"?(a.rn||"기타"):(a.rs||"");
function parse(rows,Y){
 const h=rows.findIndex(r=>String(r[0]).trim()==="학번"),m={};
 rows.slice(h+1).forEach((r,n)=>{if(!r[0]||!r[1])return;const id=String(r[0]).trim(),nm=String(r[1]).trim(),k=Y+"-"+id+"-"+nm,sh=v=>String(v||"").trim().slice(0,17);
  (m[k]=m[k]||{year:Y,id,name:nm,apps:[]}).apps.push({k:[r[3],r[5],r[7]].join("|"),seq:h*1000+n,univ:String(r[3]||"").trim(),track:String(r[5]||"").trim(),major:String(r[7]||"").trim(),type:String(r[13]||"").trim(),d1:sh(r[15]),d2:sh(r[16]),s1:"",fin:"",wn:"",rs:"",rn:"",reg:"",note:"",cu:false})});
 return m}
let built=false,F,D=[],pend=null,root,BASE="";
const $=s=>root.querySelector("#susi-"+s),Y=()=>+$("yr").value;
const wait=async()=>{for(let i=0;i<100&&!window.db;i++)await new Promise(r=>setTimeout(r,100));if(!window.db)throw new Error("Firebase 준비 안 됨")};
function build(){
 root=document.getElementById("susi-root");
 const base=location.protocol.startsWith("http")?location.href.replace(/[^/]*([?#].*)?$/,"")+"susi-result.html":"(웹에 배포한 주소 뒤에 /susi-result.html)";
 BASE=location.protocol.startsWith("http")?base.replace("susi-result.html","")+"susi-result.html":"";
 const now=new Date(),yr=now.getMonth()>=2?now.getFullYear()+1:now.getFullYear();
 root.innerHTML=`<div class=susi-cd>입시 학년도 <input id=susi-yr type=number value=${yr} style="width:80px"> <label><input type=checkbox id=susi-op checked> 학생 입력창 열기</label> <button class=susi-bt id=susi-sv>설정 저장</button>
  <div class=susi-m style="margin-top:6px">학생 입력 주소: <b>${esc(base)}</b></div></div>
 <div class=susi-cd>① 지원현황 엑셀 <input type=file id=susi-fi accept=".xls,.xlsx"> <button class=susi-bt id=susi-up>② DB에 반영</button> <span id=susi-ir class=susi-m></span><div class=susi-m style="margin-top:4px">이미 입력된 결과는 유지하고, 새로 생긴 지원만 추가해요.</div></div>
 <div id=susi-sm></div><div id=susi-cdbox></div>
 <div class=susi-cd><input id=susi-q placeholder="이름·대학 검색"> <select id=susi-f><option value="">전체</option><option>합격</option><option>예비</option><option>불합격</option><option>미발표</option></select>
  <button class=susi-bt id=susi-c1>CSV 내려받기</button><button class="susi-bt s" id=susi-c2>원본 양식 붙여넣기용 CSV</button><button class="susi-bt s" id=susi-rf>새로고침</button>
  <div class=susi-m style="margin-top:4px">붙여넣기용: 원본 xls와 같은 행 순서로 1단계·최종·예비·등록·비고 5열만 담겨 있어요(학생이 추가한 지원은 제외).</div></div>
 <div class="susi-cd susi-w"><table id=susi-tb></table></div>`;
 $("q").oninput=$("f").onchange=tb;$("rf").onclick=load;$("c1").onclick=c1;$("c2").onclick=c2;
 $("sv").onclick=async()=>{await F.setDoc(F.doc(window.db,"susi_config","current"),{year:Y(),open:$("op").checked});await load();alert("저장했어요")};
 $("fi").onchange=onFile;$("up").onclick=upload;built=true}
async function load(){
 const c=await F.getDoc(F.doc(window.db,"susi_config","current"));if(c.exists()){$("yr").value=c.data().year;$("op").checked=c.data().open!==false}
 D=(await F.getDocs(F.query(F.collection(window.db,COL),F.where("year","==",Y())))).docs.map(d=>({...d.data(),_docId:d.id})).sort((a,b)=>String(a.id).localeCompare(b.id));
 D.forEach(s=>s.apps.sort((a,b)=>a.seq-b.seq));draw();tb()}
function draw(){
 const all=D.flatMap(s=>s.apps),c=k=>all.filter(a=>st(a)===k).length,todo=D.filter(s=>!s.touched);
 const nc=D.filter(s=>!s.code).length;
 $("cdbox").innerHTML=D.length?(nc?`<div class=susi-cd>🔐 개인 코드가 없는 학생이 ${nc}명 있어요. <button class=susi-bt id=susi-mg>코드 발급</button> <span class=susi-m>(발급해야 다른 학생이 남의 결과를 못 봐요)</span></div>`
  :`<details class=susi-cd><summary>🔐 학생별 입력 코드 (학생에게 각자 따로 알려 주세요)</summary><div style="margin:8px 0"><button class=susi-bt id=susi-c3>코드·링크 CSV</button></div><div class=susi-w><table><tr><th>학번</th><th>이름</th><th>코드</th><th>개인 링크</th></tr>${D.map(s=>`<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td><b>${esc(s.code)}</b></td><td>${BASE?esc(BASE+"?c="+s.code):""}</td></tr>`).join("")}</table></div></details>`):"";
 if($("mg"))$("mg").onclick=async()=>{const n=await migrate();await load();alert(n+"명에게 코드를 발급했어요")};
 if($("c3"))$("c3").onclick=()=>csv([["학번","이름","입력 코드","개인 링크"],...D.map(s=>[s.id,s.name,s.code,BASE?BASE+"?c="+s.code:""])],`수시_입력코드_${Y()}.csv`);
 $("sm").innerHTML=D.length?`<div class=susi-cd><div class=susi-g><div class=susi-n><b>${all.length}</b>지원</div><div class=susi-n><b class=susi-pass>${c("합격")}</b>합격</div><div class=susi-n><b class=susi-wait>${c("예비")}</b>예비</div><div class=susi-n><b class=susi-fail>${c("불합격")}</b>불합격</div><div class=susi-n><b>${c("미발표")}</b>미발표</div><div class=susi-n><b>${all.filter(a=>a.reg==="yes").length}</b>등록</div><div class=susi-n><b>${D.length-todo.length}/${D.length}</b>입력 학생</div></div>
 <p class=susi-m style="margin:8px 0">아직 저장 안 한 학생: ${todo.map(s=>esc(s.id+" "+s.name)).join(", ")||"없음 🎉"}</p>
 <div class=susi-w><table><tr><th>학번</th><th>이름</th><th>합격</th><th>예비</th><th>불합</th><th>미발표</th><th>합격 대학</th><th>등록 대학</th></tr>${D.map(s=>{const g=k=>s.apps.filter(a=>st(a)===k);return `<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${g("합격").length}</td><td>${g("예비").length}</td><td>${g("불합격").length}</td><td>${g("미발표").length}</td><td>${esc(g("합격").map(a=>a.univ).join(", "))}</td><td>${esc(s.apps.filter(a=>a.reg==="yes").map(a=>a.univ).join(", "))}</td></tr>`}).join("")}</table></div></div>`:`<div class=susi-cd susi-m>${Y()}학년도 데이터가 아직 없어요. 위에서 엑셀을 올려 주세요.</div>`}
function tb(){const q=$("q").value.trim(),f=$("f").value;
 $("tb").innerHTML="<tr><th>학번</th><th>이름</th><th>대학</th><th>전형</th><th>모집단위</th><th>1단계</th><th>최종</th><th>예비</th><th>불합 사유</th><th>등록</th><th>비고</th></tr>"+D.flatMap(s=>s.apps.map(a=>({s,a}))).filter(({s,a})=>(!q||(s.name+a.univ).includes(q))&&(!f||st(a)===f)).map(({s,a})=>`<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${esc(a.univ)}</td><td>${esc(a.track)}</td><td>${esc(a.major)}</td><td>${s1(a)}</td><td class="${cl(st(a))}">${fin(a)||"미발표"}</td><td>${a.fin==="wait"?esc(a.wn):""}</td><td>${esc(rsn(a))}</td><td>${reg(a)}</td><td>${esc(a.note)}</td></tr>`).join("")}
function csv(rows,name){const t=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""').replace(/\r?\n/g," ")+'"').join(",")).join("\r\n"),u=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"})),a=document.createElement("a");a.href=u;a.download=name;a.click()}
const c1=()=>csv([["학번","이름","대학","전형명","모집단위","1단계","최종","예비","불합격 사유","등록","비고"],...D.flatMap(s=>s.apps.map(a=>[s.id,s.name,a.univ,a.track,a.major,s1(a),fin(a),a.fin==="wait"?a.wn:"",rsn(a),reg(a),a.note]))],`수시결과_${Y()}.csv`);
const c2=()=>csv([["1단계","최종","예비","등록","비고"],...D.flatMap(s=>s.apps.filter(a=>!a.cu).map(a=>[s1(a),fin(a),a.fin==="wait"?a.wn:"",reg(a),[rsn(a),a.note].filter(Boolean).join(" / ")]))],"원본양식_붙여넣기용.csv");
async function onFile(e){const f=e.target.files[0];if(!f)return;
 const wb=XLSX.read(await f.arrayBuffer());pend=parse(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:""}),Y());const v=Object.values(pend);
 $("ir").textContent=`${Y()}학년도: 학생 ${v.length}명, 지원 ${v.reduce((t,s)=>t+s.apps.length,0)}건을 읽었어요. ②를 눌러 반영하세요.`}
async function newCode(){for(;;){const c=gen();if(!(await F.getDoc(F.doc(window.db,COL,Y()+"-"+c))).exists())return c}}
async function migrate(){let n=0;for(const s of D.filter(s=>!s.code)){const code=await newCode(),{_docId,...data}=s;
 await F.setDoc(F.doc(window.db,COL,Y()+"-"+code),{...data,code});await F.deleteDoc(F.doc(window.db,COL,_docId));n++}return n}
async function upload(){if(!pend)return alert("엑셀 파일을 먼저 선택해 주세요.");
 await load();const by=new Map(D.map(s=>[s.id+"|"+s.name,s]));let n=0;
 for(const s of Object.values(pend)){const ex=by.get(s.id+"|"+s.name);
  if(ex){const ks=new Set(ex.apps.map(a=>a.k)),add=s.apps.filter(a=>!ks.has(a.k));
   if(add.length){await F.setDoc(F.doc(window.db,COL,ex._docId),{apps:[...ex.apps,...add]},{merge:true});n++}}
  else{const code=await newCode();await F.setDoc(F.doc(window.db,COL,Y()+"-"+code),{year:s.year,id:s.id,name:s.name,code,apps:s.apps,touched:false});n++}}
 await load();await migrate();pend=null;await load();$("ir").textContent=`${n}명 반영 완료`}
async function open(){
 try{await wait();F=F||await import(FS);if(!built)build();await load()}
 catch(e){const r=document.getElementById("susi-root");if(r)r.innerHTML=`<div class=susi-cd>불러오기 실패: ${esc(e.message)}</div>`}}
window.SusiTab={open,parse};
})();
