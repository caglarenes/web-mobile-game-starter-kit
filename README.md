<img src="static/favicon.svg" width="72" alt="">

# Web & Mobile Game Starter Kit

One codebase for games on the **web, Android and iOS**, in 2D and 3D. It is light, and small enough that you and your AI assistant can understand all of it.

Menus, settings, languages, dark mode, saved games, ads and an in-app purchase are in place. You add the game.

![The same project in a browser window and on a phone](docs/cover.webp)

## Why these tools

- **Svelte** draws the menus and buttons. It compiles them to small, plain JavaScript. Text, layout and accessibility stay ordinary web technology instead of pixels on a canvas.
- **PixiJS** draws the game on the GPU, with WebGL or WebGPU. It is a renderer, not an engine with its own editor and project format, so you write normal TypeScript.
- **PixiJS 3D** (`@pixi/3d`) adds models, lights, shadows and particles to the same canvas. 2D and 3D share one renderer, one event system and one way of writing code. The package is young (0.2), so expect it to change.
- **Capacitor** puts the same build into real Android and iOS projects, with vibration, ads and purchases. It is optional: `pnpm build` makes a plain website for any static host, and you can delete `android/` and `ios/` if you don't need them.

## How light it is

| What opens | Download, compressed |
| --- | --- |
| Start page | 63 kB |
| A complete 2D game | 213 kB |
| A complete 3D game | 336 kB |

The graphics code loads only when a game opens, a 2D game loads no 3D code, and the web version never loads the plugins for ads and purchases.

## Why it fits the age of AI

- **Everything is text.** There is no editor and no binary scene file, so an assistant can read and change every part, 3D scenes included.
- **It fits into one conversation.** The whole source is about 5,000 lines, examples and tests included.
- **Mistakes show up at once.** One command checks types, tests and the build in seconds. The result opens in a browser, where an assistant can look at it without an emulator.
- **The knowledge comes along.** [AGENTS.md](AGENTS.md) holds the rules of this project. PixiJS and PixiJS 3D bring instructions for assistants in their packages, and Svelte and Vite+ publish their docs for them.

## Found by search engines and AI

The build writes the title, description and text of every page into its HTML, so they can be read without JavaScript. `sitemap.xml`, `robots.txt` and `llms.txt` follow your list of games. [Enter your address](docs/your-own-app.md#search-engines-and-ai) and they are complete.

## Quick start

Choose **Use this template** on GitHub and clone your new repository. You need Node 24.11 or newer and pnpm 12.

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm ready        # all checks, tests and a build
pnpm cap:sync     # copy a new build into the Android and iOS projects
```

It has no scene editor, physics, sound or multiplayer. For a large 3D world, take Unity, Godot or Unreal.

## Guides

- [Make it your own](docs/your-own-app.md): name, icon, colours, languages, search engines
- [Add a game](docs/add-a-game.md), or remove an example
- [Ads and the in-app purchase](docs/ads-and-purchase.md): use your own IDs, or remove them
- [Test and publish](docs/test-and-publish.md): phones, checks, web and app stores
- [How it works](docs/how-it-works.md): folders, design and measurements

## License

[MIT](LICENSE). Use it for anything, commercial games included.
