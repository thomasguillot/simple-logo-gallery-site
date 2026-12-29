# Agent instructions

The website of the WordPress plugin Simple Logo Gallery: a home page and the documentation, as static pages. The layout, components, search and commands come from the package [documentation-site](https://github.com/thomasguillot/documentation-site), which is built with Astro and Fumadocs. Its README describes what a page in Markdown can use, and `npx site` lists every command.

## Run it

```sh
npm install
npm run draft    # builds, checks and serves the draft on http://localhost:4403
```

A draft lands in `dist-draft/` and has a page with every component at `/draft/components/`. What gets published is `dist/`, which only `npm run build` writes. For work on a page, `npx site dev` reloads it after every change.

## Where things live

| Path | What it holds |
| --- | --- |
| `site.config.mjs` | The facts about the site: address, sidebar, sources, texts for search engines |
| `family.json` | The sites that this one knows, and which are out. The same file in each of them |
| `look.mjs` | The design: tokens that every component uses |
| `src/pages/index.astro` | The home page |
| `images/` | The pictures of the documentation, and the social image |
| `mark.svg` | The icon of the block, on the background of the site: beside the name in the header, and as the icon of the tab. It is drawn like `src/icon.js` of the plugin |
| `social.mjs` | What the social image shows |
| `src/logos/` | The logos on the home page. Every company is made up |
| `src/components/`, `src/home.css`, `src/home.ts` | The logo rows of the home page, and on small screens the logos before the figures |
| `scripts/site.php` | The site that the pictures are taken of |
| `scripts/generate.mjs` | Reads the plugin and writes its facts and the design |
| `scripts/pictures.mjs` | Takes the pictures |
| `generated/` | Written by the commands. Never edit it by hand |
| `sources/` | The products, fetched from GitHub. Not in Git |

## Refresh it after a release of Simple Logo Gallery

The scripts read the plugin from `sources/`, at the version in `ref` in `site.config.mjs`. Raise it, then run these in this order:

| Command | What it does | Time |
| --- | --- | --- |
| `npm run sources` | Fetches the products from GitHub | 1 minute |
| `npm run generate` | Facts and design, into `generated/` | seconds |
| `npm run docs` | The pages of the documentation, and what the search reads | seconds |
| `npm run pictures` | Every picture. Takes the start of a name or two: `npm run pictures -- marquee sizing-1` | 5 minutes |
| `npm run social` | The social image, from the home page of the last draft | seconds |

In full: `npm run sources`, `npm run generate`, `npm run docs`, `npm run pictures`, `npm run social`.

- WordPress runs in throwaway sites that the scripts start and delete. They share a port, so run one at a time. The scripts that take pictures need a browser once: `npx playwright-core install chromium`.
- A script checks what it needs before it changes anything, and replaces its old output only when the new one is complete.
- `generated/data/made-from.json` holds the commit that each part was made from. The build fails when a product has moved on.
- The build also makes `llms.txt`, `llms-full.txt` and a Markdown version of every page. Never edit them. The versions come from the product through `npm run generate`, the tagline is in `family.json`, and what else the product needs (`alone`), the license and the sidebar are in `site.config.mjs`. After a change to any of these, read `dist/llms.txt` before you publish: its first lines have to be true, and every page has to be in the right group. The files go live only when the site is published, so publish it after every release.
- When a control in the editor gets another name, `npm run pictures` says which picture it could not take. It does not notice an ugly crop, so look at every new picture.

## Check it

| Command | What it checks |
| --- | --- |
| `npm run build` | Fails on a dead link, a missing picture, or a page that is in no menu. Its last line has to say 0 problems |
| `npm run audit` | Every page at four widths: accessibility, contrast, broken pictures, printing, and no JavaScript. Run `npm run draft` first |
| `npm run types` | The TypeScript |
| `npx site compare old new` | What differs for a visitor between two builds, with pictures. In a pull request, CI does this |
| `npm run family` | Whether the sites next to this folder have the same `family.json`. `npx site family copy` copies those of this one to the others |

Then look at the site at 390 and 1440 pixels.

## Publish it

The owner decides when. This site is published at its address, and publishing replaces what is there.

Spacefast is the host. `sf` is its command line tool: `npx spacefast`, signed in to the account of the owner.

1. Run `npm run build`, then `npm run ready`. Both have to say 0 problems. `ready` requests every address outside the site, and refuses a build that failed or is older than the source.
2. The first time, turn off everything that Spacefast adds to the pages. The footer says that the site does not track, and Stats sets cookies. Call `updateSpace` of the Spacefast API, or the tool of that name in its MCP server, with the id of the Space:

   ```json
   { "spaceId": "…", "body": { "config": { "spaceBar": "off", "superpowers": { "enabled": false, "disable_all_injection": true } } } }
   ```

   Turning off single tags is not enough.
3. Publish the folder:

   ```sh
   cd dist
   sf publish . --prebuilt --space simple-logo-gallery --spa false --message "What changed" --no-open --wait --yes
   ```

4. The first time, make the Space public and let search engines in:

   ```sh
   sf access set --space simple-logo-gallery --level public --role viewer --indexing
   ```

5. Run `npm run live`. It fails on a cookie, a request to another server, a script of the host, missing security headers, a page that does not open, or a site that search engines are told to skip.
6. Signed out, in a window of 390 pixels and in one of 1440, open the home page and a search. Press "Try it in WordPress Playground": a new tab has to open with WordPress and the demo content. Press the download button.

When a page of the published site gets another address, add the old one to `moved` in `site.config.mjs`, which redirects it.

## Update the package

```sh
npm run update
```

It takes the newest version of documentation-site and compares the site before and after. Dependabot opens the same update as a pull request, where CI makes the comparison.

A change to a component, the layout or a check belongs in that package, because other sites use it too. To try one here before it has a version, run `npm install ../documentation-site`, and do not commit that.

## Rules

- State no fact about Simple Logo Gallery by hand if `scripts/generate.mjs` can read it.
- The home page is for visitors who do not know Simple Logo Gallery, and it is about Simple Logo Gallery only. It says that it is free and open source. It does not say who makes it. Keep names out of titles, descriptions, social images and the search.
- Explain the sizing in words that somebody understands who has never thought about logos. No numbers, ratios or names of values.
- To change the look, change `look.mjs`. Text has a contrast of WCAG AA. The audit measures it.
- Every page reads without JavaScript.
- No tracking, no cookies, no pop-ups. The footer says so.
- Write in US English, in short, plain sentences. No hype, no em dashes, no invented numbers, no testimonials.
- The plugin has no theme, so the values of the design are in `look.mjs` itself.
- Every company and logo is made up. Never name or show a real one.
- The site has no About page, because it has no approved words for one.
- The demo is not on the site. "Try it in WordPress Playground" opens it, from `blueprint.json` on the main branch of the plugin, so it needs no work after a release. `demos` in `site.config.mjs` names it.
