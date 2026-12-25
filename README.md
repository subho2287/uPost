# uPost

A thoughtful, responsive community-feed demo built with Vite, React, TypeScript,
Tailwind CSS v4, and official shadcn/ui (Radix, Nova style). Default zinc tokens,
rounded buttons, bundled Geist typography, Lucide icons, and light/dark/system
appearance.

All UI is composed directly in the app entry screen using official shadcn
primitives. No custom reusable UI components or third-party component registries
are used. Theme handling uses `next-themes`.

## Run locally

Requires Node.js 24 (also used for the native TypeScript tests).

```sh
npm ci
npm run dev
```

```sh
npm run build
npm run lint
npm test
npm run preview
```

## What's included

- Text posts (up to 5,000 characters) with optional direct image URLs.
- Display names, likes, bookmarks, follows, and local replies.
- Search by content, author, handle, or topic; latest and following feeds.
- Responsive desktop discovery rails and mobile bottom navigation.
- Official skeletons during hydration, empty states, accessible dialogs,
  tooltips, toast feedback, subtle transitions, and reduced-motion support.
- Light, dark, and system modes with persisted preferences and no theme flash.
- Ctrl/Cmd + Enter to publish; Ctrl/Cmd + K to focus desktop search.

## Demo storage

This is intentionally a **local demo**, not a shared social network. The sample
community posts are seeded on the first visit. Posts and interactions are stored
under `upost.feed.v1` in this browser's localStorage. Theme preferences use
`upost.theme`. Clearing site data removes your local posts. Other visitors and
devices cannot see them. Sharing copies the post's text, not a public permalink.

Writes are completed before updating the UI. Unavailable storage, full storage,
corrupt saved data, clipboard failures, and failed image loads are surfaced
explicitly. Invalid existing data is not silently overwritten.

Images attached by URL are loaded directly from their source, which must allow
hotlinking. Only share images you have permission to use. The included sample
photographs are downloaded from Unsplash:

- [Mountain photograph source](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b).
- [Architecture photograph source](https://images.unsplash.com/photo-1487958449943-2429e8be8625).

## Cloudflare Pages

1. Push this project to your Git provider and create a Cloudflare **Pages** project.
2. Select the Vite build preset (or set the values below manually).
3. Set **build command** to `npm run build`.
4. Set **build output directory** to `dist`.
5. Set **root directory** to `upost` if deploying from the parent workspace;
   leave it empty if this folder is your repository root.
6. Set **NODE_VERSION** to `24` in the build environment and deploy.

Alternatively, build locally and upload the `dist` folder using Pages Direct Upload.
No secrets, backend bindings, or runtime environment variables are required.
The app uses a single page and needs no routing rewrite configuration.

A real shared feed would need a backend (such as Pages Functions with Cloudflare
D1), authentication or a guest identity policy, and moderation. None are implied
by this local demo.
