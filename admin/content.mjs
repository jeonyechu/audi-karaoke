export const pages = {
  ko: "index.html",
  en: "en/index.html",
  ja: "ja/index.html",
  zh: "zh/index.html",
};
export const files = [
  ...Object.values(pages),
  "404.html",
  "data/site.json",
  "data/reviews.json",
];
export const read = (f) => ({
  ...JSON.parse(f["data/site.json"]),
  reviews: JSON.parse(f["data/reviews.json"]).regularReviews,
});
function check(ok) {
  if (!ok) throw Error("입력값 또는 사이트 형식을 확인하세요.");
}
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const json = (x) => JSON.stringify(x, null, 2) + "\n";
function text(s, n) {
  check(typeof s === "string" && s.trim() && s.length <= n);
  return s;
}
export function validate(d, old) {
  check(typeof d.phone === "string" && typeof d.store === "string");
  check(
    /^010-\d{4}-\d{4}$/.test(d.phone) &&
      /^0[2-6]\d?-\d{3,4}-\d{4}$/.test(d.store),
  );
  for (const k of ["opens", "weekday", "weekend"])
    check(typeof d[k] === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(d[k]));
  check(Array.isArray(d.reviews) && d.reviews.length <= 80);
  for (const r of d.reviews) {
    text(r.author, 32);
    text(r.text, 1000);
    check(Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5);
  }
  for (const k of Object.keys(pages)) {
    for (const field of Object.keys(old.details[k]))
      text(d.details[k][field], 300);
    const rows = d.notices[k];
    check(Array.isArray(rows) && rows.length <= 24);
    for (const r of rows) {
      text(r.title, 80);
      text(r.text, 500);
    }
  }
  for (const key of Object.keys(old.photos))
    check(
      typeof d.photos[key] === "string" &&
        (d.photos[key] === key ||
          /^upload-[a-f0-9-]{36}\.webp$/.test(d.photos[key])),
    );
}
function contacts(s, a, b) {
  const pairs = new Map();
  for (const k of ["phone", "store"]) {
    for (const intl of [true, false]) {
      const format = (n) => (intl ? "+82-" + n.slice(1) : n);
      const x = format(a[k]),
        y = format(b[k]);
      pairs.set(x, y);
      pairs.set(x.replaceAll("-", ""), y.replaceAll("-", ""));
    }
  }
  return s.replace(
    /(?:\+82-?|0)\d{1,2}-?\d{3,4}-?\d{4}/g,
    (n) => pairs.get(n) || n,
  );
}
export function render(f, d) {
  const a = read(f);
  validate(d, a);
  const google = JSON.parse(f["data/reviews.json"]);
  const out = { "404.html": contacts(f["404.html"], a, d) };
  for (const [lang, path] of Object.entries(pages)) {
    let s = f[path];
    const protectedBlocks = [];
    // Do not edit review copy, Google markup or unrelated times in notices.
    s = s.replace(
      /<section id="(?:reviews|news)">[\s\S]*?<\/section>/g,
      (part) => {
        protectedBlocks.push(part);
        return "<!-- managed-block -->";
      },
    );
    check(protectedBlocks.length === 2);
    s = contacts(s, a, d);
    let i = 0;
    s = s.replace(
      /("opens":\s*")[0-9:]+(".*,\s*"closes":\s*")[0-9:]+/g,
      (_, x, y) => x + d.opens + y + (i++ ? d.weekend : d.weekday),
    );
    let n = 0;
    s = s.replace(/\d\d:\d\d([-~–〜])\d\d:\d\d/g, (range, sep) => {
      const key = n % 2 ? "weekend" : "weekday";
      if (range !== a.opens + sep + a[key]) return range;
      n++;
      return d.opens + sep + d[key];
    });
    check(i === 2 && n >= 2 && n % 2 === 0);
    s = s.replace(/<!-- managed-block -->/g, () => protectedBlocks.shift());
    for (const k of Object.keys(a.photos))
      s = s.replaceAll(
        "assets/images/" + a.photos[k],
        "assets/images/" + d.photos[k],
      );
    const detail = d.details[lang];
    const loc = /(<section id="location">[\s\S]*?<p>)[^<]*<br>[^<]*<br>/;
    check(loc.test(s));
    s = s.replace(
      loc,
      (_, start) =>
        start + escape(detail.address) + "<br>" + escape(detail.route) + "<br>",
    );
    s = s.replace(
      /(<footer id="footer">[^<]*? · )[^<]*<br>/,
      (_, start) => start + escape(detail.address) + "<br>",
    );
    let index = 0;
    const info = [detail.price, detail.service, detail.parking];
    s = s.replace(/<td>[^<]*<\/td>/g, (cell) =>
      index < 3 ? "<td>" + escape(info[index++]) + "</td>" : cell,
    );
    check(index === 3);
    s = s.replace(
      /(href="sms:[^"]+?body=)[^"]+/g,
      (_, start) => start + encodeURIComponent(detail.sms),
    );
    const news = d.notices[lang]
      .map(
        (r) =>
          '<div class="card-box"><h3>' +
          escape(r.title) +
          "</h3><p>" +
          escape(r.text) +
          "</p></div>",
      )
      .join("\n");
    const cards = d.reviews
      .map(
        (r) =>
          '<article class="regular-review"><div class="regular-review-head"><strong class="regular-review-name">' +
          escape(r.author) +
          '</strong> · <span class="regular-review-stars" role="img" aria-label="' +
          r.rating +
          '/5">' +
          "★".repeat(r.rating) +
          '</span></div><p class="regular-review-text">' +
          escape(r.text) +
          "</p></article>",
      )
      .join("\n");
    function insert(pattern, html) {
      check(pattern.test(s));
      s = s.replace(
        pattern,
        (_, start, end) => start + "\n" + html + "\n" + end,
      );
    }
    insert(
      /(<section id="news">[\s\S]*?<div class="grid four">)[\s\S]*?(  <\/div>\s*<\/section>)/,
      news,
    );
    if (JSON.stringify(d.reviews) !== JSON.stringify(a.reviews))
      insert(
        /(id="regularReviewList">)[\s\S]*?(    <\/div>\s*<\/div>\s*<!-- regular-reviews:end -->)/,
        cards,
      );
    out[path] = s;
  }
  const { reviews, ...site } = d;
  out["data/site.json"] = json(site);
  out["data/reviews.json"] =
    JSON.stringify(reviews) === JSON.stringify(a.reviews)
      ? f["data/reviews.json"]
      : json({ ...google, regularReviews: reviews });
  return out;
}
export function updateContacts(d, old) {
  for (const rows of Object.values(d.notices))
    for (const r of rows) r.text = contacts(r.text, old, d);
}
