"use strict";

/** A template has one outcome. Numbers in the outlines are one-based parent rows. */
const Library = (() => {
  const paths = [],
    titles = [];
  function tree(name, skill, title, goal, challenge, lines) {
    const nodes = [
      {
        kind: "title",
        name: goal,
        title,
        challenge,
      },
    ];
    for (const line of lines.trim().split("\n")) {
      const [group, name, challenge] = line.split("|");
      nodes.push({
        kind: "step",
        name,
        challenge,
        within: Number(group) - 1,
      });
    }
    paths.push({
      name,
      skill,
      nodes,
    });
  }
  tree(
    "A university degree",
    "Study",
    "Keeper of the Laurels",
    "Receive the degree",
    "Complete the programme and receive formal confirmation of the degree. Adapt the years to your course.",
    `
1|First year|Pass the first stage of the programme.
2|First term|Complete the required modules for this term. Add a step for each module.
2|Second term|Finish the remaining assessments and check the results.
1|Intermediate study|Meet the progression requirements for the final stage.
1|Final year|Finish the remaining credits and the final assessment.
6|Final assessments|Pass the required exams or assessed work.
6|Final project|Complete the project and receive the result. Remove this branch if it does not apply.
8|Proposal|Agree the question and scope with your supervisor.
8|Chapters|Complete and revise the manuscript. Add your own chapter names here.
8|Submission|Submit the final work and keep the receipt.`,
  );
  tree(
    "A book in print or digital",
    "Writing",
    "Author of Record",
    "Publish a full-length book",
    "Write and publish a complete original book that readers can obtain through a publisher, library or public catalogue.",
    `
1|Full draft|Finish the manuscript from beginning to end.
2|Structure|Give each section a purpose.
2|Chapters|Draft every chapter. Add one step per chapter.
1|Revision|Complete a substantive edit in response to outside readers.
1|Production|Proofread the finished edition and check accessibility.
1|Publication|Make the complete edition available and save its catalogue entry.`,
  );
  tree(
    "A service that lasts",
    "Project delivery",
    "Steward of the Launch",
    "Deliver a service people rely on",
    "Lead a substantial service from discovery through launch, sustained real use and a successful handover or major improvement.",
    `
1|Discovery|Agree the problem, affected people and a measure of success.
1|Build the service|Deliver something people can try from end to end.
3|Design|Review the whole experience with intended users.
3|Pilot|Run a pilot and resolve the most significant barriers.
1|Launch|Open the service to its intended audience with support in place.
1|Sustained use|Review real use over at least one operating cycle.
1|Long-term support|Deliver a substantial improvement or hand over to a team that can run it.`,
  );
  tree(
    "A professional licence",
    "Professional practice",
    "Keeper of the Seal",
    "Qualify to practise",
    "Earn a professional licence with assessed competence and supervised experience. Record the issuing body and official credential.",
    `
1|Required learning|Complete the required training.
1|Supervised practice|Meet and document the experience requirement.
3|Placement|Complete the agreed period of practice.
3|Sign-off|Have the experience signed off by a supervisor.
1|Assessment|Pass the required professional assessments.
1|Registration|Receive formal approval from the licensing body.`,
  );
  tree(
    "A community programme",
    "Community organising",
    "Pillar of the Commons",
    "Establish a lasting community programme",
    "Build a community programme that serves people through a full year and can continue under shared leadership.",
    `
1|Community mandate|Agree a specific need with the people involved.
1|A working team|Organise resources, roles and safeguards.
1|First year|Run the programme for a full year.
4|Opening season|Deliver the first series and collect feedback.
4|Second season|Adapt the programme with participants and run it again.
1|Succession|Help another organiser take over a full cycle.`,
  );
  tree(
    "A public exhibition",
    "Visual arts",
    "Keeper of the Gallery",
    "Stage a solo exhibition",
    "Create a coherent original body of work and present a full solo exhibition in a public venue or juried online gallery.",
    `
1|Collection|Complete the works for the show.
2|Concept|Choose a theme and develop a coherent series.
2|Production|Finish the pieces and prepare them for display.
1|Venue|Agree a public venue and exhibition dates.
1|Installation|Install and check the visitor experience.
1|Exhibition run|Open the full show to visitors and preserve its catalogue.`,
  );
  tree(
    "Habitat restoration",
    "Conservation",
    "Restorer of the Wild",
    "Restore a local habitat",
    "Complete a restoration project with local permission and document ecological recovery through two growing seasons.",
    `
1|Baseline|Agree scope and access with land stewards and document initial conditions.
1|Restoration|Carry out the agreed work with qualified local partners.
1|Monitoring|Compare the same indicators across two growing seasons.
4|First season|Record changes at the agreed observation points.
4|Second season|Repeat the observations and check evidence of recovery.
1|Stewardship|Agree ongoing care and share the findings with local partners.`,
  );
  tree(
    "An original stage production",
    "Performing arts",
    "Keeper of the Stage",
    "Take an original production to an audience",
    "Create and deliver a full-length original production through a public run with multiple performances.",
    `
1|Original material|Complete the score, script or choreography.
1|Production|Prepare the full show with the people involved.
3|Rehearsals|Rehearse every section.
3|Technical run|Run the whole production under performance conditions.
1|Public run|Deliver the advertised performances.
1|Archive|Preserve the programme, credits and performance dates.`,
  );
  function shelf(group, lines) {
    for (const line of lines.trim().split("\n")) {
      const [title, name, challenge] = line.split("|");
      titles.push({
        kind: "title",
        group,
        title,
        name,
        challenge,
      });
    }
  }
  shelf(
    "Scholarship and discovery",
    `
Doctor of the Discipline|Earn a doctorate|Meet the research, examination and award requirements and receive the degree.
Fellow of the Field|Win a competitive research fellowship|Receive a formal fellowship following independent competitive review of your work.
Voice of the Archive|Publish a major oral history archive|Lead a multi-year oral history project and deposit the collection with consent at a public institution.
Author of Discovery|Lead a peer-reviewed study|Lead an original investigation through peer review and publication in a scholarly venue.`,
  );
  shelf(
    "Craft and creation",
    `
Master of the Craft|Qualify as a master craftsperson|Earn formal master status from a recognised trade or craft body after assessed practice.
Composer of Worlds|Release an original album|Write and produce a full album of original music and release the finished record publicly.
Director’s Chair|Direct a feature film|Lead a feature-length film through production and a public screening or distribution.
Guardian of the Collection|Restore a heritage collection|Lead the conservation of a significant collection through formal acceptance by its custodian.`,
  );
  shelf(
    "Work and enterprise",
    `
Builder of an Enterprise|Build a business that sustains itself|Found an enterprise and serve paying customers through a full year with operating costs covered.
Keeper of the Standard|Shape an industry standard|Lead a substantial technical contribution adopted in a published standard by a recognised standards body.
Bridge to Practice|Bring an invention into use|Design an original solution, validate it independently and put it into sustained use outside your team.
Teacher of Teachers|Establish a training programme|Create an assessed curriculum, teach multiple cohorts and prepare other instructors to deliver it independently.`,
  );
  shelf(
    "Service and care",
    `
Guardian of a Legacy|Steward a year of complex care|Coordinate a full year of sustained care through a major life transition and establish reliable support. Keep other people’s details private.
Architect of Access|Remove a systemic barrier|Lead an accessibility redesign across an entire service and verify sustained improvement with the people affected.
Steward of a Home|Rehabilitate an uninhabitable home|Lead a full renovation from assessment through approval for occupancy and a household’s return.
Keeper of the Lifeline|Build a volunteer response network|Establish and sustain a trained volunteer network through a full year of active service and independent review.`,
  );
  shelf(
    "Language and culture",
    `
Interpreter of Worlds|Qualify as a professional interpreter|Pass a recognised professional interpreting assessment and receive full accreditation.
Keeper of Two Voices|Translate a complete book|Translate a full-length work and see the authorised translation published.
Voice Across Borders|Earn advanced language certification|Receive an independently assessed C2 language qualification or an equivalent top-level proficiency award.
Living Heritage|Sustain an endangered cultural practice|Work with a community across multiple years to transmit a tradition to a new group of independent practitioners.`,
  );
  shelf(
    "Competition and endurance",
    `
National Champion|Win a national championship|Place first at a recognised national championship in your discipline or classification.
Standard Bearer|Represent your country|Be selected and compete for a national team at an international event.
The Long Road|Finish a marathon|Complete the full marathon distance at an organised event and record the verified finish.
Keeper of the Summit|Reach the highest competitive division|Earn promotion through an established competitive league system and complete a full season in its highest division.`,
  );
  return {
    paths,
    titles,
  };
})();
if (typeof module !== "undefined") module.exports = Library;
