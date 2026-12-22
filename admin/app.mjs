import { apiOrigin } from "./config.mjs";
import { pages, read, render, updateContacts } from "./content.mjs";
const $ = (q) => document.querySelector(q);
const panel = $("#panel"),
  language = $("#language");
let token = "",
  snapshot,
  data,
  uploads = {},
  tab = 0,
  restore = "",
  dirty = false,
  timer;
const status = (s) => ($("#status").textContent = s);
const listen = (node, fn) =>
  (node.onclick = async () => {
    node.disabled = true;
    try {
      status("");
      await fn();
    } catch (e) {
      status(e.message);
    } finally {
      node.disabled = false;
    }
  });
function add(parent, tag, value = "") {
  const node = document.createElement(tag);
  node.textContent = value;
  parent.append(node);
  return node;
}
function button(parent, label, action) {
  const b = add(parent, "button", label);
  listen(b, action);
  return b;
}
function end() {
  clearTimeout(timer);
  token = "";
  snapshot = data = null;
  uploads = {};
  dirty = false;
  restore = "";
  panel.replaceChildren();
  $("iframe").removeAttribute("srcdoc");
  $("dialog").close();
  $("#login").hidden = false;
  $("#logout").hidden = $("#desk").hidden = true;
}
async function api(route, body = {}) {
  if (!apiOrigin)
    throw Error("관리 서버 연결 전입니다. Cloudflare 설정을 완료하세요.");
  const res = await fetch(apiOrigin + "/" + route, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (res.status === 401) end();
  if (!res.ok) throw Error(result.error);
  clearTimeout(timer);
  timer = setTimeout(() => {
    end();
    status("30분이 지나 로그아웃했습니다.");
  }, 1800000);
  return result;
}
function field(parent, label, model, k, type = "text") {
  const wrap = add(parent, "label", label);
  const el = add(wrap, type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") el.type = type;
  if (type === "number") {
    el.min = 1;
    el.max = 5;
  }
  el.value = model[k] ?? "";
  el.oninput = () => {
    model[k] = type === "number" ? el.valueAsNumber : el.value;
    dirty = true;
  };
}
function list(items, isReview) {
  button(panel, isReview ? "＋ 공개 동의 후기 등록" : "＋ 공지 등록", () => {
    items.unshift(
      isReview ? { author: "", rating: 0, text: "" } : { title: "", text: "" },
    );
    dirty = true;
    draw();
  });
  items.forEach((item, i) => {
    const card = add(panel, "article");
    if (isReview) {
      field(card, "공개 닉네임", item, "author");
      field(card, "고객 별점 (1~5)", item, "rating", "number");
    } else field(card, "제목", item, "title");
    field(card, "내용", item, "text", "textarea");
    const row = add(card, "div");
    row.className = "row";
    if (i)
      button(row, "↑ 위로", () => {
        items.splice(i - 1, 0, items.splice(i, 1)[0]);
        dirty = true;
        draw();
      });
    button(row, "삭제", () => {
      if (confirm("목록에서 삭제할까요? 저장해야 반영됩니다.")) {
        items.splice(i, 1);
        dirty = true;
        draw();
      }
    });
  });
}
async function upload(file) {
  if (
    !file ||
    file.size > 12000000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error("12MB 이하 JPG, PNG, WebP를 선택하세요.");
  const im = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(im.width, im.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(im.width * scale));
  c.height = Math.max(1, Math.round(im.height * scale));
  c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  im.close();
  const url = c.toDataURL("image/webp", 0.82);
  if (!url.startsWith("data:image/webp;base64,") || url.length > 1100000)
    throw Error("더 작은 사진을 선택하세요.");
  return url.split(",")[1];
}
const photo = (k) =>
  uploads[k]
    ? "data:image/webp;base64," + uploads[k]
    : "../assets/images/" + data.photos[k];
function gallery() {
  const grid = add(panel, "div");
  grid.className = "photos";
  for (const k of Object.keys(data.photos)) {
    const card = add(grid, "article"),
      im = add(card, "img");
    im.src = photo(k);
    im.alt = k;
    const file = add(add(card, "label", k), "input");
    file.type = "file";
    file.accept = "image/jpeg,image/png,image/webp";
    file.onchange = async () => {
      if (!file.files.length) return;
      $("#save").disabled = true;
      try {
        uploads[k] = await upload(file.files[0]);
        im.src = photo(k);
        dirty = true;
        status("교체 준비 완료");
      } catch (e) {
        status(e.message);
      } finally {
        $("#save").disabled = false;
      }
    };
    button(card, "원본 사진", () => {
      delete uploads[k];
      data.photos[k] = k;
      dirty = true;
      draw();
    });
  }
}
async function history() {
  const rows = await api("history");
  if (tab !== 4 || !token) return;
  for (const r of rows) {
    const card = add(panel, "article");
    add(
      card,
      "small",
      new Date(r.date).toLocaleString("ko-KR") + " · " + r.id.slice(0, 8),
    );
    add(card, "p", r.title);
    if (r.id !== snapshot.head)
      button(card, "복구안 불러오기", async () => {
        if (
          !confirm(
            "편집 중인 내용을 이 버전으로 교체할까요? 저장 전에는 반영되지 않습니다.",
          )
        )
          return;
        const version = await api("version", { id: r.id });
        data = version;
        uploads = {};
        restore = r.id;
        dirty = true;
        tab = 0;
        draw();
        status("복구안 " + restore.slice(0, 8) + " · 미리보기 후 저장하세요.");
      });
  }
}
function draw() {
  panel.replaceChildren();
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => b.classList.toggle("active", i === tab));
  add(
    panel,
    "h2",
    [
      "단골 방문후기",
      "사진 교체",
      "매장 정보",
      language.selectedOptions[0].text + " 공지사항",
      "변경 이력",
    ][tab],
  );
  if (tab === 0) {
    add(
      panel,
      "p",
      "공개 동의를 받은 후기와 닉네임만 입력하세요. Google 후기는 별도로 유지됩니다.",
    );
    list(data.reviews, true);
  }
  if (tab === 1) gallery();
  if (tab === 2) {
    const card = add(panel, "article");
    for (const [k, label] of Object.entries({
      phone: "예약 전화 (010-0000-0000)",
      store: "매장 전화 (지역번호 포함)",
      opens: "영업 시작",
      weekday: "월~목 마감",
      weekend: "금·토 마감",
    }))
      field(
        card,
        label,
        data,
        k,
        ["phone", "store"].includes(k) ? "tel" : "time",
      );
  }
  if (tab === 2) {
    const card = add(panel, "article");
    add(card, "h3", language.selectedOptions[0].text + " · 표시 문구");
    add(
      card,
      "p",
      "주소는 위치 안내와 하단에 표시됩니다. 실제 이전 시 지도 좌표와 FAQ도 별도로 갱신하세요.",
    );
    for (const [k, label] of Object.entries({
      address: "주소",
      route: "오시는 길",
      price: "이용 요금",
      service: "기본 서비스",
      parking: "주차 안내",
      sms: "문자 예약 기본 문구",
    }))
      field(
        card,
        label,
        data.details[language.value],
        k,
        k === "sms" ? "textarea" : "text",
      );
  }
  if (tab === 3) list(data.notices[language.value], false);
  if (tab === 4) history().catch((e) => status(e.message));
}
async function load() {
  snapshot = await api("load");
  data = read(snapshot.f);
  dirty = false;
  restore = "";
  uploads = {};
  $("#ref").textContent =
    snapshot.branch +
    " · " +
    snapshot.head.slice(0, 8) +
    (snapshot.branch === "main" ? " · 운영 반영" : " · 검토용");
  $("#login").hidden = true;
  $("#logout").hidden = $("#desk").hidden = false;
  draw();
}
$("#login").onsubmit = async (e) => {
  e.preventDefault();
  const b = $("#login button");
  b.disabled = true;
  try {
    status("로그인 중…");
    token = (await api("login", { password: $("#password").value })).token;
    await load();
    status("");
  } catch (e) {
    status(e.message);
  } finally {
    b.disabled = false;
    $("#password").value = "";
  }
};
listen($("#logout"), async () => {
  try {
    await api("logout");
  } finally {
    end();
  }
});
document.querySelectorAll("nav button").forEach((b, i) =>
  listen(b, () => {
    tab = i;
    draw();
  }),
);
language.onchange = draw;
function preview() {
  const draft = structuredClone(data);
  updateContacts(draft, read(snapshot.f));
  const path = pages[language.value];
  let html = render(snapshot.f, draft)[path];
  for (const k of Object.keys(uploads))
    html = html.replaceAll(
      (language.value === "ko" ? "" : "../") +
        "assets/images/" +
        draft.photos[k],
      photo(k),
    );
  return html.replace(
    "<head>",
    '<head><base href="' + new URL("../" + path, location.href).href + '">',
  );
}
listen($("#preview"), () => {
  $("iframe").srcdoc = preview();
  $("dialog").showModal();
});
listen($("#close"), () => $("dialog").close());
listen($("#save"), async () => {
  if (!dirty) throw Error("변경사항이 없습니다.");
  preview();
  if (
    !confirm(
      snapshot.branch +
        "에 공개 데이터를 저장할까요? 후기와 닉네임 공개 동의를 확인하세요. 삭제한 기록도 Git에 남습니다.",
    )
  )
    return;
  $("#desk").inert = true;
  try {
    const { id } = await api("save", {
      base: snapshot.head,
      data,
      uploads,
      restore,
    });
    dirty = false;
    status("GitHub 저장 완료 · " + id.slice(0, 8));
    try {
      await load();
    } catch {
      status(
        "저장 완료 · " +
          id.slice(0, 8) +
          " · 다시 로그인해 최신 버전을 확인하세요.",
      );
    }
  } finally {
    $("#desk").inert = false;
  }
});
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
