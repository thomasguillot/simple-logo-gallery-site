/** What images/social.png shows: the row of logos of the home page, above the title. */
export const html = `<main style="display:grid;grid-template-rows:1fr auto;height:630px;padding:56px 60px;overflow:hidden">
	<div style="align-content:center"><div data-put="row"></div></div>
	<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:30px">
		<h1 style="margin:0;font-family:var(--display-font);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);line-height:var(--display-leading);text-transform:var(--display-case);font-size:104px;max-width:7em">A logo row that looks even</h1>
		<p style="font:500 26px/1.35 var(--font-ui);text-align:right;margin:0 0 10px"><b style="font:var(--wordmark-weight) 40px/1 var(--wordmark-font);text-transform:var(--wordmark-case)">Evenr Logo Gallery</b><br>A block for WordPress.<br>No JavaScript for visitors.<br>Free and open source.</p>
	</div></main>`;

export function arrange() {
	const row = document.querySelector( '#hero-row' );
	row.style.setProperty( '--elg-size', '51px' );
	return { row };
}
