# Evenr Logo Gallery website

The website of [Evenr Logo Gallery](https://github.com/thomasguillot/evenr-logo-gallery): https://evenr-logo-gallery.space.fast

Evenr Logo Gallery makes logos of any shape look equally large, with no JavaScript for your visitors. It is a WordPress block that works like the Gallery block. This site has a home page about it and its documentation, as static pages.

The pages of the documentation are written in the plugin, in its [docs/ folder](https://github.com/thomasguillot/evenr-logo-gallery/tree/main/docs). To correct one, open a pull request there. Everything else is here.

## Run it

You need [Node.js](https://nodejs.org) 22.23 or later.

```sh
npm install
npm run draft
```

The draft opens on http://localhost:4403. It is built and checked first, and the last line says what is wrong, such as a dead link.

## How it is made

The site uses [documentation-site](https://github.com/thomasguillot/documentation-site), a package with the layout, the components, the search and every check. This repository holds what is only about Evenr Logo Gallery: the home page, the pictures, the design, and what is read from the plugin.

See [AGENTS.md](AGENTS.md) for where things live, and how to refresh, check, publish and update the site.

## License

GPL-2.0-or-later, like Evenr Logo Gallery. See [LICENSE](LICENSE).
