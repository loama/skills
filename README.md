# Skills

Agent skills for Claude Code, Codex and other agents that read `SKILL.md` folders.

| Skill | What it does |
|---|---|
| [audience-panel](audience-panel/) | Runs a website past a panel of the people it is for (data engineer, data scientist, procurement, CEO, CTO, an outsider), each a separate subagent. Gates on: everyone can say what the company does, scores of 8+ on clarity, excitement, beauty and trust, and zero verified flaws. |
| [explainer-animations](explainer-animations/) | Procedural, frame-exact explainer animations in four looks: a 3D technical line drawing (the animejs.com exploded-view style), a realistic product render, low poly and paper-cutout stop motion. Captured to MP4 identically on any machine. |
| [imprint-labels](imprint-labels/) | Keeps labels and small print sharp and identical on products in AI video: generate the product blank, track its face, print the same artwork in every frame with a GLSL shader. Method and shader by [gokayfem](https://github.com/gokayfem/imprint-glsl), cloned at setup. |
| [muse-video-real](muse-video-real/) | Direct and check realistic Meta Muse Video 2 clips with timed action, natural speech and camera direction. |
| [site-studio](site-studio/) | Builds and tests websites from a short brief. Customers can compare visual directions, choose what matters and revise their decision while research continues. |
| [spatial-interaction-design](spatial-interaction-design/) | Designs and reviews spatial controls, motion, feedback and recovery with examples from 21 Enrico Tartarotti videos. |
| [video-generation](video-generation/) | Plans and generates shots around the edit. Includes 22 editing examples and a Bun tool for trimming clips, placing graphics and mixing sound. |

## External

Skills by other authors, copied unchanged from their releases into `external/` with their licenses.

| Skill | Source | What it does |
|---|---|---|
| [better-extract-taste](external/better-extract-taste/) | [qbeka/skills](https://github.com/qbeka/skills) v0.5.0, MIT | Turns a URL (or up to five sites, images and videos, blended by weight) into a measured breakdown of its design: tokens, type, layout, motion and a `SKILL.md` an agent can build from, plus a board of annotated crops of the real site. |
| [thomas-blender-blockout](external/thomas-blender-blockout/) | Thomas Lundström's Claude and Blender setup (Higgsfield blog post), MIT | Blocks a shot or sequence in the open Blender through the Blender Lab MCP: striped pills for people, real lenses, designed camera moves and vehicles, then renders a reference video and a prompt skeleton for a video model. |
| [shotlist-director-thomas](external/shotlist-director-thomas/) | Thomas Lundström's Claude and Blender setup (Higgsfield blog post), MIT | Turns a script, treatment or blockout video into a director's shotlist of Seedance prompts, as one editable HTML document. |
| [image-prompt-helper](external/image-prompt-helper/) | Thomas Lundström's Claude and Blender setup (Higgsfield blog post), MIT | Turns an image or a short idea into a production-ready image prompt. |
| [claude-blender-setup-guide](external/claude-blender-setup-guide/) | Thomas Lundström's Claude and Blender setup (Higgsfield blog post), MIT | His setup guide (PDF, unchanged) plus `WORKFLOW.md`, our edit of its workflow page that adds a GPT-6.3 Astra review of the blockout render and of every Seedance draft. |

## Install

Clone the repo and link the skill into your agent's skills folder. Run `bun install` inside a skill folder only if it contains a `package.json` file.

```bash
git clone https://github.com/loama/skills ~/github/skills
mkdir -p ~/.claude/skills ~/.codex/skills ~/.agents/skills
ln -s ~/github/skills/muse-video-real ~/.claude/skills/muse-video-real
ln -s ~/github/skills/muse-video-real ~/.codex/skills/muse-video-real
ln -s ~/github/skills/muse-video-real ~/.agents/skills/muse-video-real

ln -s ~/github/skills/explainer-animations ~/.claude/skills/explainer-animations
ln -s ~/github/skills/explainer-animations ~/.codex/skills/explainer-animations
(cd ~/github/skills/explainer-animations && bun install)

ln -s ~/github/skills/imprint-labels ~/.claude/skills/imprint-labels
ln -s ~/github/skills/imprint-labels ~/.codex/skills/imprint-labels
ln -s ~/github/skills/imprint-labels ~/.agents/skills/imprint-labels
sh ~/github/skills/imprint-labels/scripts/setup.sh   # clones gokayfem/imprint-glsl, needs ffmpeg and Python 3.12

ln -s ~/github/skills/audience-panel ~/.claude/skills/audience-panel
ln -s ~/github/skills/audience-panel ~/.codex/skills/audience-panel
ln -s ~/github/skills/audience-panel ~/.agents/skills/audience-panel
(cd ~/github/skills/audience-panel && bun install)

ln -s ~/github/skills/site-studio ~/.claude/skills/site-studio
ln -s ~/github/skills/site-studio ~/.codex/skills/site-studio
ln -s ~/github/skills/site-studio ~/.agents/skills/site-studio
(cd ~/github/skills/site-studio && bun install)

ln -s ~/github/skills/spatial-interaction-design ~/.claude/skills/spatial-interaction-design
ln -s ~/github/skills/spatial-interaction-design ~/.codex/skills/spatial-interaction-design
ln -s ~/github/skills/spatial-interaction-design ~/.agents/skills/spatial-interaction-design

ln -s ~/github/skills/video-generation ~/.claude/skills/video-generation
ln -s ~/github/skills/video-generation ~/.codex/skills/video-generation
ln -s ~/github/skills/video-generation ~/.agents/skills/video-generation
```
