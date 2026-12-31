# @adaptive-ds/excalidraw

A command-line tool and TypeScript library for drawings on a self-hosted
[ExcaliDash](https://github.com/ZimengXiong/ExcaliDash) server.

[![npm](https://img.shields.io/npm/v/%40adaptive-ds%2Fexcalidraw)](https://www.npmjs.com/package/@adaptive-ds/excalidraw)
[![license](https://img.shields.io/npm/l/%40adaptive-ds%2Fexcalidraw)](./LICENSE)

This is an unofficial project. It is not affiliated with Excalidraw or ExcaliDash. It does not work with
excalidraw.com. You need your own ExcaliDash server. It is tested with ExcaliDash **0.8.0**.

## What it does

It creates, reads, edits and deletes Excalidraw drawings through the ExcaliDash REST API, using an API key.
It also manages collections and downloads images.

```sh
echo '{"type":"rectangle","x":0,"y":0,"width":200,"height":100}' |
  excalidraw elements upsert <drawingId> --file -
```

## Install

The CLI needs [Bun](https://bun.sh) **1.5.0 or newer**. Its first line starts Bun with flags that keep files of the
current directory out of the CLI:

```
#!/usr/bin/env -S bun --config=/dev/null --no-env-file --no-install --tsconfig-override=/dev/null
```

This needs `env -S`, as in GNU coreutils and macOS. BusyBox (Alpine) lacks it, so install `coreutils` there. Windows is
not tested. Run the `excalidraw` command itself: `bun path/to/cli.js` skips the flags.

```sh
bun add -g @adaptive-ds/excalidraw
excalidraw --version
```

For use in a project, add the package and its peer dependencies:

```sh
bun add @adaptive-ds/excalidraw @adaptive-ds/result valibot
bunx excalidraw --help
```

## Quick start

**1. Create an API key.** In the ExcaliDash web UI, open the account menu (your name, bottom left) and select
**Settings**. In the **API Keys** section,
enter a name, pick the scopes and select **Create API Key**. Copy the key right away. It starts with `exd_` and is
shown only once. API keys exist only on servers with authentication enabled.

**2. Store the server and the key.**

```sh
excalidraw config set --profile work --base-url https://excalidraw.example.com
excalidraw auth set-key        # paste the key into the hidden prompt
excalidraw auth status
```

`auth set-key` also reads from a pipe: `excalidraw auth set-key < key.txt`. The key is never a command-line
argument. `auth status` only reads, so it cannot tell whether the key may write.

**3. Create a drawing.**

```sh
excalidraw drawings create --name "First drawing" --file - <<'JSON'
{
  "elements": [
    { "type": "rectangle", "x": 0, "y": 0, "width": 200, "height": 100 },
    { "type": "text", "x": 70, "y": 38, "text": "Hello" },
    { "type": "arrow", "x": 220, "y": 50, "width": 120, "height": 0 }
  ]
}
JSON
```

The command prints the metadata of the new drawing, including its `id`, `version` and `url`. Open the `url` in your
browser.

## Commands

| Command                                                                    | What it does                                  |
| -------------------------------------------------------------------------- | --------------------------------------------- |
| `config path`                                                              | Print where the configuration and keys are    |
| `config show`                                                              | Print the resolved settings and their sources |
| `config set --profile <name> --base-url <url> [--default]`                 | Create or change a profile                    |
| `config unset --profile <name>`                                            | Remove a profile and its stored key           |
| `auth set-key [--profile <name>]`                                          | Store an API key                              |
| `auth status`                                                              | Check the server and the key                  |
| `drawings list`                                                            | List drawings without their scenes            |
| `drawings get <drawingId>`                                                 | Print one drawing as stored                   |
| `drawings create [--name] [--collection] [--file]`                         | Create a drawing                              |
| `drawings update <drawingId> [--name] [--collection] [--file]`             | Rename, move or replace the scene             |
| `drawings delete <drawingId> [--permanent]`                                | Move to the trash, or delete for good         |
| `drawings restore <drawingId> [--collection]`                              | Take a drawing out of the trash               |
| `drawings duplicate <drawingId> [--name] [--collection]`                   | Copy a drawing including its images           |
| `drawings export <drawingId> [--output] [--overwrite] [--include-deleted]` | Export a `.excalidraw` file                   |
| `elements list <drawingId> [--include-deleted]`                            | List the elements of a drawing                |
| `elements upsert <drawingId> --file <path>`                                | Add elements or change them by id             |
| `elements remove <drawingId> <elementId>...`                               | Remove elements                               |
| `collections list`                                                         | List collections                              |
| `collections create <name>`                                                | Create a collection                           |
| `collections rename <collectionId> <name>`                                 | Rename a collection                           |
| `collections delete <collectionId>`                                        | Delete a collection and keep its drawings     |
| `files get <drawingId> <fileId> [--output] [--overwrite]`                  | Download an image                             |
| `health`                                                                   | Check that the server is up, without a key    |
| `version`                                                                  | Print the version                             |

`drawings list` accepts `--search <text>`, `--collection <id|unfiled|trash>`,
`--sort <name|createdAt|updatedAt>`, `--direction <asc|desc>`, `--limit <1-200>`, `--offset <n>` and `--all`.
`--all` fetches every page and cannot be combined with `--limit` or `--offset`. Without `--collection`, the trash
is left out.

`drawings create` and `drawings duplicate` print a `url` field, `<base URL>/editor/<id>`. `drawings export --output`
prints `{"path": ...}`; without `--output` the file goes to stdout. `collections list` also shows the built-in "Trash"
entry, with the id `trash`.

All commands that contact a server, and `config show`, accept `--base-url`, `--profile`, `--env-file` and
`--timeout <seconds>`. Without `--timeout`, reads wait 30 seconds and writes 5 minutes. A write that times out or gets a
`5xx` answer may have been applied, so check before you repeat it. `drawings create`, `update`, `duplicate`, `export` and
`elements upsert` accept `--allow-file-origin <origin>`. Run any
command with `--help` for details. Put `--` before an argument that starts with `-`.

## Editing drawings

### Sparse elements

You don't need to write complete Excalidraw elements. Each new element needs a `type`, such as `rectangle`,
`ellipse`, `diamond`, `text`, `arrow`, `line`, `freedraw`, `image` or `frame`. Give it `x`, `y`, `width` and
`height`. Missing values that the editor needs are filled in:

- `id`, `version`, `versionNonce`, `updated`, `seed` and the order key `index`
- every other default the editor would add on load: `opacity`, colors, stroke, fill, `angle`, `roughness`, groups and
  so on, and the fields of the type, such as `lineHeight` of text or the arrowheads of an `arrow`
- for text: `fontSize` 20, `fontFamily` 5 and an estimated size
- for `arrow`, `line` and `freedraw`: `points`, taken from `width` and `height`

An open editor takes elements over as they are, so incomplete ones would be invisible there. Values you give are kept;
only an `index` that contradicts the order of the elements is replaced. Images go into `files`, with an `image` element whose `fileId` is the key:

```json
{
  "elements": [{ "type": "image", "x": 0, "y": 0, "width": 100, "height": 100, "fileId": "logo" }],
  "files": { "logo": { "mimeType": "image/png", "dataURL": "data:image/png;base64,..." } }
}
```

### Images from other places

A scene can name images by URL. Only files of the configured server (`/api/files/<drawingId>/<fileId>`) are
downloaded. Any other URL is refused, so that a scene file cannot make the CLI read internal addresses and upload
the answer. This applies to `create`, `update`, `upsert`, `duplicate` and `export`; `export` warns and leaves the
image out instead of failing. To allow another origin, for example when the server stores images under a public S3
URL, pass `--allow-file-origin https://files.example.com` (repeatable), or the library option `remoteFileOrigins`.
Redirects of the server's own files, for example to S3 storage, are followed to any `http(s)` address without the
key. Redirects from an allowed origin must stay on allowed origins. A download must be an image of at most 100 MB.

Field types are checked before sending. The server empties links that are not `http(s)`, `mailto` or relative, and
rejects some `appState` values. The CLI prints a warning for these links and leaves out the rejected values with a
warning.

### Versions and conflicts

Replacing a whole scene needs the version it is based on:

```sh
excalidraw drawings get <drawingId>                                   # read "version"
excalidraw drawings update <drawingId> --file scene.excalidraw --version 4
```

If the drawing changed in the meantime, the command fails with the error code `conflict` and `currentVersion`. Read
the drawing again, apply your change and repeat. `--force` replaces the scene whatever its version is and discards
other changes: elements added meanwhile become `isDeleted`. If someone saves while it runs, it reads again and
repeats up to three times, then reports the conflict. Renaming and moving neither check nor raise the version.

The new scene is compared with the stored one, so that open editors take it: changed elements get a higher
`version`, stored elements that are missing from the file are kept as `isDeleted: true`, and unchanged elements stay
as they are. An open editor shows the change without a reload. If elements were added or removed, ExcaliDash 0.8.0
then saves the scene once itself, which raises the version of the drawing, so read `version` again before the next
replacement.

### Element edits

`elements upsert` takes one element, an array of elements or `{"elements":[...],"files":{}}`. An element with the
`id` of an existing one changes only the fields you give. Other elements are added. `appState` is ignored.

```sh
excalidraw elements list <drawingId>
echo '{"id":"<elementId>","x":300}' | excalidraw elements upsert <drawingId> --file -
excalidraw elements remove <drawingId> <elementId>
```

These commands manage element versions for you. If someone else saves at the same time, they read the drawing again
and retry up to three times. Removing an element also removes its bound text (listed as `boundTextIds` in the
result) and clears the bindings, frame and `boundElements` entries of other elements that point to it. Removed
elements stay stored with `isDeleted: true`, so that open editors drop them
too. `elements list` and `drawings export` hide them unless you pass `--include-deleted`.

### Trash and permanent deletion

`drawings delete` moves a drawing to the trash. `drawings restore` brings it back, to unfiled unless you pass
`--collection`. `drawings delete --permanent` deletes it for good. No command asks for confirmation.

## Configuration

Files are stored in `$XDG_CONFIG_HOME/excalidraw/`, or in `~/.config/excalidraw/` if `XDG_CONFIG_HOME` is unset or
empty:

- `config.json`: profiles with their base URLs, and the default profile
- `credentials/<profile>.json`: the API key and the origin it belongs to, readable only by you (mode `0600`)

The base URL is the URL of the site, for example `https://excalidraw.example.com`. A trailing `/api` is accepted.

| Variable              | Meaning                              |
| --------------------- | ------------------------------------ |
| `EXCALIDRAW_BASE_URL` | Server URL                           |
| `EXCALIDRAW_API_KEY`  | API key                              |
| `EXCALIDRAW_PROFILE`  | Profile to use                       |
| `XDG_CONFIG_HOME`     | Parent of the configuration directory |

Precedence, highest first:

1. Flags `--base-url` and `--profile`, or library options
2. Environment variables
3. The file given with `--env-file`, using the same variable names
4. `.env` in the current directory
5. The stored profile

Empty variables count as unset. There is no `--api-key` flag, because the key would end up in the shell history.
`config show` and `auth status` print each value with its source (`option`, `environment`, `envFile`, `dotEnv` or
`profile`) and mask the key.

From `.env` in the current directory the CLI takes only `EXCALIDRAW_BASE_URL`, `EXCALIDRAW_API_KEY` and
`EXCALIDRAW_PROFILE`. If any line of the file cannot be parsed, the CLI warns and ignores the whole file. `auth set-key`
follows its `EXCALIDRAW_PROFILE` too, and says so before asking for the key.

### Security

Treat the files of a directory you did not write as untrusted:

- The installed command does not let Bun load `bunfig.toml`, `.env*`, `tsconfig.json` or `jsconfig.json` from the
  current directory. They could run code inside the CLI or set proxy, TLS or debug variables that expose the key.
- A stored key is tied to the origin of its profile and is not sent anywhere else. If a flag, a variable, a `.env` file
  or a changed profile points to another origin, the command stops.
- A base URL from `.env` in the current directory is used only with a key from the same file or a stored key of the
  same origin. With a key from the environment or `--env-file`, the command stops.
- A key from `.env` is used instead of your stored key, and `EXCALIDRAW_PROFILE` there can select another of your
  profiles. Check `config show` if in doubt.
- Apart from that, a key given through the environment, an env file or the library option is **not** tied to a server.
- An `http` base URL sends the key unencrypted. Use `https`.

Use `auth set-key` to store your key.

### Several servers

```sh
excalidraw config set --profile home --base-url https://excalidraw.example.com
excalidraw auth set-key --profile home
excalidraw drawings list --profile home
```

The first profile becomes the default. `config set --default` changes it. `EXCALIDRAW_PROFILE` selects a profile
for a shell session.

## Library

The library returns a `Result` from
[`@adaptive-ds/result`](https://www.npmjs.com/package/@adaptive-ds/result) for failures instead of throwing.

```ts
import { excalidrawClientCreate } from "@adaptive-ds/excalidraw"

const client = excalidrawClientCreate({
  baseUrl: "https://excalidraw.example.com",
  apiKey: process.env.EXCALIDRAW_API_KEY,
})
if (!client.success) throw new Error(client.errorMessage)

const created = await client.data.drawings.create({
  name: "From code",
  scene: { elements: [{ type: "ellipse", x: 0, y: 0, width: 120, height: 80 }] },
})

if (!created.success) {
  console.error(created.code, created.errorMessage)
} else {
  const { id } = created.data.drawing
  const upserted = await client.data.elements.upsert(id, {
    elements: [{ type: "text", x: 40, y: 30, text: "Hi" }],
  })
  if (!upserted.success) console.error(upserted.code, upserted.errorMessage)
}
```

The client has `health`, `drawings`, `elements`, `collections` and `files`. `excalidrawDrawingUrl(baseUrl, id)` gives
the address of a drawing in the web UI. Errors have a `code`: `unauthorized`,
`forbidden`, `notFound`, `conflict`, `validation`, `rateLimited`, `server`, `network` or `invalidResponse`. They also
carry `statusCode`, and `currentVersion` for conflicts. The options `fetch`, `timeoutMs` (default 30 seconds
for reads, 5 minutes for writes) and `remoteFileOrigins` are optional.

The default `fetch` reuses no connection, because Bun otherwise repeats a `PUT` or `DELETE` whose connection drops. A
`fetch` of your own has to take care of that. Node ends a request after 5 minutes even with a longer `timeoutMs`.

To use the same configuration as the CLI, including stored keys (pass `dotEnvDirectory` to also read the `.env` file of
a directory, and `onWarning` to learn when it is ignored; without it no `.env` is read by this function, though Bun itself loads one into the `process.env` of your script):

```ts
import { excalidrawClientCreate } from "@adaptive-ds/excalidraw"
import { excalidrawConfigResolve } from "@adaptive-ds/excalidraw/config"

const config = await excalidrawConfigResolve({ profile: "work" })
if (config.success) {
  const client = excalidrawClientCreate(config.data)
  if (client.success) {
    const list = await client.data.drawings.list({ limit: 10 })
    if (list.success) console.log(list.data.drawings.map((drawing) => drawing.name))
  }
}
```

`@adaptive-ds/excalidraw/cli` exports the CLI application, to run commands from your own code.

## AI agents and scripts

- Results are JSON on stdout. `drawings export` without `--output` prints the file itself, which is JSON too.
- `files get` without `--output` writes raw image bytes. `--help`, `--version` and `version` print plain text.
- Errors are one line of JSON on stderr: `{"error":{"code":"...","message":"..."}}`, with `op` (the failing step),
  `statusCode` and `currentVersion` where they apply. Warnings are `{"warning":"..."}` lines on stderr.
- `code` is one of the library codes above, or `usage` (wrong arguments), `config` (settings or stored files), `input`
  (no usable key from the prompt or pipe), `io` (writing an output file) or `internal` (unexpected failure).
- The exit code is `0` on success and `1` on every failure.
- No command prompts for confirmation. Only `auth set-key` on a terminal asks for input.

## Limits

- API keys cannot use sharing, version history, the shape library, or server backup export and import, so these are
  not available.
- A key needs the scopes for what it does. A key without write scopes cannot change anything.
- There is no SVG or PNG rendering.
- The open ExcaliDash issue [#378](https://github.com/ZimengXiong/ExcaliDash/issues/378) reports, for 0.7, that an
  editor tab left open during a scene replacement can save the removed elements back without a conflict; our short
  test with an idle editor on 0.8.0 did not reproduce it.

## Development and release

Development needs a Bun version with `bun fmt`, `bun lint` and `bun check` (tested with 1.5.0).

```sh
bun install
bun run dev --help    # run the CLI from source
bun run test
bun run type-check
bun run lint
bun run format
bun run build         # clean dist/ and emit JavaScript and type declarations
bun run deploy        # preflight: format check, lint, type check, tests and build
```

### Release

The pushed `v*` tag starts the GitHub workflow `publish.yml`. It publishes to npm only if the tag matches the version
in `package.json`, and skips a version that is already on npm.

The first time:

1. Publish by hand. Provenance works only in CI, so turn it off:
   `bun run build && npm publish --access public --provenance=false`
2. On npmjs.com, add the trusted publisher: owner `david1gp`, repository `excalidraw`, workflow `publish.yml`,
   environment empty.
3. Run `bun run release`. Without earlier tags it tags the current version and creates its GitHub release.

After that, `bun run release [version]` is enough. A version has the form `1.2.3`. Without an argument, a `feat` commit raises the minor version and
anything else the patch version. The script needs `gh`, `git cliff` and `jq`, and stops unless it is on `main` with a
clean working tree and a new tag. It writes the version and changelog, runs the checks, commits, tags, pushes `main`
with that tag only and creates the GitHub release. If the push fails, it prints how to undo the local commit and tag.

## License

MIT © David Siewert. See [`LICENSE`](./LICENSE).
