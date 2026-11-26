# CampusFest Chennai: growth strategy and research notes

Prepared for Prem R. Challenge A: Attendee Growth. Assignment due 28 November 2026.

## 1. What is sourced, and what is assumed?

The supplied workbook describes a fictional CampusFest held on 12–13 April 2025. All people and campaign records are synthetic. They are used as historical calibration and as the original test dataset. They are not evidence that a real Chennai campaign achieved these results.

The new plan is a separate simulation for CampusFest Chennai on Saturday–Sunday, 13–14 February 2027. Its 45-day campaign runs from 30 December 2026 through 12 February 2027. These dates are planning assumptions. The project claims no affiliation with IIT Madras or any other named college, and no venue or partnership is booked.

Chennai is the chosen Tier 1 city because a college-and-club outreach plan has concrete local access routes to investigate. CEG publicly lists its Arts Society and Tech Forum; Loyola lists performing-arts, debating/quiz and photography clubs; MCC describes student-led associations with staff advisers. These form a proposed outreach shortlist, not confirmed partners. The district college directory and the official Saarang 2026 announcement provide further context for an established inter-college festival ecosystem. None of these sources establishes access, consent, audience size or conversion for this project.

The student proposition is a hypothesis: a useful programme, a known group and a clear arrival plan may help turn interest into attendance. The workbook has no student interviews, programme-preference fields or explanations for nonattendance. Validate the offer with prospective students and club captains before paid outreach; do not present the hypothesis as a measured cause.

### Primary research sources

- [Chennai District: Colleges/Universities](https://chennai.nic.in/public-utility-category/colleges/) — The district government directory lists Chennai institutions including Anna University in Guindy and University of Madras in Chepauk. Supports a concrete local college-outreach starting point. Does not establish our audience size, partnership access or conversion. Accessed 26 November 2026.
- [PIB: Saarang returns to IIT Madras from 8–12 Jan 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2211817&lang=1&reg=6) — The official release describes a Chennai student-run cultural festival with inter-college competitions and a revived college championship. Supports the relevance of clubs, college teams and group attendance in Chennai. Its expected footfall is not used as unique people or as an attainable audience for this project. Accessed 26 November 2026.
- [IIT Madras: Campus Festivals](https://www.iitm.ac.in/campus-life/campus-festivals) — IIT Madras describes both Shaastra and Saarang as student festival ecosystems with competitions and workshops. Context for audience interests only. No affiliation with IIT Madras is claimed. Accessed 26 November 2026.

- [CEG: Clubs and Societies](https://ceg.annauniv.edu/clubs.html) — Lists the Arts Society, CEG Tech Forum and faculty-guided student organisations. Supports specific club and faculty-adviser routes to approach. It does not establish a partnership, current member count or permission to contact students. Page undated; accessed 26 November 2026.
- [Loyola College: Clubs](https://www.loyolacollege.edu/clubs/home) — Lists the Loyola Club of Performing Arts, debating/quiz societies and Photography Club. Supports a proposed shortlist based on programme relevance, not a claim of available members. Page undated; accessed 26 November 2026.
- [MCC: College Union Society](https://mcc.edu.in/college-union-society/) — Describes student office-bearers, staff advisers and inter-collegiate activities. Supports a permission route through associations and their advisers. No agreement or access is claimed. Page undated; accessed 26 November 2026.

The Saarang release contains an expected multi-day footfall figure. It is deliberately not used in the model: footfall is not necessarily distinct visitors, the event has its own brand and programme, and its audience is not automatically available to a new festival.

## 2. Historical baseline and definitions

All final baseline numbers below use end-of-day 20 April 2025 in Asia/Kolkata. Exact repeated source IDs are deduplicated. Identity joins use IDs rather than display names.

| Measure | Historical result |
| --- | ---: |
| Identified external people, including eventual walk-ins | 3,625 |
| Campaign-attributed identified people | 3,500 |
| Distinct external registrants | 2,800 |
| Latest confirmed external registrants | 2,500 |
| Registered external attendees | 1,925 |
| Unregistered external walk-ins | 125 |
| Distinct verified external visitors | 2,050 |
| Revised attendance target | 2,200 |
| Net marketing spend | ₹274,000 |
| Revised marketing budget | ₹300,000 |

The linked campaign funnel is 3,500 identified people → 2,800 registrants → 1,925 attendees. Identification-to-registration conversion is 80%. Registration-to-attendance conversion is 68.75%. Walk-ins are added separately; using 2,050/2,800 as the show-up rate would mix populations.

The final blended spend per external visitor is ₹274,000/2,050 = ₹133.66. Spend per campaign-attributed attendee is ₹274,000/1,925 = ₹142.34. These measures answer different questions and must have different labels.

| Campaign | Net spend | Registrants | Attendees | Show-up rate | Spend/attendee |
| --- | ---: | ---: | ---: | ---: | ---: |
| Student Referrals | ₹19,000 | 350 | 275 | 78.6% | ₹69.09 |
| Organic Search | ₹14,000 | 250 | 195 | 78.0% | ₹71.79 |
| College Partnerships | ₹31,000 | 450 | 385 | 85.6% | ₹80.52 |
| Community Groups | ₹16,000 | 200 | 165 | 82.5% | ₹96.97 |
| Campus Ambassadors | ₹42,000 | 520 | 390 | 75.0% | ₹107.69 |
| Paid Social | ₹93,000 | 680 | 340 | 50.0% | ₹273.53 |
| Creator Partners | ₹59,000 | 350 | 175 | 50.0% | ₹337.14 |

Paid Social and Creator Partners used ₹152,000, or 55.5% of net spend, for 515 attendees, or 26.8% of campaign-attributed attendees. Their registrant show-up rates were 50%. The plan therefore tests a different mix rather than maximizing registrations irrespective of attendance.

The retained channels produced 1,410 attendees from 1,770 registrants: **1,410 / 1,770 = 79.66%**, shown as 79.7% in the deck. The base assumes 75% overall show-up after the planned mix change and expansion. This is below the retained mix's historical rate, although above the original all-channel 68.75%. It supports testing the assumption; it does not prove future capacity or an effect from reminders.

There were **875 total registered nonattendees** (2,800 − 1,925), including 575 confirmed external registrants without verified attendance. These show an attendance gap, not its cause. The workbook contains no reason survey that establishes transport, timing, relevance or reminders as the explanation.

There were 700 identified campaign nonregistrants. Of these, 160 had opted out. The narrower identified form-start group had 275 nonregistrants, of whom 115 had no recorded opt-out. Absence of an opt-out is not a claim that every person is legally or operationally contactable; the demo should require an eligible-contact field for any real-world workflow.

## 3. Audience, capacity and resources

The planning audience is 20 campus clusters with 1,000 eligible students each: 20,000 addressable students. This is a bottom-up assumption, not a sourced market-size statistic. A shortlist and access permissions must be checked before launch. The base assumes 16,000 can be reached as distinct people; the stretch assumes 18,000. Both use a 25% conversion from estimated unique reach into identified prospects. The base and stretch therefore require 4,000 and 4,500 identified people.

Prioritize cultural and technical club members with a group organizer, friends of registered students who are genuinely new identities, and students reached through active campus representatives. The base assigns 1,100 identified prospects to clubs, 900 to new referred friends, 1,460 to campus representatives and 540 to organic/community maintenance, totaling 4,000. One person has one fixed first acquisition source. Broad paid audiences and large creator deals are deprioritized until new evidence supports their marginal value.

The outreach offer gives club captains a programme shortlist, a group itinerary and registration help in return for approved invitations and accountable group coordination. Representatives run programme-specific signup clinics; friends receive an invitation from someone they know. These experiences depend on an approved event programme. Before any pilot begins at D−45, validate the programme, entry price, calendar, campus permissions and venue/day capacity. Entry price is unspecified; this plan does not assume free admission. Delay launch or lower the forecast if these dependencies fail.

Reach estimates require an overlap-adjusted outreach roster. Summing anonymous daily platform reach does not produce unique people. If the assumed audience is smaller after validation, lower the forecast rather than inventing reach.

The retained channels supplied 3,500 − 960 Paid Social − 490 Creator Partners = 2,050 historical identified prospects. Reaching 4,000 requires 4,000 / 2,050 − 1 = **95.1% growth in that retained prospect base**. Comparing only 4,000 with the original all-channel 3,500 would hide the acquisition work needed after changing the mix. These are calculations from synthetic history, not evidence of available Chennai demand.

The assumed marketing ceiling is ₹300,000. Event production, performers, venue hire and security are separately funded and are not included. The campaign has five core leads, totaling 40 hours per week including shared analytics, and 20 student ambassadors at about three hours per week each.

The provisional planning ceilings are **3,200 unique external visitors across the festival** and **2,200 unique external visitors per day**, after allowances for internal attendees and staff. They describe actual attendance, not a cumulative issued-pass cap. A visitor attending both days counts once in the event total and once on each day; repeated gate scans do not create additional visitors. These assumptions require venue validation, including concurrent occupancy and entry windows. Registration expresses interest; date-specific confirmations, waitlists and admission controls must enforce the approved limits. Walk-ins use remaining capacity only. The 3,600 stretch registrations do not guarantee 3,600 admissions.

## 4. Quantitative base and stretch model

| Measure | Base planning case | Stretch scenario |
| --- | ---: | ---: |
| Estimated unique reach | 16,000 | 18,000 |
| Identified campaign prospects | 4,000 | 4,500 |
| Initial registrations | 3,100 | 3,450 |
| Incremental registrations from completion | 100 | 150 |
| Total registrants | 3,200 | 3,600 |
| Direct attendees before overlays | 2,210 | 2,600 |
| Additional attendees from completion | 70 | 120 |
| Additional attendees from activation | 120 | 160 |
| Registered attendees | 2,400 | 2,880 |
| Walk-ins | 100 | 120 |
| Total distinct external attendees | 2,500 | 3,000 |
| Budget ceiling | ₹300,000 | ₹300,000 |
| Spend per total visitor at ceiling | ₹120.00 | ₹100.00 |
| Spend per registered attendee at ceiling | ₹125.00 | ₹104.17 |

Base equation: 16,000 estimated unique reach ×25% identified ×80% registered ×75% attend +100 walk-ins = 2,500 visitors.

Stretch equation: 18,000 estimated unique reach ×25% identified ×80% registered ×80% attend +120 walk-ins = 3,000 visitors.

The base is 22.0% above the historical 2,050 visitors; stretch is 46.3% above history. These are scenarios that the campaign plan must validate, not results inferred directly from historical average CPA.

### Source-level forecast before and after cross-campaign actions

| Acquisition source | Base identified | Base initial registrations | Base direct attendees | Final base registrants | Final base attendees |
| --- | ---: | ---: | ---: | ---: | ---: |
| College Partnerships | 1,100 | 925 | 750 | 935 | 776 |
| Student Referrals | 900 | 725 | 550 | 740 | 580 |
| Campus Ambassadors | 1,460 | 1,000 | 550 | 1,075 | 684 |
| Organic Search | 290 | 250 | 195 | 250 | 195 |
| Community Groups | 250 | 200 | 165 | 200 | 165 |
| Total | 4,000 | 3,100 | 2,210 | 3,200 | 2,400 |

Registration completion adds 100 incremental registrations and 70 attendees to the acquisition forecast. Attendance activation then adds 120 attendees among existing registrants. Acquisition attribution stays with the original source. The final campaign counts already include these contributions. The headline 80% registration rate and 75%/80% attendance rates also include the interventions; adding them again after applying those rates would double-count visitors. Historical acquisition results calibrate planning assumptions but do not measure causal lift for the future campaigns.

The base direct CPA assumptions are ₹100 for partnerships, ₹90.91 for referrals and ₹118.18 for ambassadors. These are worse than the corresponding historical averages of ₹80.52, ₹69.09 and ₹107.69, allowing some scaling friction. This conservatism does not prove that the channel volumes are achievable. The three channels receive ₹190,000 versus ₹92,000 historically, and their direct attendance grows from 1,050 to 1,850. Scaling is conditional on the roster, volunteer and pilot gates.

### Exact incremental bridge

| Change relative to history | Base | Stretch |
| --- | ---: | ---: |
| Historical visitors | 2,050 | 2,050 |
| College partnerships | +365 | +515 |
| Student referrals | +275 | +425 |
| Campus ambassadors | +160 | +250 |
| Registration completion | +70 | +120 |
| Attendance activation | +120 | +160 |
| Remove historical Paid Social and Creator Partners attendance | −515 | −515 |
| Change in walk-ins | −25 | −5 |
| Total | 2,500 | 3,000 |

The bridge conservatively removes every historical attendee attributed to the two unfunded channels. It does not keep their old attendees while redeploying their budget. This is a planning comparison, not a causal estimate of campaign lift.

## 5. Budget and prioritization

| Allocation | Base commitment or reserve | Stretch allocation |
| --- | ---: | ---: |
| College partnerships | ₹75,000 | ₹85,000 |
| Student referrals | ₹50,000 | ₹60,000 |
| Campus ambassadors | ₹65,000 | ₹65,000 |
| Registration completion | ₹20,000 | ₹20,000 |
| Attendance activation | ₹40,000 | ₹40,000 |
| Organic search maintenance | ₹14,000 | ₹14,000 |
| Community group maintenance | ₹16,000 | ₹16,000 |
| Uncommitted reserve | ₹20,000 | ₹0 |
| Total ceiling | ₹300,000 | ₹300,000 |

The base commits ₹280,000 and retains ₹20,000 uncommitted. The stretch assigns the reserve as an additional ₹10,000 each to partnerships and referrals, only after their gates pass. A forecast at the full ₹300,000 ceiling is used when quoting cost per attendee. Unused reserve is not reported as actual spend.

The extra ₹20,000 does not by itself buy 500 visitors. The stretch difference is +150 partnerships, +150 referrals, +90 ambassadors, +50 completion, +40 activation and +20 walk-ins = +500. Ambassadors and both interventions therefore also require better productivity or conversion at unchanged budgets.

The five ideas are ranked by expected incremental attendees × subjective confidence ÷ committed budget in thousands of INR. This is a practical decision score, not causal ROI; confidence values are judgments, not measured probabilities. Dependency, audience and capacity limits can override the ordering.

| Rank | Strategy | Base additional attendees | Confidence assumption | Score |
| --- | --- | ---: | ---: | ---: |
| 1 | College partnerships | 365 | 80% | 3.89 |
| 2 | Student referrals | 275 | 70% | 3.85 |
| 3 | Campus ambassadors | 160 | 70% | 1.72 |
| 4 | Registration completion | 70 | 45% | 1.58 |
| 5 | Attendance activation | 120 | 50% | 1.50 |

Partnerships and referrals are a near tie for first priority. The small score difference is not statistical evidence that one will outperform the other. Scores are rounded for display; the completion score is 70 × 0.45 / 20 = 1.575, shown as 1.58.

## 6. Five campaign bets and decision rules

### 1. College partnerships

Recruit cultural and technical clubs as group organizers. Give each captain a shared programme shortlist, group registration link and attendance roster.

Historical partnerships produced 385 attendees at ₹80.52 each, with 85.6% of registrants attending. Group coordination is a testable mechanism, not a proven explanation.

**Budget and resources:** ₹75,000, including a ₹15,000 pilot cap. One lead, 8 hours/week, plus club captains. Target **40 active clubs** across 20 campuses; these are planning goals, not signed partnerships. D−45 to D−7; the first 14 days are the pilot, after launch prerequisites pass.

**Delivery load:** 1,100 identified prospects / 40 active clubs = 27.5 prospects per club; 925 initial registrations / 40 = 23.125 registrations; 750 direct attendees / 40 = 18.75 attendees. These are forecast averages, not minimums that every club must achieve. If only half of signed clubs activate, 40 signed clubs deliver only 20 active clubs: secure more approved groups or reduce the forecast rather than treating signatures as participation.

**Expected contribution:** 750 base direct attendees minus 385 historical =365. Stretch 900 minus 385 =515. Cross-campaign recovery and activation lift are credited separately.

**Test:** Start with 8 clubs across 4 campuses. Review after 14 days and at least 100 valid external registrations. This is a minimum sample, not a delivery target; release the next tranche only if the economic and activation gates also pass.

**Scale:** At least 4 clubs produce 20 valid external registrations each; latest confirmation rate≥80%; projected direct cost per attendee≤₹110 using 75% show-up assumption.

**Change:** If clubs sign up but fewer than 50% generate registrations, replace generic promotion with a captain-led programme and registration session.

**Stop:** Stop new incentives for clubs with fewer than 5 valid registrations after 14 days; stop expansion if projected direct CPA>₹150 after 100 valid registrations.

**Risk and response:** The best clubs saturate early; one student belongs to multiple clubs. Use stable person IDs and fixed acquisition attribution. Keep a waitlist of replacement clubs and update the forecast when the active roster misses plan.

**Early signal:** Active clubs and registration throughput, not signed club names alone.

### 2. Student referrals

Reward referrals only when a newly acquired external friend has a verified admission. Cap rewards and block self-referrals and duplicate identities.

Historical referrals produced 275 attendees at ₹69.09 each. Attendance-based rewards align the incentive with the assignment outcome.

**Budget and resources:** ₹50,000, including a ₹10,000 pilot cap. One lead, 6 hours/week; ambassadors seed the offer only after a registration exists. Example reward assumption ₹50 per verified new attendee, with setup, support and fraud allowance inside the budget. D−35 to D−1; launch the 7-day pilot only after the first 300 eligible registered referrers exist.

**Delivery load:** The base assumes **600 eligible registered referrers × 50% active × 3 genuinely new identified friends = 900 new prospects**, supporting the existing 725 initial registrations and 550 direct attendees. The 600 seeds are existing registrants, not additional acquisitions. The pilot begins with 300 eligible seeds; their activity, new-friend yield and overlap must validate the larger rollout. These are operating assumptions, not observed referral results.

**Expected contribution:** 550 base direct attendees minus 275 historical =275. Stretch 700 minus 275 =425.

**Test:** Pilot with 300 eligible referrers. Review after 7 days and at least 100 valid referred registrations. The minimum sample and economic gate must both pass; include expected unpaid rewards in projected cost.

**Scale:** Referred registration completion≥75%, duplicate/fraud rate<2%, projected direct CPA≤₹105 using conservative 75% attendance.

**Change:** If invitation volume is high but completion<60%, test a clearer event-specific invite and shorter registration flow.

**Stop:** Stop a referral source if fraud/duplicates>5%; stop expansion if projected direct CPA>₹140 after 100 valid registrations.

**Risk and response:** Referrals claim people already acquired through clubs or ambassadors. A new person can have one acquisition owner. Existing people are engagement assists, not additional acquisitions. Pay only for eligible unique attendance.

**Early signal:** Qualified registrations per active referrer and reward liability.

### 3. Campus ambassadors

Give 20 trained campus ambassadors a weekly event-specific outreach target, a tracked link and a small registration-help session.

Ambassadors delivered the largest historical attendance volume, 390 people, at ₹107.69 per attendee. The forecast uses a worse direct CPA to allow for scaling friction.

**Budget and resources:** ₹65,000, including a ₹15,000 pilot cap. One lead, 8 hours/week; 20 student ambassadors at roughly 3 hours/week. Budget includes training, collateral, campus sessions and verified-outcome incentives. D−45 to D−3; the first 10 ambassadors form a 14-day pilot after launch prerequisites pass.

**Delivery load:** The assumed six-week ramp is 10 reps for 2 weeks, then 20 for 4 weeks, with 80% active throughout: **10 × 2 × 80% + 20 × 4 × 80% = 80 active rep-weeks**. Delivering 1,000 initial registrations requires **80 × 12.5 = 1,000**, or 12.5 registrations per active rep-week on average. A median of 10 alone does not establish that total. Reforecast if the active roster or aggregate pace falls short. At that pace, the first two weeks produce 200 registrations; the ₹130 projected-CPA gate then permits at most ₹14,300 of counted cost. Using the full ₹15,000 cap requires at least 210 registrations.

**Expected contribution:** 550 base direct attendees minus 390 historical =160. Stretch 640 minus 390 =250.

**Test:** Run a 14-day pilot with 10 ambassadors; inspect at least 100 valid external registrations. One hundred is the minimum review sample; a larger sample or lower cost is needed when the CPA gate does not pass.

**Scale:** At least 80% of ambassadors active, median≥10 valid registrations per active ambassador per week, aggregate pace sufficient for 12.5 registrations per active rep-week over the assumed ramp, and projected direct CPA≤₹130 using 55% attendance.

**Change:** If output is concentrated in a few representatives, coach or replace inactive representatives instead of adding headcount.

**Stop:** Stop a representative after two consecutive zero-output weeks; freeze expansion if projected direct CPA>₹170 after 100 valid registrations.

**Risk and response:** Expanding campuses lowers lead quality; registrations can be duplicated with partnerships. Keep first acquisition source fixed and assign separate club versus ambassador cohorts where feasible. Review capacity weekly.

**Early signal:** Active share and aggregate registrations per active rep-week, with median productivity as a distribution check; recruited headcount alone does not establish capacity.

### 4. Registration completion

Test registration friction fixes and a limited, eligible follow-up sequence for interested people who have not registered.

The source has 700 identified nonregistrants, including 115 identified form starters without a recorded opt-out. These identify a problem to investigate, not a promise of recoverable future registrations.

**Budget and resources:** ₹20,000, including a ₹5,000 pilot cap. One conversion lead, 6 hours/week, with a fixed experiment assignment and an opt-out suppression list. D-30 to D-5; 7–14-day tests.

**Expected contribution:** Base 100 genuinely incremental registrations×70% attendance =70. Stretch 150×80%=120. These registrations retain their original acquisition source.

**Test:** Randomize contact-eligible nonregistrants and retain a 20% holdout. Review after at least 100 control and 400 treatment observations. If the eligible cohort cannot support that sample, report insufficient evidence instead of overriding eligibility.

**Scale:** Completion lift at least 10 percentage points with an uncertainty interval excluding zero, projected incremental registrations supporting +100 base or +150 stretch, cost per incremental registration at most ₹200, and no opt-out contact violations. With the current residual-cohort model, supporting those contributions requires at least 15.43/19.53 percentage points before eligibility exclusions. Reforecast when the pool or lift is smaller.

**Change:** If starts rise but completed registrations do not, inspect the specific failing step; revise one field, message or error at a time.

**Stop:** Stop the variant if completion falls by≥5 points or any opted-out person is targeted; mark lift uncertain if the sample is too small.

**Risk and response:** Registrations may have happened without the intervention, and people may receive both completion and activation support. Keep a control group and count each contribution once. The three targeted channels have residual pools of 810 base or 960 stretch before contact-eligibility checks. A rolling experiment must document its actual eligible enrollment cohort instead of treating that residual forecast as an observed sample. Reduce the forecast when the eligible pool and measured lift cannot support the assumed contribution.

**Early signal:** Completed registrations per eligible person, plus step abandonment and delivery failures.

### 5. Attendance activation

Help registered students choose a programme, confirm an arrival window and coordinate with friends; send eligible reminders with clear travel and check-in information.

575 confirmed external registrants had no verified attendance in the source. The reasons are unknown.

**Budget and resources:** ₹40,000, including a ₹10,000 pilot cap. One attendance lead, 8 hours/week; club captains support group plans. Five core leads total 36 campaign hours/week plus 4 hours/week for shared analytics. D-14 to event close; baseline information is available to everyone.

**Expected contribution:** Base 120 additional attendees among the post-recovery 3200 registrants; stretch 160 among 3600. No new registrations are counted.

**Test:** Randomize enhanced activation among eligible registrants, retaining 20% control who still receive essential event information. Require at least 200 control and 800 treatment observations for the proxy review, and retain assignment through verified attendance.

**Scale:** Before the event, at least 200 control and 800 treatment observations plus arrival-plan completion lift of at least 10 percentage points, without higher opt-outs, permit a controlled rollout. Arrival plans do not establish attendance lift. Keep the +120/+160 attendance contribution explicitly assumed until verified treatment-versus-control outcomes are available.

**Change:** If confirmations are high but arrival plans are low, test clearer timing and travel information; if a day reaches 90% capacity, redirect bookings.

**Stop:** Stop extra reminders if opt-outs exceed 3% or complaints suggest over-contacting; pause admissions for any capacity limit breach.

**Risk and response:** Intent may not become attendance, and other changes may improve show-up. Keep the holdout until event close. If all post-completion registrants are eligible, 80% treatment means 2,560 base or 2,880 stretch. The +120/+160 contributions require treatment lifts of 4.6875/5.5556 percentage points. A smaller eligible treatment pool requires a larger lift; recalculate both the pool and contribution when registration forecasts change.

**Early signal:** Arrival-plan completion and group confirmations are proxies; attendance is observed only at verified check-in.

### Experiment math

These formulas define future tests and conditional forecasts. The supplied synthetic history contains no randomized intervention outcomes, so the completion and activation lifts have not been measured.

#### Eligible cohorts and holdouts

Check contact eligibility and suppress opt-outs before assigning people to treatment or control. Keep a fixed 20% control group. **Essential group and event information must be identical across both arms**; randomize only the additional private completion or activation intervention. Monitor spillover when friends or captains share messages. Testing a whole-club programme instead requires group-level assignment and an analysis accounting for clustering; the person counts below alone do not establish independent observations.

The minimum samples are **100 control + 400 treatment** for completion and **200 control + 800 treatment** for the activation proxy review. Minimum samples do not guarantee a precise result; report the observed uncertainty.

Completion currently targets partnerships, referrals and ambassadors. The source-level endpoint model leaves:

| Residual nonregistrants before eligibility checks | Base | Stretch |
| --- | ---: | ---: |
| College partnerships | 1,100 − 925 = 175 | 1,250 − 1,100 = 150 |
| Student referrals | 900 − 725 = 175 | 1,050 − 850 = 200 |
| Campus ambassadors | 1,460 − 1,000 = 460 | 1,660 − 1,050 = 610 |
| **Targeted residual pool** | **810** | **960** |
| Maximum treated at 80%, if all are eligible | 648 | 768 |
| Required incremental registrations | 100 | 150 |
| **Required treatment lift** | **100 / 648 = 15.43 percentage points** | **150 / 768 = 19.53 percentage points** |

The other 90 residual nonregistrants in each case belong to organic/community, which receive no completion contribution in this model. Including them requires an explicit change to the intervention scope and source-level forecast. Eligibility exclusions reduce the available pool. No recorded opt-out is not proof of permission to contact.

These are residual planning pools, not observed experiment enrollment counts. A rolling test may enroll someone who would later register without treatment. Define its enrollment date, eligible population and observation window, then estimate lift against its control group. Do not substitute the final residual forecast for that measured denominator.

Let **delta_r = treatment completion rate − control completion rate**, expressed as a fraction. Then:

**Incremental registrations = eligible treatment count × delta_r.**

The scale gate requires at least a ten-point lift, an uncertainty interval excluding zero, and enough eligible treatment volume to support +100 base or +150 stretch registrations at no more than ₹200 per incremental registration. A ten-point lift alone does not sustain the current residual-pool forecast. Completion attendees equal incremental registrations × the separately assumed 70% base or 80% stretch attendance rate.

For activation, let **delta_a = treatment attendance rate − control attendance rate**. The contribution is:

**Incremental activation attendees = 80% × eligible post-completion registrants × delta_a.**

If all 3,200 base registrants are eligible, 2,560 receive treatment and +120 requires **120 / 2,560 = 0.046875**, or **4.6875 percentage points**. If all 3,600 stretch registrants are eligible, 2,880 receive treatment and +160 requires **160 / 2,880 = 0.0555556**, or **5.5556 percentage points**. Exclusions increase the required lift. Before the event these remain attendance assumptions; an improvement in arrival plans permits a controlled rollout but does not validate them.

#### Pilot costs and review gates

Pilot amounts are caps, not assumed posted spend. Count cash already spent, unpaid commitments and expected unpaid reward liability once each. A paid item must not also remain an unpaid commitment. Exclude any reward already included in spend or unpaid commitments from the separate reward-liability term.

**Projected CPA = (cash spent + unpaid commitments + expected unpaid reward liability) / (valid unique registrations × assumed attendance rate).**

| Acquisition pilot | Cost cap | Attendance assumption | Scale CPA ceiling | Maximum projected cost at 100 registrations | Minimum registrations at full cap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Partnerships | ₹15,000 | 75% | ₹110 | ₹8,250 | 182 |
| Referrals | ₹10,000 | 75% | ₹105 | ₹7,875 | 127 |
| Ambassadors | ₹15,000 | 55% | ₹130 | ₹7,150 | 210 |

The full-cap minimum is **ceiling(pilot cap / (attendance assumption × CPA ceiling))**. One hundred valid registrations is the minimum review sample, not the target that automatically releases the remaining budget. The sample, economic and quality gates must all pass. A larger sample does not authorize spending beyond the pilot cap.

#### Reforecast as evidence changes

Use **delta_R** for projected incremental completion registrations and **delta_a** for assumed or measured activation lift, both with their evidence and uncertainty disclosed. If every post-completion registrant is eligible for activation:

- **Base visitors:** min(3,200, 2,210 + 0.70 × delta_R + 0.80 × (3,100 + delta_R) × delta_a + 100).
- **Stretch visitors:** min(3,200, 2,600 + 0.80 × delta_R + 0.80 × (3,450 + delta_R) × delta_a + 120).

Base inputs **delta_R = 100** and **delta_a = 0.046875** produce **2,500**. Stretch inputs **delta_R = 150** and **delta_a = 1/18** produce **3,000**. Replace the parenthesized registration total with the eligible registration count when exclusions apply. Updating completion changes the activation denominator too; do not leave +120/+160 fixed after the pool shrinks.

The direct-attendance and initial-registration terms must also change when acquisition evidence changes. They borrow historical calibration as planning assumptions, not measured causal acquisition effects. Report a revised estimate and its uncertainty when any assumption fails. The unique-visitor ceiling does not replace day-level or concurrent-capacity checks.

The source-level formula and the headline funnel describe the same expected people. The headline 80% registration and 75%/80% attendance rates already include completion and activation. Use one calculation path, and count each final visitor once.

## 7. Portfolio gates and sensitivity

Review the funnel, spend and campaign experiments every 48 hours. **Before launch at D−45 (30 December 2026)**, validate programme, entry price, calendar, campus access and permissions, and venue/day capacity. Start club and representative pilots only after these prerequisites pass. **D−35 (9 January 2027)** is an interim pace check, with referral launch conditional on at least 300 eligible registered referrers; it is not the completed 14-day pilot review. **D−31 (13 January)** is the first full 14-day club/representative review, still conditional on the minimum sample, cost and quality gates.

At D−21 (23 January), require at least 1,600 cumulative registrations or lower the forecast and reconsider reserve allocation. At D−7 (6 February), require at least 2,800 cumulative registrations and a defensible path to 3,200 by D−1. These are planning gates; they are not historical findings. A delayed launch changes the remaining delivery time and requires a new forecast.

A stretch badge is conditional: the prospect pace must support 4,500, registration pace must support 3,600, activation proxies must improve, and capacity must permit the projected arrivals. Missing any condition returns the forecast to the base or a lower case.

Sensitivity is material. If the base produces 3,200 registrations but show-up stays at the historical 68.75%, registered attendance is 2,200 and total attendance with 100 walk-ins is 2,300. If only 3,500 identified prospects are obtained, at 80% registration and 75% attendance the total is 2,200 including 100 walk-ins. If both shortfalls occur together, the total is 2,025. These are conditional calculations, not probabilities.

No additional traffic is assumed to arrive free merely because a channel had a low historical CPA. Use marginal results from controlled pilots and update capacity estimates.

## 8. Product and AI reasoning requirements

At the deck review, the demonstrated assistant uses fixed rules and calculated current data; no live-model verification is claimed. The deck's compare → explain → preview → confirm/save sequence is illustrative. A provider credential being present does not establish that a live model has been verified.

The portable product targets Next.js on Vercel with PostgreSQL persistence. A local preview is not evidence of a publicly accessible Vercel deployment. See the [README](README.md) for the verified deployment URL, reviewer access and checks actually completed; update that status after external verification rather than inferring it from a successful local build.

The product must clearly separate a 2025 historical replay from the assumed 2027 plan. Selecting a date means the end of that day in Asia/Kolkata. Use only data and target versions effective by that cutoff. Before the festival, actual attendance is zero because the festival has not begun; forecast attendance must be labelled separately.

A registration is a distinct external person with a registration record by the cutoff. Latest status is separately selected per registration ID. Actual attendance is a distinct external person with at least one admitted and verified event by the cutoff. Return visits and scans from two days still represent one person in the event-wide count.

The source has 483 marketing rows but 481 unique activity IDs, 5,911 history rows but 5,907 unique history IDs, and 3,390 check-in rows but 3,370 admission-event IDs. The valid external admission events reduce further to 2,050 people. Deduplication is not the same as counting distinct visitors.

Targets changed on 15 March 2025. Net spend was ₹276,500 at event close on 13 April, then fell to ₹274,000 after later vendor credits. Those credits cannot appear in a pre-event or event-close snapshot. Negative marketing ledger values are retained on their posting dates.

A complete AI workflow is: ask which campaign needs attention → show calculations and data provenance → ask a follow-up → recommend a capped test → preview a task → save it after confirmation. A follow-up about shifting ₹10,000 to referrals must distinguish average historical CPA from unknown marginal scalability. A question asking why creator registrants failed to attend must identify missing causal evidence rather than invent a reason.

The evaluator should be able to change a supported metric or budget, refresh, and ask again. The answers and dashboard must reflect the saved state. Task creation should be idempotent or confirmed so that repeated prompts do not silently create duplicates.

## 9. Assumptions and limitations to preserve in the submission

- All supplied history is synthetic and is not a real experiment.
- Chennai context is sourced; audience sizes, access, budget, future dates, staffing, capacity and intervention lift are assumptions.
- The new scenario changes channel mix substantially; historical average CPA does not establish marginal scalability.
- No data establishes why a registrant failed to attend.
- The model counts expected distinct visitors, not ticket revenue or profit.
- A repeat attendee across two days counts once in the event total.
- The forecast depends on opt-out eligibility, experiment sample size, team capacity and venue admission constraints.
- The 3000 stretch requires both better acquisition throughput and better attendance conversion; it is not a guaranteed forecast.

The strategy is an auditable starting plan. A final README should additionally document the chosen technology stack, deployment and setup steps, persistence design, AI implementation, calculations, tests actually run, and any product limitations. Do not claim a test or integration succeeded unless it was verified in the built product.

## 10. Three-slide content outline

### Slide 1: 2,500 visitors need 95% more identified prospects from retained channels

- Historical 2,050 visitors versus the 2,200 target; ₹274,000 spent.
- Paid Social and Creator Partners used 55.5% of spend for 26.8% of campaign-attributed attendees; walk-ins are excluded from that attendance share.
- Retained-channel show-up was 1,410 / 1,770 = 79.7%; the base tests 75% while increasing retained-channel prospects from 2,050 to 4,000.
- Named CEG, Loyola and MCC organisations are proposed access routes. Base identified-person targets are 1,100 via clubs, 900 new referred friends, 1,460 via campus representatives and 540 through maintenance.
- Base: 16,000 estimated unique reach → 4,000 identified → 3,200 registrations → 2,400 registered attendees + 100 walk-ins = 2,500.
- Stretch: 18,000 → 4,500 → 3,600 → 2,880 + 120 = 3,000.
- Audience, future conversions, dates and capacity remain assumptions. Validate programme, entry price, calendar, access and venue before launch.

### Slide 2: Five bets turn individual interest into a coordinated festival visit

- Three acquisition experiences: club captain plan, verified friend invite and campus signup clinic.
- Delivery assumptions: 40 active clubs; 600 eligible referrers × 50% active × 3 new friends; 80 active rep-weeks × 12.5 registrations.
- Two subsequent interventions: finish the form, then choose day and group; contributions are counted once.
- Partnerships ₹75,000/+365; referrals ₹50,000/+275; ambassadors ₹65,000/+160; completion ₹20,000/+70; activation ₹40,000/+120.
- Maintain organic/community at ₹30,000; retain ₹20,000 reserve. Partnerships and referrals are a near tie in priority.
- Bridge: 2,050 + 990 proposed gains − 515 removed paid/creator attendees − 25 walk-ins = 2,500. The bridge is a planning comparison, not causal attribution.

### Slide 3: Each release of budget follows a test, a decision and a saved action

- Each strategy has critical variables and numerical scale/change/stop gates, with pilot minimum samples and cost ceilings.
- Validate launch prerequisites by D−45; D−35 is an early pace check and conditional referral launch, not the D−31 full 14-day pilot review.
- Review every 48 hours; D−21 registration gate is 1,600 and D−7 gate is 2,800.
- Projected CPA counts cash spent, unpaid commitments and expected unpaid rewards once. Completion and activation retain 20% controls receiving identical essential information.
- Illustrative workflow: compare current evidence → explain uncertainty and propose a capped test → preview a task → confirm and save. Fixed-rule assistance is demonstrated; live-model verification is pending.
- Sensitivity: 2,500 base; 2,300 at historical show-up; 2,200 at 3,500 identified prospects; 2,025 if both shortfalls occur.
