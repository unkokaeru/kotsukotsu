"use strict";
function createJourneyActions({
  navigation,
  back,
  accept,
  bank,
  show,
  clone,
  find,
  persistJourney,
  currentJourney,
  facts,
  display,
  journeyButton,
}) {
  async function handleAction(action, identifier, confirmed) {
    if (
      !confirmed &&
      ["Back", "DeletePath"].includes(action) &&
      protectDraft(() => handleAction(action, identifier, true))
    )
      return;
    try {
      if (action === "Back") return back();
      if (action === "Accept") return accept();
      if (action === "Import") return importPlan();
      if (action === "Copy") {
        try {
          if (native) native.copyInstructions(navigation.copyText);
          else await navigator.clipboard.writeText(navigation.copyText);
          findElement("#journeyCopied").textContent = "Copied";
        } catch {
          findElement("#journeyCopy")?.select();
          if (findElement("#journeyCopied"))
            findElement("#journeyCopied").textContent = "Use Copy on the selected text.";
        }
        return;
      }
      if (action === "Day") return go("today", identifier);
      if (action === "Note") return journal(identifier);
      if (action === "Practice") {
        go("today");
        return detail(identifier + "@" + today());
      }
      if (action === "Idea") {
        navigation.draftTitle = bank[+identifier];
        return show("Goal");
      }
      if (action === "NewQuest" || action === "Goal") navigation.draftTitle = null;
      if (action === "Done") {
        const data = clone(),
          milestone = find(data, identifier),
          journeyPath = data.paths.find((record) => record.nodes.includes(milestone));
        if (!milestone || milestone.when || !Journey.step(milestone)) return;
        const outlineRow = Journey.outline(journeyPath).rows[journeyPath.nodes.indexOf(milestone)];
        if (outlineRow.done !== outlineRow.total) return notice("Finish the smaller steps first.");
        milestone.when = today();
        milestone.proof = milestone.challenge;
        const up = journeyPath.nodes[milestone.within];
        return persistJourney(
          data,
          up ? "Quest" : "Tree",
          up?.id || journeyPath.id,
          !outlineRow.total && !milestone.link && !data.plain ? "Step complete · +10 XP" : "Step complete",
        );
      }
      if (action === "Take") {
        const data = Journey.merge(currentJourney(), [Library.paths[+identifier]], createIdentifier);
        return persistJourney(data, "Tree", data.paths.at(-1).id);
      }
      if (action === "Equip") {
        const data = clone();
        if (!Journey.earned(facts()).some((candidate) => candidate.id === identifier)) return show("Titles");
        data.equipped = data.equipped === identifier ? "" : identifier;
        return persistJourney(data, "Paths");
      }
      if (["DeletePath", "Reopen", "Remove"].includes(action)) {
        const deleting = action === "DeletePath",
          again = action === "Reopen";
        const notificationText = deleting
          ? "This removes this path and all its milestones, evidence and titles. Your routines stay."
          : again
            ? "This removes the completion date and evidence from the record and updates your story."
            : "This item and its record will be removed. Its steps move up one level. Your routines stay.";
        return display(
          deleting ? "Remove path?" : again ? "Reopen milestone?" : "Remove milestone?",
          `<p>${notificationText}</p>${journeyButton("Do" + action, again ? "Reopen" : "Remove", "outline wide", identifier)}`,
          [deleting ? "Tree" : "Quest", identifier, "Cancel"],
        );
      }
      if (["DoDeletePath", "DoReopen", "DoRemove"].includes(action)) {
        const data = clone(),
          journeyPath = data.paths.find(
            (candidatePath) =>
              candidatePath.id === identifier ||
              candidatePath.nodes.some((milestone) => milestone.id === identifier),
          );
        if (action === "DoDeletePath")
          data.paths = data.paths.filter((candidatePath) => candidatePath !== journeyPath);
        else if (action === "DoReopen") {
          const milestone = find(data, identifier);
          delete milestone.when;
          delete milestone.proof;
        } else
          journeyPath.nodes = Journey.removeNode(
            journeyPath,
            journeyPath.nodes.findIndex((milestone) => milestone.id === identifier),
          );
        if (
          !data.paths.some((candidatePath) =>
            candidatePath.nodes.some((milestone) => milestone.when && milestone.id === data.equipped),
          )
        )
          data.equipped = "";
        return persistJourney(data, action === "DoDeletePath" ? "Paths" : "Tree", journeyPath.id);
      }
      return show(action, identifier);
    } catch (error) {
      notice(error.message);
    }
  }
  return { handleAction };
}
