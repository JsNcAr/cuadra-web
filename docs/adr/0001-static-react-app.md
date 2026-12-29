# 0001. A static React app built with Vite

Date: 2026-12-29. Status: accepted.

**Context.** Most of the site is one interactive map screen. The maintainer's
latest app, Bastardpedia, is a static React and Vite app.

**Decision.** React 19, Vite 8, TypeScript and React Router 8, served as static
files. No server-side rendering.

**Considered.** Astro with a React map: better for the information pages, but two
ways of building pages. Svelte: smaller, but unlike the other projects.

**Consequences.** Link previews need a script that writes titles per barrio.
