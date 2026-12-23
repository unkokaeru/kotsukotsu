# Bringing a path into Journey

A journey file adds paths and milestones to a plan. For a first try, save the [degree example](journey-example.json), then choose **Settings → Import a plan → Choose JSON file**. Open **Review entries** to read the requirements before adding the path.

To write a path with a chat app, open **Today → Journey → Get a prompt for a chat app**. Copy the instructions and add only the details you want to disclose. Paste the reply into **Import a plan**. A path shared by a friend works the same way.

## Building your own project

On **Today → Journey**, choose **New**, name a path and optionally give it a skill. Choose **Plan a title** and state what will count as completion. Under the outcome, choose **Break into steps**. Paste one line per step. Open an individual step to subdivide it again. If you already started with steps, planning a title can bring the existing top-level steps under it.

For a degree, create a branch per year. Add terms inside each year, modules inside terms, and assessments inside modules. A final project can have its own chapters, revisions and submission. Set a private target date through **Edit & link routine**. A target date helps choose a next step. For a scheduled session use a routine and link it.

Finish each branch from the inside out. Finishing all the assessments makes the title ready for review. Record the actual award once it arrives. For a retrospective record you can skip the outline and go directly to **Titles → Add your own**.

## A small file

```json
{
  "format": "kotsukotsu.journey/2",
  "paths": [{
    "name": "A first novel",
    "skill": "Writing",
    "nodes": [
      {"kind":"title","name":"Publish the novel","title":"Author of Record","challenge":"Publish a complete novel for readers."},
      {"kind":"step","name":"Manuscript","challenge":"Complete the full manuscript.","within":0},
      {"kind":"step","name":"Opening chapter","challenge":"Revise chapter one.","within":1,"routine":"Morning writing","target":10},
      {"kind":"step","name":"Remaining chapters","challenge":"Finish and revise every chapter.","within":1},
      {"kind":"step","name":"Production","challenge":"Complete editing, design and proofs.","within":0,"after":1}
    ]
  }]
}
```

The opening chapter can count check-ins from Morning writing. Reaching ten suggests a review. Decide when the chapter is finished. The production step can proceed independently of the manuscript despite the suggested order.

## Format

Use UTF-8 JSON up to 256 KiB. The only top-level keys are `format` and `paths`. A file contains 1–40 uniquely named paths with 1–2,000 nodes each. A saved journey can hold 200 paths. Names are compared after normalising Unicode, spacing and case. Existing paths of the same name stay intact and are skipped on import.

| Path field | Meaning |
| --- | --- |
| `name` | Required, up to 80 characters |
| `skill` | Optional shared skill, up to 60 characters. Defaults to the path name |\n| `role` | Optional profile role, up to 60 characters |
| `optional` | Set to `true` to leave this path unselected at first |
| `nodes` | Required list of milestones in suggested order |

| Milestone field | Meaning |
| --- | --- |
| `name` | Required, up to 100 characters |
| `kind` | Use `step` for work or `title` for a major outcome. Titles must be roots |
| `title` | Only for a major outcome, required and up to 80 characters |
| `within` | Zero-based index of an earlier parent, or omit for a root. All children must be completed before the parent |
| `challenge` | Required, up to 320 characters. Say how someone will know they have finished |
| `after` | Optional index of an earlier node, starting at zero. Omit or use `null` for no suggestion |
| `tip` | A first step or resource, up to 240 characters |
| `target` | An integer from 1 to 9999. The default is 1 |
| `routine` | Optional routine name up to 200 characters. To link it, import routines first. Exactly one active, non-example routine must match |
| `context` | Optional private note up to 280 characters |
| `proposal` | A past result on a standalone title with no steps. Include only `date` and `evidence` |

## Bringing in past achievements

For a personal file you can add a proposal to a node. For example, `"proposal": {"date":"2024-09","evidence":"My recital programme lists the song."}` preserves the month. Use a year, a year and month, a complete date like `2024-09-14`, or `undated`. Accepted years run from 1900 through 2199. Future dates cannot earn a record. Evidence is required and can use up to 1,000 characters.

Uncheck uncertain items. Read the proposed records, tick **I confirm the selected achievements** if accurate and check the final count on the Add button. Without confirmation the milestones stay open and the proposed evidence is discarded. You can still record them by hand later. An imported title is a personal record. Only the original awarding body can verify a credential.

## Moving from 1.3

Version 1 files and backups remain readable. Old names and evidence stay in the history. The older format had no distinction between a step and a title. Review past results at **Journey → Titles → Review earlier records**. Select only the achievements you want as titles. For unfinished older items, use **Edit & link routine** and choose whether to treat the record as a major accomplishment. Automatic activity badges have retired. Activity contributes XP instead.

Version 2 shares can carry `legacy` for earlier records. Imports add paths and skip existing names, so importing a newer template does not replace an existing project.

## What leaves the phone

**Share a path** copies a template with its name, role, skill, structure, milestone names, titles, challenges, hints, order and practice targets. Target dates, private context, routine hints, results, evidence, links and IDs stay out of the template. Read the preview for names or details you wrote in a public field. A portfolio note or chapter can contain private text, and has its own preview.

Use **Export** for a full copy of your data. Keep it private. **Restore** replaces the current plan. Journey import adds to it.
