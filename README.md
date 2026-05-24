# ⚡ ForgeEngine — Browser-Based 3D Game Engine

A modular, extensible 3D game engine editor that runs entirely in your browser. Inspired by Unity and GDevelop.

## 🚀 Features

- **3D Viewport** — Full Three.js-powered 3D scene view with orbit controls
- **Scene Hierarchy** — Tree view of all game objects with search, rename, drag
- **Inspector** — Edit all component properties (transform, mesh, light, camera, etc.)
- **Component System** — Add/remove components: MeshRenderer, Light, Camera, Script, Rigidbody, Collider, AudioSource, ParticleSystem, Animator
- **Script Editor** — Write JavaScript game scripts with live execution
- **Asset Manager** — Import textures, models, audio (stored in IndexedDB)
- **Console** — Log output, warnings, errors + live JS evaluation
- **Play/Pause/Stop** — Preview your game with script execution
- **Transform Gizmos** — Move, rotate, scale objects with visual handles
- **Keyboard Shortcuts** — Q/W/E/R for tools, Ctrl+S save, Ctrl+D duplicate, Delete, F focus
- **Save/Load** — Save to localStorage or export/import JSON files
- **🔌 Plugin System** — Extend the engine with custom JS plugins

## 🖥️ Hosting on GitHub Pages

1. Create a new GitHub repository
2. Push the entire `engine/` folder contents to the repo root
3. Go to Settings > Pages > Source: main branch
4. Your engine is live at `https://yourusername.github.io/repo-name/`

## 🎮 Controls

| Key | Action |
|-----|--------|
| Q | Select tool |
| W | Move tool |
| E | Rotate tool |
| R | Scale tool |
| F | Focus on selected object |
| Delete | Delete selected |
| Ctrl+S | Save project |
| Ctrl+D | Duplicate selected |
| Left-click | Select object |
| Right-drag | Orbit camera |
| Middle-drag | Pan camera |
| Scroll | Zoom |

## 🔌 Plugin System

ForgeEngine is designed to be modular. You can extend it by writing plugins in plain JavaScript.

### Creating a Plugin

Create a `.js` file:

```javascript
FORGE.Plugins.register({
  id: 'my-plugin',
  name: 'My Plugin',
  description: 'Does something cool',
  version: '1.0.0',

  // Optional: Add custom components
  components: {
    'Health': {
      icon: '❤️',
      description: 'Health system',
      default: () => ({ hp: 100, maxHp: 100 })
    }
  },

  // Optional: Add a tool panel (opens via Plugins menu)
  panel: {
    title: 'My Tool',
    html: '<div>Custom UI here</div>',
    css: '.my-class { color: red; }',
    onMount: (container) => {
      // container is the DOM element — attach event listeners here
    }
  },

  // Lifecycle
  init() { console.log('Plugin activated'); },
  destroy() { console.log('Plugin deactivated'); }
});
```

### Loading a Plugin

1. Go to **Plugins > Load Plugin File...**
2. Select your `.js` file
3. Go to **Plugins > Plugin Manager...** to enable/disable it

### Available APIs

| API | Description |
|-----|-------------|
| `FORGE.Project` | Current project (scene, scripts, selection) |
| `FORGE.Project.scene` | The active Scene object |
| `FORGE.Events` | Event bus — `.on(event, fn)`, `.emit(event, ...args)` |
| `FORGE.Renderer` | Three.js renderer, scene, camera access |
| `FORGE.Assets` | Asset storage (IndexedDB) |
| `FORGE.Scripting` | Game script management |
| `FORGE.Input` | Keyboard/mouse state |
| `FORGE.Editor` | `showModal()`, `hideModal()` |
| `FORGE.Plugins` | Plugin management |

### Events

```
scene:changed, scene:loaded
selection:changed (entity)
gameobject:added (entity), gameobject:removed (id)
component:added (entity, name), component:removed (entity, name)
play:start, play:pause, play:stop
tool:changed (toolName)
console:log (type, message)
plugin:loaded (pluginInfo)
plugins:changed
scripts:changed
assets:changed
viewport:resize
```

## 📁 Project Structure

```
engine/
├── index.html              # Main editor page
├── css/
│   ├── editor.css          # Core layout, menubar, toolbar, statusbar
│   ├── panels.css          # Panel styles, hierarchy, console, assets
│   ├── inspector.css       # Inspector component fields
│   └── modal.css           # Modal dialogs, component picker, plugin manager
├── js/
│   ├── core/
│   │   ├── utils.js        # Utility functions (uid, clamp, el, etc.)
│   │   ├── events.js       # Event bus system
│   │   ├── scene.js        # Scene graph, Entity, Components, Project
│   │   ├── renderer.js     # Three.js 3D renderer
│   │   ├── input.js        # Input handling + keyboard shortcuts
│   │   ├── assets.js       # IndexedDB asset manager
│   │   ├── scripting.js    # Game scripting system
│   │   ├── plugins.js      # Plugin loader + registry
│   │   ├── physics.js      # Physics stub (extendable)
│   │   └── app.js          # Boot / initialization
│   └── editor/
│       ├── menubar.js      # Menu bar + dropdowns
│       ├── hierarchy.js    # Scene hierarchy tree
│       ├── inspector.js    # Property inspector
│       ├── viewport.js     # Viewport controls
│       ├── console.js      # Console panel
│       ├── assets-panel.js # Asset browser
│       ├── script-editor.js# Script editor (textarea fallback)
│       ├── resize.js       # Panel resize handles
│       ├── toolbar.js      # Tool buttons
│       └── gizmos.js       # Orientation gizmo
└── plugins/
    ├── example-color-randomizer.js
    └── terrain-generator.js
```

## 🛠️ Extending

To add a new tool/panel to the editor:

1. Create a JS file in `js/editor/` or `plugins/`
2. Add it as a `<script>` tag in `index.html` (for core tools) or load via Plugin Manager (for plugins)
3. Use `FORGE.Events.on(...)` to hook into the editor lifecycle
4. Use `FORGE.Editor.showModal(...)` for UI dialogs

The architecture is intentionally simple — vanilla JS, no build step, no frameworks. Just add more files and `<script>` tags.

## License

MIT — Do whatever you want with it.
