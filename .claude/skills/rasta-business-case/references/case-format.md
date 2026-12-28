# The case file

One JSON file per call, named `case-<call date>.json`. Text is plain: no HTML and no Markdown, except in `team_notes`. The business below is invented.

```json
{
  "business": { "name": "Example Pickles LLP", "short_name": "Example Pickles" },
  "founders": "First Founder and Second Founder",
  "one_line": "A Gangtok food business making bamboo shoot and chilli pickles for shops and visitors.",
  "call": {
    "type": "Screening call",
    "number": 1,
    "date": "2027-01-08",
    "with": ["Team member"],
    "source": "Pasted transcript"
  },
  "prepared": "2027-01-09",
  "status_note": "This is a summary of a first conversation, for us to correct and agree together. It is not a selection decision. Figures come from the founder, and RASTA has not audited them.",
  "changes": [],
  "in_short": "What the business does, how it earns, how big it is today and the main difficulty. Up to 110 words.",
  "recommendation": "What to do first, with whom, and what to leave alone. Up to 70 words.",
  "snapshot": [
    { "label": "Paying clients", "value": "About 12 shops", "source": "Call" }
  ],
  "offers": [
    { "name": "Bamboo shoot pickle", "buyer": "Grocery shops", "price": "₹180 a jar", "status": "Selling every week" }
  ],
  "working": ["Shops reorder without being asked."],
  "blockers": [
    { "title": "Each batch is too small.", "text": "One batch makes 40 jars, which is less than one week of orders." }
  ],
  "focus": {
    "now": [{ "title": "Fill existing orders first.", "text": "Double the batch size before looking for new shops." }],
    "numbers": "What this could mean: 80 jars a week at ₹180 is ₹14,400 in weekly sales. This is our estimate, not a forecast.",
    "later": "Online sales, once weekly orders are met."
  },
  "goals": [
    { "goal": "Jars sold each week", "today": "About 40", "target": "80" }
  ],
  "actions_note": "Suggested steps are our additions. No dates were set on the call, so every date here is a proposal.",
  "actions": [
    { "action": "Work out the full cost of one jar", "owner": "First Founder", "by": "15 January", "basis": "On the call" },
    { "action": "Check what the food licence allows", "owner": "RASTA team", "by": "18 January", "basis": "Suggested" }
  ],
  "support": {
    "tracks": ["Operations"],
    "mentor": "To be matched",
    "desks": [{ "desk": "Legal and compliance", "for": "Food licence and labels" }]
  },
  "risks": [
    { "risk": "Bamboo shoots are seasonal", "response": "Plan stock for the off season before promising more shops." }
  ],
  "confirm": ["Is the food licence in the business's name?"],
  "withhold": ["Private Client Name"],
  "team_notes": [
    { "title": "Told in confidence", "text": "Markdown is allowed here." }
  ]
}
```

## Rules by field

| Field | Rule |
| --- | --- |
| `business.short_name` | Optional. Used in filenames, so keep it the same on every call. |
| `call.type` | `Screening call`, `Follow-up call`, `Mentor call` or similar. It is printed on page 1. |
| `call.number`, `call.source` | Kept for the record, not printed. |
| `changes` | From the second call on: what moved since the last one, including actions done or missed. Printed first. Use `[]` for a first call. |
| `snapshot` | 6 to 12 rows. Keep this order and these labels where they apply: Founders and time, Registration, Office, Team, Stage, Paying clients, Projects delivered (or Sales), How clients arrive, Help asked for, Time for RASTA. If something important is unknown, keep the row and write "To confirm". |
| `snapshot.source` | One or more of `Call`, `Application`, `Website`, `LinkedIn`, `Document`, `RASTA records`, `Estimate`, separated by commas. |
| `offers` | 1 to 6 rows. `status` says whether it is an idea, built, launched, used or paid for. |
| `blockers`, `risks` | 1 to 4 each, the most important first. |
| `focus.now` | 2 to 4 points. `numbers` and `later` are optional but usually worth having. |
| `goals` | 1 to 6 rows. Start from the founder's own targets. |
| `actions` | 2 to 12 rows. `basis` is `On the call` or `Suggested`. |
| `support.tracks` | Market and sales; Operations; Finance and compliance; People and owner capacity; Funding readiness. |
| `support.desks` | Legal and compliance; Marketing and content; Mentorship and market connect; Technology; Finance; Soft skills; HR and interns. |
| `withhold` | Words that must never appear in the PDF. Not case sensitive, whole words only. Include misspellings from the transcript. Use `[]` if there are none. |
| `team_notes` | Use `[]` if there is nothing to hold back. |

The application form calls one track "People and leadership". Write it as "People and owner capacity" here.

## Startup context from the web app

There is no export yet. When there is one, map its fields to this file, use `RASTA records` as the source, and still compare them with what was said on the call. A profile can be out of date.
