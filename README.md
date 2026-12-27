# Simple Logo Gallery website

The website of [Simple Logo Gallery](https://github.com/thomasguillot/simple-logo-gallery): https://simple-logo-gallery.space.fast

Simple Logo Gallery is a WordPress block for a logo row that looks even. This site has a home page about it and its documentation, as static pages.

The pages of the documentation are written in the plugin, in its [docs/ folder](https://github.com/thomasguillot/simple-logo-gallery/tree/main/docs). To correct one, open a pull request there. Everything else is here.

## Run it

You need [Node.js](https://nodejs.org) 22.23 or later.

```sh
npm install
npm run draft
```

The draft opens on http://localhost:4403. It is built and checked first, and the last line says what is wrong, such as a dead link.

## How it is made

The site uses [documentation-site](https://github.com/thomasguillot/documentation-site), a package with the layout, the components, the search and every check. This repository holds what is only about Simple Logo Gallery: the home page, the pictures, the design, and what is read from the plugin.

See [AGENTS.md](AGENTS.md) for where things live, and how to refresh, check, publish and update the site.

## License

GPL-2.0-or-later, like Simple Logo Gallery. See [LICENSE](LICENSE).
