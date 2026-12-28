// ヘルプの検索。検索したときに各ページを読み、見出しごとに分けて探す（索引のファイルは持たない）
(() => {
  const input = document.getElementById("q");
  const hits = document.getElementById("hits");
  if (!input) return;
  const PAGES = ["start", "display", "schedule", "ipad", "users", "trouble"];
  const norm = (s) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
  let index = null;

  const load = () => (index ||= Promise.all(PAGES.map(async (name) => {
    const res = await fetch(`${name}.html`);
    if (!res.ok) throw new Error(name);
    const doc = new DOMParser().parseFromString(await res.text(), "text/html");
    const page = doc.querySelector("h1").textContent;
    const rows = [];
    for (const el of doc.querySelector("article").children) {
      if (el.tagName === "H2") rows.push({ url: `${name}.html#${el.id}`, page, title: el.textContent, text: "" });
      else {
        if (!rows.length) rows.push({ url: `${name}.html`, page, title: page, text: "" });
        rows[rows.length - 1].text += ` ${el.textContent}`;
      }
    }
    return rows;
  })).then((list) => list.flat(), (e) => { index = null; throw e; }));

  const note = (text) => { const p = document.createElement("p"); p.textContent = text; hits.replaceChildren(p); hits.hidden = false; };

  async function search() {
    const words = norm(input.value).trim().split(" ").filter(Boolean);
    if (!words.length) { hits.hidden = true; return; }
    const asked = input.value;
    let rows;
    try { rows = await load(); } catch { note("検索できませんでした。通信を確かめて、もう一度お試しください。"); return; }
    if (asked !== input.value) return; // 読んでいる間に、入力が変わった
    const found = rows
      .map((r) => {
        const title = norm(r.title), all = `${title} ${norm(r.page)} ${norm(r.text)}`;
        return { r, score: words.every((w) => all.includes(w)) ? 1 + words.filter((w) => title.includes(w)).length : 0 };
      })
      .filter((x) => x.score).sort((a, b) => b.score - a.score).slice(0, 8);
    if (!found.length) { note("見つかりませんでした。別の言葉でお試しください。"); return; }
    hits.replaceChildren(...found.map(({ r }) => {
      const a = document.createElement("a"), small = document.createElement("small");
      a.href = r.url; small.textContent = r.page; a.append(r.title, small);
      return a;
    }));
    hits.hidden = false;
  }

  input.addEventListener("input", search);
  input.addEventListener("focus", search);
  input.form.addEventListener("submit", (e) => { e.preventDefault(); const first = hits.querySelector("a"); if (first && !hits.hidden) first.click(); else search(); });
  hits.addEventListener("click", (e) => { if (e.target.closest("a")) hits.hidden = true; });
  document.addEventListener("click", (e) => { if (!input.form.contains(e.target)) hits.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hits.hidden = true; });
})();
