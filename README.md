# Dzaiddin Khazani: Portfolio

A portfolio of game projects that I worked on and my writings, built with [Astro](https://astro.build) as a static site.

**Deployed site:** https://dzaiddinkhazanihw6.netlify.app/

## Build and preview

**Node version tested:** `<output of node -v, e.g. v22.23.4>` (the project requires Node >= 22.23.4, set in `package.json`).

```sh
npm install        # install dependencies from package-lock.json
npm run build      # generate the site
npm run preview    # serve the built site locally
```

- **Output folder:** `dist/`
- `npm run preview` serves `dist/` at http://localhost:4321/. Open pages through this server, not by double-clicking files, because the site uses root-absolute paths like `/css/style.css`.
- `npm run dev` starts the development server with live reload.

### Hosting

The deployed site is on Netlify. To move it, either upload the contents of `dist/` to any static host, or configure the host to build from this repository with:

- Build command: `npm run build`
- Publish directory: `dist`

No host name is hard-coded in the source, so no code changes are needed to move it. The site expects to be served from the root of a domain.

## Rebuild checks

### Part 1: Shared layout

Every page is wrapped by one layout, which includes the shared header and footer:

- `src/layouts/BaseLayout.astro`: `<head>`, skip link, `<main>`, theme script
- `src/components/Header.astro`: site name and the single navigation list
- `src/components/Footer.astro`: copyright line and "Back to top"
- `public/css/style.css`: site-wide styles

**To reproduce:** edit the text in `src/components/Footer.astro`, run `npm run build`, and check the footer on these pages:

- Home: https://dzaiddinkhazanihw6.netlify.app/
- Projects: https://dzaiddinkhazanihw6.netlify.app/projects/
- A project page: https://dzaiddinkhazanihw6.netlify.app/projects/bedtime-beats/
- Articles: https://dzaiddinkhazanihw6.netlify.app/articles/
- Article: https://dzaiddinkhazanihw6.netlify.app/articles/music-in-media/
- Experiments: https://dzaiddinkhazanihw6.netlify.app/experiments/
- Contact: https://dzaiddinkhazanihw6.netlify.app/contact/

### Part 2: Projects collection

- **Content source:** one Markdown file per project in `src/content/projects/`. The front matter holds the title, summary, jam, engine, role, order, thumbnail, and optional itch.io embed and progress. The body holds the "About This Project" text.
- **Schema:** `src/content.config.ts` validates every entry, so a missing or invalid field fails the build with a message naming the file and field.
- **Templates:** `src/pages/projects/index.astro` builds the index, and `src/pages/projects/[id].astro` generates one detail page per entry. The filename becomes the URL.

**To reproduce:** add a new file to `src/content/projects/` (for example `<new-project-id>.md`) and change nothing else. Run `npm run build`, then check:

- Index: https://dzaiddinkhazanihw6.netlify.app/projects/
- New detail page: https://dzaiddinkhazanihw6.netlify.app/projects/`<new-project-id>`/

The home page's Featured Projects section also reads from this collection.

The collection currently has three entries: Bedtime Beats, Fishing with Goober, and `<third project name>`.

## Where things happen

- **Build time:** pages, navigation, the project index and detail pages, the track list, and the no-JavaScript fallback text.
- **In the browser:** the theme switcher, the `<track-preview>` component, its compact toggle, the track `<select>`, and the saved preferences in localStorage.
- **Network request:** only the iTunes Search API lookup, plus the preview audio and artwork it returns.

## The Web Component

`<track-preview>` is on the [Music in Media article](https://dzaiddinkhazanihw6.netlify.app/articles/music-in-media/), directly under the introduction, so a reader can hear the pieces being discussed.

- **Code:** `public/scripts/track-preview.js`
- **Placement and controls:** `src/pages/articles/music-in-media.astro`
- **Styles:** the "Track preview" section of `public/css/style.css`
- **Without JavaScript:** the article stays fully readable, and a text fallback lists the tracks.

The cat-fact component from the earlier homework is kept on the [Experiments page](https://dzaiddinkhazanihw6.netlify.app/experiments/), labeled as an API demo.

## Portfolio Walkthrough

Question 1

My site is for prospective collaborators who are interested in working with me on a project, such as fellow indie game developers as well as writers. One task that the visitor might come here to do is to see my experience and play or read some of my own work.

The visitor can see a featured list of my projects on the home page. They can use that to immediately jump to the specific pages to learn more about it and how I contributed to it. They can also go to the projects or articles home page for a more comprehensive list of all of my works.

The web component works in giving more context to the article, which hopefully gives them a more immersive reading experience.

The shared layout is defined in the BaseLayout.astro file which holds the <head>, skip link, <main id=’main’> blocks as well as the slots that every page fills, the Header,astro and Footer.astro which holds components that every page shares, style.css which defines the stylesheet, and theme.js that controls the theme switcher.
The page content is defined in all of the files and folders in /src/pages/ which holds the content for each page.
The component is saved in public/scripts/track-preview.js, which holds the logic for the track preview component, which is then placed inside music-in-media.astro.

At build time, astro runs all of the .astro files, and writes the plain files for the user. When the user uses the component, it runs the javascript and performs the API search for whichever track the user wants to preview. However, only that web component will not be static, and if it fails for some reason, the rest of the page that has already been built will continue on working as usual.

Question 2

When the request succeeded, it showed the web component’s intended use, which is the audio preview player with iTunes API. All of its logic is done in track-preview.js and called by music-in-media.astro. 

When the page is set to offline, the component becomes an error message describing the issue, and displays a try again button. All of the logic to catch the network failure and unhide the try again button is in loadTrack in track-preview.js. 

When set back to online, the component returns to its success state after pressing the try again button, which calls loadTrack again. 

Question 3
B:

Looking at my music-in-media article, which has the web component in it, I’d first measure its Lighthouse performance with extensions off on the mobile preset with throttling. I’d also try the network waterfall with Slow 4G and cache off to check which requests are on the critical path.

Because the web component starts as one line of fallback text before becoming the card, it might push the article down, which means that I would reserve space to stop the layout shift. However, this means that the blank box will still be there if the request fails or JS is off.

Question 4

In the current implementation, a teammate can easily drop a .md file into src/content/projects/. However, there are several ways that are not explained and are only documented in the schema, like the required fields, hidden rules and that typos still pass validation.

A way to improve this would be to tighten the rulings of the schema, where descriptions of each specific field and what kind of value is expected is clearly given, with error messages for each field. To add to this, a template.md.txt would serve well to help teammates add as they can easily refer to that.

How this changes is that the teammate can just copy the template, fill in the field and then get immediate feedback if a field is wrongly filled in. What changes for me is that a rule change would be defined solely in the schema and a bad entry will be easily flagged and rejected.

However, a strict schema means that there would possibly be no room for draft workflows or testing style entries.

Question 5

![Screenshot of the AI's response to the performance question, part 1](pf-walkthrough/pf-walkthrough1.png)
![Screenshot of the AI's response to the performance question, part 2](pf-walkthrough/pf-walkthrough2.png)


