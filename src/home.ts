const ITEM = '.wp-block-simple-logo-gallery__item';
const isCalm = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

/** Where the artwork of a logo is on the screen. At the same height the whole file shows, so the artwork is the cropped part of the image. */
function artwork( item: HTMLElement ) {
	if ( ! item.classList.contains( 'is-unmeasured' ) ) {
		const { left, top, width, height } = item.firstElementChild!.getBoundingClientRect();
		return { left, top, width, height };
	}
	const image = item.querySelector( 'img' )!.getBoundingClientRect();
	const [ x, y, w, h ] = item.dataset.crop!.split( ' ' ).map( Number );
	return { left: image.left + x * image.width, top: image.top + y * image.height, width: w * image.width, height: h * image.height };
}

const hero = document.querySelector< HTMLElement >( '#hero-row' )!;
const items = [ ...hero.querySelectorAll< HTMLElement >( ITEM ) ];

function show( isBalanced: boolean ) {
	hero.classList.toggle( 'is-same-height', ! isBalanced );
	items.forEach( ( item ) => item.classList.toggle( 'is-unmeasured', ! isBalanced ) );
}

/** The row keeps the height of its taller state, so that the switch below it stays in place. */
function reserveHeight() {
	const isBalanced = ! hero.classList.contains( 'is-same-height' );
	hero.style.minHeight = '';
	const heights = [ ! isBalanced, isBalanced ].map( ( state ) => {
		show( state );
		return hero.getBoundingClientRect().height;
	} );
	hero.style.minHeight = Math.max( ...heights ) + 'px';
}

function setBalanced( isBalanced: boolean ) {
	const before = items.map( artwork );
	items.forEach( ( item ) => item.getAnimations().forEach( ( animation ) => animation.cancel() ) );
	show( isBalanced );
	if ( isCalm ) {
		return;
	}
	const after = items.map( artwork );
	items.forEach( ( item, index ) => {
		const [ a, b ] = [ before[ index ], after[ index ] ];
		const box = item.getBoundingClientRect();
		const center = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
		item.style.transformOrigin = `${ center.x - box.left }px ${ center.y - box.top }px`;
		item.animate( [ { transform: `translate(${ a.left + a.width / 2 - center.x }px, ${ a.top + a.height / 2 - center.y }px) scale(${ a.height / b.height })` }, { transform: 'none' } ], { duration: 760, delay: index * 40, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'backwards' } );
	} );
}

const mode = document.querySelector< HTMLElement >( '#hero-mode' )!;
mode.hidden = false;
let stageWidth = 0;
new ResizeObserver( ( [ { contentRect } ] ) => {
	if ( contentRect.width !== stageWidth ) {
		stageWidth = contentRect.width;
		reserveHeight();
	}
} ).observe( hero.parentElement! );
mode.addEventListener( 'change', ( event ) => setBalanced( ( event.target as HTMLInputElement ).value === 'balanced' ) );

const form = document.querySelector< HTMLFormElement >( '#controls' )!;
const row = document.querySelector< HTMLElement >( '#try-row' )!;
const widths = [ ...row.querySelectorAll< HTMLElement >( `[role="list"] > ${ ITEM }` ) ].map( ( item ) => parseFloat( item.style.getPropertyValue( '--slg-w' ) ) );
form.hidden = false;
form.addEventListener( 'input', () => {
	const { size, gap, layout } = Object.fromEntries( new FormData( form ) ) as Record< string, string >;
	const list = widths.reduce( ( sum, width ) => sum + width, 0 ) * Number( size ) + widths.length * Number( gap );
	row.style.setProperty( '--slg-size', size + 'px' );
	row.style.setProperty( '--slg-gap', gap + 'px' );
	// The PHP of the plugin works this out: two lists of logos, at 40 pixels a second.
	row.style.setProperty( '--slg-marquee-duration', ( Math.max( 1200, 2 * list ) / 40 ).toFixed( 2 ) + 's' );
	row.classList.toggle( 'is-single-row', layout === 'row' );
	row.classList.toggle( 'is-layout-marquee', layout === 'marquee' );
	form.querySelectorAll( 'output' ).forEach( ( output ) => ( output.textContent = ( output.previousElementSibling as HTMLInputElement ).value + 'px' ) );
} );
