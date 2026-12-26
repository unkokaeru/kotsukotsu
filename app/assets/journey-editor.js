"use strict";
function createJourneyEditor({
  navigation,
  currentJourney,
  display,
  periodName,
  path,
  journeyButton,
  node,
  parent,
  label,
  legacy,
  clone,
  find,
  persistJourney,
}) {
  function editor(type, identifier) {
    const data = currentJourney();
    const panel = (heading, body, saveAs, up) => display(heading, form("journeyForm", body, saveAs), up);
    if (type === "Profile")
      return panel(
        "Your profile",
        input("Name or nickname", "name", data.name, 60) +
          selectField(
            "Companion symbol",
            "avatar",
            optionMarkup(
              icons.map((iconName) => [iconName, iconName[0].toUpperCase() + iconName.slice(1)]),
              data.avatar,
            ),
          ) +
          input("Other roles · separate with commas", "roles", data.roles, 200) +
          supportingText("Path roles also appear on your profile.") +
          input("Equipment · tools you use", "gear", data.gear, 200) +
          input("Party · people or groups who help", "party", data.party, 200) +
          supportingText("Private on this device. Use nicknames and keep backups safe.") +
          check(
            "plain",
            "Simple language",
            data.plain,
            "Hide fantasy titles and levels. Keep paths, records and your story.",
          ),
        "Save profile",
        ["Paths"],
      );
    if (type === "Memory")
      return panel(
        periodName(navigation.period),
        note("What do you want to remember?", "text", data.chapters[navigation.period], 1600, 8) +
          supportingText("These words appear in the chapter. Clear the field to remove them."),
        "Save memory",
        ["Book"],
      );
    if (type === "NewPath" || type === "EditPath") {
      const editedPath = path(identifier);
      panel(
        editedPath ? "Edit path" : "New path",
        input("Path name", "name", editedPath?.name, 80, true) +
          input("Role · optional", "role", editedPath?.role, 60) +
          input("Skill · optional", "skill", editedPath?.skill, 60) +
          supportingText(
            "Use a skill like Writing to combine practice across paths and routines. Leave blank to use the path name.",
          ),
        "Save path",
        editedPath ? ["Tree", editedPath.id] : ["Paths"],
      );
      if (editedPath)
        findElement(".journey .inner").insertAdjacentHTML(
          "beforeend",
          journeyButton("DeletePath", "Remove path", "text wide", editedPath.id),
        );
      return;
    }
    if (type === "Record") {
      const achievement = node(identifier);
      return panel(
        "Record achievement",
        title(achievement.name, 3) +
          `<p>${escapeMarkup(achievement.challenge)}</p>` +
          field(
            "When did you do it?",
            "when",
            achievement.when === "undated" ? "" : achievement.when || today(),
            "text",
            'maxlength="10" placeholder="YYYY-MM-DD"',
            "Use YYYY, YYYY-MM or YYYY-MM-DD. Leave blank if unknown.",
          ) +
          note("What did you do? Include a result or reference.", "proof", achievement.proof, 1000, 4) +
          supportingText(
            "Use the real award name for a qualification. Avoid certificate numbers. This record is self-reported.",
          ) +
          check("confirm", "I’ve met this requirement", false),
        "Save achievement",
        ["Quest", identifier],
      );
    }
    if (type === "Bulk") {
      const owner = node(identifier);
      return panel(
        "Break into steps",
        title(owner.name, 3) +
          supportingText(
            "One step per line. You can open any step to add more levels. Each branch needs finishing before its parent.",
          ) +
          note("Steps", "lines", "", 30000, 8) +
          supportingText("Up to 100 characters per step. You can also paste a list."),
        "Add steps",
        ["Quest", identifier],
      );
    }
    const editing = type === "EditQuest",
      milestone = editing ? node(identifier) : navigation.draftTitle || {};
    const journeyPath = editing ? parent(identifier) : path(identifier),
      goal = type === "Goal" || (editing && !Journey.step(milestone));
    const options = journeyPath
      ? journeyPath.nodes.slice(0, editing ? journeyPath.nodes.indexOf(milestone) : journeyPath.nodes.length)
      : [];
    const routines = plannerState.tasks.filter(
      (routine) => !routine.archived || routine.id === milestone.link,
    );
    const choices = options.flatMap((possibleParent, index) =>
      !possibleParent.when || milestone.within === index
        ? [[String(index), index + 1 + ". " + possibleParent.name]]
        : [],
    );
    panel(
      editing ? "Edit milestone" : goal ? label("Major title", "Major outcome") : "New step",
      (journeyPath
        ? supportingText(escapeMarkup(journeyPath.name))
        : selectField(
            "Path",
            "path",
            optionMarkup(
              [
                ["", "Personal milestones"],
                ...data.paths
                  .filter((availablePath) => Journey.key(availablePath.name) !== "personal milestones")
                  .map((availablePath) => [availablePath.id, availablePath.name]),
              ],
              "",
            ),
          )) +
        input(goal ? "Major accomplishment" : "Step", "name", milestone.name, 100, true) +
        (goal
          ? input(label("Title to unlock", "Record label"), "title", milestone.title, 80, true) +
            supportingText("Use a title for something you would still be proud of years from now.")
          : "") +
        (legacy(milestone) && editing
          ? check(
              "promote",
              "Treat as a major accomplishment",
              false,
              "Select only for a significant outcome. Existing evidence will count.",
            )
          : "") +
        (goal &&
        journeyPath &&
        !editing &&
        journeyPath.nodes.some((candidateNode) => candidateNode.within == null && Journey.step(candidateNode))
          ? check(
              "wrap",
              "Include existing top-level steps",
              true,
              "Finish these branches before you record this title.",
            )
          : "") +
        (!goal && choices.length
          ? selectField(
              "Part of",
              "within",
              optionMarkup(
                [["", "Top level"], ...choices],
                milestone.within == null ? "" : String(milestone.within),
              ),
            )
          : "") +
        note(
          goal ? "What evidence will show you achieved it?" : "What counts as done? · optional",
          "challenge",
          milestone.challenge,
        ) +
        note("First step or resource · optional", "tip", milestone.tip, 240, 2) +
        field(
          "Target date · optional",
          "due",
          milestone.due || "",
          "date",
          'min="1900-01-01" max="2199-12-31"',
          "Earlier dates bring ready steps forward. Dates stay private and don’t schedule alerts.",
        ) +
        (options.length
          ? selectField(
              "Suggested first · optional",
              "after",
              optionMarkup(
                [
                  ["", "No suggestion"],
                  ...options.map((optionNode, index) => [String(index), optionNode.name]),
                ],
                milestone.after == null ? "" : String(milestone.after),
              ),
            )
          : "") +
        selectField(
          "Practice routine · optional",
          "link",
          optionMarkup(
            [
              ["", "None"],
              ...routines.map((routine) => [
                routine.id,
                routine.title + " · " + area(routine.area).name + " · " + clock(routine.time),
              ]),
            ],
            milestone.link || "",
          ),
        ) +
        field(
          "Review after this many check-ins",
          "target",
          milestone.target || 1,
          "number",
          'required min="1" max="9999"',
          "All recorded dates count. Linked steps use practice XP from the routine.",
        ) +
        (milestone.context ? note("Private context", "context", milestone.context, 280) : "") +
        (milestone.when
          ? supportingText("Edits change the existing record too. Reopen it first if the requirement is new.")
          : ""),
      goal ? "Save milestone" : "Save step",
      editing
        ? ["Quest", identifier]
        : navigation.draftTitle
          ? ["Shelf"]
          : journeyPath
            ? ["Tree", journeyPath.id]
            : ["Titles"],
    );
  }
  const note = (headingText, identifier, inputText = "", limit = 320, rows = 3) =>
    `<label class="field">${escapeMarkup(headingText)}<textarea name="${identifier}" rows="${rows}" maxlength="${limit}">${escapeMarkup(inputText)}</textarea></label>`;
  const input = (headingText, identifier, value = "", maximumLength = 80, required = false) =>
    field(
      headingText,
      identifier,
      value,
      "text",
      `maxlength="${maximumLength}" ${required ? "required" : ""}`,
    );
  function save(element) {
    const formData = new FormData(element),
      formValues = Object.fromEntries(
        [...formData].map(([fieldName, fieldValue]) => [fieldName, fieldValue.trim()]),
      );
    const data = clone(),
      journeyPath = data.paths.find((candidatePath) => candidatePath.id === navigation.identifier),
      milestone = find(data, navigation.identifier);
    switch (navigation.view) {
      case "Profile":
        Object.assign(data, {
          name: formValues.name,
          avatar: formValues.avatar,
          roles: formValues.roles,
          gear: formValues.gear,
          party: formValues.party,
          plain: !!formValues.plain,
        });
        return persistJourney(data, "Paths");
      case "Memory":
        if (formValues.text) data.chapters[navigation.period] = formValues.text;
        else delete data.chapters[navigation.period];
        return persistJourney(data, "Book");
      case "NewPath":
      case "EditPath": {
        if (!formValues.name) return formError("Name your path.");
        if (
          data.paths.some(
            (otherPath) =>
              otherPath !== journeyPath && Journey.key(otherPath.name) === Journey.key(formValues.name),
          )
        )
          return formError("You already have a path with this name.");
        const editedPath = journeyPath || {
          id: createIdentifier(),
          nodes: [],
        };
        if (!journeyPath) data.paths.push(editedPath);
        Object.assign(editedPath, {
          name: formValues.name,
          role: formValues.role,
          skill: formValues.skill,
        });
        return persistJourney(data, "Tree", editedPath.id);
      }
      case "Record":
        if (!formValues.proof || !formValues.confirm)
          return formError("Describe the result and confirm you met the requirement.");
        if (formValues.when && (!Journey.recordDate(formValues.when) || formValues.when > today()))
          return formError("Use a real year, month or date through today.");
        milestone.proof = formValues.proof;
        milestone.when = formValues.when || "undated";
        return persistJourney(data, "Quest", navigation.identifier);
      case "Earlier": {
        const chosen = new Set(formData.getAll("keep"));
        if (!chosen.size) return formError("Select a major achievement to keep as a title.");
        for (const reviewedPath of data.paths)
          for (const reviewedMilestone of reviewedPath.nodes)
            if (chosen.has(reviewedMilestone.id) && reviewedMilestone.when && legacy(reviewedMilestone))
              reviewedMilestone.kind = "title";
        return persistJourney(data, "Titles");
      }
      case "Bulk": {
        const owner = data.paths.find((candidatePath) => candidatePath.nodes.includes(milestone));
        if (!owner || milestone.when) return formError("Reopen this item first.");
        const lines = formValues.lines
          .split(/\r?\n/)
          .map((stepText) => stepText.trim())
          .filter(Boolean);
        if (!lines.length || lines.some((stepText) => stepText.length > 100))
          return formError("Add a step on each line, up to 100 characters each.");
        if (lines.length + owner.nodes.length > Journey.limit)
          return formError("This path has room for " + (Journey.limit - owner.nodes.length) + " more steps.");
        const within = owner.nodes.indexOf(milestone);
        for (const name of lines)
          owner.nodes.push({
            kind: "step",
            name,
            challenge: name,
            id: createIdentifier(),
            within,
          });
        return persistJourney(data, "Quest", navigation.identifier);
      }
      case "Goal":
      case "NewQuest":
      case "EditQuest": {
        const isGoal = navigation.view === "Goal" || (milestone && !Journey.step(milestone));
        if (!formValues.name || (isGoal && (!formValues.title || !formValues.challenge)))
          return formError("Enter the accomplishment, title and evidence needed.");
        let owner = milestone
          ? data.paths.find((candidatePath) => candidatePath.nodes.includes(milestone))
          : journeyPath ||
            data.paths.find((candidate) =>
              formValues.path
                ? candidate.id === formValues.path
                : Journey.key(candidate.name) === "personal milestones",
            );
        if (!owner) {
          owner = {
            id: createIdentifier(),
            name: "Personal milestones",
            role: "",
            nodes: [],
          };
          data.paths.push(owner);
        }
        const editedMilestone = milestone || {
          id: createIdentifier(),
        };
        if (!milestone && owner.nodes.length >= Journey.limit)
          return formError("This path is full. Start another path.");
        const kind = isGoal
          ? milestone && legacy(milestone) && !formValues.promote
            ? "legacy"
            : "title"
          : "step";
        Object.assign(editedMilestone, {
          name: formValues.name,
          kind,
          title: formValues.title || "",
          challenge: formValues.challenge || formValues.name,
          due: formValues.due,
          tip: formValues.tip,
          after: formValues.after ? +formValues.after : null,
          within: formValues.within ? +formValues.within : null,
          link: formValues.link,
          target: +formValues.target,
          context: formValues.context || "",
        });
        if (!milestone && formValues.wrap) {
          if (editedMilestone.after != null)
            return formError("Clear the suggested first step when grouping existing branches.");
          for (const outlineRow of owner.nodes) {
            if (outlineRow.after != null) outlineRow.after++;
            if (outlineRow.within != null) outlineRow.within++;
            else if (Journey.step(outlineRow)) outlineRow.within = 0;
          }
          owner.nodes.unshift(editedMilestone);
        } else if (!milestone) owner.nodes.push(editedMilestone);
        navigation.draftTitle = null;
        return persistJourney(data, "Quest", editedMilestone.id);
      }
    }
  }
  return { editor, save };
}
