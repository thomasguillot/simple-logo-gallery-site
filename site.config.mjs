import { defineSite } from 'documentation-site/config';

// The name, the address, the tagline and the port are in family.json, which the other sites have too.
export default defineSite( {
	slug: 'simple-logo-gallery',
	kind: 'plugin',
	repository: 'https://github.com/thomasguillot/simple-logo-gallery',
	scheme: 'dark',
	icon: { color: '#101010', path: 'M5 14h5v4H5zM12 11h8v10h-8zM22 14h5v4h-5z' },
	social: 'Simple Logo Gallery: A logo row that looks even, below a row of eight logos',
	readers: 'For the people who add the logos, and for those who build the site.',
	alone: 'It works in block themes and classic themes, and needs no other plugin.',
	license: 'GPL',
	free: true,
	avoid: [ '—' ],
	everything: 'Every layout and every setting is in the plugin.',
	note: 'The logos on these pages are made up.',
	menu: { text: 'Layouts', href: '/#layouts' },
	sources: {
		'simple-logo-gallery': { repository: 'https://github.com/thomasguillot/simple-logo-gallery.git', ref: '1.5.1' },
	},
	docs: [
		{
			title: 'Getting started',
			pages: [
				{ text: 'Install the plugin', href: '/install/', doc: 'install.md', keywords: 'download upload activate requirements update zip demo' },
				{ text: 'Your first gallery', href: '/first-gallery/', doc: 'first-gallery.md', keywords: 'start begin add logos block upload' },
			],
		},
		{
			title: 'Guides',
			pages: [
				{ text: 'Add and order logos', href: '/add-logos/', doc: 'add-logos.md', keywords: 'move drag reorder edit gallery' },
				{ text: 'Replace a logo', href: '/replace-a-logo/', doc: 'replace-a-logo.md', keywords: 'swap update file measure again' },
				{ text: 'Link your logos', href: '/link-logos/', doc: 'link-logos.md', keywords: 'url address new tab' },
				{ text: 'Hide or remove a logo', href: '/hide-and-remove-logos/', doc: 'hide-and-remove-logos.md', keywords: 'delete visibility mobile desktop' },
				{ text: 'Prepare logo files', href: '/logo-files/', doc: 'logo-files.md', keywords: 'png svg jpg transparent background box' },
				{ text: 'Add alternative text', href: '/alt-text/', doc: 'alt-text.md', keywords: 'accessibility screen reader media library' },
				{ text: 'Accessibility', href: '/accessibility/', doc: 'accessibility.md', keywords: 'keyboard screen reader reduced motion contrast' },
				{ text: 'Turn a Gallery into logos', href: '/gallery-to-logos/', doc: 'gallery-to-logos.md', keywords: 'transform convert image block' },
				{ text: 'Use a gallery on several pages', href: '/patterns/', doc: 'patterns.md', keywords: 'pattern synced reuse' },
				{ text: 'Common problems', href: '/common-problems/', doc: 'common-problems.md', keywords: 'help fix wrong tiny white box' },
			],
		},
		{
			title: 'Layout and size',
			pages: [
				{ text: 'Choose a layout', href: '/layouts/', doc: 'layouts.md', keywords: 'wrap one row marquee align center left right' },
				{ text: 'Set up a marquee', href: '/marquee/', doc: 'marquee.md', keywords: 'scroll carousel pause speed loop' },
				{ text: 'Change size and spacing', href: '/sizing/', doc: 'sizing.md', keywords: 'big small gap mobile' },
				{ text: 'How the sizing works', href: '/how-sizing-works/', doc: 'how-sizing-works.md', keywords: 'too big too small balance measure' },
				{ text: 'Show logos in one color', href: '/one-color-logos/', doc: 'one-color-logos.md', keywords: 'duotone white gray dark section' },
			],
		},
		{
			title: 'Developers',
			pages: [
				{ text: 'Markup and CSS', href: '/develop/markup-and-css/', doc: 'develop/markup-and-css.md', keywords: 'classes custom properties html' },
				{ text: 'Style with CSS', href: '/develop/style-with-css/', doc: 'develop/style-with-css.md', keywords: 'bigger logo fade recipe' },
				{ text: 'Stored data', href: '/develop/data/', doc: 'develop/data.md', keywords: 'attributes compatibility browsers uninstall' },
			],
		},
		{
			title: 'Project',
			pages: [
				{ text: 'Contribute', href: '/contribute/', doc: 'CONTRIBUTING.md', keywords: 'bug issue pull request help' },
				{ text: 'Changelog', href: '/changelog/', doc: '../CHANGELOG.md', keywords: 'version release' },
			],
		},
	],
} );
