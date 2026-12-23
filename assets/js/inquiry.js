(() => {
  const words = {"ko":["홈페이지로","아우디 문의하기","문의 내용을 적고 답변받을 방법을 선택해 주세요.","문의 내용","답변받을 방법 (복수 선택 가능)","전화로 답변받기","문자로 답변받기","게시글로 답변받기","연락받을 전화번호","게시글 확인 비밀번호 (4자 이상)","연락처는 요청하신 답변을 위해 관리자에게만 표시됩니다. 불필요한 개인정보는 적지 마세요.","문의 내용과 선택한 연락처의 저장 및 답변 목적 이용에 동의합니다.","문의 등록","문의가 등록되었습니다.","문의번호를 보관해 주세요.","게시글 답변 확인","문의번호","비밀번호","확인","내 문의","답변","답변 대기 중입니다.","답변 방법을 하나 이상 선택해 주세요.","입력 내용을 확인해 주세요.","잠시 후 다시 시도해 주세요.","문의번호 또는 비밀번호를 확인해 주세요."],"en":["Back to website","Contact Audi","Write your inquiry and choose how to receive a reply.","Your inquiry","Reply methods (select any)","Phone call","Text message","Private board","Phone number","Board password (at least 4 characters)","Your number is visible only to the administrator for the requested reply. Avoid unnecessary personal information.","I agree to storage of my inquiry and selected contact details for the purpose of replying.","Submit inquiry","Inquiry submitted.","Keep your inquiry ID.","Check board reply","Inquiry ID","Password","Check","My inquiry","Reply","Awaiting a reply.","Choose at least one reply method.","Check your entries.","Please try again later.","Check your inquiry ID or password."],"ja":["サイトへ戻る","アウディへのお問い合わせ","内容を入力し、返信方法を選択してください。","お問い合わせ内容","返信方法（複数選択可）","電話で返信","SMSで返信","非公開掲示板で返信","連絡先電話番号","掲示板用パスワード（4文字以上）","電話番号は返信のため管理者のみが確認します。不要な個人情報は記入しないでください。","お問い合わせと連絡先の保存および返信目的での利用に同意します。","送信する","登録しました。","受付番号を保管してください。","返信を確認","受付番号","パスワード","確認","自分の問い合わせ","返信","返信待ちです。","返信方法を選択してください。","入力内容を確認してください。","しばらくしてから再試行してください。","受付番号またはパスワードを確認してください。"],"zh":["返回网站","奥迪咨询","请填写咨询内容并选择回复方式。","咨询内容","回复方式（可多选）","电话回复","短信回复","私密留言回复","联系电话","留言密码（至少4位）","电话号码仅供管理员回复咨询使用。请勿填写不必要的个人信息。","我同意保存咨询内容及所选联系方式并用于回复。","提交咨询","咨询已提交。","请保存咨询编号。","查看留言回复","咨询编号","密码","查看","我的咨询","回复","等待回复。","请选择至少一种回复方式。","请检查输入内容。","请稍后重试。","请检查咨询编号或密码。"]};

  const extra = {
    ko:["아우디 문의 게시판","닉네임·작성일·답변 상태가 공개됩니다. 글은 비밀번호로 확인하세요.","＋ 문의 작성","문의 작성","이름 또는 닉네임","닉네임의 목록 표시와 문의·연락처 저장 및 답변 목적 이용에 동의합니다.","닉네임과 답변 상태는 목록에 표시됩니다. 본문과 연락처는 공개되지 않습니다.","게시글 비밀번호 (4자 이상)","게시글 확인","목록으로","이전","다음","등록된 문의가 없습니다.","답변 완료","접수","문의가 등록되었습니다."],
    en:["Audi inquiry board","Nicknames, dates and reply status are public. Enter your password to read a post.","＋ Write inquiry","New inquiry","Name or nickname","I agree to show my nickname and store my inquiry and contact details for replies.","Nicknames and status are public. Messages and contact details remain private.","Post password (at least 4 characters)","Open post","Back to list","Previous","Next","No inquiries yet.","Answered","Received","Inquiry submitted."],
    ja:["アウディ お問い合わせ掲示板","名前・日付・返信状況が表示されます。本文はパスワードで確認できます。","＋ お問い合わせを書く","お問い合わせ作成","名前またはニックネーム","名前の表示とお問い合わせ・連絡先の保存および返信目的での利用に同意します。","名前と返信状況のみ一覧に表示されます。本文と連絡先は非公開です。","投稿パスワード（4文字以上）","投稿を確認","一覧へ戻る","前へ","次へ","お問い合わせはありません。","返信済み","受付","登録しました。"],
    zh:["奥迪咨询留言板","昵称、日期和回复状态会公开。请输入密码查看内容。","＋ 撰写咨询","填写咨询","姓名或昵称","我同意公开昵称并保存咨询和联系方式用于回复。","昵称和回复状态公开，正文和联系方式不公开。","留言密码（至少4位）","查看留言","返回列表","上一页","下一页","暂无咨询。","已回复","已接收","咨询已提交。"]
  };
  const lang = new URLSearchParams(location.search).get("lang");
  const key = Object.hasOwn(words,lang) ? lang : "ko", w = words[key], x = extra[key];
  const $ = id => document.getElementById(id);
  document.documentElement.lang = key;
  const labels = {back:w[0],title:x[0],listNotice:x[1],write:x[2],writeTitle:x[3],nicknameLabel:x[4],
    bodyLabel:w[3],methods:w[4],callLabel:w[5],smsLabel:w[6],boardLabel:w[7],phoneLabel:w[8],
    passwordLabel:x[7],privacy:x[6],consentLabel:x[5],submit:w[12],cancel:x[9],
    lookupPasswordLabel:w[17],lookupBtn:x[8],returnList:x[9],questionTitle:w[19],answerTitle:w[20],prev:x[10],next:x[11]};
  Object.entries(labels).forEach(([id,label]) => $(id).textContent=label);
  document.title=x[0]; $("back").href=({ko:"./",en:"./en/",ja:"./ja/",zh:"./zh/"})[key];
  const searchLabels = {ko:["글쓴이 검색","닉네임 입력","검색","초기화","검색 결과가 없습니다."],en:["Search by author","Enter nickname","Search","Clear","No matching inquiries."],ja:["投稿者検索","ニックネームを入力","検索","クリア","一致する投稿がありません。"],zh:["搜索作者","输入昵称","搜索","清除","没有匹配的咨询。"]};
  const sl=searchLabels[key];
  $("searchLabel").textContent=sl[0]; $("searchName").placeholder=sl[1];
  $("searchBtn").textContent=sl[2]; $("clearSearch").textContent=sl[3];
  const origin="https://audi-manager.younhee123451.workers.dev";
  let offset=0, selected="", search="", listRequest=0;
  async function post(path,data) {
    const r=await fetch(origin+"/api/inquiries/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),credentials:"omit"});
    if (!r.ok) throw Object.assign(Error(),{status:r.status});
    return r.json();
  }
  function show(view) {
    ["boardList","inquiryForm","lookupBox"].forEach(id => $(id).hidden=id!==view);
    $("status").textContent="";
  }
  function sync() {
    const phone=$("call").checked||$("sms").checked;
    $("phoneField").hidden=!phone; $("phone").required=phone; $("phone").disabled=!phone;
    if (!phone) $("phone").value="";
  }
  ["call","sms"].forEach(id=>$ (id).addEventListener("change",sync)); sync();
  async function list() {
    const request=++listRequest;
    show("boardList"); $("rows").replaceChildren();
    $("prev").hidden=true; $("next").hidden=true;
    try {
      const r=await post("list",{offset,search});
      if (request!==listRequest) return;
      if (!r.rows.length) {const p=document.createElement("p");p.textContent=search?sl[4]:x[12];$("rows").append(p);}
      for (const row of r.rows) {
        const b=document.createElement("button");b.type="button";b.className="board-row";
        b.textContent=row.nickname+" · "+new Date(row.created).toLocaleDateString(({ko:"ko-KR",en:"en-US",ja:"ja-JP",zh:"zh-CN"})[key])+" · "+(row.state==="handled"?x[13]:x[14])+" 🔒";
        b.onclick=()=>{selected=row.id;show("lookupBox");$("selectedName").textContent=row.nickname;$("lookup").reset();$("answer").hidden=true;$("lookup").hidden=false;};
        $("rows").append(b);
      }
      $("prev").hidden=offset===0; $("next").hidden=!r.more;
    } catch { if (request===listRequest) $("status").textContent=w[24]; }
  }
  $("write").onclick=()=>{ $("inquiryForm").reset();sync();show("inquiryForm"); };
  $("cancel").onclick=$("returnList").onclick=()=>{selected="";$("lookup").reset();$("answer").hidden=true;list();};
  $("prev").onclick=()=>{offset=Math.max(0,offset-20);list();};
  $("next").onclick=()=>{offset+=20;list();};
  $("boardSearch").onsubmit=e=>{
    e.preventDefault(); search=$("searchName").value.trim(); offset=0;
    $("clearSearch").hidden=!search; list();
  };
  $("clearSearch").onclick=()=>{
    $("searchName").value=""; search=""; offset=0; $("clearSearch").hidden=true; list();
  };
  $("inquiryForm").onsubmit=async e=>{
    e.preventDefault();const call=$("call").checked,sms=$("sms").checked,board=$("board").checked;
    if (!call&&!sms&&!board) {$("status").textContent=w[22];return;}
    $("submit").disabled=true;
    try {
      await post("create",{nickname:$("nickname").value,body:$("body").value,call,sms,board,phone:$("phone").value,password:$("password").value,consent:$("consent").checked,listConsent:$("consent").checked});
      $("inquiryForm").reset();sync();offset=0;search="";$("searchName").value="";$("clearSearch").hidden=true;await list();$("status").textContent=x[15];
    } catch(err) {$("status").textContent=err.status===400?w[23]:w[24];}
    finally {$("submit").disabled=false;}
  };
  $("lookup").onsubmit=async e=>{
    e.preventDefault();$("answer").hidden=true;$("lookupBtn").disabled=true;$("status").textContent="";
    try {
      const r=await post("lookup",{id:selected,password:$("lookupPassword").value});
      $("questionText").textContent=r.body;$("answerText").textContent=r.reply||w[21];
      $("answer").hidden=false;$("lookup").hidden=true;$("lookupPassword").value="";
    } catch(err) {$("status").textContent=[400,404].includes(err.status)?w[25]:w[24];}
    finally {$("lookupBtn").disabled=false;}
  };
  list();
})();

