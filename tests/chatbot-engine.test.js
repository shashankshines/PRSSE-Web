const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const engine = require("../assets/js/chatbot.js");

const chatbotSource = fs.readFileSync(
    path.join(__dirname, "../assets/js/chatbot.js"),
    "utf8"
);
const loaderSource = fs.readFileSync(
    path.join(__dirname, "../assets/js/script.js"),
    "utf8"
);

function productionResponse(question, context) {
    const result = engine.respond(question, context || {});
    assert.equal(result.handled, true, question);
    const presented = engine.present(result.answer, question);
    return {
        ...presented,
        context: result.context,
        questionState: result.questionState,
        primaryFactTypes: result.answer.primaryFactTypes,
        sources: result.answer.sources
    };
}

test("normalizes Indian English and common misspellings", () => {
    assert.equal(engine.normalize("  My  DAUGHTER is in 7TH std??  "),
        "my student is in grade 7");
    assert.equal(engine.normalize("labratory registration"), "laboratory registration");
    assert.equal(engine.normalize("maths and maths"), "mathematics and mathematics");
});

test("detects multiple intents and extracts grade and programme", () => {
    const result = engine.analyse("My son is in class 6. Can he join the laboratory programme and how much does it cost?");
    assert.ok(result.intents.includes("STUDENT_ELIGIBILITY"));
    assert.ok(result.intents.includes("LAB_ACTIVITIES"));
    assert.ok(result.intents.includes("ADMISSION_PROCESS"));
    assert.ok(result.intents.includes("FEES"));
    assert.equal(result.entities.grade, "6");
});

test("detects programme names and subjects", () => {
    const result = engine.analyse("What subjects are covered in the Raman Explorer for grade 9?");
    assert.equal(result.entities.grade, "9");
    assert.equal(result.entities.programme, "Raman Explorer");
});

test("detects emotional cues without changing entities", () => {
    const urgent = engine.analyse("This is urgent, how do I register today?");
    assert.ok(urgent.emotionalCues.includes("urgency"));
    assert.equal(urgent.entities.grade, null);

    const confused = engine.analyse("I am confused. What does this class mean?");
    assert.ok(confused.emotionalCues.includes("confusion"));
});

test("falls back to unknown only when no supported intent matches", () => {
    assert.deepEqual(engine.detectIntents("canary"), ["UNKNOWN"]);
    assert.ok(engine.detectIntents("what are the opening hours").includes("OPENING_HOURS"));
    assert.equal(engine.respond("What subjects are covered in Grade 9?", {}).handled, false);
});

test("the browser submission path loads, dispatches, and renders the shared engine response", () => {
    assert.match(loaderSource, /new URL\(["']chatbot\.js["'],/);

    const findAnswerStart = chatbotSource.indexOf("function findAnswer(query)");
    const findAnswerEnd = chatbotSource.indexOf("\n    addMessage(welcomeMessage", findAnswerStart);
    const findAnswerSource = chatbotSource.slice(findAnswerStart, findAnswerEnd);
    assert.ok(findAnswerSource.indexOf("chatbotEngine.classifyQuestion(query, conversationContext)") <
        findAnswerSource.indexOf("getGradeSubjectAnswer(query)"));
    assert.match(findAnswerSource, /chatbotEngine\.present\(policyResult\.answer, query\)/);

    const submitStart = chatbotSource.indexOf('form.addEventListener("submit"');
    const submitEnd = chatbotSource.indexOf("\n    });", submitStart);
    const submitSource = chatbotSource.slice(submitStart, submitEnd);
    assert.match(submitSource, /indexPromise\.then\([\s\S]*?findAnswer\(question\)/);
    assert.match(submitSource, /addMessage\(answer\.text, "assistant"/);
    assert.match(chatbotSource, /button\.textContent;\s*form\.requestSubmit\(\)/);
});

test("retains grade and programme context for follow-up questions", () => {
    const firstContext = engine.resolveContext(
        "My daughter is in class 6. Can she join the laboratory programme?",
        {}
    );
    assert.equal(firstContext.resolved.grade, "6");
    assert.equal(firstContext.resolved.role, "student");

    const feesContext = engine.resolveContext(
        "What about the fees?",
        { grade: firstContext.resolved.grade, programme: "Laboratory Training Programme" }
    );
    assert.equal(feesContext.resolved.grade, "6");
    assert.equal(feesContext.resolved.programme, "Laboratory Training Programme");
    assert.ok(feesContext.analysis.intents.includes("FEES"));
});

test("requests clarification for an ambiguous follow-up", () => {
    const result = engine.resolveContext("What about that?", {});
    assert.equal(result.resolved.needsClarification, true);
});

test("production response path answers location questions without unsolicited contact facts", () => {
    const questions = [
        "Where is PRSSE located?",
        "How can I reach PRSSE?",
        "Where is your centre?",
        "Is PRSSE near Shankar Nagar Metro Station?"
    ];

    questions.forEach((question) => {
        const answer = productionResponse(question);
        assert.match(answer.text, /^PRSSE is on the 2nd floor/);
        assert.match(answer.text, /Shankar Nagar Metro Station/);
        assert.doesNotMatch(answer.text, /72498|@/);
        assert.ok(answer.sources.some((source) => source.url === "contact.html"));
    });
});

test("production response path answers phone and email questions precisely", () => {
    const phone = productionResponse("What is the contact number?");
    assert.match(phone.text, /^\s*You can call PRSSE at \+91 72498 11866/);
    assert.doesNotMatch(phone.text, /@|Shankar Nagar/);

    const genericContact = productionResponse("How can I contact PRSSE?");
    assert.match(genericContact.text, /You can call PRSSE/);
    assert.match(genericContact.text, /email address/);

    const email = productionResponse("What is the email address?");
    assert.match(email.text, /^You can email PRSSE at prsscienceexploratory@gmail\.com/);
    assert.doesNotMatch(email.text, /72498|Shankar Nagar/);
});

test("production response path answers opening-hour variations without extras", () => {
    [
        "When can I visit?",
        "Is the centre open on Sunday?",
        "What are your visiting hours?",
        "What are PRSSE's timings?",
        "When is PRSSE open?"
    ].forEach((question) => {
        const answer = productionResponse(question);
        assert.match(answer.text, /^PRSSE is open Tuesday to Sunday, 10:00 AM–6:00 PM/);
        assert.doesNotMatch(answer.text, /72498|@|Shankar Nagar/);
    });
});

test("production response preserves order for multi-intent contact questions", () => {
    const locationAndPhone = productionResponse(
        "Where is PRSSE and what is the contact number?",
    );
    assert.match(locationAndPhone.text, /^PRSSE is on the 2nd floor/);
    assert.ok(locationAndPhone.text.indexOf("If you’d like to speak with someone before visiting") >
        locationAndPhone.text.indexOf("PRSSE is on the 2nd floor"));
    assert.match(locationAndPhone.text, /you can call PRSSE at \+91 72498 11866/i);

    const hoursAndAddress = productionResponse(
        "What are the opening hours and address?",
    );
    assert.ok(hoursAndAddress.text.indexOf("PRSSE is open") <
        hoursAndAddress.text.indexOf("PRSSE is on the 2nd floor"));
});

test("production response resolves a phone follow-up from the previous location turn", () => {
    const location = productionResponse("Where is PRSSE located?");
    const followUp = productionResponse("Can I call them?", location.context);
    assert.match(followUp.text, /^You can call PRSSE at \+91 72498 11866/);
    assert.doesNotMatch(followUp.text, /Shankar Nagar|Tuesday|@/);
});

test("production response switches to programmes without retaining location facts", () => {
    const location = productionResponse("Where is PRSSE located?");
    const programmes = productionResponse("What programmes are available?", location.context);
    assert.match(programmes.text, /programmes for students, teachers, and citizens/i);
    assert.doesNotMatch(programmes.text, /Shankar Nagar|Nagpur|440010|72498|@/);
    assert.equal(programmes.context.activeTopic, "PROGRAMME_DETAILS");
    assert.equal(programmes.context.lastPrimaryFact, null);
    assert.ok(programmes.sources.some((source) => source.url === "programs.html"));
});

test("exact fact type dominates supplementary facts in retrieval ranking", () => {
    assert.deepEqual(engine.scoreFactRelevance("physicalAddress", ["physicalAddress"], false), {
        category: "PRIMARY",
        score: 100
    });
    assert.ok(engine.scoreFactRelevance("physicalAddress", ["phoneNumber"], false).score <
        engine.scoreFactRelevance("phoneNumber", ["phoneNumber"], false).score);
    assert.equal(engine.scoreFactRelevance("phoneNumber", ["physicalAddress"], false).category, "SUPPLEMENTARY");
});

test("registration questions get a process explanation and official links", () => {
    ["How can I register?", "Where do I apply?", "Is online registration available?"].forEach((question) => {
        const answer = productionResponse(question);
        assert.match(answer.text, /To register, visit the Announcements page/i);
        assert.match(answer.text, /choose the form.*Follow that form’s instructions/i);
        assert.doesNotMatch(answer.text, /Shankar Nagar|Nagpur|440010/);
    });
    assert.ok(engine.policies.REGISTRATION.requiredFactTypes.includes("registrationProcess"));
});

test("exam fees stay distinct from programme fees and cite the official FAQ", () => {
    const examFee = productionResponse("What is the fee for the Entrance Exam?");
    assert.match(examFee.text, /entrance exam fee is ₹50.*UPI/i);
    assert.ok(examFee.sources.some((source) => source.url === "index.html"));

    const programmeFee = productionResponse("How much does the Laboratory Training Programme cost?");
    assert.match(programmeFee.text, /current programme fee is not confirmed/i);
    assert.doesNotMatch(programmeFee.text, /₹50|UPI/);
});

test("responses connect requested facts naturally and acknowledge explicit confusion", () => {
    const contact = productionResponse("Where is PRSSE and can I call them?");
    assert.match(contact.text, /^PRSSE is on the 2nd floor/);
    assert.match(contact.text, /If you’d like to speak with someone before visiting/);
    assert.doesNotMatch(contact.text, /email|prsscienceexploratory@gmail\.com/i);

    const registration = productionResponse("I don't understand the registration process.");
    assert.match(registration.text, /^I understand—the registration steps can be unclear\./);
    assert.match(registration.text, /To register, visit the Announcements page/);

    const parentQuestion = productionResponse("My son is in class 6. Can he join?");
    assert.match(parentQuestion.text, /Grade 6 is listed for PRSSE’s Homi Bhabha Explorer Programme/i);
    assert.match(parentQuestion.text, /students entering Grades 6, 7, or 8/i);
    assert.match(parentQuestion.text, /entrance exam/i);
});

test("composes every requested fact for multi-part programme questions", () => {
    const laboratory = productionResponse(
        "Tell me about the laboratory programme, who can join and how much does it cost?"
    );
    assert.match(laboratory.text, /hands-on experience in Biology, Chemistry, Physics, and Mathematics/i);
    assert.match(laboratory.text, /students entering Grades 6, 7, or 8/i);
    assert.match(laboratory.text, /current programme fee is not confirmed/i);
    assert.doesNotMatch(laboratory.text, /can’t find verified PRSSE information/i);

    const visit = productionResponse(
        "Where is PRSSE, when can I visit and whom should I contact?"
    );
    assert.ok(visit.text.indexOf("PRSSE is on the 2nd floor") < visit.text.indexOf("PRSSE is open"));
    assert.ok(visit.text.indexOf("PRSSE is open") < visit.text.indexOf("You can call PRSSE"));
    assert.match(visit.text, /72498 11866/);

    const student = productionResponse(
        "My daughter is in class 6. Can she join, how do I register and when do sessions happen?"
    );
    assert.match(student.text, /Grade 6/);
    assert.match(student.text, /To register, visit the Announcements page/);
    assert.match(student.text, /70–80 sessions.*two two-hour sessions each week/i);
    assert.match(student.text, /35–40 two-hour sessions per year/i);
    assert.doesNotMatch(student.text, /your son|your daughter/i);
});

test("asks which programme before answering an unanchored session schedule", () => {
    const result = productionResponse("How often do sessions happen?");
    assert.match(result.text, /Which programme’s session schedule would you like/i);
    assert.doesNotMatch(result.text, /70–80 sessions|35–40 sessions/);
});

test("asks which activity before guessing an unanchored deadline", () => {
    const result = productionResponse("When is the last date?");
    assert.equal(result.questionState.state, "AMBIGUOUS");
    assert.match(result.text, /Which programme, event, or application/i);
});

test("deadline answers use the named notice and clearly flag expired dates", () => {
    const entry = {
        heading: "Science Fair 2026 - Call for Entries",
        text: "Projects can be submitted from May 15 to June 30, 2026. All categories welcome!"
    };
    const result = engine.composeDeadlineAnswer(entry, new Date("2026-12-04T00:00:00"));
    assert.match(result, /May 15, 2026 to June 30, 2026/);
    assert.match(result, /That date has passed/i);
    assert.match(result, /can’t confirm whether a newer deadline is open/i);

    const undated = engine.composeDeadlineAnswer({ heading: "Programme notice", text: "Students are invited to take part." });
    assert.match(undated, /couldn’t find a confirmed deadline/i);
});

test("deadline follow-ups resolve against the active announcement", () => {
    const context = {
        lastTopic: {
            intent: "EVENTS",
            title: "Science Fair 2026",
            sources: [{ title: "Science Fair 2026 - Call for Entries", url: "notices.html" }]
        },
        lastEvidence: [{
            heading: "Science Fair 2026 - Call for Entries",
            text: "Projects can be submitted from May 15 to June 30, 2026.",
            url: "https://www.prsscienceexploratory.in/notices.html"
        }]
    };
    const result = productionResponse("When is the last date?", context);
    assert.match(result.text, /June 30, 2026/);
    assert.match(result.text, /That date has passed/i);
    assert.equal(result.sources[0].url, "notices.html");
});

test("emotional adaptation recognises expressed interest and repeated contact difficulty", () => {
    const interest = engine.analyse("My son is very interested in science.");
    assert.ok(interest.emotionalCues.includes("excitement"));
    const frustration = engine.analyse("I tried to contact PRSSE several times.");
    assert.ok(frustration.emotionalCues.includes("frustration"));

    const composed = engine.adaptTone(
        "PRSSE offers programmes for students.",
        interest.emotionalCues,
        "My son is very interested in science."
    );
    assert.match(composed, /^It’s great that your son is interested in science/);
    assert.match(engine.adaptTone("You can call PRSSE.", frustration.emotionalCues), /^I’m sorry you’ve run into difficulty/);
});

test("natural contact and timing questions receive direct responses", () => {
    const speak = productionResponse("Can I speak to someone?");
    assert.match(speak.text, /^You can call PRSSE at \+91 72498 11866/);

    const timing = productionResponse("What is the timing?");
    assert.match(timing.text, /^PRSSE is open Tuesday to Sunday, 10:00 AM–6:00 PM/);
});

test("standalone vague references ask for clarification instead of guessing pages", () => {
    const result = engine.respond("What is it all about?", {});
    assert.equal(engine.classifyQuestion("What is it all about?", {}).state, "AMBIGUOUS");
    assert.match(result.answer.text, /What would you like me to explain/i);
    assert.doesNotMatch(result.answer.text, /Based on the PRSSE information|appears to relate|linked page gives/i);
});

test("homepage context does not turn a vague question into a guess", () => {
    const pageKind = engine.pageKindForPathname("/", ["index.html"]);
    assert.equal(pageKind, "general");
    assert.equal(engine.pageKindForPathname("/index.html", ["index.html"]), "general");
    assert.equal(engine.pageKindForPathname("/notices.html", ["index.html"]), "announcement-list");

    const context = {
        currentPage: {
            kind: pageKind,
            evidence: [{ text: "Hands-on science sessions inspiring curiosity and creativity." }]
        }
    };
    const result = engine.respond("What is it all about?", context);
    assert.equal(engine.classifyQuestion("What is it all about?", context).state, "AMBIGUOUS");
    assert.match(result.answer.text, /What would you like me to explain/i);
});

test("announcement-list page context clarifies which announcement the visitor means", () => {
    const context = { currentPage: { kind: "announcement-list", title: "Announcements" } };
    const result = engine.respond("What is it all about?", context);
    assert.equal(engine.classifyQuestion("What is it all about?", context).state, "AMBIGUOUS");
    assert.match(result.answer.text, /PRSSE does in general.*particular announcement/i);
});

test("a specific science fair follow-up uses verified preceding announcement facts", () => {
    const context = {
        lastTopic: {
            intent: "CONTENT_LOOKUP",
            title: "Science Fair 2026 - Call for Entries",
            sources: [{ title: "Science Fair 2026 - Call for Entries", url: "notices.html" }]
        },
        lastEvidence: [{
            title: "Notices",
            heading: "Science Fair 2026 - Call for Entries",
            text: "Students are invited to participate in the Annual Science Fair 2026. Projects can be submitted from May 15 to June 30, 2026. All categories welcome!",
            url: "https://www.prsscienceexploratory.in/notices.html"
        }]
    };
    const result = engine.respond("What is it all about?", context);
    assert.equal(engine.classifyQuestion("What is it all about?", context).state, "CONTEXT_RESOLVABLE");
    assert.match(result.answer.text, /Science Fair 2026 invites students to take part/);
    assert.match(result.answer.text, /May 15 to June 30, 2026/);
    assert.match(result.answer.text, /Projects in all categories are welcome/);
});

test("programme benefits and registration steps resolve from conversation context", () => {
    const programmeContext = {
        lastTopic: { intent: "PROGRAMME_DETAILS", title: "Laboratory Training Programme" },
        lastAnswer: "The Laboratory Training Programme is for students entering Grades 6, 7, and 8, who can continue to Grade 9. Students carry out hands-on experiments, analyse data, and build critical thinking and teamwork."
    };
    const useful = engine.respond("Is this useful for my child?", programmeContext);
    assert.equal(engine.classifyQuestion("Is this useful for my child?", programmeContext).state, "CONTEXT_RESOLVABLE");
    assert.match(useful.answer.text, /good fit if the programme matches your child’s grade and interests/i);
    assert.match(useful.answer.text, /Grades 6, 7, and 8/i);
    assert.match(useful.answer.text, /critical thinking/i);

    const registrationContext = {
        lastTopic: { intent: "REGISTRATION", title: "Registration" },
        lastAnswer: "To register, visit the Announcements page and choose the form for your activity."
    };
    const next = engine.respond("What happens next?", registrationContext);
    assert.equal(engine.classifyQuestion("What happens next?", registrationContext).state, "CONTEXT_RESOLVABLE");
    assert.match(next.answer.text, /choose the registration form.*follow its instructions/i);
    assert.match(next.answer.text, /check the notice/i);
});

test("participation follow-ups use announcement instructions and acknowledge missing submission steps", () => {
    const context = {
        lastTopic: { intent: "CONTENT_LOOKUP", title: "Science Fair 2026" },
        lastEvidence: [{
            heading: "Science Fair 2026 - Call for Entries",
            text: "Students are invited to participate in the Annual Science Fair 2026. Projects can be submitted from May 15 to June 30, 2026. All categories welcome!",
            url: "https://www.prsscienceexploratory.in/notices.html"
        }]
    };
    const result = engine.respond("How can I participate?", context);
    assert.equal(engine.classifyQuestion("How can I participate?", context).state, "CONTEXT_RESOLVABLE");
    assert.match(result.answer.text, /May 15 to June 30, 2026/);
    assert.match(result.answer.text, /doesn’t state how to submit/i);
    assert.match(result.answer.text, /contact PRSSE to confirm/i);

    const simplified = engine.respond("Can you explain it simply?", context);
    assert.match(simplified.answer.text, /^In simple terms,/);
    assert.match(simplified.answer.text, /Science Fair 2026/);
});

test("unsupported named programmes are acknowledged rather than replaced by general content", () => {
    const question = "Tell me about the Quantum Discovery Programme";
    assert.equal(engine.classifyQuestion(question, {}).state, "UNKNOWN_INFORMATION");
    const result = engine.respond(question, {});
    assert.match(result.answer.text, /can’t find verified PRSSE information/i);
    assert.doesNotMatch(result.answer.text, /PRSSE offers programmes for students/i);
});

test("a clear topic change overrides earlier announcement context", () => {
    const context = {
        lastTopic: { intent: "CONTENT_LOOKUP", title: "Science Fair 2026" },
        lastEvidence: [{
            title: "Notices",
            heading: "Science Fair 2026",
            text: "Students are invited to participate in the Annual Science Fair 2026.",
            url: "https://www.prsscienceexploratory.in/notices.html"
        }]
    };
    const result = engine.respond("Where is PRSSE located?", context);
    assert.equal(engine.classifyQuestion("Where is PRSSE located?", context).state, "CLEAR_INTENT");
    assert.match(result.answer.text, /^PRSSE is on the 2nd floor/);
    assert.doesNotMatch(result.answer.text, /Science Fair|notice|May 15/);
});

test("retrieval relevance cannot substitute for clear intent or verified topic evidence", () => {
    const entry = {
        title: "Notices",
        heading: "Science Fair 2026 - Call for Entries",
        text: "Students are invited to participate in the Annual Science Fair 2026. Projects can be submitted from May 15 to June 30, 2026.",
        url: "https://www.prsscienceexploratory.in/notices.html"
    };
    const vagueState = engine.classifyQuestion("What is it all about?", {});
    const vagueAssessment = engine.assessRetrievalConfidence(
        "What is it all about?",
        [{ entry: entry, score: 100 }],
        vagueState,
        "https://www.prsscienceexploratory.in"
    );
    assert.equal(vagueAssessment.accepted, false);

    const specificQuestion = "Tell me about Science Fair 2026";
    const specificAssessment = engine.assessRetrievalConfidence(
        specificQuestion,
        [{ entry: entry, score: 20 }],
        engine.classifyQuestion(specificQuestion, {}),
        "https://www.prsscienceexploratory.in"
    );
    assert.equal(specificAssessment.accepted, true);
    assert.ok(specificAssessment.intentConfidence >= 0.65);
    assert.ok(specificAssessment.factRelevance >= 0.6);
    assert.equal(specificAssessment.factVerification, true);

    const unrelated = engine.assessRetrievalConfidence(
        "Tell me about Quantum Discovery",
        [{ entry: entry, score: 100 }],
        engine.classifyQuestion("Tell me about Quantum Discovery", {}),
        "https://www.prsscienceexploratory.in"
    );
    assert.equal(unrelated.accepted, false);
});
