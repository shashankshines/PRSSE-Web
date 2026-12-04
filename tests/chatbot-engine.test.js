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

function htmlNode(tagName, options) {
    const settings = options || {};
    const children = settings.children || [];
    const classes = new Set(String(settings.className || "").split(/\s+/).filter(Boolean));
    const attributes = settings.attributes || {};
    return {
        tagName: String(tagName).toUpperCase(),
        children: children,
        classList: {
            contains: (name) => classes.has(name)
        },
        getAttribute: (name) => attributes[name] || "",
        href: attributes.href || "",
        get textContent() {
            return String(settings.text || "") + children.map((child) => child.textContent || "").join("");
        }
    };
}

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

test("understands short keywords, programme aliases, and controlled spelling variants", () => {
    const cases = [
        ["Syllabus?", "SUBJECTS"],
        ["syllabous", "SUBJECTS"],
        ["Courses?", "PROGRAMMES"],
        ["Eligibility?", "ELIGIBILITY"],
        ["Fees?", "FEES"],
        ["Facilities?", "FACILITIES"],
        ["facilites", "FACILITIES"],
        ["Teachers?", "TEACHERS"],
        ["Can parents visit?", "VISITORS"],
        ["Events?", "EVENTS"],
        ["LEP?", "PROGRAMMES"],
        ["What is the Core Annual Student Programme?", "PROGRAMMES"],
        ["What programmes are available for teachers?", "PROGRAMMES"],
        ["What are PRSSE’s objectives?", "OBJECTIVES"],
        ["How does PRSSE teach science?", "APPROACH"],
        ["Tell me about hands-on learning", "APPROACH"],
        ["Astronomy?", "SUBJECTS"],
        ["Workshops?", "ACTIVITIES"],
        ["Contact?", "CONTACT"],
        ["Location?", "LOCATION"],
        ["RAISE", "TEACHERS"],
        ["LTP", "PROGRAMMES"]
    ];
    cases.forEach(([query, attribute]) => {
        assert.equal(engine.recognizeInformationAttribute(query), attribute, query);
        assert.equal(engine.classifyQuestion(query, {}).state, "CLEAR_INTENT", query);
    });
    assert.equal(engine.classifyQuestion("Timings?", {}).state, "AMBIGUOUS");
    assert.equal(engine.classifyQuestion("Timings?", {}).reason, "multiple-timing-types");

    assert.equal(engine.extractEntities("LTP eligibility").programme, "Laboratory Training Programme");
    assert.equal(engine.extractEntities("LEP").programme, "Laboratory Exposure Programme");
    assert.equal(engine.extractEntities("Core Annual Student Programme").programme, "Core Annual Student Programme");
    assert.equal(engine.resolveIntents("LTP fees", {})[0].feeType, "programme");
    assert.ok(engine.resolveIntents("LTP timings", {}).some((request) =>
        request.intent === "SESSION_SCHEDULE" &&
        request.programme === "Laboratory Training Programme"
    ));
    assert.equal(engine.recognizeInformationAttribute("RAISE timings"), "SCHEDULE");
    assert.equal(engine.classifyQuestion("RAISE timings", {}).state, "CLEAR_INTENT");
    assert.equal(engine.normalize("What is PRSSE ke baare mein batao?"), "what is prsse about tell");
});

test("diagnostic snapshots are structured, privacy-filtered, and inert by default", () => {
    const trace = engine.createDiagnosticTrace(
        "My name is Shashank, email me at visitor@example.org or call +91 98765 43210",
        { state: "CLEAR_INTENT", intent: "CONTACT_INFORMATION", intentConfidence: 0.95 },
        { activeTopic: "CONTACT_INFORMATION" }
    );

    assert.equal(trace.intent, "CONTACT_INFORMATION");
    assert.equal(trace.intentConfidence, 0.95);
    assert.equal(trace.resolvedConversationTopic, "CONTACT_INFORMATION");
    assert.match(trace.normalizedQuestion, /redacted/);
    assert.doesNotMatch(trace.normalizedQuestion, /Shashank|visitor@example\.org|98765/);
    assert.deepEqual(trace.candidates, []);
    assert.equal(trace.executionPath, null);
    assert.equal(trace.assessment, null);
    assert.equal(trace.compositionPath, null);
    assert.equal(trace.clarificationReason, null);
    const ambiguous = engine.createDiagnosticTrace(
        "What are the timings?",
        engine.classifyQuestion("What are the timings?", {}),
        {}
    );
    assert.equal(ambiguous.intent, "AMBIGUOUS");
    assert.equal(ambiguous.clarificationReason, "multiple-timing-types");
    assert.match(chatbotSource, /window\.__PRSSE_CHATBOT_TEST_MODE__ === true/);
    assert.match(chatbotSource, /typeof window\.__PRSSE_CHATBOT_DIAGNOSTIC_HOOK__ === "function"/);
});

test("FAQ and accordion extraction preserves question-answer and programme associations", () => {
    const faq = htmlNode("div", {
        className: "accordion-item",
        children: [
            htmlNode("button", { className: "accordion-button", text: "What is PRSSE?" }),
            htmlNode("div", {
                className: "accordion-collapse",
                children: [
                    htmlNode("div", {
                        className: "accordion-body",
                        children: [htmlNode("p", { text: "A hands-on science learning centre in Nagpur." })]
                    })
                ]
            })
        ]
    });
    const programme = htmlNode("div", {
        className: "accordion-item",
        children: [
            htmlNode("button", { className: "accordion-button", text: "Laboratory Training Programme" }),
            htmlNode("div", {
                className: "accordion-body",
                children: [htmlNode("p", { text: "Students entering Grades 6, 7, or 8 receive weekly laboratory training." })]
            })
        ]
    });
    const root = htmlNode("main", {
        children: [
            htmlNode("h2", { text: "Frequently Asked Questions" }),
            faq,
            htmlNode("h2", { text: "Core Annual Student Programmes" }),
            programme
        ]
    });
    const records = engine.extractContentRecords(
        root,
        "Programme Overview",
        "https://www.prsscienceexploratory.in/programs.html"
    );

    assert.equal(records.length, 2);
    assert.match(records[0].heading, /Frequently Asked Questions — What is PRSSE\?/);
    assert.match(records[0].text, /Question: What is PRSSE\?.*Answer: A hands-on science learning centre in Nagpur/);
    assert.equal(records[0].kind, "accordion");
    assert.match(records[1].heading, /Core Annual Student Programmes — Laboratory Training Programme/);
    assert.match(records[1].text, /Grades 6, 7, or 8.*weekly laboratory training/);
    assert.equal(records[1].section, "Core Annual Student Programmes");
    assert.ok(records.every((record) => record.id && record.sectionId && record.url));
});

test("staff names remain associated with published role labels and qualifications", () => {
    const staffCard = htmlNode("div", {
        className: "item img-cont",
        children: [
            htmlNode("span", { className: "label", text: "Laboratory Instructor" }),
            htmlNode("h4", { text: "Ms. Rani Dubey" }),
            htmlNode("h5", { text: "M.Sc. Chemistry, SET" }),
            htmlNode("p", { text: "Teaches Chemistry through practical experiments." })
        ]
    });
    const root = htmlNode("main", {
        children: [
            htmlNode("h2", { text: "Laboratory Trainers" }),
            htmlNode("div", { className: "masonry", children: [staffCard] })
        ]
    });
    const [record] = engine.extractContentRecords(
        root,
        "About PRSSE",
        "https://www.prsscienceexploratory.in/about.html"
    );

    assert.equal(record.kind, "staff");
    assert.match(record.heading, /Laboratory Trainers — Ms\. Rani Dubey/);
    assert.match(record.text, /Role: Laboratory Instructor/);
    assert.match(record.text, /Qualifications: M\.Sc\. Chemistry, SET/);
    assert.match(record.text, /Teaches Chemistry through practical experiments/);
    assert.equal((record.text.match(/Laboratory Instructor/g) || []).length, 1);
    assert.equal((record.text.match(/Ms\. Rani Dubey/g) || []).length, 1);
});

test("events and historical notices retain their own dates and registration forms", () => {
    const event = htmlNode("article", {
        className: "timeline-item",
        children: [
            htmlNode("h3", { text: "Summer Camp for Curious Minds" }),
            htmlNode("ul", {
                children: [htmlNode("li", { className: "field-chip", text: "9th June - 13th June 2026" })]
            }),
            htmlNode("a", {
                text: "Register Here",
                attributes: { href: "https://forms.example.org/summer-camp" }
            })
        ]
    });
    const notice = htmlNode("div", {
        className: "notice-item",
        children: [
            htmlNode("span", { className: "notice-date", text: "May 1, 2026" }),
            htmlNode("h3", { className: "notice-title", text: "Science Fair 2026 - Call for Entries" }),
            htmlNode("div", {
                className: "notice-content",
                children: [htmlNode("p", { text: "Projects could be submitted from May 15 to June 30, 2026." })]
            })
        ]
    });
    const root = htmlNode("main", {
        children: [
            htmlNode("h2", { text: "Upcoming and Past Events" }),
            event,
            htmlNode("h2", { text: "Notices" }),
            notice
        ]
    });
    const records = engine.extractContentRecords(
        root,
        "Events and Notices",
        "https://www.prsscienceexploratory.in/notices.html"
    );

    assert.equal(records.length, 2);
    assert.equal(records[0].kind, "event");
    assert.match(records[0].heading, /Summer Camp for Curious Minds/);
    assert.equal((records[0].text.match(/Summer Camp for Curious Minds/g) || []).length, 1);
    assert.deepEqual(records[0].dates, ["9th June - 13th June 2026"]);
    assert.deepEqual(records[0].links, [{
        label: "Register Here",
        url: "https://forms.example.org/summer-camp"
    }]);
    assert.equal(records[1].kind, "notice");
    assert.match(records[1].heading, /Science Fair 2026 - Call for Entries/);
    assert.deepEqual(records[1].dates, ["May 1, 2026"]);
    assert.match(records[1].text, /Date: May 1, 2026/);
    assert.match(records[1].text, /May 15 to June 30, 2026/);
    assert.equal((records[1].text.match(/May 1, 2026/g) || []).length, 1);
});

test("navigation and repeated footer copy are excluded and duplicate facts are deduplicated", () => {
    const repeatedText = "PRSSE provides hands-on science learning for students.";
    const root = htmlNode("main", {
        children: [
            htmlNode("nav", { children: [htmlNode("p", { text: "Science learning navigation label" })] }),
            htmlNode("h2", { text: "About the Centre" }),
            htmlNode("p", { text: repeatedText }),
            htmlNode("p", { text: repeatedText }),
            htmlNode("footer", { children: [htmlNode("p", { text: repeatedText })] })
        ]
    });
    const records = engine.extractContentRecords(
        root,
        "About PRSSE",
        "https://www.prsscienceexploratory.in/about.html"
    );

    assert.equal(records.length, 1);
    assert.equal(records[0].text, repeatedText);
    assert.doesNotMatch(records[0].text, /navigation label/);
});

test("extracted subject facts retain institution-wide and programme-specific distinctions", () => {
    const aboutRoot = htmlNode("main", {
        children: [
            htmlNode("h2", { text: "Science Learning Areas" }),
            htmlNode("p", {
                text: "PRSSE provides hands-on learning experiences across Chemistry, Physics, Biology, Astronomy, Mathematics, and Design Thinking."
            })
        ]
    });
    const programmeRoot = htmlNode("main", {
        children: [
            htmlNode("h2", { text: "Core Annual Student Programmes" }),
            htmlNode("div", {
                className: "accordion-item",
                children: [
                    htmlNode("button", { className: "accordion-button", text: "Laboratory Training Programme" }),
                    htmlNode("div", {
                        className: "accordion-body",
                        children: [htmlNode("p", {
                            text: "This flagship programme gives systematic laboratory training across Physics, Chemistry, Biology, Mathematics, Electronics Technology, and DIY activities."
                        })]
                    })
                ]
            })
        ]
    });
    const evidence = engine.extractContentRecords(
        aboutRoot,
        "About PRSSE",
        "https://www.prsscienceexploratory.in/about.html"
    ).concat(engine.extractContentRecords(
        programmeRoot,
        "Programme Overview",
        "https://www.prsscienceexploratory.in/programs.html"
    ));
    const answer = engine.composeSubjectAnswer("What subjects are offered?", evidence);

    assert.match(answer, /^PRSSE offers hands-on learning across Chemistry, Physics, Biology, Astronomy, Mathematics and Design Thinking\./);
    assert.match(answer, /Core Annual Student Programme provides systematic laboratory training/);
});

test("explains PRSSE directly and simplifies the explanation when asked", () => {
    const simple = engine.composeOverviewAnswer("Explain PRSSE in simple words.");
    assert.match(simple, /^PRSSE is a science learning centre/);
    assert.match(simple, /hands-on activities and investigations/);
    assert.doesNotMatch(simple, /Established in 2015|About PRSSE:/);

    const overview = engine.composeOverviewAnswer("What is PRSSE?");
    assert.match(overview, /Professor Rajendra Singh Science Exploratory/);
    assert.match(overview, /Nagpur-based science learning centre/);
    assert.equal(engine.composeOverviewAnswer("What subjects are offered?"), null);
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

test("recognizes short attribute phrases as clear information lookups", () => {
    [
        "Subjects offered",
        "Which subjects do students study?",
        "What do you teach?"
    ].forEach((question) => {
        const state = engine.classifyQuestion(question, {});
        assert.equal(engine.recognizeInformationAttribute(question), "SUBJECTS");
        assert.equal(state.state, "CLEAR_INTENT", question);
        assert.equal(state.intent, "CONTENT_LOOKUP", question);
    });

    const publishedEvidence = {
        title: "About PRSSE",
        heading: "About PRSSE",
        text: "PRSSE provides hands-on learning across Chemistry, Physics, Biology, Astronomy, Mathematics, and Design Thinking.",
        url: "https://www.prsscienceexploratory.in/about.html"
    };
    const assessment = engine.assessRetrievalConfidence(
        "Subjects offered",
        [{ entry: publishedEvidence, score: 3 }],
        engine.classifyQuestion("Subjects offered", {}),
        "https://www.prsscienceexploratory.in"
    );
    assert.equal(assessment.accepted, true);
    assert.equal(assessment.factVerification, true);

    const unrelatedEvidence = {
        ...publishedEvidence,
        text: "PRSSE welcomes curious learners; science is more than a subject."
    };
    const unrelatedAssessment = engine.assessRetrievalConfidence(
        "Subjects offered",
        [{ entry: unrelatedEvidence, score: 100 }],
        engine.classifyQuestion("Subjects offered", {}),
        "https://www.prsscienceexploratory.in"
    );
    assert.equal(unrelatedAssessment.accepted, false);
});

test("composes subject answers from verified facts without copying source headings", () => {
    const evidence = [
        {
            title: "About PRSSE",
            heading: "About PRSSE",
            text: "Established in 2015, PRSSE provides hands-on learning experiences across Chemistry, Physics, Biology, Astronomy, Mathematics, and Design Thinking.",
            url: "https://www.prsscienceexploratory.in/about.html"
        },
        {
            title: "Programme Overview",
            heading: "Core Annual Student Programmes",
            text: "This flagship programme gives students systematic laboratory training across Physics, Chemistry, Biology, Mathematics, Electronics technology, and DIY activities in a professional lab environment.",
            url: "https://www.prsscienceexploratory.in/programs.html"
        }
    ];
    const questions = [
        "What subjects are offered?",
        "Tell me about the subjects.",
        "What can students learn?",
        "What does PRSSE teach?",
        "What will my child study?"
    ];

    questions.forEach((question) => {
        assert.equal(engine.recognizeInformationAttribute(question), "SUBJECTS", question);
        const answer = engine.composeSubjectAnswer(question, evidence);
        assert.match(answer, /^PRSSE offers hands-on learning across Chemistry, Physics, Biology, Astronomy, Mathematics and Design Thinking\./);
        assert.match(answer, /Core Annual Student Programme provides systematic laboratory training in Chemistry, Physics, Biology, Mathematics and Electronics Technology, along with DIY activities\./);
        assert.doesNotMatch(answer, /Established in 2015|About PRSSE:|Core Annual Student Programmes:/);
    });

    const laboratory = "Which subjects are taught in the laboratory?";
    assert.equal(engine.recognizeInformationAttribute(laboratory), "SUBJECTS");
    assert.deepEqual(engine.resolveIntents(laboratory, {}), []);
    const laboratoryAnswer = engine.composeSubjectAnswer(laboratory, evidence);
    assert.match(laboratoryAnswer, /^The Laboratory Training Programme within the Core Annual Student Programme/);
    assert.match(laboratoryAnswer, /Electronics Technology, along with DIY activities/);
    assert.doesNotMatch(laboratoryAnswer, /Astronomy|Design Thinking/);

    const astronomy = "Does PRSSE offer astronomy?";
    assert.equal(engine.recognizeInformationAttribute(astronomy), "SUBJECTS");
    assert.equal(engine.composeSubjectAnswer(astronomy, evidence),
        "Yes. Astronomy is included in PRSSE’s hands-on learning areas.");
});

test("short programme, eligibility, fee, schedule, teacher, and citizen questions stay distinct", () => {
    const programmes = productionResponse("Available programmes");
    assert.match(programmes.text, /students, teachers, and citizens/i);

    const eligibility = productionResponse("Eligibility");
    assert.match(eligibility.text, /entering Grades 6, 7, or 8/i);
    assert.match(eligibility.text, /grade-specific Explorer programmes/i);

    const fees = productionResponse("Fees");
    assert.match(fees.text, /current programme fee is not confirmed/i);
    assert.match(productionResponse("How much?").text, /current programme fee is not confirmed/i);

    const schedule = engine.respond("How often are classes?", {});
    assert.equal(schedule.handled, true);
    assert.equal(schedule.questionState.state, "AMBIGUOUS");
    assert.match(schedule.answer.text, /Which programme’s session schedule/i);

    assert.ok(engine.resolveIntents("What happens in the lab?", {}).some((request) =>
        request.intent === "PROGRAMME_DETAILS"
    ));

    const startDate = engine.respond("When does it start?", {});
    assert.equal(startDate.handled, true);
    assert.equal(startDate.questionState.state, "AMBIGUOUS");
    assert.match(startDate.answer.text, /Which programme or event are you asking about/i);

    const contextualStart = engine.respond("When does it start?", {
        programme: "Laboratory Training Programme",
        lastTopic: { title: "Laboratory Training Programme" }
    });
    assert.equal(contextualStart.handled, false);
    assert.equal(contextualStart.questionState.state, "CLEAR_INTENT");

    const teacherProgrammes = productionResponse("What programmes are available for teachers?");
    assert.match(teacherProgrammes.text, /RAISE Teacher Development Programme/i);

    const citizenActivities = productionResponse("Activities for citizens");
    assert.match(citizenActivities.text, /Citizen Science activities/i);
});

test("facility, named-programme eligibility, application-fee, and registration-window queries stay distinct", () => {
    [
        ["How many laboratories are there?", "FACILITIES"],
        ["Does PRSSE have space for sky-watching?", "FACILITIES"],
        ["Is astronomy equipment available?", "FACILITIES"],
        ["Can students do practicals?", "ACTIVITIES"],
        ["Is there seating for visitors?", "FACILITIES"],
        ["What grades can apply for LTP?", "ELIGIBILITY"],
        ["Who can join LEP?", "ELIGIBILITY"],
        ["Homi Bhabha eligibility?", "ELIGIBILITY"],
        ["Is there an application fee?", "FEES"],
        ["How do I sign up for workshops?", "REGISTRATION"]
    ].forEach(([query, attribute]) => {
        assert.equal(engine.recognizeInformationAttribute(query), attribute, query);
    });

    ["What grades can apply for LTP?", "Who can join LEP?", "Homi Bhabha eligibility?"].forEach((query) => {
        assert.ok(engine.extractEntities(query).programme, query);
    });

    const applicationFee = engine.resolveIntents("Is there an application fee?", {});
    assert.deepEqual(applicationFee.map((request) => request.intent), ["FEES"]);
    assert.equal(applicationFee[0].feeType, "application");
    const applicationFeeAnswer = productionResponse("Is there an application fee?");
    assert.match(applicationFeeAnswer.text, /separate application fee isn’t listed/i);
    assert.match(applicationFeeAnswer.text, /₹50 charge is specifically.*entrance exam/i);
    assert.doesNotMatch(applicationFeeAnswer.text, /The Entrance Exam fee is ₹50/);

    const registrationWindow = engine.resolveIntents("When does registration open?", {});
    assert.deepEqual(registrationWindow.map((request) => request.intent), ["REGISTRATION"]);
    assert.equal(registrationWindow[0].registrationWindow, true);

    const windowAnswer = productionResponse("When does registration open?");
    assert.match(windowAnswer.text, /Registration dates vary by programme or event/i);
    assert.doesNotMatch(windowAnswer.text, /open Tuesday|visitor hours/i);

    const signUpAnswer = productionResponse("How do I sign up for workshops?");
    assert.match(signUpAnswer.text, /Announcements page/i);
    assert.doesNotMatch(signUpAnswer.text, /visitor hours|event date/i);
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
    assert.match(findAnswerSource, /presentPolicyResult\(policyResult\)/);
    assert.match(findAnswerSource, /composeRetrievedAnswer\(query, informationAttribute, selected, queryUnderstanding\)/);
    assert.match(chatbotSource, /chatbotEngine\.composeSubjectAnswer\(query, entries\)/);
    const directAnswerStart = chatbotSource.indexOf("function getDirectAnswer(query)");
    const directAnswerEnd = chatbotSource.indexOf("\n    function scoreEntry", directAnswerStart);
    assert.match(chatbotSource.slice(directAnswerStart, directAnswerEnd),
        /chatbotEngine\.composeOverviewAnswer\(query\)/);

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
    assert.equal(timing.questionState.state, "AMBIGUOUS");
    assert.match(timing.text, /visitor opening hours or a student programme’s session schedule/i);

    const timings = productionResponse("What are the timings?");
    assert.equal(timings.questionState.state, "AMBIGUOUS");
    assert.match(timings.text, /visitor opening hours or a student programme’s session schedule/i);
});

test("standalone vague references ask for clarification instead of guessing pages", () => {
    const result = engine.respond("What is it all about?", {});
    assert.equal(engine.classifyQuestion("What is it all about?", {}).state, "AMBIGUOUS");
    assert.match(result.answer.text, /What would you like me to explain/i);
    assert.doesNotMatch(result.answer.text, /Based on the PRSSE information|appears to relate|linked page gives/i);

    [
        "What exactly happens here?",
        "How does the programme work?",
        "What is the annual programme about?",
        "Tell me more about it.",
        "Can you explain that again?"
    ].forEach((question) => {
        assert.equal(engine.classifyQuestion(question, {}).state, "AMBIGUOUS", question);
        assert.equal(engine.respond(question, {}).questionState.state, "AMBIGUOUS", question);
    });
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

test("page and conversation context resolve natural references without guessing", () => {
    const pageEvidence = [{
        heading: "Laboratory Training Programme",
        text: "Students carry out experiments, record and analyse data, and discuss their observations in a professional laboratory.",
        url: "https://www.prsscienceexploratory.in/programs.html"
    }];
    const pageContext = { currentPage: { kind: "detail", evidence: pageEvidence } };
    const here = engine.respond("What exactly happens here?", pageContext);
    assert.equal(here.questionState.state, "CONTEXT_RESOLVABLE");
    assert.match(here.answer.text, /Students carry out experiments/);

    const programmeContext = {
        lastTopic: { intent: "PROGRAMME_DETAILS", title: "Laboratory Training Programme" },
        lastEvidence: pageEvidence
    };
    const programme = engine.respond("How does the programme work?", programmeContext);
    assert.equal(programme.questionState.state, "CONTEXT_RESOLVABLE");
    assert.match(programme.answer.text, /Students carry out experiments/);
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

test("subject expansion uses unshared programme facts instead of repeating the answer", () => {
    const context = {
        lastTopic: { intent: "CONTENT_LOOKUP", title: "About PRSSE" },
        lastEvidence: [{
            heading: "About PRSSE",
            text: "Established in 2015, PRSSE provides hands-on learning experiences across Chemistry, Physics, Biology, Astronomy, Mathematics, and Design Thinking.",
            url: "https://www.prsscienceexploratory.in/about.html"
        }, {
            heading: "Core Annual Student Programmes",
            text: "This flagship programme gives students systematic laboratory training across Physics, Chemistry, Biology, Mathematics, Electronics technology, and DIY activities in a professional lab environment. The programme closely complements school curriculum but goes beyond it by focusing on experimental design, critical thinking, creativity, teamwork, and science communication through workshops, expert talks, competitions, and outreach activities.",
            url: "https://www.prsscienceexploratory.in/programs.html"
        }]
    };
    const more = engine.respond("Tell me more about it.", context);
    assert.equal(more.questionState.state, "CONTEXT_RESOLVABLE");
    assert.match(more.answer.text, /closely complements school curriculum/i);
    assert.doesNotMatch(more.answer.text, /Established in 2015|hands-on learning experiences across/);
    assert.doesNotMatch(more.answer.text, /Established in 2015|About PRSSE:/);

    const again = engine.respond("Can you explain that again?", context);
    assert.equal(again.questionState.state, "CONTEXT_RESOLVABLE");
    assert.match(again.answer.text, /^In simple terms, PRSSE offers hands-on learning across/);
    assert.match(again.answer.text, /Core Annual Student Programme/);
});

test("fee expansion gives a new verified distinction instead of repeating the previous answer", () => {
    const context = {
        lastTopic: {
            intent: "FEES",
            informationAttribute: "FEES",
            title: "Laboratory Training Programme",
            programme: "Laboratory Training Programme"
        },
        lastAnswer: "The current Laboratory Training Programme fee is not confirmed in the published information.",
        lastEvidence: []
    };
    const result = engine.respond("Tell me more.", context);
    assert.equal(result.questionState.state, "CONTEXT_RESOLVABLE");
    assert.match(result.answer.text, /separate ₹50 fee/i);
    assert.match(result.answer.text, /not the programme participation fee/i);
    assert.notEqual(result.answer.text, context.lastAnswer);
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
    assert.ok(unrelated.rejectionReasons.includes("insufficient-topic-evidence"));

    const empty = engine.assessRetrievalConfidence(
        "Tell me about a topic",
        [],
        engine.classifyQuestion("Tell me about a topic", {}),
        "https://www.prsscienceexploratory.in"
    );
    assert.ok(empty.rejectionReasons.includes("no-ranked-candidates"));
});
