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
let DEFY=0,CUR={},YL=[],SORT={k:"",d:1},built=false,F,D=[],pend=null,root,BASE="";
const $=s=>root.querySelector("#susi-"+s),Y=()=>+$("yr").value;
const wait=async()=>{for(let i=0;i<100&&!window.db;i++)await new Promise(r=>setTimeout(r,100));if(!window.db)throw new Error("Firebase 준비 안 됨")};
const PG2=`<div id=susi-pg2 style="display:none">
 <div class=susi-cd><b>🔒 생년월일·수험번호</b> <span class=susi-m>(서버에 올라가지 않고 이 컴퓨터에만 저장돼요)</span>
  <div style="margin:8px 0 2px">① 생년월일 표 — 엑셀에서 제목줄까지 복사해서 붙여넣기</div><textarea id=susi-ps1 rows=2></textarea>
  <input type=file id=susi-pf1 accept=".xls,.xlsx"> <button class=susi-bt id=susi-pb1>생년월일 저장</button>
  <div style="margin:10px 0 2px">② 수험번호 표 (여러 양식을 나눠서 여러 번 넣어도 돼요)</div><textarea id=susi-ps2 rows=2></textarea>
  <input type=file id=susi-pf2 accept=".xls,.xlsx"> <button class=susi-bt id=susi-pb2>수험번호 저장</button>
  <div id=susi-lstat class=susi-m style="margin-top:8px"></div><button class="susi-bt s" id=susi-lclr>이 컴퓨터의 자료 삭제</button></div>
 <div class=susi-cd>대학 <select id=susi-lu></select> 조회 주소 <input id=susi-lurl placeholder="https://..." style="width:260px">
  <button class="susi-bt s" id=susi-lsv>주소 저장</button><button class=susi-bt id=susi-lgo>조회 페이지 열기</button></div>
 <div class="susi-cd susi-w"><table id=susi-lt></table></div></div>`;
function build(){
 root=document.getElementById("susi-root");
 const base=location.protocol.startsWith("http")?location.href.replace(/[^/]*([?#].*)?$/,"")+"susi-result.html":"(웹에 배포한 주소 뒤에 /susi-result.html)";
 BASE=location.protocol.startsWith("http")?base.replace("susi-result.html","")+"susi-result.html":"";
 const now=new Date(),yr=now.getMonth()>=2?now.getFullYear()+1:now.getFullYear();DEFY=yr;
 root.innerHTML=`<div class=susi-cd>입시 학년도 <select id=susi-yr></select> <input id=susi-ny type=number placeholder="새 학년도" style="width:90px"><button class="susi-bt s" id=susi-ay>추가</button> <label><input type=checkbox id=susi-op checked> 학생 입력창 열기</label> <button class=susi-bt id=susi-sv>설정 저장</button> <span id=susi-cur class=susi-m></span>
  <div class=susi-m style="margin-top:6px">학생 입력 주소: <b>${esc(base)}</b></div></div>
 <div style="margin:6px 0"><button class=susi-bt id=susi-t1>결과 현황</button><button class="susi-bt s" id=susi-t2>🔎 대학별 조회</button></div><div id=susi-pg1>
 <div class=susi-cd>① 지원현황 엑셀 <input type=file id=susi-fi accept=".xls,.xlsx"> <button class=susi-bt id=susi-up>② DB에 반영</button> <span id=susi-ir class=susi-m></span><div class=susi-m style="margin-top:4px">이미 입력된 결과는 유지하고, 새로 생긴 지원만 추가해요.</div></div>
 <div id=susi-sm></div><div id=susi-cdbox></div>
 <div class=susi-cd><input id=susi-q placeholder="이름·대학 검색"> <select id=susi-f><option value="">전체</option><option>합격</option><option>예비</option><option>불합격</option><option>미발표</option></select>
  <button class=susi-bt id=susi-c1>CSV 내려받기</button><button class="susi-bt s" id=susi-c2>원본 양식 붙여넣기용 CSV</button><button class="susi-bt s" id=susi-rf>새로고침</button>
  <div class=susi-m style="margin-top:4px">붙여넣기용: 원본 xls와 같은 행 순서로 1단계·최종·예비·등록·비고 5열만 담겨 있어요(학생이 추가한 지원은 제외).</div></div>
 <div class="susi-cd susi-w"><table id=susi-tb></table></div></div>`+PG2;
 $("q").oninput=$("f").onchange=tb;$("rf").onclick=load;$("c1").onclick=c1;$("c2").onclick=c2;
 $("sv").onclick=async()=>{await F.setDoc(F.doc(window.db,"susi_config","current"),{year:Y(),open:$("op").checked});CUR={year:Y(),open:$("op").checked};showCur();alert("저장했어요")};
 root.insertAdjacentHTML("beforeend",`<div class=susi-ov id=susi-ov><div class=susi-bx><h3 id=susi-et style="margin:0 0 4px"></h3>
 <div class=susi-m style="margin-top:8px">지원 정보 수정 · 대학은 그대로 유지됩니다.</div>
 <label for=susi-e-track>전형명</label><input id=susi-e-track placeholder="전형명 입력">
 <label for=susi-e-major>모집단위 (학과)</label><input id=susi-e-major placeholder="모집단위 입력">
 <div style="border-top:1px solid var(--border);margin-top:12px;padding-top:4px"></div>
 <div id=susi-e-s1w><label>1단계 결과</label><select id=susi-e-s1><option value="">미발표</option><option value="pass">합격</option><option value="fail">불합격</option></select></div>
 <label>최종 결과</label><select id=susi-e-fin><option value="">미발표</option><option value="pass">합격</option><option value="fail">불합격</option><option value="wait">예비</option></select>
 <div id=susi-e-wnw><label>예비 번호</label><input id=susi-e-wn type=number min=1></div>
 <div id=susi-e-rsw><label>불합격 사유</label><select id=susi-e-rs><option value="">선택 안 함</option><option>수능최저 미충족</option><option>점수 부족(경쟁 탈락)</option><option>결시·미응시</option><option>서류·자격 미달</option><option>기타</option></select>
  <input id=susi-e-rn placeholder="사유 직접 입력" style="margin-top:4px"></div>
 <div id=susi-e-regw><label>최종 등록 여부</label><select id=susi-e-reg><option value="">미정</option><option value="yes">등록</option><option value="no">미등록</option></select></div>
 <label>비고</label><input id=susi-e-note>
 <div style="margin-top:12px;text-align:right"><button class="susi-bt s" id=susi-e-x>취소</button><button class=susi-bt id=susi-e-ok>저장</button></div></div></div>`);
 $("tb").onclick=e=>{const h=e.target.closest("[data-k]");if(h){const kk=h.dataset.k;SORT=SORT.k===kk?{k:kk,d:-SORT.d}:{k:kk,d:1};tb();return}const b=e.target.closest("[data-sd]");if(b)edit(b.dataset.sd,+b.dataset.ai)};
 $("yr").onchange=load;
 $("ay").onclick=async()=>{const v=+$("ny").value;if(!(v>=2000&&v<=2100))return alert("학년도를 숫자로 입력해 주세요. (예: 2028)");YL.push(v);fillYears(v);$("ny").value="";await saveYears();await load()};
 $("e-s1").onchange=()=>{if($("e-s1").value==="fail")$("e-fin").value="fail";else if($("e-fin").value==="fail")$("e-fin").value="";edSync()};
 $("e-fin").onchange=$("e-rs").onchange=edSync;$("e-x").onclick=()=>{$("ov").style.display="none"};$("e-ok").onclick=edSave;
 $("fi").onchange=onFile;$("up").onclick=upload;wireLK();built=true}
const showCur=()=>{const e=$("cur");if(e)e.textContent=CUR.year?`※ 학생 입력창: ${CUR.year}학년도 ${CUR.open===false?"닫힘":"열림"}`:"※ 학생 입력창 미설정"};
function fillYears(sel){YL=[...new Set(YL)].sort((a,b)=>b-a);$("yr").innerHTML=YL.map(y=>`<option value=${y}>${y}학년도</option>`).join("");$("yr").value=sel}
const saveYears=()=>F.setDoc(F.doc(window.db,"susi_config","years"),{list:YL});
async function initYears(){
 const [c,y]=await Promise.all([F.getDoc(F.doc(window.db,"susi_config","current")),F.getDoc(F.doc(window.db,"susi_config","years"))]);
 CUR=c.exists()?c.data():{};const before=y.exists()?(y.data().list||[]):[];
 YL=[...before,DEFY,...(CUR.year?[CUR.year]:[])];fillYears(CUR.year||DEFY);$("op").checked=CUR.open!==false;showCur();
 if(YL.length!==before.length)await saveYears()}
async function load(){
 D=(await F.getDocs(F.query(F.collection(window.db,COL),F.where("year","==",Y())))).docs.map(d=>({...d.data(),_docId:d.id})).sort((a,b)=>String(a.id).localeCompare(b.id));
 D.forEach(s=>s.apps.sort((a,b)=>a.seq-b.seq));draw();tb();lk()}
function draw(){
 const all=D.flatMap(s=>s.apps),c=k=>all.filter(a=>st(a)===k).length,todo=D.filter(s=>!s.touched);
 const nc=D.filter(s=>!s.code).length;
 $("cdbox").innerHTML=D.length?(nc?`<div class=susi-cd>🔐 개인 코드가 없는 학생이 ${nc}명 있어요. <button class=susi-bt id=susi-mg>코드 발급</button> <span class=susi-m>(발급해야 다른 학생이 남의 결과를 못 봐요)</span></div>`
  :`<details class=susi-cd><summary>🔐 학생별 입력 코드 (학생에게 각자 따로 알려 주세요)</summary><div style="margin:8px 0"><button class=susi-bt id=susi-c3>코드·링크 CSV</button></div><div class=susi-w><table><tr><th>학번</th><th>이름</th><th>코드</th><th>개인 링크</th></tr>${D.map(s=>`<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td><b>${esc(s.code)}</b></td><td>${BASE?esc(BASE+"?c="+s.code):""}</td></tr>`).join("")}</table></div></details>`):"";
 if($("mg"))$("mg").onclick=async()=>{const n=await migrate();await load();alert(n+"명에게 코드를 발급했어요")};
 if($("c3"))$("c3").onclick=()=>csv([["학번","이름","입력 코드","개인 링크"],...D.map(s=>[s.id,s.name,s.code,BASE?BASE+"?c="+s.code:""])],`수시_입력코드_${Y()}.csv`);
 $("sm").innerHTML=D.length?`<div class=susi-cd><div class=susi-g><div class=susi-n><b>${all.length}</b>지원</div><div class=susi-n><b class=susi-pass>${c("합격")}</b>합격</div><div class=susi-n><b class=susi-wait>${c("예비")}</b>예비</div><div class=susi-n><b class=susi-fail>${c("불합격")}</b>불합격</div><div class=susi-n><b>${c("미발표")}</b>미발표</div><div class=susi-n><b>${all.filter(a=>a.reg==="yes").length}</b>등록</div><div class=susi-n><b>${D.length-todo.length}/${D.length}</b>입력 학생</div></div>
 <p class=susi-m style="margin:8px 0">아직 저장 안 한 학생: ${todo.map(s=>esc(s.id+" "+s.name)).join(", ")||"없음 🎉"}</p>
 <div class=susi-w><table><tr><th>학번</th><th>이름</th><th>합격</th><th>예비</th><th>불합</th><th>미발표</th><th>합격 대학</th><th>등록 대학</th></tr>${D.map(s=>{const g=k=>s.apps.filter(a=>st(a)===k);return `<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${g("합격").length}</td><td>${g("예비").length}</td><td>${g("불합격").length}</td><td>${g("미발표").length}</td><td class=susi-tr>${esc(g("합격").map(a=>a.univ).join(", "))}</td><td class=susi-tr>${esc(s.apps.filter(a=>a.reg==="yes").map(a=>a.univ).join(", "))}</td></tr>`}).join("")}</table></div></div>`:`<div class=susi-cd susi-m>${Y()}학년도 데이터가 아직 없어요. 위에서 엑셀을 올려 주세요.</div>`}
function tb(){const q=$("q").value.trim(),f=$("f").value,k=SORT.k;
 const key=({s,a})=>k==="id"?s.id:k==="name"?s.name:k==="univ"?a.univ:k==="fin"?st(a):"";
 const rows=D.flatMap(s=>s.apps.map((a,ai)=>({s,a,ai}))).filter(({s,a})=>(!q||(s.name+a.univ).includes(q))&&(!f||st(a)===f));
 if(k)rows.sort((x,y)=>SORT.d*String(key(x)).localeCompare(String(key(y)),"ko",{numeric:true}));
 const th=(l,kk)=>`<th class=susi-sk data-k=${kk}>${l}${k===kk?(SORT.d>0?" ▲":" ▼"):""}</th>`;
 $("tb").innerHTML="<tr>"+th("학번","id")+th("이름","name")+th("대학","univ")+"<th>전형</th><th>모집단위</th>"+th("최종","fin")+"<th></th></tr>"+rows.map(({s,a,ai})=>
  `<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td class=susi-tr title="${esc(a.univ)}">${esc(a.univ)}</td><td class=susi-tr title="${esc(a.track)}">${esc(a.track)}</td><td class=susi-tr title="${esc(a.major)}">${esc(a.major)}</td><td class="${cl(st(a))}">${fin(a)||"미발표"}</td><td><button class="susi-bt s" data-sd="${esc(s._docId)}" data-ai="${ai}">상세/수정</button></td></tr>`).join("")}
function csv(rows,name){const t=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""').replace(/\r?\n/g," ")+'"').join(",")).join("\r\n"),u=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"})),a=document.createElement("a");a.href=u;a.download=name;a.click()}
const c1=()=>csv([["학번","이름","대학","전형명","모집단위","1단계","최종","예비","불합격 사유","등록","비고"],...D.flatMap(s=>s.apps.map(a=>[s.id,s.name,a.univ,a.track,a.major,s1(a),fin(a),a.fin==="wait"?a.wn:"",rsn(a),reg(a),a.note]))],`수시결과_${Y()}.csv`);
const c2=()=>csv([["1단계","최종","예비","등록","비고"],...D.flatMap(s=>s.apps.filter(a=>!a.cu).map(a=>[s1(a),fin(a),a.fin==="wait"?a.wn:"",reg(a),[rsn(a),a.note].filter(Boolean).join(" / ")]))],"원본양식_붙여넣기용.csv");
async function onFile(e){const f=e.target.files[0];if(!f)return;
 const wb=XLSX.read(await f.arrayBuffer());pend=parse(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:""}),Y());const v=Object.values(pend);
 $("ir").textContent=`${Y()}학년도: 학생 ${v.length}명, 지원 ${v.reduce((t,s)=>t+s.apps.length,0)}건을 읽었어요. ②를 눌러 반영하세요.`}
let EC=null;
function edit(docId,ai){const s=D.find(x=>x._docId===docId),a=s.apps[ai];EC={s,a};
 $("e-track").value=a.track||"";$("e-major").value=a.major||"";
 $("et").textContent=`${s.id} ${s.name} · ${a.univ} ${a.major}`;
 $("e-s1w").style.display=(a.d1||a.s1)?"":"none";
 $("e-s1").value=a.s1||"";$("e-fin").value=a.fin||"";$("e-wn").value=a.wn||"";$("e-rs").value=a.rs||"";$("e-rn").value=a.rn||"";$("e-reg").value=a.reg||"";$("e-note").value=a.note||"";
 edSync();EC.initial=Object.fromEntries(["e-s1","e-fin","e-wn","e-rs","e-rn","e-reg","e-note"].map(id=>[id,$(id).value]));$("ov").style.display="flex"}
function edSync(){const fin=$("e-s1").value==="fail"?"fail":$("e-fin").value;
 $("e-wnw").style.display=fin==="wait"?"":"none";$("e-rsw").style.display=fin==="fail"?"":"none";
 $("e-rn").style.display=$("e-rs").value==="기타"?"":"none";$("e-regw").style.display=fin==="pass"?"":"none"}
async function edSave(){if(!EC||$("e-ok").disabled)return;const {s,a}=EC;
 const track=$("e-track").value.trim(),major=$("e-major").value.trim();
 if(!major)return alert("모집단위(학과)를 입력해 주세요.");
 if(!track&&a.track)return alert("전형명을 입력해 주세요.");
 const s1v=$("e-s1w").style.display==="none"?"":$("e-s1").value,fv=$("e-fin").value;
 if(fv==="wait"&&!$("e-wn").value.trim()&&["e-fin","e-wn"].some(id=>$(id).value!==EC.initial[id]))return alert("예비 번호를 입력해 주세요.");
 const fields={track,major,s1:s1v,fin:fv,wn:fv==="wait"?$("e-wn").value.trim():"",note:$("e-note").value.trim()};
 const bad=s1v==="fail"||fv==="fail";fields.rs=bad?$("e-rs").value:"";fields.rn=bad&&fields.rs==="기타"?$("e-rn").value.trim():"";
 fields.reg=fv==="pass"&&s1v!=="fail"?$("e-reg").value:"";
 // Keep the original application key and sequence for imports and exam links.
 const patch={};for(const k of Object.keys(fields))if(fields[k]!==String(a[k]??""))patch[k]=fields[k];
 // A metadata-only correction must not normalize unrelated result fields.
 const resultChanged=["e-s1","e-fin","e-wn","e-rs","e-rn","e-reg","e-note"].some(id=>$(id).value!==EC.initial[id]);
 if(!resultChanged)for(const k of Object.keys(patch))if(k!=="track"&&k!=="major")delete patch[k];
 if(!Object.keys(patch).length){$("ov").style.display="none";return}
 const btn=$("e-ok"),cancel=$("e-x");btn.disabled=cancel.disabled=true;btn.textContent="저장 중…";
 try{
  const ref=F.doc(window.db,COL,s._docId);
  const apps=await F.runTransaction(window.db,async tx=>{
   const snap=await tx.get(ref);if(!snap.exists())throw new Error("학생 자료가 삭제되었습니다.");
   const latest=snap.data().apps||[],matches=latest.map((x,i)=>({x,i})).filter(({x})=>x.k===a.k&&x.seq===a.seq);
   if(matches.length!==1)throw new Error("지원 목록이 변경되었습니다. 새로고침 후 다시 시도해 주세요.");
   const {x,i}=matches[0];for(const k of Object.keys(patch))if(String(x[k]??"")!==String(a[k]??""))throw new Error("다른 곳에서 수정된 항목입니다. 새로고침 후 다시 시도해 주세요.");
   const next=latest.slice();next[i]={...x,...patch};tx.update(ref,{apps:next,updatedAt:F.serverTimestamp(),...(resultChanged?{touched:true}:{})});return next;
  });
  s.apps=apps.sort((x,y)=>x.seq-y.seq);if(resultChanged)s.touched=true;
  $("ov").style.display="none";EC=null;draw();tb();lk();
 }catch(e){alert("저장 실패: "+e.message)}finally{btn.disabled=cancel.disabled=false;btn.textContent="저장"}}
async function newCode(){for(;;){const c=gen();if(!(await F.getDoc(F.doc(window.db,COL,Y()+"-"+c))).exists())return c}}
async function migrate(){let n=0;for(const s of D.filter(s=>!s.code)){const code=await newCode(),{_docId,...data}=s;
 await F.setDoc(F.doc(window.db,COL,Y()+"-"+code),{...data,code});await F.deleteDoc(F.doc(window.db,COL,_docId));n++}return n}
async function upload(){if(!pend)return alert("엑셀 파일을 먼저 선택해 주세요.");
 await load();const by=new Map(D.map(s=>[s.id+"|"+s.name,s]));let n=0;
 for(const s of Object.values(pend)){const ex=by.get(s.id+"|"+s.name);
  if(ex){const ks=new Set(ex.apps.flatMap(a=>[a.k,[a.univ,a.track,a.major].join("|")])),add=s.apps.filter(a=>!ks.has(a.k)&&!ks.has([a.univ,a.track,a.major].join("|")));
   if(add.length){await F.setDoc(F.doc(window.db,COL,ex._docId),{apps:[...ex.apps,...add]},{merge:true});n++}}
  else{const code=await newCode();await F.setDoc(F.doc(window.db,COL,Y()+"-"+code),{year:s.year,id:s.id,name:s.name,code,apps:s.apps,touched:false});n++}}
 await load();await migrate();pend=null;await load();$("ir").textContent=`${n}명 반영 완료`}
async function open(){
 try{await wait();F=F||await import(FS);if(!built){build();await initYears()}await load()}
 catch(e){const r=document.getElementById("susi-root");if(r)r.innerHTML=`<div class=susi-cd>불러오기 실패: ${esc(e.message)}</div>`}}
/* ===== 🔎 대학별 조회 : 생년월일·수험번호는 이 컴퓨터의 localStorage 에만 저장 ===== */
const nz=s=>String(s??"").replace(/\s/g,"");
function baseU(s){s=nz(s).replace("대학교","대");
 if(/KAIST|한국과학기술원/.test(s))return"KAIST";if(/DGIST|대구경북과학기술원/.test(s))return"DGIST";if(/UNIST|울산과학기술원/.test(s))return"UNIST";
 if(/한양대/.test(s)&&/에리카|ERICA/i.test(s))return"한양대에리카";if(/연세대/.test(s)&&/미래/.test(s))return"연세대";
 return s.replace(/\(.*?\)/g,"")}
const norm=s=>nz(s).replace(/[()\[\]\-_:·,\/]/g,"").toLowerCase();
const chunks=ev=>String(ev).split(/[-_\s()\[\]:·,\/]+/).map(x=>x.trim()).filter(x=>x.length>=2);
function score(e,a){const ev=norm(e.ev),mj=norm(a.major),tr=norm(a.track);let sc=0;
 if(mj.length>=2&&ev.includes(mj))sc+=3;
 chunks(e.ev).forEach(c=>{const n=norm(c);if(n.length>=2&&!/^[a-z]*\d+$/.test(n)&&tr.includes(n))sc+=1});return sc}
const ekey=e=>[e.id,e.univ,e.ev,e.no].join("|");
function bd(v){if(v instanceof Date&&!isNaN(v))return v.getFullYear()+String(v.getMonth()+1).padStart(2,"0")+String(v.getDate()).padStart(2,"0");
 v=String(v??"").trim();let m=v.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);if(m)return m[1]+m[2].padStart(2,"0")+m[3].padStart(2,"0");
 if(/[\/.\-]/.test(v))return"";m=v.replace(/\D/g,"");if(m.length===8)return m;if(m.length===6)return(+m.slice(0,2)>30?"19":"20")+m;return""}
function sid(hd,r){const g=c=>String(r[c]??"").trim();const i=hd.findIndex(c=>c==="학번"||c==="반번호");if(i>=0&&/^\d{5}$/.test(g(i)))return g(i);
 const b=hd.indexOf("반"),n=hd.indexOf("번호");if(b<0||n<0)return"";let gr=3;hd.forEach((c,k)=>{if(c.includes("학년")&&/^[1-3]$/.test(g(k)))gr=+g(k)});return String(gr*10000+(+g(b))*100+(+g(n)))}
const hrow=(rows,key)=>rows.findIndex(r=>r.some(c=>nz(c).includes(key)));
function parseBirth(rows){const h=hrow(rows,"생년월일");if(h<0)return null;const hd=rows[h].map(nz),out={};
 const iN=Math.max(hd.indexOf("성명"),hd.indexOf("이름")),iB=hd.indexOf("생년월일");
 rows.slice(h+1).forEach(r=>{const id=sid(hd,r),b=bd(r[iB]);if(/^\d{5}$/.test(id)&&b)out[id]={name:String(r[iN]??"").trim(),b}});return out}
function parseExam(rows){const h=hrow(rows,"수험번호");if(h<0)return null;const hd=rows[h].map(nz);
 const iN=Math.max(hd.indexOf("성명"),hd.indexOf("이름")),iU=hd.findIndex(c=>c.startsWith("대학")),iE=hd.findIndex(c=>c.includes("평가단위")),iX=hd.indexOf("수험번호");
 return rows.slice(h+1).map(r=>({id:sid(hd,r),name:String(r[iN]??"").trim(),univ:String(r[iU]??"").trim(),ev:String(r[iE]??"").trim(),no:String(r[iX]??"").trim()})).filter(e=>e.name&&e.univ&&e.no)}
/* 수험번호 ↔ 지원 목록 연결 */
function link(D,ex,manual){
 const byId=new Map(D.map(s=>[s.id,s])),byName=new Map(D.map(s=>[s.name,s])),res={byApp:new Map(),orphan:[],pick:[]},groups=new Map();
 const add=(s,a,e)=>{const k=s._docId+"|"+a.k;(res.byApp.get(k)||res.byApp.set(k,[]).get(k)).push(e)};
 ex.forEach(e=>{let s=byId.get(e.id);if(!s||s.name!==e.name)s=byName.get(e.name)||s;if(!s){res.orphan.push({e,s:null});return}
  const k=s.id+"|"+baseU(e.univ);(groups.get(k)||groups.set(k,{s,u:baseU(e.univ),E:[]}).get(k)).E.push(e)});
 groups.forEach(g=>{
  let A=g.s.apps.map((a,ai)=>({s:g.s,a,ai})).filter(x=>baseU(x.a.univ)===g.u),E=g.E.slice();
  if(!A.length){E.forEach(e=>res.orphan.push({e,s:g.s}));return}
  E=E.filter(e=>{const m=(manual||{})[ekey(e)],x=m&&A.find(x=>x.a.k===m);if(x){add(g.s,x.a,e);A=A.filter(y=>y!==x);return false}return true});
  for(;E.length&&A.length;){const S=E.map(e=>A.map(x=>score(e,x.a)));let best=-1,bi=0,bj=0;
   S.forEach((r,i)=>r.forEach((v,j)=>{if(v>best){best=v;bi=i;bj=j}}));if(best<=0)break;
   if(S[bi].filter(v=>v===best).length>1||S.filter(r=>r[bj]===best).length>1)break;
   add(g.s,A[bj].a,E[bi]);E.splice(bi,1);A.splice(bj,1)}
  if(!E.length)return;
  if(!A.length){E.forEach(e=>res.orphan.push({e,s:g.s}));return}
  if(E.length===1&&A.length===1)add(g.s,A[0].a,E[0]);
  else if(E.length===1){const sc=A.map(x=>score(E[0],x.a));if(sc.every(v=>v===sc[0]))A.forEach(x=>add(g.s,x.a,E[0]));else res.pick.push({e:E[0],c:A.slice()})}
  else E.forEach(e=>res.pick.push({e,c:A.slice()}))});
 return res}
const PK=()=>"susi_priv_"+Y();
function pget(){try{const P=JSON.parse(localStorage.getItem(PK()));return{birth:{},exams:[],manual:{},...P}}catch(e){return{birth:{},exams:[],manual:{}}}}
const pset=P=>localStorage.setItem(PK(),JSON.stringify(P));
async function saveApps(s){await F.setDoc(F.doc(window.db,COL,s._docId),{apps:s.apps,touched:true,updatedAt:F.serverTimestamp()},{merge:true});s.touched=true}
async function cp(t,btn){try{await navigator.clipboard.writeText(t)}catch(e){const x=document.createElement("textarea");x.value=t;document.body.appendChild(x);x.select();document.execCommand("copy");x.remove()}
 const o=btn.textContent;btn.textContent="✓";setTimeout(()=>{btn.textContent=o},700)}
function pg(n){$("pg1").style.display=n===1?"":"none";$("pg2").style.display=n===2?"":"none";$("t1").classList.toggle("s",n!==1);$("t2").classList.toggle("s",n!==2);if(n===2)lk()}
async function imp(n){const ta=$(n===1?"ps1":"ps2"),fi=$(n===1?"pf1":"pf2");let rows;
 try{if(fi.files[0]){const wb=XLSX.read(await fi.files[0].arrayBuffer(),{cellDates:true});rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:""})}
  else rows=ta.value.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split("\t"));
  const P=pget();
  if(n===1){const b=parseBirth(rows);if(!b||!Object.keys(b).length)return alert("생년월일 표를 찾지 못했어요. 제목줄(반번호·성명·생년월일)까지 같이 복사해 주세요.");Object.assign(P.birth,b);const tot=rows.length-1;if(Object.keys(b).length<tot*0.8)alert(`생년월일을 ${Object.keys(b).length}명만 읽었어요. 날짜가 2008-12-12 같은 형식인지 확인해 주세요.`)}
  else{const x=parseExam(rows);if(!x||!x.length)return alert("수험번호 표를 찾지 못했어요. 제목줄(대학·평가단위명·수험번호)까지 같이 복사해 주세요.");
   P.exams=[...P.exams.filter(o=>!x.some(e=>ekey(e)===ekey(o))),...x]}
  pset(P);ta.value="";fi.value="";lk();alert("이 컴퓨터에 저장했어요")}catch(e){alert("읽기 실패: "+e.message)}}
function lk(){
 if(!built||!$("lu"))return;const sel=$("lu"),P=pget(),L=link(D,P.exams,P.manual),urls=JSON.parse(localStorage.getItem("susi_urls")||"{}"),cur=sel.value;
 const nm=new Map();D.forEach(s=>s.apps.forEach(a=>{if(!nm.has(baseU(a.univ)))nm.set(baseU(a.univ),a.univ)}));L.orphan.forEach(o=>{if(!nm.has(baseU(o.e.univ)))nm.set(baseU(o.e.univ),o.e.univ)});
 sel.innerHTML=[...nm].sort((x,y)=>x[1].localeCompare(y[1],"ko")).map(([b,n])=>`<option value="${esc(b)}">${esc(n)}</option>`).join("");if(nm.has(cur))sel.value=cur;
 const u=sel.value;if(document.activeElement!==$("lurl"))$("lurl").value=urls[u]||"";
 const apps=D.flatMap(s=>s.apps.map((a,ai)=>({s,a,ai}))),miss=apps.filter(({s,a})=>!(L.byApp.get(s._docId+"|"+a.k)||[]).length).length;
 $("lstat").textContent=`저장됨: 생년월일 ${Object.keys(P.birth).length}명, 수험번호 ${P.exams.length}건 → 연결 ${apps.length-miss}건 · 수험번호 없는 지원 ${miss}건 · 선택 필요 ${L.pick.length}건 · 지원현황에 없는 수험번호 ${L.orphan.length}건`;
 const bc=s=>{const b=(P.birth[s.id]||{}).b;return b?`${b.slice(0,4)}-${b.slice(4,6)}-${b.slice(6)} <button class="susi-bt s sm" data-cp="${b}">8</button><button class="susi-bt s sm" data-cp="${b.slice(2)}">6</button>`:'<span class=susi-m>없음</span>'};
 const rows=apps.filter(x=>baseU(x.a.univ)===u).map(({s,a,ai})=>{
  const ex=L.byApp.get(s._docId+"|"+a.k)||[],pk=L.pick.filter(p=>p.c.some(c=>c.s===s&&c.a===a));
  const nc=ex.length?ex.map(e=>`${esc(e.no)} <button class="susi-bt s sm" data-cp="${esc(e.no)}">복사</button>`).join("<br>"):pk.length?`<select data-pk="${esc(a.k)}"><option value="">수험번호 선택…</option>${pk.map(p=>`<option value="${esc(ekey(p.e))}">${esc(p.e.ev||"(평가단위 없음)")} · ${esc(p.e.no)}</option>`).join("")}</select>`:'<span class=susi-m>수험번호 없음</span>';
  const q=`data-qs="${esc(s._docId)}" data-qa="${ai}"`;
  return `<tr><td>${esc(s.id)} ${esc(s.name)}</td><td class=susi-tr title="${esc(a.track+" "+a.major)}">${esc(a.track)} · ${esc(a.major)}</td><td>${bc(s)}</td><td>${nc}</td><td class="${cl(st(a))}">${fin(a)||"미발표"}${a.fin==="wait"&&a.wn?" "+esc(a.wn)+"번":""}</td>
  <td><button class="susi-bt sm" ${q} data-qv=pass>합격</button><button class="susi-bt s sm" ${q} data-qv=fail>불합격</button><button class="susi-bt s sm" data-ds="${esc(s._docId)}" data-da="${ai}">상세/수정</button></td></tr>`});
 L.orphan.forEach((o,i)=>{if(baseU(o.e.univ)!==u)return;
  rows.push(`<tr><td>${o.s?esc(o.s.id)+" "+esc(o.s.name):esc(o.e.name)}</td><td class=susi-tr title="${esc(o.e.ev)}"><span class=susi-fail>지원현황에 없음</span> · ${esc(o.e.ev)}</td><td>${o.s?bc(o.s):""}</td><td>${esc(o.e.no)} <button class="susi-bt s sm" data-cp="${esc(o.e.no)}">복사</button></td><td></td><td>${o.s?`<button class="susi-bt sm" data-add="${i}">지원 목록에 추가</button>`:""}</td></tr>`)});
 $("lt").innerHTML="<tr><th>학생</th><th>지원</th><th>생년월일 (8·6자리)</th><th>수험번호</th><th>결과</th><th></th></tr>"+rows.join("")}
function wireLK(){
 $("t1").onclick=()=>pg(1);$("t2").onclick=()=>pg(2);$("lu").onchange=()=>{$("lurl").value="";lk()};
 $("lsv").onclick=()=>{const o=JSON.parse(localStorage.getItem("susi_urls")||"{}");o[$("lu").value]=$("lurl").value.trim();localStorage.setItem("susi_urls",JSON.stringify(o));alert("주소를 저장했어요")};
 $("lgo").onclick=()=>{const v=$("lurl").value.trim();if(!/^https?:\/\//.test(v))return alert("조회 주소(https://…)를 넣고 [주소 저장]을 먼저 눌러 주세요.");window.open(v,"_blank")};
 $("pb1").onclick=()=>imp(1);$("pb2").onclick=()=>imp(2);
 $("lclr").onclick=function(){if(this.dataset.arm){localStorage.removeItem(PK());this.textContent="이 컴퓨터의 자료 삭제";delete this.dataset.arm;lk();return}
  this.dataset.arm=1;this.textContent="정말 삭제? 한 번 더 누르세요";setTimeout(()=>{delete this.dataset.arm;this.textContent="이 컴퓨터의 자료 삭제"},4000)};
 $("lt").onclick=async e=>{const t=e.target.closest("button");if(!t)return;const d=t.dataset;
  if(d.cp!==undefined)return cp(d.cp,t);
  if(d.qs){const s=D.find(x=>x._docId===d.qs),a=s.apps[+d.qa],v=d.qv;a.fin=a.fin===v?"":v;
   if(a.fin==="pass"&&a.s1==="fail")a.s1="";if(a.fin!=="wait")a.wn="";if(a.fin!=="pass")a.reg="";if(a.fin!=="fail"&&a.s1!=="fail"){a.rs="";a.rn=""}
   await saveApps(s);draw();tb();lk();return}
  if(d.ds)return edit(d.ds,+d.da);
  if(d.add!==undefined){const P=pget(),o=link(D,P.exams,P.manual).orphan[+d.add];if(!o||!o.s)return;
   o.s.apps.push({k:"c"+Date.now(),seq:1000+o.s.apps.length,univ:o.e.univ,track:"",major:o.e.ev,type:"",d1:"",d2:"",s1:"",fin:"",wn:"",rs:"",rn:"",reg:"",note:"",cu:true});
   await saveApps(o.s);draw();tb();lk()}};
 $("lt").onchange=e=>{const k=e.target.dataset.pk;if(k!==undefined&&e.target.value){const P=pget();P.manual[e.target.value]=k;pset(P);lk()}}}
window.SusiTab={open,parse,link,parseBirth,parseExam,baseU};
})();
