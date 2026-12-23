# Bringing a path into Journey

A journey file adds paths and milestones to a plan. For a first try, save the [software development example](journey-example.json), then choose **Settings → Import a plan → Choose JSON file**. Open **Review entries** to read the requirements before adding the path.

To write a path with a chat app, open **Progress → Your journey → Get a prompt for a chat app**. Copy the instructions and add only the details you want to disclose. Paste the reply into **Import a plan**. A path shared by a friend works the same way.

## A small file

```json
{
  "format": "kotsukotsu.journey/1",
  "paths": [{
    "name": "Playing by ear",
    "role": "Guitarist",
    "nodes": [
      {
        "name": "Find the melody",
        "title": "Melody Hunter",
        "challenge": "Play the first four bars without looking at a score.",
        "routine": "Play the chorus",
        "target": 3
      },
      {
        "name": "Change key",
        "title": "Key Traveller",
        "challenge": "Play the melody from a different starting note.",
        "after": 0
      }
    ]
  }]
}
```

The first milestone can count an existing routine. After three check-ins you can review the result. If you already know the song you can record it immediately. The second milestone points back to the first as a suggestion.

## Format

Use UTF-8 JSON up to 256 KiB. The only top-level keys are `format` and `paths`. A file contains 1–40 uniquely named paths with 1–100 nodes each. A saved journey can hold 200 paths. Names are compared after normalising Unicode, spacing and case. Existing paths of the same name stay intact and are skipped on import.

| Path field | Meaning |
| --- | --- |
| `name` | Required, up to 80 characters |
| `role` | Optional profile role, up to 60 characters |
| `optional` | Set to `true` to leave this path unselected at first |
| `nodes` | Required list of milestones in suggested order |

| Milestone field | Meaning |
| --- | --- |
| `name` | Required, up to 100 characters |
| `title` | Required, up to 80 characters. A plain description works too |
| `challenge` | Required, up to 320 characters. Say how someone will know they have finished |
| `after` | Optional index of an earlier node, starting at zero. Omit or use `null` for no suggestion |
| `tip` | A first step or resource, up to 240 characters |
| `target` | An integer from 1 to 9999. The default is 1 |
| `routine` | Optional routine name up to 200 characters. To link it, import routines first. Exactly one active, non-example routine must match |
| `context` | Optional private note up to 280 characters |
| `proposal` | A past result to review. Include only `date` and `evidence` |

## Bringing in past achievements

For a personal file you can add a proposal to a node. For example, `"proposal": {"date":"2024-09","evidence":"My recital programme lists the song."}` preserves the month. Use a year, a year and month, a complete date like `2024-09-14`, or `undated`. Accepted years run from 1900 through 2199. Future dates cannot earn a record. Evidence is required and can use up to 1,000 characters.

Uncheck uncertain items. Read the proposed records, tick **I confirm the selected achievements** if accurate and check the final count on the Add button. Without confirmation the milestones stay open and the proposed evidence is discarded. You can still record them by hand later. An imported title is a personal record. Only the original awarding body can verify a credential.

## What leaves the phone

**Share a path** copies a template with its name, role, milestone names, titles, challenges, hints, order and practice targets. Private context, routine hints, results, evidence, links and IDs stay out of the template. Read the preview for names or details you wrote in a public field. A portfolio note or chapter can contain private text, and has its own preview.

Use **Export** for a full copy of your data. Keep it private. **Restore** replaces the current plan. Journey import adds to it.
