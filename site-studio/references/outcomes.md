# What should improve?

Name the smallest valuable result a visitor would recognize. Use the downstream outcome when it can be observed. Keep a separate diagnostic for each step where the design could lose someone.

| Visitor need | Show before asking | Primary outcome | Watch for |
| --- | --- | --- | --- |
| Buy an item | Fit, actual variants, delivered price and timing | Paid order | Returns and cancellations |
| Hire a service | Scope, constraints, examples, what happens next | Qualified inquiry accepted | Poor fit and no shows |
| Try a tool | A real input and useful output, limits and price | First successful use | Immediate abandonment |
| Attend an event | Local date, nearest town, access, seats and total | Confirmed reservation | Refunds or missed visits |
| Find an answer | Answer, exceptions, source and update date | Correct answer on a realistic task | Confident errors |
| Choose an artist | Relevant work, role and availability | Suitable commission inquiry | Mismatched expectations |
| Support a cause | What funds do and whether payment repeats | Confirmed informed donation | Charge disputes |

## Put the deciding constraint in reach

Pretend someone is about to leave. Finish the sentence "I would do this if I knew ..." with the most likely missing fact. When two constraints depend on each other, show both. A delivery estimate that begins only after approval leaves the buyer guessing how long approval takes. State where the clock starts and stops. A sample price needs quantity, format, inclusions and any known extra costs. If the business has no verified estimate, explain how to obtain one. Do not invent a number to satisfy a reviewer.

## Plan an honest comparison

Write the hypothesis before the variant. Example, showing the total beside the selected session could reduce late exits. Count each eligible visitor with a confirmed booking within seven days once, divided by all eligible visitors assigned to that version. Track cancellations separately. Seven days is an example, choose a window that fits the decision.

For a whole site, count people who never start the flow too. For a form diagnostic, divide completed attempts by genuine starts including failures. Do not mix units. For information tasks, test whether participants can give the correct answer without hints. A short visit may be a success.

With permission and sufficient traffic, use stable random assignment before exposure. Define eligibility, success, guardrails, minimum useful effect, sample size, observation window and stopping rule in advance. Validate assignment counts and event delivery. Record the authoritative success once, including across reloads. Avoid sensitive fields. Compare absolute rates, difference and uncertainty after outcomes mature. Check harms before recommending rollout. If groups are imbalanced unexpectedly, tracking fails or uncertainty spans meaningful loss and gain, report the limitation.

With little traffic, watch representative people try the task without coaching. Record where they hesitate, what they expect and whether they finish. Without people, use browser checks and independent critique to find defects. Neither estimates business lift.

## Evidence that changes a decision

* [GOV.UK on completion](https://www.gov.uk/service-manual/measuring-success/measuring-completion-rate) defines the start and end of a transaction. Draw the boundary before comparing versions.
* [GOV.UK on form structure](https://www.gov.uk/service-manual/design/form-structure) asks why each question is needed. Remove questions nobody acts on. Check difficult eligibility rules early.
* [A ticket marketplace experiment](https://faculty.haas.berkeley.edu/stadelis/AIP.pdf) found that buyers purchased less when they saw fees earlier. A higher purchase count can reward confusion. Protect informed choice even at a cost.
* [Microsoft on allocation errors](https://www.microsoft.com/en-us/research/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/) explains how missing observations can reverse a result. Investigate discrepancies before trusting a winner.
