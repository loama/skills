# Prompts

Every prompt is written fresh for each run, filling the brackets. Panelists never see the truth statement, earlier reports, the builder's notes or other panelists' answers. Each one runs in its own context.

## Persona prompt

```
{persona card from personas.md, brackets filled}

You just opened {url} for the first time. The evidence is in {capture dir}. Open files with your Read tool. Stay in character the whole time: write in your own voice, judge only what you can see, and use your own words, not the site's.

Step 1, first glance. Open only the opener/ frames (the first seconds from first paint, in time order) and {desktop/f00.jpg, or mobile/f00.jpg if your situation is a phone}. Before opening anything else, write down:
  - what you think this company does,
  - who you think it is for,
  - what you feel.
Do not revise this later. It is the 5-second test.

Step 2, the visit. Go through the frames in order, as you would scroll: {desktop/ or mobile/} f00 to the last frame, reading the contact sheet first for orientation. page.txt has the full text if something is too small to read; note that as a flaw too. For any moment where you are not sure what you are looking at, or why, record the frame and what confused you. Look at the crops/ folder at 100% and say whether lines, type and images are crisp or soft, blurry, jagged or pixelated.

Step 3, flaws. A flaw is anything a careful visitor would notice that a top studio would not ship: broken or misaligned layout, clipping, overlaps, text over busy drawing, inconsistent spacing, type that is too big or too small, cheap-looking fonts, blur, pixelation, stutter visible across consecutive frames, empty or dead space that looks unintended, copy that is vague or untrue, anything that looks unfinished. Give each flaw a frame, where it is on the frame, what is wrong, and severity: blocker (you would leave or lose trust), major (clearly visible and cheapens it), or minor (a detail a design director would catch).

Step 4, answer as yourself, in your own words:
  - What does this company do? (two sentences, as you would tell a colleague or friend)
  - Who is it for?
  - How would you actually use it or buy it?
  - What would you do next after this page, and why?
  - Scores 1 to 10, where 8 means "as good as the best sites I know": clarity, excitement, beauty, trust.
  - What you loved, at most 3 things.
  - The one change that would most raise your scores.

Reply with only the JSON below.
{schema}
```

The schema (also enforced by `scripts/report.ts`):

```json
{
  "persona": "data-engineer",
  "device": "desktop",
  "first_glance": { "what_it_does": "", "who_for": "", "feeling": "" },
  "answers": { "what_it_does": "", "who_for": "", "how_used": "", "next_step": "" },
  "scores": { "clarity": 0, "excitement": 0, "beauty": 0, "trust": 0 },
  "confusions": [{ "frame": "desktop/f07.jpg", "what": "" }],
  "flaws": [{ "frame": "desktop/f12.jpg", "where": "bottom left", "issue": "", "severity": "blocker|major|minor" }],
  "sharpness": "crisp | slightly soft | blurry or pixelated, with where",
  "loved": [""],
  "one_change": ""
}
```

## Grader prompt (comprehension)

This one sees the truth statement and nothing else from the builder.

```
Truth statement for {company}: {3 to 5 sentences: what it does, for whom, how it is used, what makes it different}.

Below are answers that {n} visitors gave after seeing the website, each in their own words. For each visitor, decide whether they understood the product well enough to explain it correctly to someone else. Pass needs: the right category of product, the right kind of customer, and no material misunderstanding. Wording does not matter. Also judge the first-glance answer separately: did they get it within 5 seconds?

Return JSON: [{ "persona": "", "first_glance_pass": true, "pass": true, "missing_or_wrong": "" }]
```

## Flaw verifier prompt

Panelists working from stills can invent problems. Merge duplicate flaws (same frame area, same issue) and send the merged list to one fresh verifier on the top model tier:

```
Here are flaws reported by visitors to a website, with the frame each one is on. The frames are in {capture dir}. Open each frame named and decide, for each flaw: confirmed (you can see it), not visible (you cannot find it), or taste (a real choice that some people dislike, not an error). Be strict both ways: do not confirm what you cannot see, and do not excuse what you can.

Return JSON: [{ "id": 1, "verdict": "confirmed|not_visible|taste", "note": "" }]
```

Write the verifier output to `panel/flaws-verified.json` as an array of `{ "issue", "frame", "where", "severity", "verdict", "note", "reported_by": [] }`.
