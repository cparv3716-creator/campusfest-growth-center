SOURCE DATA

source-data.json preserves all eleven worksheets, original field names, source
values, and duplicate import rows from Attendee Dataset.xlsx. No original record
has been replaced by a proposed strategy target or a forecast assumption.

The supplied Read me identifies CampusFest 2025 as a fictional event on 12–13
April 2025. All people, campaign activity, and outcomes are synthetic. The source
history covers 15 January–20 April 2025 and uses Asia/Kolkata time. Excel's naive
timestamp text is interpreted in that declared timezone; it is not UTC.

REPRODUCE

python scripts/prepare-data.py --input "path/to/Attendee Dataset.xlsx"

This extraction command requires openpyxl. The web application and its analytics
engine do not require Python. A previously extracted faithful JSON can instead be
passed with --json-source.

ANALYTICS RULES

The pure JavaScript engine in src/analytics.mjs reads this source without mutating
it. It deduplicates identical stable record IDs, filters records to the selected
end of day in IST, selects each registration's latest eligible status version,
applies the target version effective on that day, and counts distinct external
people. Valid attendance requires admitted plus verified. Repeat admissions and
multiple-day visits count once per person. Staff, internal, and test records do
not contribute to external targets. Unregistered walk-ins are shown separately.

Spend is net posted debits minus credits on their posting date. Negative values
are retained. Credits posted after the festival cannot reduce an earlier view's
spend. Anonymous impressions, clicks, sessions, starts, and summed platform reach
are not a globally unique person-level funnel. Campaign attribution records a
source relationship and is not proof of incremental or causal impact.

Missing source tables produce null dependent measures, not invented zeros.
Conflicting copies of the same stable ID are excluded and flagged. Editing an
original record with duplicate import copies should update every matching ID so
the edited source remains internally consistent. Historical views never use later
outcomes. Planning scenarios require explicit assumptions and do not infer a
future conversion rate from future rows in this workbook.

FINAL HISTORICAL CHECKS (20 APRIL 2025)

3,625 identified external people, of whom 3,500 have a campaign first source.
2,800 external registrants; 2,500 currently confirmed.
1,925 registered attendees plus 125 unregistered walk-ins = 2,050 unique external
attendees. Net spend INR 274,000. Revised visitor goal 2,200 and budget INR 300,000.
Net spend at 13 April event close was INR 276,500; later credits total INR 2,500.

Known limitations: no venue capacity, city-specific audience universe, causal
experiment, marginal channel response curve, or ticket revenue is supplied.
An opt-out-free record is not by itself evidence of permission to contact.

SOURCE CONTROL

The exact JSON extraction is committed as source-data.json.gz. The standard
npm install or npm ci postinstall script restores source-data.json verbatim,
which remains the import path used by the application.
