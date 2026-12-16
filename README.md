# Skills

Agent skills for Claude Code, Codex and other agents that read `SKILL.md` folders.

| Skill | What it does |
|---|---|
| [audience-panel](audience-panel/) | Runs a website past a panel of the people it is for (data engineer, data scientist, procurement, CEO, CTO, an outsider), each a separate subagent. Gates on: everyone can say what the company does, scores of 8+ on clarity, excitement, beauty and trust, and zero verified flaws. |
| [explainer-animations](explainer-animations/) | Procedural, frame-exact explainer animations in four looks: a 3D technical line drawing (the animejs.com exploded-view style), a realistic product render, low poly and paper-cutout stop motion. Captured to MP4 identically on any machine. |
| [site-studio](site-studio/) | Builds and tests websites from a short brief. Customers can compare visual directions, choose what matters and revise their decision while research continues. |

## External

Skills by other authors, copied unchanged from their releases into `external/` with their licenses.

| Skill | Source | What it does |
|---|---|---|
| [better-extract-taste](external/better-extract-taste/) | [qbeka/skills](https://github.com/qbeka/skills) v0.5.0, MIT | Turns a URL (or up to five sites, images and videos, blended by weight) into a measured breakdown of its design: tokens, type, layout, motion and a `SKILL.md` an agent can build from, plus a board of annotated crops of the real site. |
| [thomas-blender-blockout](external/thomas-blender-blockout/) | Thomas Lundström's Claude and Blender setup (Higgsfield blog post), MIT | Blocks a shot or sequence in the open Blender through the Blender Lab MCP: striped pills for people, real lenses, designed camera moves and vehicles, then renders a reference video and a prompt skeleton for a video model. |
| [shotlist-director-thomas](external/shotlist-director-thomas/) | Thomas Lundström's Claude and Blender setup (Higgsfield blog post), MIT | Turns a script, treatment or blockout video into a director's shotlist of Seedance prompts, as one editable HTML document. |
| [image-prompt-helper](external/image-prompt-helper/) | Thomas Lundström's Claude and Blender setup (Higgsfield blog post), MIT | Turns an image or a short idea into a production-ready image prompt. |

## Install

Clone the repo and link the skill into your agent's skills folder. Run `bun install` inside a skill folder only if it contains a `package.json` file.

```bash
git clone https://github.com/loama/skills ~/github/skills
ln -s ~/github/skills/explainer-animations ~/.claude/skills/explainer-animations
ln -s ~/github/skills/explainer-animations ~/.codex/skills/explainer-animations
```
