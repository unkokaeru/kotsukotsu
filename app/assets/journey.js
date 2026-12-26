"use strict";
const JourneyView = (() => {
  const navigation = {
    view: "",
    identifier: "",
    previous: null,
    review: null,
    copyText: "",
    period: "",
    draftTitle: null,
  };
  const currentJourney = () => plannerState.journey || Journey.blank();
  const facts = () => Journey.facts(plannerState, today());
  const path = (identifier) => currentJourney().paths.find((journeyPath) => journeyPath.id === identifier);
  const parent = (identifier) =>
    currentJourney().paths.find((journeyPath) =>
      journeyPath.nodes.some((milestone) => milestone.id === identifier),
    );
  const node = (identifier) => parent(identifier)?.nodes.find((milestone) => milestone.id === identifier);
  const titleOf = (journeyFacts) =>
    Journey.earned(journeyFacts).find((milestone) => milestone.id === currentJourney().equipped)?.title;
  const label = (adventureLabel, plain) => (currentJourney().plain ? plain : adventureLabel);
  const count = (quantity, word) => quantity + " " + word + (quantity === 1 ? "" : "s");
  const journeyButton = (actionType, buttonText, buttonStyle = "soft wide", buttonValue = "") =>
    actionButton("journey:" + actionType, buttonText, buttonStyle, buttonValue);
  const row = (actionType, identifier, head, info, imageName = "star") =>
    journeyButton(
      actionType,
      sprite(imageName, 26) +
        `<div class="grow"><b>${escapeMarkup(head)}</b>${supportingText(escapeMarkup(info))}</div>` +
        icon("right", 16),
      "journeyRow",
      identifier,
    );
  const group = (content) => `<div class="panel journeyGroup">${content}</div>`;
  const displayWhen = (calendarDay) =>
    calendarDay === "undated"
      ? "Date unknown"
      : calendarDay.length === 10
        ? formatDate(calendarDay, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : periodName(calendarDay);
  const periodName = (calendarDay) =>
    calendarDay === "undated"
      ? "Beyond the calendar"
      : calendarDay.length === 4
        ? calendarDay
        : formatDate(calendarDay + "-01", {
            month: "long",
            year: "numeric",
          });
  const tabs = ["Paths", "Titles", "Life story"];
  function display(name, body, up = null) {
    navigation.previous = up;
    const markup = up
      ? journeyButton("Back", icon("left", 16) + escapeMarkup(up[2] || "Back"), "text journeyBack")
      : `<div class="segment journeyTabs">${tabs.map((headingText, index) => journeyButton(["Paths", "Titles", "Book"][index], index === 1 ? label(headingText, "Records") : headingText, navigation.view === ["Paths", "Titles", "Book"][index] ? "on" : "")).join("")}</div>`;
    modalView("journey", name, markup + body, "setup journey");
  }
  const back = () => (navigation.previous ? show(...navigation.previous) : closeView());
  const legacy = (milestone) => !milestone.kind || milestone.kind === "legacy";
  const bank = [
    ...Library.titles,
    ...Library.paths.map((journeyPath) => ({
      ...journeyPath.nodes[0],
      group: "Project outcomes",
    })),
  ];
  function preview(name, what, body, up) {
    navigation.copyText = body;
    display(
      name,
      `<p>${escapeMarkup(what)}</p><label class="field">Text to copy<textarea readonly id="journeyCopy" rows="11">${escapeMarkup(body)}</textarea></label>${journeyButton("Copy", "Copy text", "primary wide")}<div role="status" id="journeyCopied"></div>`,
      up,
    );
  }
  function show(type, identifier = "") {
    navigation.view = type;
    navigation.identifier = identifier;
    const data = currentJourney();
    switch (type) {
      case "ImportBack":
        planDraft = navigation.review.importDraft;
        navigation.review = null;
        return importPlan(true);
      case "Paths":
        return paths();
      case "Tree":
        return path(identifier) ? tree(path(identifier)) : show("Paths");
      case "Quest":
        return node(identifier) ? quest(node(identifier)) : show("Paths");
      case "Titles":
        return titles();
      case "Shelf":
        return shelf();
      case "Book":
        return book();
      case "Light":
        return light();
      case "Prompt":
        return preview(
          "Journey prompt",
          "Paste these instructions into a chat app. Only this text is copied. You decide what to tell it.",
          'Help me design a kotsukotsu project. Ask about my outcome, evidence, and the phases, deliverables and smallest useful actions. Give everyday work kind "step". Reserve kind "title" for a rare, substantial achievement such as a degree or an entire published book. One title per major project, always at the root. Never invent achievements. Return only JSON like {"format":"kotsukotsu.journey/2","paths":[{"name":"A book","skill":"Writing","nodes":[{"kind":"title","name":"Publish a book","title":"Author of Record","challenge":"Publish a finished full-length book for readers."},{"kind":"step","name":"Manuscript","challenge":"Complete the full text.","within":0},{"kind":"step","name":"Opening chapter","challenge":"Revise chapter one.","within":1}]}]}. Up to 40 uniquely named paths (80 characters), optional skill or role (60), up to 2000 nodes each. Each needs name (100), challenge (320), kind and only for titles a title (80). Optional within is the zero-based index of an earlier parent. Nest freely. Optional tip (240), after (earlier suggestion), routine (200), target (1–9999). No IDs, evidence or results. Keep under 256 KiB.',
          ["Paths"],
        );
      case "Earlier":
        return earlier();
      case "Experience":
        return experience();
      case "Presets":
        return display(
          "Choose a path",
          supportingText(
            "Each path leads to one major outcome. Change the outline to match your own project.",
          ) +
            group(
              Library.paths
                .map((journeyPath, index) =>
                  row(
                    "Preset",
                    String(index),
                    journeyPath.name,
                    journeyPath.nodes[0].title,
                    ["book", "star", "book", "leaf", "house", "heart", "cup", "sun"][index],
                  ),
                )
                .join(""),
            ) +
            journeyButton("NewPath", "Make a custom path", "outline wide"),
          ["Paths"],
        );
      case "Preset": {
        const journeyPath = Library.paths[+identifier],
          existing = data.paths.find(
            (existingPath) => Journey.key(existingPath.name) === Journey.key(journeyPath.name),
          );
        return display(
          journeyPath.name,
          supportingText(
            escapeMarkup(
              label(
                "Final title · " + journeyPath.nodes[0].title,
                "Finish the steps and confirm the result.",
              ),
            ),
          ) +
            group(
              journeyPath.nodes
                .map(
                  (milestone, index) =>
                    `<div class="journeyRow"><div class="grow"><b>${index + 1}. ${escapeMarkup(milestone.name)}</b>${supportingText(escapeMarkup(milestone.challenge))}${milestone.within == null ? "" : supportingText("Part of " + (milestone.within + 1))}</div></div>`,
                )
                .join(""),
            ) +
            (existing
              ? journeyButton("Tree", "Open saved path", "primary wide", existing.id)
              : journeyButton("Take", "Add this path", "primary wide", identifier)),
          ["Presets"],
        );
      }
      case "Share": {
        const journeyPath = path(identifier);
        return preview(
          "Share a path",
          "Check for personal details in names, roles, skills and instructions. Results, dates, private context and routine links stay on your device. Paste into Import a plan.",
          Journey.share(journeyPath),
          ["Tree", identifier],
        );
      }
      case "Portfolio": {
        const milestone = node(identifier);
        return preview(
          "Portfolio note",
          "Only the text below goes to your clipboard. Check names and details before sharing.",
          [milestone.name, displayWhen(milestone.when), milestone.proof].join("\n"),
          ["Quest", identifier],
        );
      }
      case "CopyStory":
        return preview(
          "Copy chapter",
          "Check the text, including your personal memories. No separate journal entries are copied.",
          [periodName(navigation.period), ...Journey.prose(plannerState, navigation.period, today())].join(
            "\n\n",
          ),
          ["Book"],
        );
      case "Bulk":
      case "Goal":
      case "NewPath":
      case "EditPath":
      case "Profile":
      case "Record":
      case "Memory":
      case "NewQuest":
      case "EditQuest":
        return editor(type, identifier);
    }
  }
  function persistJourney(data, next, identifier = "", message = "") {
    if (!Journey.valid(data))
      return notice(
        "Check the fields, branch order and unfinished steps. Each path holds up to 2,000 items.",
      );
    const old = plannerState.journey;
    plannerState.journey = data;
    if (!persist()) {
      plannerState.journey = old;
      render();
      return findElement("#journeyForm")
        ? formError("Couldn’t save. The previous version is safe.")
        : notice("Couldn’t save your changes.");
    }
    render();
    show(next, identifier);
    if (message) notice(message);
  }
  const clone = () => JSON.parse(JSON.stringify(currentJourney()));
  const find = (data, identifier) =>
    data.paths.flatMap((journeyPath) => journeyPath.nodes).find((milestone) => milestone.id === identifier);
  const { entry, paths, tree, quest, titles, earlier, shelf, light, experience } = createJourneyPages({
    currentJourney,
    facts,
    titleOf,
    journeyButton,
    count,
    label,
    group,
    display,
    displayWhen,
    legacy,
    row,
    parent,
    bank,
  });
  const { book } = createJourneyStory({
    navigation,
    facts,
    currentJourney,
    journeyButton,
    display,
    count,
    periodName,
    group,
    row,
    displayWhen,
  });
  const { editor, save } = createJourneyEditor({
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
  });
  const { accept, load } = createJourneyImport({
    navigation,
    currentJourney,
    displayWhen,
    count,
    display,
    journeyButton,
  });
  const { handleAction } = createJourneyActions({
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
  });
  return { entry, handleAction, save, load, back, light };
})();
