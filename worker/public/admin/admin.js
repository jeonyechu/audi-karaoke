const $ = (q) => document.querySelector(q);
const statusText = (msg) => ($("output").textContent = msg);
let sessionEpoch = 0;
let state = "pending",
  offset = 0,
  expiry,
  serial = 0;
function session(on, expires = Date.now() + 1800000) {
  clearTimeout(expiry);
  if (on) {
    const checkExpiry = () => {
      const remaining = expires - Date.now();
      if (remaining <= 0) session(false);
      else expiry = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
    };
    checkExpiry();
  } else {
    serial++;
    sessionEpoch++;
    $("#inquiryAdmin").hidden = true;
    $("#inquiryRows").replaceChildren();
    $("section").replaceChildren();
    compose(false);
    $("#manualReview").reset();
    $("#password").value = "";
    state = "pending";
    offset = 0;
  }
  $("#logout").hidden = !on;
  $("#adminMenu").hidden = !on;
  $("main").hidden = !on || !$("#inquiryAdmin").hidden;
  $("#login").hidden = on;
}
async function api(path, body = {}) {
  const epoch = sessionEpoch;
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const result = await res.json().catch(() => ({}));
  if (epoch !== sessionEpoch)
    throw Error("세션이 변경되었습니다. 다시 로그인하세요.");
  if (res.status === 401) session(false);
  if (!res.ok)
    throw Error(
      {
        400: "입력 내용과 선택된 답변 방식을 확인해 주세요.",
        401:
          path === "login"
            ? "비밀번호를 확인해 주세요"
            : "세션이 만료되었습니다. 다시 로그인하세요.",
        404: "이미 삭제된 항목입니다. 목록을 다시 조회하세요.",
        409:
          path === "create" || result.code === "duplicate"
            ? "최근 24시간 내 같은 후기가 있습니다."
            : "내용이 변경되었습니다. 목록을 새로고침한 뒤 다시 확인하세요.",
        429: "시도 횟수를 초과했습니다. 15분 후 다시 시도하세요.",
        503: "비밀번호 설정이 필요합니다.",
      }[res.status] || "연결 실패. 다시 시도하세요.",
    );
  session(
    path !== "logout",
    Number(res.headers.get("X-Session-Expires")) || Date.now() + 1800000,
  );
  return result;
}
async function run(fn) {
  try {
    statusText("");
    await fn();
  } catch (e) {
    statusText(e.message);
  }
}
function add(parent, tag, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function card(row) {
  const article = add($("section"), "article");
  add(article, "strong", row.author + " · " + "★".repeat(row.rating));
  if (row.created > 0)
    add(
      article,
      "small",
      "　" + new Date(row.created).toLocaleDateString("ko-KR"),
    );
  add(article, "p", row.text);
  const controls = add(article, "div");
  function action(label, path, style = "") {
    const button = add(controls, "button", label);
    button.className = style;
    button.onclick = () =>
      run(async () => {
        if (article.inert) return;
        if (path === "edit") {
          edit();
          return;
        }
        if (path === "delete" && !confirm("이 후기를 영구 삭제할까요?")) return;
        article.inert = true;
        try {
          await api(path, { id: row.id, version: row.version });
          await list();
          statusText(label + " 완료");
        } finally {
          article.inert = false;
        }
      });
  }
  function edit() {
    article.replaceChildren();
    const author = add(add(article, "label", "닉네임"), "input");
    author.maxLength = 30;
    author.value = row.author;
    const rating = add(add(article, "label", "별점"), "select");
    for (let i = 5; i > 0; i--) add(rating, "option", "★".repeat(i)).value = i;
    rating.value = row.rating;
    const text = add(add(article, "label", "후기"), "textarea");
    text.rows = 6;
    text.maxLength = 1000;
    text.value = row.text;
    const buttons = add(article, "div");
    const save = add(
      buttons,
      "button",
      state === "published" ? "공개 내용 수정" : "수정 저장",
    );
    save.className = "gold";
    author.focus();
    save.onclick = () =>
      run(async () => {
        if (save.disabled) return;
        save.disabled = true;
        try {
          await api("edit", {
            id: row.id,
            version: row.version,
            author: author.value,
            text: text.value,
            rating: Number(rating.value),
          });
          await list();
          statusText("수정 완료");
        } finally {
          save.disabled = false;
        }
      });
    add(buttons, "button", "취소").onclick = () => run(list);
  }
  if (state !== "published") action("승인·공개", "publish", "gold");
  action("수정", "edit");
  if (state !== "hidden") action("비공개", "hide");
  action("삭제", "delete");
}
async function list() {
  if (!$("#inquiryAdmin").hidden) return;
  $("#prev").hidden = $("#next").hidden = true;
  const request = ++serial;
  $("section").replaceChildren();
  document
    .querySelectorAll("main nav button")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.filter === state)),
    );
  const rows = await api("list", { state, offset });
  if (request !== serial) return;
  if (!rows.length && offset) {
    offset = Math.max(0, offset - 20);
    return list();
  }
  if (!rows.length) add($("section"), "p", "이 목록에 후기가 없습니다.");
  rows.slice(0, 20).forEach(card);
  $("#prev").hidden = offset === 0;
  $("#next").hidden = rows.length < 21;
}
$("#login").onsubmit = (e) => {
  e.preventDefault();
  const submit = $("#login button");
  if (submit.disabled) return;
  submit.disabled = true;
  sessionEpoch++;
  const password = $("#password").value;
  run(async () => {
    try {
      await api("login", { password, remember: $("#remember").checked });
      $("#openReviews").focus();
      await list();
    } finally {
      submit.disabled = false;
      $("#password").value = "";
    }
  });
};
$("#logout").onclick = () =>
  run(async () => {
    await api("logout");
    $("#password").focus();
    statusText("로그아웃했습니다.");
  });
document.querySelectorAll("main nav button").forEach(
  (b) =>
    (b.onclick = () =>
      run(() => {
        compose(false);
        state = b.dataset.filter;
        offset = 0;
        return list();
      })),
);
$("#prev").onclick = () =>
  run(() => {
    offset = Math.max(0, offset - 20);
    return list();
  });
$("#next").onclick = () =>
  run(() => {
    offset += 20;
    return list();
  });

function compose(on) {
  if (on) statusText("");
  $("#manualReview").hidden = !on;
  $("main section").hidden = on;
  $("main footer").hidden = on;
}
$("#addReview").onclick = () => {
  compose(true);
  $("#manualReview").elements.author.focus();
};
$("#cancelReview").onclick = () => {
  $("#manualReview").reset();
  compose(false);
  $("#addReview").focus();
};
$("#manualReview").onsubmit = (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const fields = new FormData(form);
  const save = form.querySelector('[type="submit"]');
  if (save.disabled) return;
  save.disabled = true;
  run(async () => {
    try {
      await api("create", {
        author: fields.get("author"),
        rating: Number(fields.get("rating")),
        text: fields.get("text"),
        state: fields.get("state"),
        consent: fields.has("consent"),
      });
      state = fields.get("state");
      offset = 0;
      form.reset();
      compose(false);
      await list();
      statusText("후기를 등록했습니다.");
    } finally {
      save.disabled = false;
    }
  });
};

// Check the existing cookie without issuing an unauthorized list request.
const initialEpoch = sessionEpoch;
fetch("/api/session", { cache: "no-store" })
  .then((r) => r.json())
  .then((info) => {
    if (initialEpoch !== sessionEpoch) return;
    if (info.authenticated) {
      session(true, info.expires);
      return run(list);
    }
    session(false);
  })
  .catch(() => {
    if (initialEpoch === sessionEpoch) session(false);
  });

let inquiryOffset = 0;
async function inquiryList() {
  const request = ++serial;
  const box = $("#inquiryRows");
  $("#inquiryPrev").hidden = $("#inquiryNext").hidden = true;
  box.replaceChildren();
  const rows = await api("inquiries/admin/list", { offset: inquiryOffset });
  if (request !== serial) return;
  if (!rows.length && inquiryOffset) {
    inquiryOffset = Math.max(0, inquiryOffset - 20);
    return inquiryList();
  }
  if (!rows.length) add(box, "p", "등록된 문의가 없습니다.");
  for (const row of rows.slice(0, 20)) {
    const card = add(box, "article");
    add(
      card,
      "strong",
      (row.nickname ? row.nickname + " · " : "") +
        ({ new: "접수", handled: "처리 완료", answered: "답변 완료" }[
          row.status
        ] || "접수") +
        " · " +
        new Date(row.created).toLocaleString("ko-KR"),
    );
    add(card, "p", row.body);
    add(
      card,
      "small",
      [
        row.wants_call && "전화",
        row.wants_sms && "문자",
        row.wants_board && "게시글",
      ]
        .filter(Boolean)
        .join(" · "),
    );
    const controls = add(card, "div");
    if (row.has_phone && (row.wants_call || row.wants_sms)) {
      const reveal = add(controls, "button", "연락처 보기");
      reveal.type = "button";
      reveal.onclick = () => run(async () => {
        reveal.disabled = true;
        try {
          const result = await api("inquiries/admin/contact", { id: row.id, version: row.version });
          if (!card.isConnected) return;
          const phone = result.phone.replace(/[^+0-9]/g, "");
          reveal.remove();
          add(controls, "span", result.phone);
          if (row.wants_call) {
            const link = add(controls, "a", "📞 전화하기");
            link.href = "tel:" + phone;
          }
          if (row.wants_sms) {
            const link = add(controls, "a", "💬 문자하기");
            link.href = "sms:" + phone;
          }
        } finally { reveal.disabled = false; }
      });
    }
    function action(label, path, message, reply) {
      add(controls, "button", label).onclick = () =>
        run(async () => {
          if (card.inert) return;
          if (path === "delete" && !confirm("문의와 연락처를 영구 삭제할까요?"))
            return;
          card.inert = true;
          try {
            await api("inquiries/admin/" + path, {
              id: row.id,
              version: row.version,
              reply: reply?.value,
            });
            if (!$("#inquiryAdmin").hidden) await inquiryList();
            statusText(message);
          } finally {
            card.inert = false;
          }
        });
    }
    if (row.wants_board === 1) {
      const reply = add(add(card, "label", "게시글 답변"), "textarea");
      reply.maxLength = 2000;
      reply.rows = 4;
      reply.value = row.reply || "";
      action("답변 저장", "reply", "답변을 저장했습니다.", reply);
    }
    if ((row.wants_call || row.wants_sms) && row.status === "new")
      action("처리 완료", "handled", "처리 완료했습니다.");
    action("삭제", "delete", "삭제했습니다.");
  }
  $("#inquiryPrev").hidden = inquiryOffset === 0;
  $("#inquiryNext").hidden = rows.length < 21;
}
$("#openInquiries").onclick = () =>
  run(async () => {
    inquiryOffset = 0;
    $("main").hidden = true;
    $("#inquiryAdmin").hidden = false;
    $("#inquiryAdmin h2").focus();
    await inquiryList();
  });
$("#openReviews").onclick = () =>
  run(async () => {
    $("#inquiryAdmin").hidden = true;
    $("main").hidden = false;
    $("main nav button").focus();
    await list();
  });
$("#inquiryPrev").onclick = () =>
  run(async () => {
    inquiryOffset = Math.max(0, inquiryOffset - 20);
    await inquiryList();
  });
$("#inquiryNext").onclick = () =>
  run(async () => {
    inquiryOffset += 20;
    await inquiryList();
  });
