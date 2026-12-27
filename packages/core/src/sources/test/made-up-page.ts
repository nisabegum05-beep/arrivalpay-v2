/** A web page like the published ones, with made-up lines in place of the numbers. */
export function madeUpPage(title: string, lines: readonly string[], menu = "News"): Uint8Array {
  const body = lines.map((line) => `<p>${line}</p>`).join("\n\n");
  return new TextEncoder().encode(`<!DOCTYPE html><html><body>
<h1 id="logo"><a href="/"><img alt="Consulate"></a></h1>
<article><h1 class="article_title">${title}</h1>
<p class="articleDate">01.02.2027 / 10:00</p>
<p>Visa Pick-Up Hours: 9:00 am</p>
<div class="article_body">
<h3><strong>FEBRUARY&nbsp;2027</strong></h3>
<p>&nbsp;</p>
${body}
</div>
</article>
<ul><li>${menu}</li></ul></body></html>`);
}
