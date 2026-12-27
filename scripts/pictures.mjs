// Takes the pictures of the documentation, with the version of the plugin in sources/. The plugin is copied and built first.
// Needs a browser once: npx playwright-core install chromium. A name or two limits it, such as "marquee layouts-2".
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { root } from 'documentation-site/config';
import { folderOf } from 'documentation-site/files';
import { api, close, editor, finish, open, origin, sharp, show, visit } from 'documentation-site/playground';

const source = folderOf( 'simple-logo-gallery' );
const only = process.argv.slice( 2 );
const out = join( root, 'images' );
const failed = [];
mkdirSync( out, { recursive: true } );

const work = mkdtempSync( join( tmpdir(), 'logos-' ) );
process.on( 'exit', () => rmSync( work, { recursive: true, force: true } ) );
const plugin = join( work, 'simple-logo-gallery' );
cpSync( source, plugin, { recursive: true, filter: ( path ) => ! [ 'node_modules', '.git', 'release' ].includes( basename( path ) ) } );
const run = ( command, ...args ) => execFileSync( command, args, { cwd: plugin, stdio: [ 'ignore', 'ignore', 'inherit' ] } );
if ( ! existsSync( join( plugin, 'build' ) ) ) {
	run( 'npm', 'ci', '--no-audit', '--no-fund' );
	run( 'npm', 'run', 'build' );
	rmSync( join( plugin, 'node_modules' ), { recursive: true } );
}
run( 'node', 'bin/build-archive.js' );

// WordPress refuses SVG uploads, so the Media Library gets PNG copies, and one made-up JPG with a white background.
const media = join( work, 'media' );
mkdirSync( media );
for ( const file of readdirSync( join( plugin, 'demo/logos' ) ) ) {
	await sharp( join( plugin, 'demo/logos', file ), { density: 144 } ).png( { compressionLevel: 9 } ).toFile( join( media, file.replace( '.svg', '.png' ) ) );
}
const boxed = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="240"><rect width="640" height="240" fill="#fff"/><path d="M96 70c34 6 54 30 54 66-34 2-54-22-54-66zm108 0c-34 6-54 30-54 66 34 2 54-22 54-66zM145 130h10v44h-10z" fill="#2f5d46"/><text x="232" y="142" font-family="Georgia, serif" font-size="58" fill="#1d1d1d">Thistlebank</text></svg>';
await sharp( Buffer.from( boxed ) ).jpeg( { quality: 92 } ).toFile( join( media, 'thistlebank.jpg' ) );

await open( [
	{ step: 'installPlugin', pluginData: { resource: 'wordpress.org/plugins', slug: 'simple-local-avatars' }, options: { activate: true } },
	{ step: 'activatePlugin', pluginPath: 'simple-logo-gallery/simple-logo-gallery.php' },
	{ step: 'wp-cli', command: 'wp eval-file /wordpress/wp-content/plugins/simple-logo-gallery/demo/seed.php' },
	{ step: 'runPHP', code: '<?php require "/wordpress/wp-load.php"; wp_set_current_user( 1 ); slg_site_seed();' },
	{ step: 'installTheme', themeData: { resource: 'wordpress.org/themes', slug: 'ipsum' }, options: { activate: true } },
], [
	[ plugin, 'plugins/simple-logo-gallery' ],
	[ media, 'seed-media' ],
	[ join( root, 'scripts/site.php' ), 'mu-plugins/site.php' ],
] );

const wanted = ( name ) => ! only.length || only.some( ( word ) => name.startsWith( word ) );
async function picture( name, task ) {
	if ( ! wanted( name ) ) {
		return;
	}
	try {
		await task( join( out, name + '.png' ) );
		console.log( name );
	} catch ( error ) {
		failed.push( name );
		console.error( name + ': ' + String( error ).split( '\n' ).slice( 0, 4 ).join( ' ' ) );
	}
}

/** Shows the address of a made-up site instead of the one of the throwaway site. */
const disguise = ( page ) => page.evaluate( ( local ) => {
	const swap = ( text ) => text.replaceAll( local, 'https://commonthread.yourgroovydomain.com' );
	const walker = document.createTreeWalker( document.body, NodeFilter.SHOW_TEXT );
	for ( let node = walker.nextNode(); node; node = walker.nextNode() ) {
		if ( node.data.includes( local ) ) {
			node.data = swap( node.data );
		}
	}
	for ( const input of document.querySelectorAll( 'input, textarea' ) ) {
		if ( input.value.includes( local ) ) {
			input.value = swap( input.value );
		}
	}
}, origin );

const around = async ( page, locators, edge = 24, limit = {} ) => {
	const boxes = [];
	for ( const locator of locators ) {
		boxes.push( await locator.boundingBox() );
	}
	const size = page.viewportSize();
	const x = Math.max( limit.left ?? 0, Math.min( ...boxes.map( ( box ) => box.x ) ) - edge );
	const y = Math.max( limit.top ?? 0, Math.min( ...boxes.map( ( box ) => box.y ) ) - edge );
	const right = Math.min( size.width, Math.max( ...boxes.map( ( box ) => box.x + box.width ) ) + edge );
	const bottom = Math.min( size.height, Math.max( ...boxes.map( ( box ) => box.y + box.height ) ) + edge );
	return { x, y, width: right - x, height: bottom - y };
};

/** A new post in the editor, with its sidebar closed or open. A crop of the canvas leaves the title out. */
async function write( { width = 1280, height = 900, sidebar = false, snackbars = false, title = false }, task ) {
	await visit( width, height, 2, async ( page ) => {
		await editor( page, '/wp-admin/post-new.php' );
		await page.evaluate( ( isOpen ) => {
			const { dispatch } = window.wp.data;
			if ( isOpen ) {
				dispatch( 'core/interface' ).enableComplementaryArea( 'core', 'edit-post/block' );
			} else {
				dispatch( 'core/interface' ).disableComplementaryArea( 'core' );
			}
			dispatch( 'core/preferences' ).set( 'core', 'fixedToolbar', false );
			dispatch( 'core/editor' ).editPost( { title: 'Our clients' } );
		}, sidebar );
		if ( ! snackbars ) {
			await page.addStyleTag( { content: '.components-snackbar-list{display:none!important}' } );
		}
		await page.waitForTimeout( 800 );
		const content = await api( page, '/slg-site/v1/content' );
		const canvas = () => page.frames().find( ( frame ) => frame.name() === 'editor-canvas' ) ?? page.mainFrame();
		if ( ! title ) {
			await canvas().addStyleTag( { content: '.editor-visual-editor__post-title-wrapper{visibility:hidden}' } );
		}
		const kit = {
			page, canvas, content,
			gallery: () => canvas().locator( '.wp-block-simple-logo-gallery-logo-gallery' ).first(),
			logo: ( index ) => canvas().locator( '.wp-block-simple-logo-gallery__item' ).nth( index ),
			toolbar: () => page.locator( '.block-editor-block-contextual-toolbar' ).first(),
			pause: ( time = 600 ) => page.waitForTimeout( time ),
			insert: async ( markup, attributes = {} ) => {
				await page.evaluate( ( [ text, values ] ) => {
					const [ block ] = window.wp.blocks.parse( text );
					Object.assign( block.attributes, values );
					window.wp.data.dispatch( 'core/block-editor' ).insertBlock( block );
					window.wp.data.dispatch( 'core/block-editor' ).clearSelectedBlock();
				}, [ markup, attributes ] );
				await page.waitForTimeout( 2000 );
			},
			/** Selects the n-th block of a type, as a click does. */
			select: async ( name, index = 0 ) => {
				await page.evaluate( ( [ type, at ] ) => {
					const store = window.wp.data.select( 'core/block-editor' );
					window.wp.data.dispatch( 'core/block-editor' ).selectBlock( store.getClientIdsWithDescendants().filter( ( id ) => store.getBlockName( id ) === type )[ at ] );
				}, [ name, index ] );
				await page.waitForTimeout( 500 );
				await page.mouse.move( 5, 300 );
				await page.mouse.move( 40, 340 );
				await page.waitForTimeout( 700 );
			},
		};
		await task( kit );
	} );
}

const shoot = async ( page, path, clip ) => {
	await disguise( page );
	await page.screenshot( { path, ...( clip && { clip } ) } );
};
/** A window over the dimmed gallery, without the toolbar and the menu it was opened from. */
const over = async ( page, path, dialog, gallery ) => {
	await page.addStyleTag( { content: '.components-popover{visibility:hidden!important}' } );
	await page.mouse.move( 2, 2 );
	await page.waitForTimeout( 900 );
	await shoot( page, path, await around( page, [ dialog, gallery ], 24 ) );
};
const GALLERY = 'simple-logo-gallery/logo-gallery';
const LOGO = 'simple-logo-gallery/logo';

/** Public pages, signed out, without the header and footer of the theme. */
const look = ( slug, width, task ) => visit( width, 900, 2, async ( page, context ) => {
	await context.clearCookies();
	await context.addCookies( [ { name: 'playground_auto_login_already_happened', value: '1', url: origin } ] );
	await show( page, '/' + slug + '/' );
	await page.addStyleTag( { content: 'header.wp-block-template-part,footer.wp-block-template-part,.wp-block-post-title{display:none!important}' } );
	await page.waitForTimeout( 500 );
	await task( page );
} );
const main = ( page ) => page.locator( '.wp-block-post-content' );

/** A full-width band of the page, from the first to the last of some elements. */
const band = async ( page, locators, edge ) => ( { ...await around( page, locators, edge ), x: 0, width: page.viewportSize().width } );

await picture( 'install-1', ( path ) => visit( 960, 800, 2, async ( page ) => {
	await page.goto( origin + '/wp-admin/plugin-install.php?tab=upload' );
	await page.addStyleTag( { content: '#wpadminbar,.notice,#screen-meta-links{display:none!important}html.wp-toolbar{padding-top:0!important}' } );
	await page.locator( 'input[type=file]' ).setInputFiles( join( plugin, 'release/simple-logo-gallery.zip' ) );
	await page.waitForTimeout( 500 );
	await shoot( page, path, await around( page, [ page.locator( '.wrap > h1' ), page.locator( '.upload-plugin form' ), page.locator( '.upload-plugin p' ).first() ], 20 ) );
} ) );

await picture( 'first-gallery-1', ( path ) => write( {}, async ( { page, gallery, select } ) => {
	await page.evaluate( () => window.wp.data.dispatch( 'core/block-editor' ).insertBlock( window.wp.blocks.createBlock( 'simple-logo-gallery/logo-gallery', { gap: 32 } ) ) );
	await select( GALLERY );
	await page.addStyleTag( { content: '.block-editor-block-popover{visibility:hidden!important}' } );
	await shoot( page, path, await around( page, [ gallery() ], 16 ) );
} ) );

await picture( 'first-gallery-2', ( path ) => write( { width: 1000 }, async ( { page, content, insert, gallery } ) => {
	await insert( content.gallery, { align: 'wide' } );
	const clip = await around( page, [ gallery() ], 24 );
	await shoot( page, path, { ...clip, x: clip.x + 4, width: clip.width - 8 } );
} ) );

await picture( 'add-logos-1', ( path ) => write( { width: 1200, height: 900 }, async ( { page, content, insert, select, toolbar } ) => {
	await insert( content.gallery );
	await select( GALLERY );
	await toolbar().getByRole( 'button', { name: 'Add logos' } ).click();
	await page.getByRole( 'button', { name: 'Update gallery' } ).waitFor();
	await page.waitForTimeout( 3000 );
	await page.mouse.move( 2, 2 );
	await shoot( page, path, await around( page, [ page.locator( '.media-modal-content' ) ], 0 ) );
} ) );

await picture( 'add-logos-2', ( path ) => write( { width: 1000 }, async ( { page, content, insert, select, gallery, toolbar } ) => {
	await insert( content.gallery );
	await select( LOGO, 2 );
	await shoot( page, path, await around( page, [ toolbar(), gallery() ], 24 ) );
} ) );

await picture( 'replace-a-logo-1', ( path ) => write( { width: 1000 }, async ( { page, content, insert, select, gallery, toolbar } ) => {
	await insert( content.gallery );
	await select( LOGO, 0 );
	await toolbar().getByRole( 'button', { name: 'Replace' } ).click();
	await page.waitForTimeout( 1000 );
	await disguise( page );
	await page.mouse.move( 2, 2 );
	await page.screenshot( { path, clip: await around( page, [ toolbar(), gallery(), page.locator( '.components-popover__content' ).filter( { hasText: 'Open Media Library' } ) ], 24 ) } );
} ) );

await picture( 'replace-a-logo-2', ( path ) => write( { width: 1080, height: 720, sidebar: true, snackbars: true, title: true }, async ( { page, content, insert, select } ) => {
	await insert( content.gallery );
	await select( GALLERY );
	await page.locator( '.interface-complementary-area' ).getByRole( 'button', { name: 'Settings', exact: true } ).click();
	await page.locator( '.interface-complementary-area' ).getByRole( 'button', { name: 'Logos' } ).click();
	const button = page.getByRole( 'button', { name: 'Measure logos again' } );
	await button.scrollIntoViewIfNeeded();
	await page.evaluate( () => window.wp.data.select( 'core/notices' ).getNotices().forEach( ( { id } ) => window.wp.data.dispatch( 'core/notices' ).removeNotice( id ) ) );
	await button.click();
	await page.locator( '.components-snackbar', { hasText: 'Logos measured.' } ).waitFor();
	await page.waitForTimeout( 800 );
	await shoot( page, path );
} ) );

await picture( 'link-logos-1', ( path ) => write( { width: 1000 }, async ( { page, content, insert, select, gallery, toolbar } ) => {
	await insert( content.gallery );
	await select( LOGO, 1 );
	await toolbar().getByRole( 'button', { name: 'Link', exact: true } ).click();
	await page.getByPlaceholder( 'Search or type URL' ).or( page.getByRole( 'combobox', { name: /link|url/i } ) ).first().pressSequentially( 'https://example.com', { delay: 20 } );
	await page.waitForTimeout( 1500 );
	await shoot( page, path, await around( page, [ toolbar(), gallery(), page.locator( '.components-popover__content' ).filter( { has: page.locator( '.block-editor-link-control' ) } ) ], 24 ) );
} ) );

await picture( 'hide-and-remove-logos-1', ( path ) => write( { width: 1000, height: 700 }, async ( { page, content, insert, select, gallery, toolbar } ) => {
	await insert( content.gallery );
	await select( LOGO, 1 );
	await toolbar().getByRole( 'button', { name: 'Options' } ).click();
	await page.getByRole( 'menuitem', { name: /^Hide/ } ).click();
	const dialog = page.getByRole( 'dialog', { name: /Hide block/ } );
	await dialog.waitFor();
	await over( page, path, dialog, gallery() );
} ) );

await picture( 'hide-and-remove-logos-2', ( path ) => write( { width: 1000, height: 700, title: true }, async ( { page, content, insert, gallery } ) => {
	await insert( content.gallery );
	await page.evaluate( () => {
		const store = window.wp.data.select( 'core/block-editor' );
		const id = store.getClientIdsWithDescendants().filter( ( item ) => store.getBlockName( item ) === 'simple-logo-gallery/logo' )[ 3 ];
		window.wp.data.dispatch( 'core/block-editor' ).updateBlockAttributes( id, { metadata: { blockVisibility: false } } );
	} );
	await page.getByRole( 'button', { name: 'Document Overview' } ).click();
	await page.waitForTimeout( 800 );
	await page.evaluate( () => {
		const store = window.wp.data.select( 'core/block-editor' );
		const id = store.getClientIdsWithDescendants().filter( ( item ) => store.getBlockName( item ) === 'simple-logo-gallery/logo' )[ 3 ];
		window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id );
	} );
	await page.waitForTimeout( 1200 );
	await page.addStyleTag( { content: '.block-editor-block-popover{visibility:hidden!important}' } );
	const list = page.locator( '.editor-list-view-sidebar' );
	const rows = list.getByRole( 'row' );
	await rows.last().scrollIntoViewIfNeeded();
	const { y } = await list.boundingBox();
	const clip = await around( page, [ rows.last(), gallery() ], 24 );
	await shoot( page, path, { x: 0, y, width: 1000, height: clip.y + clip.height - y } );
} ) );

await picture( 'layouts-1', ( path ) => look( 'look-layouts', 960, async ( page ) => {
	await page.emulateMedia( { reducedMotion: 'no-preference' } );
	await page.waitForTimeout( 1500 );
	await shoot( page, path, await band( page, [ main( page ).locator( 'h2' ).first(), page.locator( '.wp-block-simple-logo-gallery__pause' ) ], 32 ) );
} ) );

await picture( 'layouts-2', ( path ) => look( 'look-wrap', 390, async ( page ) => {
	await shoot( page, path, await band( page, [ page.locator( '.wp-block-simple-logo-gallery-logo-gallery' ) ], 32 ) );
} ) );

await picture( 'marquee-1', ( path ) => write( { sidebar: true, height: 1000 }, async ( { page, content, insert, select } ) => {
	await insert( content.gallery, { layout: 'marquee', marqueePauseButton: false } );
	await select( GALLERY );
	const panel = page.locator( '.interface-complementary-area .components-panel__body' ).filter( { has: page.getByRole( 'button', { name: 'Settings', exact: true } ) } );
	await panel.scrollIntoViewIfNeeded();
	await page.mouse.move( 2, 2 );
	const clip = await around( page, [ panel ], 0 );
	await shoot( page, path, { ...clip, y: clip.y + 2, height: clip.height - 2 } );
} ) );

await picture( 'marquee-2', ( path ) => look( 'look-marquee', 960, async ( page ) => {
	await page.emulateMedia( { reducedMotion: 'no-preference' } );
	await page.mouse.move( 2, 2 );
	await page.waitForTimeout( 3000 );
	await shoot( page, path, await band( page, [ page.locator( '.wp-block-simple-logo-gallery-logo-gallery' ) ], 32 ) );
} ) );

await picture( 'sizing-1', ( path ) => look( 'look-sizes', 800, async ( page ) => {
	await shoot( page, path, await band( page, [ main( page ).locator( 'h2' ).first(), page.locator( '.wp-block-simple-logo-gallery-logo-gallery' ).last() ], 32 ) );
} ) );

await picture( 'sizing-2', ( path ) => write( { sidebar: true, height: 1000 }, async ( { page, content, insert, select } ) => {
	await insert( content.gallery );
	await select( GALLERY );
	const side = page.locator( '.interface-complementary-area' );
	const controls = side.locator( '.components-range-control' );
	await controls.last().scrollIntoViewIfNeeded();
	await page.mouse.move( 2, 2 );
	const clip = await around( page, [ controls.first(), controls.last() ], 16 );
	const box = await side.boundingBox();
	await shoot( page, path, { ...clip, x: box.x + 1, width: box.width - 1 } );
} ) );

await picture( 'how-sizing-works-1', ( path ) => copyFileSync( join( plugin, '.wordpress-org/screenshot-1.png' ), path ) );

await picture( 'logo-files-1', async ( path ) => {
	await visit( 1280, 900, 1, async ( page ) => {
		await editor( page, '/wp-admin/post-new.php' );
		const [ { id } ] = await api( page, '/wp/v2/pages?slug=look-files' );
		await editor( page, `/wp-admin/post.php?post=${ id }&action=edit` );
		await page.waitForTimeout( 2000 );
		await page.evaluate( () => window.wp.data.dispatch( 'core/editor' ).savePost() );
		await page.waitForTimeout( 2000 );
	} );
	await look( 'look-files', 800, async ( page ) => {
		await shoot( page, path, await around( page, [ main( page ).locator( '.wp-block-group' ) ], 0 ) );
	} );
} );

await picture( 'alt-text-1', ( path ) => visit( 1100, 800, 2, async ( page ) => {
	await page.goto( origin + '/wp-admin/upload.php' );
	await page.addStyleTag( { content: '#wpadminbar{display:none!important}' } );
	const [ logo ] = await page.evaluate( () => window.wp.apiFetch( { path: '/wp/v2/media?search=Pinewave&media_type=image' } ) );
	await page.goto( origin + '/wp-admin/upload.php?item=' + logo.id );
	const details = page.locator( '.attachment-details' );
	await details.locator( '.attachment-info' ).waitFor();
	await page.waitForTimeout( 2000 );
	await page.evaluate( () => document.activeElement.blur() );
	const modal = await page.locator( '.media-modal-content' ).boundingBox();
	const field = await details.locator( '.setting[data-setting="alt"]' ).boundingBox();
	const help = await details.locator( '#alt-text-description' ).boundingBox();
	await shoot( page, path, { x: modal.x, y: modal.y, width: modal.width, height: Math.max( field.y + field.height, help.y + help.height ) + 8 - modal.y } );
} ) );

await picture( 'gallery-to-logos-1', ( path ) => write( { width: 1000 }, async ( { page, canvas, content, select, toolbar } ) => {
	await page.evaluate( ( logos ) => {
		const { createBlock } = window.wp.blocks;
		const images = logos.map( ( { id, url, alt } ) => createBlock( 'core/image', { id, url, alt, sizeSlug: 'full', linkDestination: 'none' } ) );
		window.wp.data.dispatch( 'core/block-editor' ).insertBlock( createBlock( 'core/gallery', { columns: 4, imageCrop: false, linkTo: 'none' }, images ) );
	}, content.logos );
	await page.waitForTimeout( 2500 );
	await select( 'core/gallery' );
	await toolbar().getByRole( 'button', { name: /^Gallery/ } ).click();
	await page.waitForTimeout( 900 );
	const menu = page.locator( '.components-popover__content' ).filter( { hasText: 'Transform to' } );
	await shoot( page, path, await around( page, [ toolbar(), menu, canvas().locator( '.wp-block-gallery' ) ], 24 ) );
} ) );

await picture( 'patterns-1', ( path ) => write( { width: 1000, height: 700 }, async ( { page, content, insert, select, gallery, toolbar } ) => {
	await insert( content.gallery );
	await select( GALLERY );
	await toolbar().getByRole( 'button', { name: 'Options' } ).click();
	await page.getByRole( 'menuitem', { name: 'Create pattern' } ).click();
	const dialog = page.getByRole( 'dialog', { name: /pattern/i } );
	await dialog.getByRole( 'textbox', { name: 'Name' } ).fill( 'Our sponsors' );
	await over( page, path, dialog, gallery() );
} ) );

await picture( 'patterns-2', ( path ) => write( { width: 1000 }, async ( { page, content, select, gallery, toolbar } ) => {
	// Room around the gallery keeps the outline of the pattern off the logos.
	const padded = content.gallery.replace( '{', '{"style":{"spacing":{"padding":{"top":"16px","bottom":"16px"}}},' );
	const { id } = await api( page, '/wp/v2/blocks', 'POST', { title: 'Our sponsors', status: 'publish', content: padded } );
	await page.evaluate( ( ref ) => window.wp.data.dispatch( 'core/block-editor' ).insertBlock( window.wp.blocks.createBlock( 'core/block', { ref } ) ), id );
	await page.waitForTimeout( 2500 );
	await select( 'core/block' );
	await shoot( page, path, await around( page, [ toolbar(), gallery() ], 24 ) );
	await api( page, `/wp/v2/blocks/${ id }?force=true`, 'DELETE' );
} ) );

await picture( 'one-color-logos-1', ( path ) => write( { width: 1000, height: 1300 }, async ( { page, content, insert, select, gallery, toolbar } ) => {
	await insert( content.gallery );
	await select( GALLERY );
	await toolbar().getByRole( 'button', { name: 'Apply duotone filter' } ).click();
	const menu = page.locator( '.components-popover__content' ).filter( { hasText: 'Shadows' } ).last();
	for ( const name of [ 'Shadows', 'Highlights' ] ) {
		await menu.getByRole( 'button', { name } ).click();
		await page.waitForTimeout( 500 );
		await menu.getByRole( 'option', { name: /white|base$/i } ).last().click();
		await page.waitForTimeout( 500 );
	}
	await page.mouse.move( 2, 2 );
	await page.waitForTimeout( 800 );
	await shoot( page, path, await around( page, [ toolbar(), menu ], 24 ) );
} ) );
await picture( 'one-color-logos-2', ( path ) => look( 'look-dark', 960, async ( page ) => {
	const clip = await around( page, [ main( page ).locator( '.wp-block-group' ) ], 0 );
	await shoot( page, path, { ...clip, y: clip.y + 1, height: clip.height - 2 } );
} ) );
await close();
finish( failed );
