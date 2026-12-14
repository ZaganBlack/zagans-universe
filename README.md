# Zagan's Universe

**An interactive portfolio by Zagan Black — Composer & Audio Programmer.**

[Explore Zagan's Universe](https://zaganblack.com)

## About

Zagan's Universe combines original music, pixel art and game development in an interactive browser-based portfolio. Visitors navigate a virtual environment, explore creative projects and listen to original compositions rather than browsing a conventional portfolio website.

Originally developed in GameMaker, the experience was rebuilt for the web using TypeScript and PixiJS.

## Features

- Navigable pixel-art environments and character interactions
- Music library with track, category and album browsing, playback queues and shuffle
- Project exhibitions and professional information
- Keyboard, gamepad and touchscreen input
- Responsive interfaces, custom shaders and visual effects
- Integrated contact form and alternative text-based portfolio

## Technology

| Technology | Responsibility |
|---|---|
| TypeScript | Application logic and shared systems |
| PixiJS | Rendering and interactive environments |
| WebGL | Shader effects |
| Web Audio API and HTML audio | Music, sound effects and volume control |
| HTML and CSS | Responsive interfaces |
| EmailJS | Contact form delivery |
| Vite | Development and production builds |
| GitHub Pages | Static hosting |

## Source organization

The application separates room implementations, shared systems, content and presentation. See the architecture reference for the directory structure and manager responsibilities.

## Local development

Use a Node.js version supported by the installed Vite release.

```sh
npm ci
npm run dev
```

To build and preview the production output:

```sh
npm run build
npm run preview
```

The build checks TypeScript, bundles the application and generates static route entry pages. Contact delivery requires local configuration; see the deployment reference.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Room architecture](docs/ROOMS.md)
- [Collision geometry](docs/COLLISION.md)
- [Assets and music catalog](docs/ASSETS.md)
- [Controls and interfaces](docs/CONTROLS.md)
- [Build and deployment](docs/DEPLOYMENT.md)

## Credits and copyright

Zagan's Universe is a collaborative creative and technical project. Contributor credits are available within the experience.

© 2026 Reckless Entertainment. All rights reserved.

The repository is publicly accessible for reference. Public access does not grant a license to reuse proprietary code, music, artwork or other creative materials. Third-party materials remain subject to their respective licenses and permissions.

See [copyright](public/COPYRIGHT.txt) and [third-party notices](public/THIRD_PARTY_NOTICES.txt).

## Contact

Zagan Black — Composer & Audio Programmer

- Website: https://zaganblack.com
- Email: music@zaganblack.com
