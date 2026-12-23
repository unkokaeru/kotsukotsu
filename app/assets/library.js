"use strict";
// Each award has a visible real-world criterion. Numbers point to earlier quest rows.
const Library=(()=>{
    const paths=[];
    function tree(name,role,lines){
        const nodes=lines.trim().split("\n").map(row=>{
            const [parent,name,title,challenge,tip]=row.split("|");
            return {name,title,challenge,tip,after:+parent?+parent-1:null};
        });
        paths.push({name,role,nodes});
    }
    tree("Software development","Developer",`
0|Run a useful program|Sparkmaker|Write a program that does one useful thing. Run it on two inputs.|Start with a tiny command you wish you had.
1|Model the data|Keeper of Shapes|Choose a collection type for the program and explain one trade-off.|Draw the inputs and outputs on paper.
1|Test a failure|Fault Finder|Reproduce an error with a test. Fix it and keep the test.|Use a deliberately empty input.
2|Build an interface|Gatekeeper|Give a user or another program a documented way to use your work.|Write one working request and the expected reply.
3|Review a change|Second Pair of Eyes|Read a diff and record a concrete improvement and why it matters.|A self-review of yesterday’s work counts.
4|Ship a release|Keeper of the Live Realm|Publish a version others can run and verify it from a clean install.|Record the release name or URL and a smoke test.
6|Teach the route|Trail Guide|Help someone reproduce the build using only your notes, then fix a gap.|Try the instructions from a new folder.`);
    tree("Mathematics","Mathematician",`
0|Meet a definition|Keeper of Symbols|Write a definition in your own words with one example and one non-example.|Begin with a single symbol you keep seeing.
1|Construct a proof|Thread of Reason|Prove a claim and say where each assumption was used.|List the known facts before the conclusion.
1|Build a model|Maker of Worlds|Translate a real question into variables and equations.|Name one assumption that may fail.
2|Find a counterexample|Breaker of Conjectures|Disprove a plausible statement with a specific counterexample.|Test a boundary case.
3|Test a prediction|Oracle of Numbers|Compare a model output with observations and explain a discrepancy.|Keep the original prediction.
2|Explain a result|Chalk and Lantern|Help someone follow a proof or record a clear walkthrough.|Try one diagram and three sentences.
6|Complete a mathematics degree|Keeper of the Theorem|Record the exact mathematics award and its conferral date once confirmed.|Leave this open while results are pending.`);
    tree("Independent research","Researcher",`
0|Frame a question|Question Bearer|Write a question narrow enough to investigate and a test of success.|Try a single sentence.
1|Read critically|Margin Scribe|Compare two sources and record a disagreement or limitation.|Write a note in your own words.
1|Design the method|Compass Maker|Describe how you will test your question and check for error.|Name the smallest useful trial.
3|Run the study|Field Investigator|Complete the planned analysis and retain a reproducible record.|Include one unexpected outcome.
2|Write a discussion|Voice of the Archive|Relate a result to earlier work and explain a limitation.|A rough paragraph is enough to start.
4|Submit the project|Bound in Ink|Submit a finished project and save a record of submission.|Check the required format and deadline.
6|Present the findings|Keeper of the Lectern|Explain the work to an audience and record one question raised.|A short presentation counts.`);
    tree("Career and certification","Practitioner",`
0|Choose a credential|Pathfinder|Identify a credential worth pursuing and document its requirements.|Use the awarding body’s current syllabus.
1|Map the gaps|Surveyor|Compare the syllabus with your current experience.|Pick the least familiar topic.
1|Arrange the assessment|Timekeeper|Confirm a date or submission route and record what to bring.|Leave a margin for travel or upload.
2|Practise under constraints|Trial Runner|Try a practice assessment and note one error pattern.|Start with two questions.
4|Demonstrate the skill|Proof of Craft|Make a small example using the skill outside a practice test.|Explain your choices.
3|Sit the assessment|Trial Walker|Complete the assessment or submit the required work.|A result can come later.
6|Earn the qualification|Seal Bearer|Record the credential exactly as awarded by the issuer.|Record only an award you actually hold.`);
    tree("A home that works","Home keeper",`
0|Make one surface usable|Maker of Space|Return a surface to a state where you can use it.|Start with one object.
1|Fix a recurring snag|Quiet Engineer|Change where something lives and try the new arrangement.|Put it where you first look.
1|Plan a return|Doorway Keeper|Prepare a place for keys, bags or tomorrow’s essentials.|Try it after coming home.
2|Make a reliable meal|Hearth Tender|Prepare a meal you could make again on a difficult day.|Write the simplest usable version.
3|Make a reset list|Steward of Rooms|Test a short checklist for resetting one room.|Stop when the space is usable.
4|Build a small menu|Kitchen Cartographer|Save three reliable meals and their ingredients.|Include one that takes very little preparation.
5|Share the load|Keeper of Balance|Agree on or arrange a manageable way to share or simplify a household task.|Removing an unnecessary chore counts.`);
    tree("Relationships and community","Companion",`
0|Make contact|First Signal|Reach out to someone you want to stay in touch with.|A short message is enough.
1|Make time|Keeper of Hours|Arrange time together in a way that works for both of you.|Ask which kind of contact works.
1|Offer practical help|Helping Hand|Ask what would help and follow through on an agreed action.|Leave room for a no.
2|Listen closely|Quiet Harbour|Give a conversation your attention and check your understanding.|Keep other people’s words private.
3|Accept help|Open Gate|Ask for or accept support for a task you care about.|Name one small request.
4|Make a tradition|Keeper of Seasons|Repeat a shared activity that both of you want to keep.|Try a walk, game or meal.
5|Support a community|Neighbour of Many|Contribute to a group in a way they requested.|Describe your contribution without naming others.`);
    tree("Reading and writing","Storyteller",`
0|Choose a work|Page Turner|Read or listen to the opening of a book you chose.|Audio and print both count.
1|Keep a line|Margin Keeper|Record an idea in your own words and why it mattered.|A single line is enough.
1|Finish a book|Last Page|Read or listen to a whole book.|Record the title.
2|Draft a piece|Ink Starter|Write a full first draft of something you care about.|Ignore polish for this pass.
3|Connect two ideas|Thread Weaver|Connect two works or an idea to an experience of your own.|Try a short comparison.
4|Revise with purpose|Wordsmith|Revise a draft for a particular reader and say what changed.|Read a paragraph aloud.
6|Share a finished piece|Voice Beyond the Page|Show a finished piece to a reader you choose.|Private sharing counts.`);
    tree("Movement and rest","Explorer",`
0|Find a comfortable movement|First Footprint|Choose a movement that suits your body and try it at your own pace.|Adapt it to your space and capacity.
1|Create a short route|Wayfinder|Find an accessible route or short sequence that you could repeat.|An indoor route counts.
1|Recognise a limit|Keeper of Rest|Notice when a break is useful and make room for it.|Record what made the break possible.
2|Try a new setting|Roaming Light|Explore a different place or variation at a comfortable pace.|A change of room can count.
3|Prepare an easier option|Gentle Current|Try a lower-effort alternative and decide whether to keep it.|Choose what feels manageable to you.
2|Return to a favourite|Familiar Trail|Go back to a route or activity you enjoyed.|Keep the part you like.
5|Design a flexible week|Rhythm Keeper|Try a week with options for movement and rest and review what fit.|You decide how much is enough.`);
    const titles=[];
    function shelf(group,lines){
        for(const row of lines.trim().split("\n")){
            const [title,name]=row.split("|");
            titles.push({group,name,title,challenge:name+"."});
        }
    }
    shelf("Study and qualifications",`
Master of the Abstract|Receive a Master of Mathematics degree
Keeper of First Principles|Receive a bachelor’s degree
Scholar of the Summit|Receive a master’s degree
Doctor of the Unknown|Receive a doctorate
Threshold Scholar|Complete a first university module
Examiner of Ideas|Pass an examination
Keeper of Distinction|Receive a distinction on an assessed piece of work
Prize Scholar|Receive an academic prize
Apprentice Ascendant|Complete an apprenticeship
Scholar in Practice|Finish a vocational training programme
Return to the Academy|Complete a course after a break from education
Tutor of the Lantern|Deliver a tutoring session`);
    shelf("Technology",`
Architect of Clouds|Earn a cloud certification
Serpent Charmer|Build a useful project in Python
Mobile Artisan|Publish an Android app
Bridge of Systems|Connect two applications through an API
Night Watch|Automate a recurring workflow and test the result
Keeper of Releases|Set up a working automated release pipeline
Steel and Silicon|Build and run a C++ program
Keeper of the Commons|Make a public contribution to a shared project
Clockwork Gardener|Maintain a project through a second release
Keeper of Queries|Design and test a database query
Voice of the Interface|Improve an interface after a user test
Forge of Tools|Build a tool someone else uses`);
    shelf("Work and service",`
First Commission|Deliver a paid project
Mentor of the Forge|Support a colleague through a new task
Captain of a Small Ship|Lead a project to delivery
New Horizon|Start a new job
Keeper of the Charter|Found an organisation
Hand of the Guild|Complete a volunteer commitment
Council Seat|Accept a formal leadership appointment
Guide to the City|Write onboarding documentation
Architect of Order|Improve a process and document the change
Craft in Practice|Finish a placement or internship
Keeper of Trust|Renew a professional qualification
Torch Passer|Complete a handover`);
    shelf("Making and expression",`
Harmonic Artisan|Learn a piece of music
Stage Light|Perform for an audience
Bearer of Colour|Finish an original artwork
Maker of Games|Create a playable game
Lens Wanderer|Complete a photography project
Story Binder|Publish a piece of writing
Tongue of Two Lands|Hold a conversation in a new language
Thread and Needle|Make or repair a garment
Sculptor of Sound|Record an original piece of audio
Mind of the Board|Finish a chess game and review a move
Map of Thoughts|Build a personal collection of linked notes
Clockwork Player|Build a working game engine`);
    shelf("Daily life",`
Keeper of the Dawn|Build a morning routine that works for you
Evening Star|Find a wind-down routine you want to repeat
Small Repair|Mend something you use
Homeward Bound|Settle into a new home
Tender of Green|Care for a plant through a new leaf
Oven Alchemist|Bake something from scratch
Master of the Pantry|Prepare a meal from what you already have
Clear Waters|Find a workable personal care routine
Key Bearer|Pass a driving test
Trail of Many Miles|Complete a long-distance event of your choice
Safe Return|Resume a valued activity after a break
Keeper of Boundaries|Decline a commitment to make space for a priority`);
    shelf("Community and curiosity",`
Gatherer of Friends|Organise a get-together
Beacon in the Crowd|Help someone feel welcome in a group
Keeper of Memories|Preserve a meaningful memory
Quiet Advocate|Speak up for an access need
Mender of Bridges|Make a repair after a disagreement
Fellow Traveller|Help a friend reach a goal
Keeper of Letters|Send a thoughtful letter
First Crossing|Explore an unfamiliar place
Listener of Worlds|Finish an audiobook
Keeper of Traditions|Carry on a tradition you value
Seeker of Patterns|Investigate a question with your own data
Voice of Thanks|Express gratitude for something specific`);
    return {paths,titles};
})();
if(typeof module!=="undefined")module.exports=Library;
