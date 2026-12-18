# What a design can tell you before traffic

A site can lose an order because the shopper cannot find a size, the size is unavailable or the price is too high. The same exit appears in all three cases. Start by naming the cause you suspect and a plausible rival. Identify a visible difference that could tell them apart.

## Decide which evidence fits

**Browser evidence** can rule out a path. Test the actual price, inventory, date, handoff and recovery on mobile. If the restaurant requires two diners and the calendar accepts one, the booking path has a provable defect. Passing the test says nothing about how many people want the table.

**Research elsewhere** can suggest what to test. Record how closely the audience, decision, intervention, comparison and endpoint match. A finding about apparel returns provides a reason to test room dimensions on a hotel page. It supplies no estimate of the change in bookings.

**Local behavior** can show where people stop. Traffic source, intent, season, stock, price and device can all change who reaches a screen. When measurement is authorized, randomly assign eligible visitors before the part that changes. Keep people in the analysis even if they leave immediately. Compare completed outcomes over the same period.

## Decisions supported by published work

### Make it possible to judge fit

In a [randomized apparel study](https://pubsonline.informs.org/doi/10.1287/msom.2017.0686), access to virtual fit information increased purchasing and reduced costs associated with returns and ordering several sizes. When a physical constraint matters, make it inspectable at the decision. For furniture, give assembled dimensions and the largest packed part. Try a doorway too narrow for delivery. Watch for fewer returns and for lost orders that could have worked.

### Choose credible proof

A [field experiment on public comments](https://pubsonline.informs.org/doi/10.1287/isre.2018.0832) found opposite effects at low and high comment volumes. No universal threshold follows. Use original product evidence where reviews are sparse. Do not invent endorsements or selectively hide negative ones. In an [Airbnb field experiment](https://doi.org/10.1287/mksc.2023.1439), incentives to review resulted in more reservations per listing but little evidence of additional nights or booking value. The intervention was a guest incentive. It cannot tell us where to position a testimonial.

### Reduce difficult comparisons

One [review of choice experiments](https://academic.oup.com/jcr/article-abstract/37/3/409/1827647) found an average effect close to zero. A [later analysis](https://chernev.com/wp-content/uploads/2017/02/ChoiceOverload_JCP_2015.pdf) identified circumstances including uncertainty and complexity. Ask an experienced buyer to find a specific option and a novice to explain the difference. If only the novice struggles, try a short comparison and leave the full list reachable.

### Count purchases after the first click

An [online photo retailer experiment, Table 4](https://faculty.marshall.usc.edu/jinchi-lv/publications/ISR-HMSLG21.pdf#page=19) added an optional prompt at entry. Registrations rose from 25.4% to 46.6%. Table 9 gives 5,061 purchases among 38,787 in the usual flow and 4,854 among 37,127 with the prompt within a day. That is a difference of about 0.026 percentage points, with no clear effect. Over longer observation they were 16.3% and 17.0%. This was a dismissible request. A mandatory account wall is a different experiment.

### Show commitments before collecting details

In a [cinema test, Table 1](https://docs.iza.org/dp13798.pdf#page=12) moving a fee to an unpriced footnote changed ticket selection from 45.67% to 51.03%. Immediate purchase rates were 33.97% and 33.71%. A [ticket marketplace experiment](https://faculty.haas.berkeley.edu/stadelis/AIP.pdf#page=8) found more purchases when fees appeared late. A short term sales metric can reward surprise. Keep the full cost visible in both versions. Test whether a breakdown helps visitors understand the total and monitor refunds, complaints and failed payments.

### Protect the arrival

[Vodafone](https://web.dev/case-studies/vodafone) reported 8% more sales in a test of visually equivalent pages with a 31% improvement in largest contentful paint. This is a company report with several performance changes. It cannot price a millisecond on your site. Load an appropriately sized still promptly, let motion start when ready and compare under constrained network conditions. Test clicks while large media are pending.

## What to do with a prediction

A [preprint on screenshot judgments](https://arxiv.org/abs/2608.07517) found much stronger agreement among models than with real outcomes. Its sample and judges constrain transfer. Use independent reviewers to localize confusion and evaluate craft. A unanimous preference is not a forecast of orders. When two acceptable options compete, write the assumptions, select the safer reversible choice and specify the observation that would change your mind.

Use [outcome planning](outcomes.md) to define the primary outcome, time window, denominator, minimum useful difference and guardrails. Before interpreting a future experiment, check [assignment imbalances](https://www.microsoft.com/en-us/research/publication/diagnosing-sample-ratio-mismatch-in-online-controlled-experiments-a-taxonomy-and-rules-of-thumb-for-practitioners/), lost events and duplicates. If there are too few outcomes, report uncertainty. Never ship an invented lift.

## A calibration exercise

Three model reviewers independently forecast which version in 40 published [donation experiments](https://www.nextafter.com/all-experiments/) had the higher observed rate. They saw anonymous summaries. Their averaged forecasts were correct on 22. Of the 32 unanimous directions, 15 were wrong. The proposed change had the higher rate in 28 cases. Some differences were tiny and we had no raw records. The cases came from one public archive. This exercise cannot establish model accuracy in other sectors.

Use reviews to find a claim someone might misunderstand, a missing comparison or an action that can fail. Try to reproduce it. A preference vote alone should never justify a revenue forecast.
