/** Tiny, safe markdown → HTML for admin-authored policy text (headings, lists, bold, italics, links, quotes). */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function inline(s: string) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((\/[^)\s]*|https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
}

export function md(src: string) {
  const out: string[] = [];
  let list = false;
  for (const raw of src.split(/\n/)) {
    const line = raw.trimEnd();
    const li = line.match(/^[-•]\s+(.*)/);
    if (!li && list) {
      out.push("</ul>");
      list = false;
    }
    if (!line.trim()) continue;
    if (li) {
      if (!list) out.push("<ul>");
      list = true;
      out.push(`<li>${inline(li[1])}</li>`);
    } else if (line.startsWith("### ")) out.push(`<h3>${inline(line.slice(4))}</h3>`);
    else if (line.startsWith("## ")) out.push(`<h2>${inline(line.slice(3))}</h2>`);
    else if (line.startsWith("> ")) out.push(`<p class="rounded-xl bg-cream-100 p-4 text-sm">${inline(line.slice(2))}</p>`);
    else out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push("</ul>");
  return out.join("\n");
}
