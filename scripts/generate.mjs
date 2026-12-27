// Reads the plugin and writes what the site states as fact about it, its stylesheet for the live rows, and the design of the site.
import { join } from 'node:path';
import { root } from 'documentation-site/config';
import { collect, folderOf, needFiles } from 'documentation-site/files';
import { completeLook, rules, tokenRules } from 'documentation-site/look';
import { json, notice, pluginFacts, sass } from 'documentation-site/wordpress';
import look from '../look.mjs';

const name = 'simple-logo-gallery';
needFiles( { [ name ]: [ name + '.php', 'readme.txt', 'src/block.json', 'src/style.scss', 'site/src/data/logos.json' ] } );
const plugin = folderOf( name );
const { save, saveFont, write } = collect();
const { colors, design } = completeLook( look );
const font = saveFont( join( root, 'src/fonts/bricolage-grotesque.woff2' ), join( root, 'src/fonts/OFL.txt' ), 'bricolage-grotesque' );

save( 'data/product.json', { ...pluginFacts( plugin, name + '.php' ), layouts: json( plugin, 'src/block.json' ).attributes.layout.enum } );
save( 'data/logos.json', json( plugin, 'site/src/data/logos.json' ) );
save( 'styles/logo-gallery-block.css', notice( 'the plugin' ) + sass( plugin, 'src/style.scss' ) + '\n' );
save( 'styles/look.css', notice( 'look.mjs' )
	+ rules( '@font-face', [ [ 'font-family', '"Bricolage Grotesque"' ], [ 'font-weight', '200 800' ], [ 'font-display', 'swap' ], [ 'src', `url("${ font }") format("woff2")` ] ] )
	+ rules( ':root', [ [ 'color-scheme', 'dark' ] ] )
	+ tokenRules( { ...design, ...colors } ) );
write( [ name ] );
