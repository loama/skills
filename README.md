# Skills

Agent skills for Claude Code, Codex and other agents that read `SKILL.md` folders.

| Skill | What it does |
|---|---|
| [explainer-animations](explainer-animations/) | Procedural, frame-exact explainer animations in four looks: a 3D technical line drawing (the animejs.com exploded-view style), a realistic product render, low poly and paper-cutout stop motion. Captured to MP4 identically on any machine. |

## External

Skills by other authors, copied unchanged from their releases into `external/`.

| Skill | Source | What it does |
|---|---|---|
| [better-extract-taste](external/better-extract-taste/) | [qbeka/skills](https://github.com/qbeka/skills) v0.5.0, MIT | Turns a URL (or up to five sites, images and videos, blended by weight) into a measured breakdown of its design: tokens, type, layout, motion and a `SKILL.md` an agent can build from, plus a board of annotated crops of the real site. |

## Install

Clone the repo, link a skill into your agent's skills folder, then run `bun install` inside the skill folder:

```bash
git clone https://github.com/loama/skills ~/github/skills
ln -s ~/github/skills/explainer-animations ~/.claude/skills/explainer-animations
ln -s ~/github/skills/explainer-animations ~/.codex/skills/explainer-animations
```
