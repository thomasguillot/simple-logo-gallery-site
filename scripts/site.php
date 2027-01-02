<?php
/**
 * Seeds what the pictures of Evenr Logo Gallery need on top of the demo site in the plugin.
 */

function elg_site_media( $file, $name, $author ) {
	require_once ABSPATH . 'wp-admin/includes/image.php';

	$upload = wp_upload_bits( basename( $file ), null, file_get_contents( $file ) );
	$id     = wp_insert_attachment(
		array(
			'post_title'     => $name,
			'post_author'    => $author,
			'post_mime_type' => wp_check_filetype( $upload['file'] )['type'],
			'post_status'    => 'inherit',
		),
		$upload['file']
	);
	wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $upload['file'] ) );
	update_post_meta( $id, '_wp_attachment_image_alt', $name );

	return $id;
}

function elg_site_gallery( $logos, $settings = array() ) {
	$inner = '';
	foreach ( $logos as $logo ) {
		$inner .= serialize_block(
			array(
				'blockName'    => 'evenr/logo',
				'attrs'        => $logo,
				'innerBlocks'  => array(),
				'innerContent' => array(),
			)
		);
	}
	$attributes = wp_json_encode( $settings + array( 'gap' => 32 ), JSON_UNESCAPED_SLASHES );

	return "<!-- wp:evenr/logo-gallery $attributes -->$inner<!-- /wp:evenr/logo-gallery -->";
}

function elg_site_page( $slug, $content, $author ) {
	wp_insert_post(
		wp_slash(
			array(
				'post_type'    => 'page',
				'post_name'    => $slug,
				'post_title'   => $slug,
				'post_status'  => 'publish',
				'post_author'  => $author,
				'post_content' => $content,
			)
		)
	);
}

function elg_site_seed() {
	update_option( 'blogname', 'Evenr Logo Gallery' );
	$author = get_user_by( 'login', 'nora-vail' )->ID;
	$demo   = file_get_contents( WP_PLUGIN_DIR . '/evenr-logo-gallery/demo/content/pages/layouts.html' );
	$first  = current( array_filter( parse_blocks( $demo ), fn( $block ) => 'evenr/logo-gallery' === $block['blockName'] ) );

	// The same logos as PNG files in the Media Library, with the sizes the demo content stores.
	$logos = array();
	foreach ( $first['innerBlocks'] as $block ) {
		$name    = $block['attrs']['alt'];
		$id      = elg_site_media( WP_CONTENT_DIR . '/seed-media/' . strtolower( $name ) . '.png', $name, $author );
		$logos[] = array(
			'id'  => $id,
			'url' => wp_get_attachment_url( $id ),
		) + $block['attrs'];
	}
	$by_name = array_column( $logos, null, 'alt' );
	$pick    = fn( ...$names ) => array_map( fn( $name ) => $by_name[ $name ], $names );

	$heading = fn( $text ) => "<!-- wp:heading --><h2 class=\"wp-block-heading\">$text</h2><!-- /wp:heading -->";
	$group   = fn( $color, $inner ) => '<!-- wp:group {"align":"wide","style":{"color":{"background":"' . $color . '"},"spacing":{"padding":{"top":"3rem","right":"2rem","bottom":"3rem","left":"2rem"}}},"layout":{"type":"constrained","contentSize":"100%"}} --><div class="wp-block-group alignwide has-background" style="background-color:' . $color . ';padding-top:3rem;padding-right:2rem;padding-bottom:3rem;padding-left:2rem">' . $inner . '</div><!-- /wp:group -->';

	elg_site_page(
		'look-layouts',
		$heading( 'Wrap' ) . elg_site_gallery( $logos ) . $heading( 'One row' ) . elg_site_gallery( $logos, array( 'layout' => 'row' ) ) . $heading( 'Marquee' ) . elg_site_gallery( $logos, array( 'layout' => 'marquee', 'marqueePauseButton' => true ) ),
		$author
	);
	elg_site_page( 'look-wrap', elg_site_gallery( $logos ), $author );
	elg_site_page( 'look-marquee', elg_site_gallery( $logos, array( 'layout' => 'marquee', 'align' => 'wide', 'marqueePauseButton' => true ) ), $author );

	$four = $pick( 'Pinewave', 'Quillby', 'Halfmoon', 'Tessel' );
	elg_site_page( 'look-sizes', $heading( 'Size 32' ) . elg_site_gallery( $four, array( 'baseSize' => 32 ) ) . $heading( 'Size 72' ) . elg_site_gallery( $four, array( 'baseSize' => 72 ) ), $author );

	// This logo has no stored size: the editor measures it, as it does for a new one.
	$jpg   = elg_site_media( WP_CONTENT_DIR . '/seed-media/thistlebank.jpg', 'Thistlebank', $author );
	$boxed = array(
		'id'  => $jpg,
		'url' => wp_get_attachment_url( $jpg ),
		'alt' => 'Thistlebank',
	);
	elg_site_page( 'look-files', $group( '#7fa6d9', elg_site_gallery( array_merge( $pick( 'Pinewave', 'Halfmoon' ), array( $boxed ), $pick( 'Quillby' ) ) ) ), $author );

	// Single-color logos only: Quillby has a white letter in a black disc, which one color turns into a blank disc.
	$white = elg_site_gallery(
		$pick( 'Pinewave', 'Kettle', 'Halfmoon', 'Oddfellow', 'Nimbus', 'Tessel', 'Marrow' ),
		array(
			'align' => 'wide',
			'style' => array(
				'color'   => array(
					'background' => '#111111',
					'duotone'    => array( '#fcfcfc', '#fcfcfc' ),
				),
				'spacing' => array(
					'padding' => array(
						'top'    => '3rem',
						'right'  => '2rem',
						'bottom' => '3rem',
						'left'   => '2rem',
					),
				),
			),
		)
	);
	elg_site_page( 'look-dark', $white, $author );

	// What the editor pictures insert.
	update_option( 'elg_site_gallery', elg_site_gallery( $logos ) );
	update_option( 'elg_site_logos', $logos );
}

add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'elg-site/v1',
			'/content',
			array(
				'permission_callback' => fn() => current_user_can( 'edit_posts' ),
				'callback'            => fn() => array(
					'gallery' => get_option( 'elg_site_gallery' ),
					'logos'   => get_option( 'elg_site_logos' ),
				),
			)
		);
	}
);
