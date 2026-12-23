(() => {
  const words = {
    ko: ["홈페이지로","아우디 문의하기","문의 내용을 적고 답변받을 방법을 선택해 주세요.","문의 내용","답변받을 방법 (복수 선택 가능)","전화로 답변받기","문자로 답변받기","게시글로 답변받기","연락받을 전화번호","게시글 확인 비밀번호 (8자 이상)","연락처는 요청하신 답변을 위해 관리자에게만 표시됩니다. 불필요한 개인정보는 적지 마세요.","문의 내용과 선택한 연락처의 저장 및 답변 목적 이용에 동의합니다.","문의 등록","문의가 등록되었습니다.","문의번호를 보관해 주세요.","게시글 답변 확인","문의번호","비밀번호","확인","내 문의","답변","답변 대기 중입니다.","답변 방법을 하나 이상 선택해 주세요.","입력 내용을 확인해 주세요.","잠시 후 다시 시도해 주세요.","문의번호 또는 비밀번호를 확인해 주세요."],
    en: ["Back to website","Contact Audi","Write your inquiry and choose how to receive a reply.","Your inquiry","Reply methods (select any)","Phone call","Text message","Private board","Phone number","Board password (at least 8 characters)","Your number is visible only to the administrator for the requested reply. Avoid unnecessary personal information.","I agree to storage of my inquiry and selected contact details for the purpose of replying.","Submit inquiry","Inquiry submitted.","Keep your inquiry ID.","Check board reply","Inquiry ID","Password","Check","My inquiry","Reply","Awaiting a reply.","Choose at least one reply method.","Check your entries.","Please try again later.","Check your inquiry ID or password."],
    ja: ["サイトへ戻る","アウディへのお問い合わせ","内容を入力し、返信方法を選択してください。","お問い合わせ内容","返信方法（複数選択可）","電話で返信","SMSで返信","非公開掲示板で返信","連絡先電話番号","掲示板用パスワード（8文字以上）","電話番号は返信のため管理者のみが確認します。不要な個人情報は記入しないでください。","お問い合わせと連絡先の保存および返信目的での利用に同意します。","送信する","登録しました。","受付番号を保管してください。","返信を確認","受付番号","パスワード","確認","自分の問い合わせ","返信","返信待ちです。","返信方法を選択してください。","入力内容を確認してください。","しばらくしてから再試行してください。","受付番号またはパスワードを確認してください。"],
    zh: ["返回网站","奥迪咨询","请填写咨询内容并选择回复方式。","咨询内容","回复方式（可多选）","电话回复","短信回复","私密留言回复","联系电话","留言密码（至少8位）","电话号码仅供管理员回复咨询使用。请勿填写不必要的个人信息。","我同意保存咨询内容及所选联系方式并用于回复。","提交咨询","咨询已提交。","请保存咨询编号。","查看留言回复","咨询编号","密码","查看","我的咨询","回复","等待回复。","请选择至少一种回复方式。","请检查输入内容。","请稍后重试。","请检查咨询编号或密码。"]
  };
  const lang = new URLSearchParams(location.search).get("lang");
  const key = Object.hasOwn(words, lang) ? lang : "ko";
  const w = words[key], $ = id => document.getElementById(id);
  document.documentElement.lang = key;
  const ids = ["back","title","intro","bodyLabel","methods","callLabel","smsLabel","boardLabel","phoneLabel","passwordLabel","privacy","consentLabel","submit","received","receiptLabel","lookupTitle","idLabel","lookupPasswordLabel","lookupBtn","questionTitle","answerTitle"];
  ids.forEach((id,i) => $(id).textContent = w[i]);
  document.title = w[1];
  $("back").href = ({ko:"./",en:"./en/",ja:"./ja/",zh:"./zh/"})[key];
  function sync() {
    const phone = $("call").checked || $("sms").checked, board = $("board").checked;
    $("phoneField").hidden = !phone; $("phone").required = phone; $("phone").disabled = !phone;
    $("passwordField").hidden = !board; $("password").required = board; $("password").disabled = !board;
    if (!phone) $("phone").value = "";
    if (!board) $("password").value = "";
  }
  ["call","sms","board"].forEach(id => $(id).addEventListener("change",sync));
  sync();
  const origin = "https://audi-manager.younhee123451.workers.dev";
  async function post(path, data) {
    const r = await fetch(origin + "/api/inquiries/" + path, {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data), credentials:"omit"
    });
    if (!r.ok) throw Object.assign(Error(), {status:r.status});
    return r.json();
  }
  $("inquiryForm").addEventListener("submit", async e => {
    e.preventDefault();
    const call = $("call").checked, sms = $("sms").checked, board = $("board").checked;
    if (!call && !sms && !board) { $("status").textContent = w[22]; return; }
    $("status").textContent = ""; $("submit").disabled = true;
    try {
      const r = await post("create",{body:$("body").value,call,sms,board,phone:$("phone").value,password:$("password").value,consent:$("consent").checked});
      $("receiptId").textContent = r.id;
      $("lookupId").value = r.id;
      $("inquiryForm").reset(); sync(); $("inquiryForm").hidden = true;
      $("receipt").hidden = false;
      if (board) $("lookupBox").open = true;
    } catch (err) { $("status").textContent = err.status === 400 ? w[23] : w[24]; }
    finally { $("submit").disabled = false; }
  });
  $("lookup").addEventListener("submit", async e => {
    e.preventDefault(); $("answer").hidden = true; $("status").textContent = ""; $("lookupBtn").disabled = true;
    try {
      const r = await post("lookup",{id:$("lookupId").value.trim(),password:$("lookupPassword").value});
      $("questionText").textContent = r.body; $("answerText").textContent = r.reply || w[21];
      $("answer").hidden = false; $("lookupPassword").value = "";
    } catch (err) { $("status").textContent = [400,404].includes(err.status) ? w[25] : w[24]; }
    finally { $("lookupBtn").disabled = false; }
  });
})();
