# AIRunner Art

`site/` is the launch-candidate static front page for `airunner.art`, using
the Capsize visual system. The owner confirmed no site currently serves that
domain.

`client/` is the real application: the canvas editor, art generation, and
model/asset browsing UI, carved out of the AIRunner framework client into
its own product tree (plan phase 3b, issue #257). It builds the same way
`projects/uwuchat/client/` does — set `AIRUNNER_PROJECT=airunner-art` and
the client build roots at this tree's own `App.tsx`
(`client/vite-plugin-project-root.ts`). See the root `CLAUDE.md`'s
"Framework / Project Separation" section for how framework vs. project
code is split.

This is a public-facing product asset, not a change to the framework or an
UwUchat override. No authentication or generation service is exposed by the
static front page. Public access is explicitly marked in development. Keep
the front page separate from the running application until the dedicated
deployment and routing are agreed.

Refresh `site/assets/capsize/` from
`../capsize-online/scripts/sync-brand.sh` (relative to the repository root's
parent). No assets depend on another live Capsize origin.

Local design preview: http://127.0.0.1:4174/review/art/
The owner approved launch on 2026-09-14. This static front page is served at
https://airunner.art/ by the isolated Capsize public-site service on Hetzner.
Public access to the image generator remains in development.
