# Review the experience

## Walk it

Run the site. Inspect the initial viewport, a later decision, and the result with loaded assets at phone and desktop sizes. Include a narrow width, a breakpoint between them, zoom and reduced motion. Look for clipped content, jumping type, broken imagery, unreadable overlays, trapped focus, missed touches and errors in the browser. Review the rendered result as well as the DOM.

Start fresh. Follow each visible primary action and menu destination. Complete the task with realistic data in a safe environment. Change a choice, try invalid input, recover and check the result matches the last choice. Use touch and keyboard. Try back, reload and repeat submission where relevant. Look for costs, consent and stale selections. Never trigger a real commitment for a test.

Block delivery claims for broken primary actions, misleading information, exclusion from the core task or a fake success. State the actual boundary if a service is missing.

## Check the promise against the receipt

Trace one distinctive choice through every step. If a buyer selected green ink, the form, review and downloaded file must all say green. Inspect the actual file or saved record. Repeat with a correction and verify the old value is gone. If a visitor can only prepare a draft, label that action before the first field. Explain how to complete the remaining step and use a verified destination when available. Never let a successful local export imply a sent request.

**Compare the advertisement with a returning visitor's draft.** In a print shop, an £80 example reopened the buyer’s earlier £200 estimate. The arithmetic was correct. Show the restored quantity, format and stock beside the total. Give the visitor a clear way to retrieve the advertised example without losing their work by accident. Change just the stock. Check the paper description, new total and actual file. Keep the option and download button still when Reset or the saved message appears.

Compare two quantities at the same point in the price calculation. One bottle cost €38 plus €5 delivery. Two cost €72 delivered. Showing the delivered totals of €43 and €72 together made the difference explicit. If the person orders two, check that the image, quantity, fee, charge and receipt all describe two.

## Try a reasonable request that fails

Test the moment the customer's first choice cannot work. Add a distant fourth city, fill the last appointment, or select a format that needs extra information. A competent product should explain which constraint failed, show what an alternative costs and let the visitor correct it without losing their other choices. Show whose time, money or effort changes. Never silently loosen a constraint or count an exception as success. Check that the live announcement matches the visible recovery.

On a phone, measure the space between adjacent choices. A full day can fit in a chart while two valid start times sit only a few pixels apart. Offer discrete targets and keep the chart for context. Try a short drag forward and back, a page scroll, a tap and keyboard input. Read the actual export for both the ordinary case and a deliberate exception.

## Ask for a decision

With authorized judges use separate fresh contexts. Otherwise perform these passes yourself and label them as self review. Give each judge the same unlabelled first view, then the task and later states. Hide the rationale, expected answer and which version is newer. Ask what is visible before giving the task. Use a scenario, never a hint naming the control.

* Visitor. What is on offer, who is it for, what would you do first and what would you expect to happen? Try it. Where did you pause?
* Skeptic. What evidence would you need before committing? Locate the biggest uncertainty, cost or trust problem.
* Art director. What specific detail would stay in memory? Where does the work turn generic? Compare compact and wide compositions, typography, asset quality and the final interaction.

Ask each reviewer whether they would proceed, hesitate or leave. Require one observed example, the consequence, a fix and something to protect. Give a judge the working page or a short recording for motion review. Ask what changed, what stayed put, whether an action had to wait and where reading was interrupted. Screenshots cannot verify behavior. Reproduce findings before changing code.

## Decide

Prefer valid outcome data for the stated goal, subject to safety, honesty and access. Without it, rank verified completion and informed choice first, then clarity and trust, then distinctiveness and craft. Require both a usable path and a memorable, well executed idea. Do not let a high average conceal a failure.

Save the best version. Fix the largest verified obstacle, then the weakest visual moment. Test again under the same conditions. For a close call, run each judging role twice in fresh contexts with the order reversed and the versions anonymous. Ask for the strongest reason to prefer each version. Count a preference only if it survives both orders. Reserve a fresh visitor scenario for the final check. Treat inconsistent choices as unresolved. Keep the stronger work. Stop when the task passes and no specific material improvement remains, or the agreed budget ends. If two alternatives fail to help, report the remaining issue and what evidence would settle it.

## Repeatable browser evidence

Use an existing project test or browser when available. Install the optional Playwright tools from the skill folder with `bun install --frozen-lockfile`. Run the following from the project. Use a new output directory for each run. A local file path also works.

```sh
bun "$SKILL_DIR/scripts/inspect.ts" http://localhost:3000 ./review01
```

Set `SKILL_DIR` to this skill folder. If needed, run `bunx playwright install chromium webkit` from that folder. The script visits the page at four widths, uses reduced motion at 320 pixels, and saves two opening screenshots at double density. Read the report for layout, image, request and script failures. Set CHROME_BIN or WEBKIT_EXECUTABLE for an existing compatible browser. The tools serialize image loading for inspection. Run performance tests separately in a normal browser. Investigate flags. A clean run says nothing about whether a person can finish.

The report includes the visible type settings, root scroll behavior, motion preference and a sample of running animations. The script waits up to 1900 ms for finite animations before capturing a state. Compare an early view and a settled view with [reference-study.ts](../scripts/reference-study.ts). A count cannot tell you whether the motion felt right. Watch the page and test the same interaction with motion reduced at the same width.

For a repeatable safe task, import `inspect` in a local Bun test. Pass a URL, a fresh output directory and an async function. The function runs in each viewport. Adapt this example to the actual site. Assert the visible outcome and changed data. Use a test backend for transactions. The script captures two additional result screens. In the example, adjust the import to point to the installed script. Keep captures and logs containing private content local.

```ts
import { inspect } from "./scripts/inspect.ts";

await inspect("http://localhost:3000", "./review02", async (page, device) => {
  const search = page.getByRole("searchbox");
  await search.fill("ceramics");
  const submit = page.getByRole("button", { name: "Search", exact: true });
  if (device === "wide") await submit.press("Enter");
  else await submit.tap();
  await page.getByRole("heading", { name: "Ceramics classes" }).waitFor();
});
```

## Inspect a control on a phone

Use the real site. Bring the hardest field into view in both WebKit and Chromium. Inspect the label, placeholder, initial value, selected value, focus ring, clear action, error and correction. A browser can accept a programmatic value while the visible control is clipped, misleading or too small to tap. Test the actual pointer targets too.

```sh
bunx playwright install chromium webkit
bun "$SKILL_DIR/scripts/controls.ts" ./index.html '#arrival' ./field01
```

Replace the selector with a single visible control. The script saves four screenshots and field measurements at 320 and 390 CSS pixels in two locales. For an existing WebKit installation, set `WEBKIT_EXECUTABLE` to its launcher. To open a dialog first, import `controls` and pass a fourth argument, an async function that takes the Playwright page and performs the safe setup. Keep private captures local.

Treat flags as questions. Inspect a compact hit area, editable text under 16 px, unexpected horizontal scrolling or a narrow localized date. Measure the rendered box even if the CSS specifies a minimum. Test short screens, month rollover, unavailable days, past times, the venue time zone, clearing an optional date, keyboard cancellation and focus return. Read the downloaded file after a correction. For a schedule spanning a clock change, verify the expected UTC instant.

For a long list of product options, try a [custom menu with a real form value](#make-a-custom-choice-feel-trustworthy). Retain native behavior for device tasks and as a fallback. If the visitor needs availability before committing to a date, show it while choosing. Check [Baymard's date picker examples](https://baymard.com/ecommerce-design-examples/date-picker) and [W3C's calendar dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) for interaction questions. Test with assistive technology where available. Emulated mobile layouts do not establish physical keyboard or system picker behavior. Say which devices actually ran the page.

## Check beyond the happy path

Open a deep link with fresh storage. Check the real consent banner, fallback type, a delayed hero asset and any sticky action. Zoom to 200 percent, then check reflow at 320 CSS pixels. The [WCAG 2.2 criteria](https://www.w3.org/TR/WCAG22/) cover contrast, target size, keyboard use and unobscured focus. For ordinary text aim for at least 4.5 to 1 contrast. Check each state and background. Include labels and error announcements in a screen reader pass when available. Automated checks alone cannot certify conformance.

On a live site use [Core Web Vitals](https://web.dev/articles/vitals) at the 75th percentile by device class. Aim for LCP at or below 2.5 seconds, INP at or below 200 milliseconds and CLS at or below 0.1. Use local traces to diagnose late media discovery, long handlers and missing reserved space. Report field results separately.

## Make a custom choice feel trustworthy

For a custom menu use a branded menu built on a tested accessible primitive in the project. Give options relevant information such as paper dimensions, intervals or availability. Keep a real form value and a usable fallback. Follow the [W3C select only combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/) or an equivalent tested pattern. Use direct buttons for a short visible set.

1. Supply a label, current value and expanded state. Distinguish highlighted from committed. Test arrows, Home, End, typing, Escape, Tab, Enter, outside taps and return focus. Reflect programmatic changes and reset in both directions. Test disabled and empty states.
2. Position within the visible viewport. Flip toward free space and scroll the active option into view. Test a list of forty choices, the longest label, short landscape, the keyboard and a scrolled dialog. Check stacking, focus and touch on the first and last item.
3. Tap the text and the icon separately in mobile WebKit. Replacing a pressed text node during focus can lose the click. Keep the target stable. Verify one tap opens it and one selection updates the real result and any export.
4. Check the calendar against the venue's local time, closed dates, midnight, daylight changes and months with six rows. Keep a clear action for optional dates. Make direct slots easy to tap and group long lists by time of day.

Where the implementation uses a button and listbox, try the [menu test](../scripts/menu.ts) with the trigger selector, real form field, option name and expected value. Inspect its assumptions first. Import [verifyDownload](../scripts/receipt.ts) in a Playwright flow to check the actual text, image dimensions or audio duration of an export. Inspect the content as well.

For the menu test start with an enabled next option. The script checks visible listbox geometry, active focus or aria activedescendant movement, cancellation, focus return and an actual selection. A named field must belong to the intended form. Check the logged form and field names, then the actual request. If no form binding exists, the script can only check the control value. Adapt for multiple selections.

A text search finds “€12” inside “€120”. Use a parsed field assertion for amounts, dates and selections. Adapt to the real export format. For a JSON receipt use an assertion that throws on a mismatch.

```ts
import assert from "node:assert/strict"
import {verifyDownload} from "./scripts/receipt"
await verifyDownload(page, () => page.getByText("Save receipt").click(), {
  kind: "text",
  check: text => {
    const row = JSON.parse(text)
    assert.deepEqual([row.variant, row.totalMinor, row.currency], ["Moss", 1200, "EUR"])
  }
})
```

Use the includes and excludes options only for literal copy. They cannot distinguish a selected colour from a suggested alternative. A valid PNG header or audio duration still needs a visual or listening check.
