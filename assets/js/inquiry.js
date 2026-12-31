(() => {
  const words = {
    ko: {
      back: "홈페이지로",
      title: "아우디 문의 게시판",
      boardIntro: "예약 시간·이용 요금 등 궁금한 점을 문의 게시판에 남겨주세요.",
      listNotice:
        "닉네임·작성일·답변 상태가 공개됩니다. 글은 비밀번호로 확인하세요.",
      write: "＋ 문의 작성",
      writeTitle: "문의 작성",
      nicknameLabel: "이름 또는 닉네임",
      bodyLabel: "문의 내용",
      methods: "답변받을 방법 (복수 선택 가능)",
      methodNote: "답변받을 방법을 선택해 주세요. 여러 개를 선택해도 선택한 방법 중 한 가지로 답변드리면 문의가 완료됩니다.",
      callLabel: "전화로 답변받기",
      smsLabel: "문자로 답변받기",
      boardLabel: "게시글로 답변받기",
      phoneLabel: "연락받을 전화번호",
      passwordLabel: "게시글 비밀번호 (숫자 6자리)",
      privacy:
        "닉네임과 답변 상태는 목록에 표시됩니다. 본문과 연락처는 공개되지 않으며, 처리 완료 후 90일이 지나면 자동 삭제됩니다.",
      consentLabel:
        "닉네임의 목록 표시와 문의·연락처 저장 및 답변 목적 이용에 동의합니다.",
      submit: "문의 등록",
      cancel: "목록으로",
      lookupPasswordLabel: "비밀번호",
      lookupBtn: "게시글 확인",
      returnList: "목록으로",
      questionTitle: "내 문의",
      answerTitle: "답변",
      prev: "이전",
      next: "다음",
      empty: "등록된 문의가 없습니다.",
      answered: "답변 완료",
      new: "접수",
      success: "문의가 등록되었습니다.",
      waiting: "답변 대기 중입니다.",
      method: "답변 방법을 하나 이상 선택해 주세요.",
      invalid: "입력 내용을 확인해 주세요.",
      retry: "잠시 후 다시 시도해 주세요.",
      handled: "처리 완료",
      passwordError: "비밀번호를 확인해 주세요",
      limited: "시도 횟수가 많습니다. 잠시 후 다시 시도해 주세요.",
      duplicate:
        "최근 같은 문의가 접수되었습니다. 내용을 확인하거나 2분 후 다시 작성해 주세요.",
      listError: "목록을 불러오지 못했습니다. 다시 검색해 주세요.",
      missing: "문의를 찾을 수 없습니다. 목록을 다시 확인해 주세요.",
    },
    en: {
      back: "Back to website",
      title: "Audi inquiry board",
      boardIntro: "Ask about booking times, prices, and other details on the inquiry board.",
      listNotice:
        "Nicknames, dates and reply status are public. Enter your password to read a post.",
      write: "＋ Write inquiry",
      writeTitle: "New inquiry",
      nicknameLabel: "Name or nickname",
      bodyLabel: "Your inquiry",
      methods: "Reply methods (select any)",
      methodNote: "Choose how you'd like us to reply. You can select more than one option; your inquiry will be marked complete after we respond through any one of them.",
      callLabel: "Phone call",
      smsLabel: "Text message",
      boardLabel: "Private board",
      phoneLabel: "Phone number",
      passwordLabel: "Post password (6 digits)",
      privacy:
        "Nicknames and status are public. Messages and contact details remain private and are automatically deleted 90 days after processing is complete.",
      consentLabel:
        "I agree to show my nickname and store my inquiry and contact details for replies.",
      submit: "Submit inquiry",
      cancel: "Back to list",
      lookupPasswordLabel: "Password",
      lookupBtn: "Open post",
      returnList: "Back to list",
      questionTitle: "My inquiry",
      answerTitle: "Reply",
      prev: "Previous",
      next: "Next",
      empty: "No inquiries yet.",
      answered: "Answered",
      new: "Received",
      success: "Inquiry submitted.",
      waiting: "Awaiting a reply.",
      method: "Choose at least one reply method.",
      invalid: "Check your entries.",
      retry: "Please try again later.",
      handled: "Processed",
      passwordError: "Please check your password.",
      limited: "Too many attempts. Please try again later.",
      duplicate:
        "A similar inquiry was just received. Please wait two minutes.",
      listError: "Could not load the list. Search again.",
      missing: "Inquiry not found. Reload the list.",
    },
    ja: {
      back: "サイトへ戻る",
      title: "アウディ お問い合わせ掲示板",
      boardIntro: "予約時間や料金などのご質問は、お問い合わせ掲示板をご利用ください。",
      listNotice:
        "名前・日付・返信状況が表示されます。本文はパスワードで確認できます。",
      write: "＋ お問い合わせを書く",
      writeTitle: "お問い合わせ作成",
      nicknameLabel: "名前またはニックネーム",
      bodyLabel: "お問い合わせ内容",
      methods: "返信方法（複数選択可）",
      methodNote: "返信方法を選択してください。複数選択しても、選択した方法のいずれか1つで返信するとお問い合わせは完了となります。",
      callLabel: "電話で返信",
      smsLabel: "SMSで返信",
      boardLabel: "非公開掲示板で返信",
      phoneLabel: "連絡先電話番号",
      passwordLabel: "投稿パスワード（数字6桁）",
      privacy:
        "名前と返信状況は一覧に表示されます。本文と連絡先は非公開で、対応完了から90日後に自動削除されます。",
      consentLabel:
        "名前の表示とお問い合わせ・連絡先の保存および返信目的での利用に同意します。",
      submit: "送信する",
      cancel: "一覧へ戻る",
      lookupPasswordLabel: "パスワード",
      lookupBtn: "投稿を確認",
      returnList: "一覧へ戻る",
      questionTitle: "自分の問い合わせ",
      answerTitle: "返信",
      prev: "前へ",
      next: "次へ",
      empty: "お問い合わせはありません。",
      answered: "返信済み",
      new: "受付",
      success: "登録しました。",
      waiting: "返信待ちです。",
      method: "返信方法を選択してください。",
      invalid: "入力内容を確認してください。",
      retry: "しばらくしてから再試行してください。",
      handled: "対応済み",
      passwordError: "パスワードを確認してください。",
      limited: "しばらくしてから再度お試しください。",
      duplicate: "同じ内容の投稿があります。2分後にお試しください。",
      listError: "一覧を取得できません。再検索してください。",
      missing: "投稿が見つかりません。一覧を再確認してください。",
    },
    zh: {
      back: "返回网站",
      title: "奥迪咨询留言板",
      boardIntro: "预约时间、价格等问题，请在咨询留言板留言。",
      listNotice: "昵称、日期和回复状态会公开。请输入密码查看内容。",
      write: "＋ 撰写咨询",
      writeTitle: "填写咨询",
      nicknameLabel: "姓名或昵称",
      bodyLabel: "咨询内容",
      methods: "回复方式（可多选）",
      methodNote: "请选择回复方式。即使选择多个，只要我们通过其中一种方式回复，咨询即视为完成。",
      callLabel: "电话回复",
      smsLabel: "短信回复",
      boardLabel: "私密留言回复",
      phoneLabel: "联系电话",
      passwordLabel: "留言密码（6位数字）",
      privacy: "昵称和回复状态公开，正文和联系方式不公开，并在处理完成90天后自动删除。",
      consentLabel: "我同意公开昵称并保存咨询和联系方式用于回复。",
      submit: "提交咨询",
      cancel: "返回列表",
      lookupPasswordLabel: "密码",
      lookupBtn: "查看留言",
      returnList: "返回列表",
      questionTitle: "我的咨询",
      answerTitle: "回复",
      prev: "上一页",
      next: "下一页",
      empty: "暂无咨询。",
      answered: "已回复",
      new: "已接收",
      success: "咨询已提交。",
      waiting: "等待回复。",
      method: "请选择至少一种回复方式。",
      invalid: "请检查输入内容。",
      retry: "请稍后重试。",
      handled: "已处理",
      passwordError: "请检查密码。",
      limited: "尝试次数过多，请稍后重试。",
      duplicate: "已收到相同咨询，请两分钟后再试。",
      listError: "未能加载列表，请重新搜索。",
      missing: "找不到该咨询，请刷新列表。",
    },
  };
  const deleteWords = {
    ko: ["내 문의 삭제", "삭제한 문의는 복구할 수 없습니다. 비밀번호를 다시 입력해 주세요.", "비밀번호", "영구 삭제", "취소", "문의가 삭제되었습니다."],
    en: ["Delete my inquiry", "This cannot be undone. Enter your password again to delete.", "Password", "Delete permanently", "Cancel", "Your inquiry was deleted."],
    ja: ["自分の問い合わせを削除", "削除すると復元できません。パスワードを再入力してください。", "パスワード", "完全に削除", "キャンセル", "問い合わせを削除しました。"],
    zh: ["删除我的咨询", "删除后无法恢复。请再次输入密码。", "密码", "永久删除", "取消", "咨询已删除。"]
  };
  for (const [language, labels] of Object.entries(deleteWords)) {
    const keys = ["deleteStart", "deleteWarning", "deletePasswordLabel", "deleteConfirm", "deleteCancel"];
    keys.forEach((key, i) => { words[language][key] = labels[i]; });
    words[language].deleted = labels[5];
  }
  words.ko.listNotice += " 내 글을 열면 삭제할 수 있습니다.";
  words.en.listNotice += " Open your post to delete it.";
  words.ja.listNotice += " 自分の投稿を開くと削除できます。";
  words.zh.listNotice += " 打开自己的帖子后可以删除。";
  const editWords = {
    ko: ["수정하기", "이름 또는 닉네임", "문의 내용", "기존 답변은 유지됩니다. 저장하려면 비밀번호를 다시 입력해 주세요.", "비밀번호", "수정 저장", "취소", "문의가 수정되었습니다.", "다른 변경 사항이 있거나 같은 문의가 있습니다. 목록을 다시 확인해 주세요."],
    en: ["Edit inquiry", "Name or nickname", "Inquiry", "Existing replies are kept. Enter your password again to save.", "Password", "Save changes", "Cancel", "Inquiry updated.", "The inquiry changed or a duplicate exists. Refresh the list."],
    ja: ["修正する", "名前またはニックネーム", "問い合わせ内容", "既存の返信は保持されます。保存時にパスワードを再入力してください。", "パスワード", "変更を保存", "キャンセル", "問い合わせを修正しました。", "変更または重複があります。一覧を確認してください。"],
    zh: ["修改咨询", "姓名或昵称", "咨询内容", "现有回复将保留。保存时请再次输入密码。", "密码", "保存修改", "取消", "咨询已修改。", "咨询已变更或存在重复，请刷新列表。"]
  };
  for (const [language, labels] of Object.entries(editWords)) {
    const keys = ["editStart", "editNameLabel", "editBodyLabel", "editNote", "editPasswordLabel", "editSave", "editCancel"];
    keys.forEach((key, i) => { words[language][key] = labels[i]; });
    words[language].editSuccess = labels[7];
    words[language].editConflict = labels[8];
  }
  const lang = new URLSearchParams(location.search).get("lang");
  const key = Object.hasOwn(words, lang) ? lang : "ko",
    w = words[key];
  const $ = (id) => document.getElementById(id);
  document.documentElement.lang = key === "zh" ? "zh-Hans" : key;
  for (const [id, label] of Object.entries(w))
    if ($(id)) $(id).textContent = label;
  document.title = w.title;
  $("back").href = { ko: "./", en: "./en/home/", ja: "./ja/home/", zh: "./zh/home/" }[key];
  $("homeButton").href = $("back").href;
  const languagePicker = $("board-lang");
  if (languagePicker) {
    languagePicker.value = key;
    languagePicker.setAttribute("aria-label", {ko:"언어 선택", en:"Choose language", ja:"言語選択", zh:"切换语言"}[key]);
    languagePicker.addEventListener("change", () => {
      location.assign("./inquiry-board.html?lang=" + languagePicker.value);
    });
  }
  const searchLabels = {
    ko: [
      "글쓴이 검색",
      "닉네임 입력",
      "검색",
      "초기화",
      "검색 결과가 없습니다.",
    ],
    en: [
      "Search by author",
      "Enter nickname",
      "Search",
      "Clear",
      "No matching inquiries.",
    ],
    ja: [
      "投稿者検索",
      "ニックネームを入力",
      "検索",
      "クリア",
      "一致する投稿がありません。",
    ],
    zh: ["搜索作者", "输入昵称", "搜索", "清除", "没有匹配的咨询。"],
  };
  const sl = searchLabels[key];
  $("searchLabel").textContent = sl[0];
  $("searchName").placeholder = sl[1];
  $("searchBtn").textContent = sl[2];
  $("clearSearch").textContent = sl[3];
  const origin = "https://audi-manager.younhee123451.workers.dev";
  let originalEdit = null;
  let requestKey = crypto.randomUUID(),
    viewVersion = 0,
    offset = 0,
    selected = "",
    search = "",
    listRequest = 0,
    editVersion = null;
  async function post(path, data) {
    const r = await fetch(origin + "/api/inquiries/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "omit",
    });
    if (!r.ok) throw Object.assign(Error(), { status: r.status });
    return r.json();
  }
  function message(err) {
    return (
      {
        400: w.invalid,
        401: w.passwordError,
        404: w.missing,
        409: w.duplicate,
        429: w.limited,
      }[err.status] || w.retry
    );
  }
  function show(view, focus) {
    listRequest++;
    viewVersion++;
    if (languagePicker) languagePicker.hidden = view !== "boardList";
    ["boardList", "inquiryForm", "lookupBox"].forEach(
      (id) => ($(id).hidden = id !== view),
    );
    $("status").textContent = "";
    $("editStart").hidden = true;
    $("editInquiry").hidden = true;
    $("editInquiry").reset();
    editVersion = null;
    $("deleteStart").hidden = true;
    $("deleteInquiry").hidden = true;
    $("deleteInquiry").reset();
    if (focus) $(focus).focus();
  }
  function sync() {
    const phone = $("call").checked || $("sms").checked;
    $("phoneField").hidden = !phone;
    $("phone").required = phone;
    $("phone").disabled = !phone;
    if (!phone) $("phone").value = "";
  }
  ["call", "sms"].forEach((id) => $(id).addEventListener("change", sync));
  sync();
  async function list(notice = "", initial = false) {
    show("boardList", initial ? null : "title");
    $("status").textContent = notice;
    const request = listRequest;
    $("rows").replaceChildren();
    $("prev").hidden = true;
    $("next").hidden = true;
    try {
      const r = await post("list", { offset, search });
      if (request !== listRequest) return;
      if (!r.rows.length && offset) {
        offset = Math.max(0, offset - 20);
        return list(notice);
      }
      if (!r.rows.length) {
        const p = document.createElement("p");
        p.textContent = search ? sl[4] : w.empty;
        $("rows").append(p);
      }
      for (const row of r.rows) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "board-row";
        b.textContent =
          row.nickname +
          " · " +
          new Date(row.created).toLocaleDateString(
            { ko: "ko-KR", en: "en-US", ja: "ja-JP", zh: "zh-CN" }[key],
          ) +
          " · " +
          (w[row.status] || w.new) +
          " 🔒";
        b.onclick = () => {
          selected = row.id;
          $("selectedName").textContent = row.nickname;
          $("lookup").reset();
          $("answer").hidden = true;
          $("lookup").hidden = false;
          show("lookupBox", "lookupPassword");
        };
        $("rows").append(b);
      }
      $("prev").hidden = offset === 0;
      $("next").hidden = !r.more;
    } catch (err) {
      if (request === listRequest)
        $("status").textContent = [
          notice,
          w.listError,
          err.status === 429 ? w.limited : "",
        ]
          .filter(Boolean)
          .join(" ");
    }
  }
  $("inquiryForm").oninput = () => {
    requestKey = crypto.randomUUID();
  };
  $("write").onclick = () => {
    $("inquiryForm").reset();
    sync();
    requestKey = crypto.randomUUID();
    show("inquiryForm", "nickname");
  };
  $("cancel").onclick = $("returnList").onclick = () => {
    selected = "";
    $("lookup").reset();
    $("questionText").textContent = $("answerText").textContent = "";
    $("inquiryForm").reset();
    $("answer").hidden = true;
    list();
  };
  $("prev").onclick = () => {
    offset = Math.max(0, offset - 20);
    list();
  };
  $("next").onclick = () => {
    offset += 20;
    list();
  };
  $("boardSearch").onsubmit = (e) => {
    e.preventDefault();
    search = $("searchName").value.trim();
    offset = 0;
    $("clearSearch").hidden = !search;
    list();
  };
  $("clearSearch").onclick = () => {
    $("searchName").value = "";
    search = "";
    offset = 0;
    $("clearSearch").hidden = true;
    list();
  };
  $("inquiryForm").onsubmit = async (e) => {
    e.preventDefault();
    if ($("submit").disabled) return;
    const call = $("call").checked,
      sms = $("sms").checked,
      board = $("board").checked;
    if (!call && !sms && !board) {
      $("status").textContent = w.method;
      return;
    }
    $("submit").disabled = true;
    $("inquiryForm").inert = true;
    try {
      await post("create", {
        requestKey,
        website: $("website").value,
        nickname: $("nickname").value,
        body: $("body").value,
        call,
        sms,
        board,
        phone: $("phone").value,
        password: $("password").value,
        consent: $("consent").checked,
        listConsent: $("consent").checked,
      });
      $("inquiryForm").reset();
      sync();
      offset = 0;
      search = "";
      $("searchName").value = "";
      $("clearSearch").hidden = true;
      await list(w.success);
    } catch (err) {
      $("status").textContent = message(err);
    } finally {
      $("submit").disabled = false;
      $("inquiryForm").inert = false;
    }
  };
  $("lookup").onsubmit = async (e) => {
    e.preventDefault();
    if ($("lookupBtn").disabled) return;
    const version = viewVersion;
    $("answer").hidden = true;
    $("lookupBtn").disabled = true;
    $("status").textContent = "";
    try {
      const r = await post("lookup", {
        id: selected,
        password: $("lookupPassword").value,
      });
      if (version !== viewVersion) return;
      $("questionText").textContent = r.body;
      $("answerTitle").textContent = w[r.status] || w.answerTitle;
      $("answerText").textContent =
        r.reply || (r.status === "handled" ? "" : w.waiting);
      $("answer").hidden = false;
      $("lookup").hidden = true;
      editVersion = r.version;
      originalEdit = { nickname: r.nickname || "", body: r.body };
      $("editNickname").value = r.nickname || "";
      $("editBody").value = r.body;
      $("editStart").hidden = !Number.isSafeInteger(editVersion);
      $("deleteStart").hidden = false;
      $("lookupPassword").value = "";
      $("answer").focus();
    } catch (err) {
      if (version === viewVersion) {
        $("status").textContent = message(err);
        $("lookupPassword").focus();
      }
    } finally {
      $("lookupBtn").disabled = false;
    }
  };
  $("editStart").onclick = () => {
    $("answer").hidden = true;
    $("editStart").hidden = $("deleteStart").hidden = true;
    $("editInquiry").hidden = false;
    if (originalEdit) {
      $("editNickname").value = originalEdit.nickname;
      $("editBody").value = originalEdit.body;
    }
    $("editNickname").focus();
  };
  $("editCancel").onclick = () => {
    $("editPassword").value = "";
    $("editInquiry").hidden = true;
    $("answer").hidden = false;
    $("editStart").hidden = $("deleteStart").hidden = false;
    $("editStart").focus();
  };
  $("editInquiry").onsubmit = async (e) => {
    e.preventDefault();
    if ($("editSave").disabled || !selected || !Number.isSafeInteger(editVersion)) return;
    const view = viewVersion;
    $("editSave").disabled = $("editCancel").disabled = true;
    $("status").textContent = "";
    try {
      await post("edit", {
        id: selected, version: editVersion, password: $("editPassword").value,
        nickname: $("editNickname").value, body: $("editBody").value
      });
      if (view !== viewVersion) return;
      selected = "";
      offset = 0;
      await list(w.editSuccess);
    } catch (err) {
      if (view === viewVersion) {
        $("status").textContent = err.status === 409 ? w.editConflict : message(err);
        $("editPassword").value = "";
        $("editPassword").focus();
      }
    } finally {
      $("editSave").disabled = $("editCancel").disabled = false;
    }
  };
  $("deleteStart").onclick = () => {
    $("editStart").hidden = true;
    $("deleteStart").hidden = true;
    $("deleteInquiry").hidden = false;
    $("deletePassword").focus();
  };
  $("deleteCancel").onclick = () => {
    $("deleteInquiry").reset();
    $("deleteInquiry").hidden = true;
    $("deleteStart").hidden = false;
    $("editStart").hidden = !Number.isSafeInteger(editVersion);
    $("deleteStart").focus();
  };
  $("deleteInquiry").onsubmit = async (e) => {
    e.preventDefault();
    if ($("deleteConfirm").disabled || !selected) return;
    const version = viewVersion;
    $("deleteConfirm").disabled = true;
    $("deleteCancel").disabled = true;
    $("status").textContent = "";
    try {
      await post("delete", {id: selected, password: $("deletePassword").value});
      if (version !== viewVersion) return;
      selected = "";
      $("lookup").reset();
      $("questionText").textContent = $("answerText").textContent = "";
      offset = 0;
      await list(w.deleted);
    } catch (err) {
      if (version === viewVersion) {
        $("status").textContent = message(err);
        $("deletePassword").value = "";
        $("deletePassword").focus();
      }
    } finally {
      $("deleteConfirm").disabled = false;
      $("deleteCancel").disabled = false;
    }
  };
  list("", true);
})();
