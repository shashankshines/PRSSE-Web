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
        assert.match(answer.text, /^PRSSE is open Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/);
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

test("curated Q&A dataset contains all 55 exact entries with byte-for-byte fidelity", () => {
    const expectedEntries = [
        ["Q1", "What is PRSSE?", "Prof. Rajendra Singh Science Exploratory (PRSSE) is a science learning centre in Nagpur that encourages students to explore science through experiments, observation, investigation and hands-on activities."],
        ["Q2", "How is PRSSE different from my school?", "School introduces you to scientific concepts. At PRSSE, you get opportunities to explore those concepts through practical experiments, laboratory activities, projects and discussions. The programmes complement school education rather than replace it."],
        ["Q3", "Which subjects can I learn at PRSSE?", "Students can explore Physics, Chemistry, Biology, Astronomy, Mathematics, Electronics, Technology and Design Thinking through various programmes and activities."],
        ["Q4", "Do I need to be a topper or a very good science student to join?", "Not necessarily. PRSSE welcomes students who are curious and interested in exploring science. Some specialised programmes have entrance examinations or specific selection criteria."],
        ["Q5", "Will I actually perform experiments, or will I only watch demonstrations?", "Students get opportunities to perform experiments themselves, observe results, record data, discuss their findings and connect their observations with scientific concepts."],
        ["Q6", "Can I join PRSSE if I am not sure whether I want to become a scientist?", "Yes. You can explore science, develop problem-solving skills and discover your interests. You do not need to have decided on a future career in science."],
        ["Q7", "Which classes can join PRSSE programmes?", "PRSSE offers programmes for students from middle school to high school. The year-long Laboratory Training Programme is designed for Grades 6–9, while other programmes and camps cater to different grades. Eligibility depends on the programme. Please confirm current eligibility before publishing."],
        ["Q8", "How can I get admission to the Laboratory Training Programme?", "Admission is through a merit-based entrance examination. Students should check the current admission notification for eligible grades, examination date, syllabus and registration procedure."],
        ["Q9", "Can I join PRSSE in the middle of the academic year?", "Admission schedules vary by programme. Some programmes have a fixed entrance examination, while others may have different registration arrangements. Contact PRSSE to check whether seats are available."],
        ["Q10", "How much time will I need to spend at PRSSE?", "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions."],
        ["Q11", "Will PRSSE help me prepare for science competitions?", "Yes. Selected programmes provide conceptual enrichment, practical training and mentoring for competitions such as the Dr. Homi Bhabha Balvaidnyanik Spardha, Science Olympiads and other science and mathematics competitions."],
        ["Q12", "Will I receive a certificate after completing a programme?", "Certificate arrangements may differ between programmes. Please check the details of the specific programme before registering."],
        ["Q13", "Can I visit PRSSE before taking admission?", "Interested students and parents can contact PRSSE to enquire about a visit to the centre and its laboratory facilities. Please confirm the available visiting hours before coming."],
        ["Q14", "How will PRSSE benefit my child?", "PRSSE helps students develop scientific curiosity, conceptual understanding, critical thinking, observation skills, creativity and confidence through practical learning experiences."],
        ["Q15", "Will PRSSE interfere with my child's regular school studies?", "PRSSE programmes are designed to complement school education. The weekly Laboratory Training Programme has a defined schedule, allowing students to plan their schoolwork alongside their laboratory sessions."],
        ["Q16", "Is PRSSE only for students who want to pursue science in the future?", "No. Scientific thinking, problem-solving, observation and analytical skills are useful across many fields. Students from different academic interests can benefit from experiential learning."],
        ["Q17", "What is the difference between the Laboratory Training Programme and the Laboratory Exposure Programme?", "The Laboratory Training Programme offers regular weekly laboratory sessions throughout the academic year. The Laboratory Exposure Programme provides extended laboratory experiences once a month and is suitable for students who cannot attend weekly sessions."],
        ["Q18", "Are students guided during laboratory activities?", "Yes. Students work under the guidance of experienced educators and trainers who help them understand the experiments, follow appropriate procedures, observe results and discuss their learning."],
        ["Q19", "Does PRSSE provide individual attention to students?", "PRSSE programmes include guided activities and mentoring. The level of individual attention depends on the programme and batch size. Parents can enquire about these details before admission."],
        ["Q20", "How can I know whether my child is ready for a particular programme?", "You can review the programme's grade eligibility and admission criteria or contact the PRSSE team for guidance. The team can help you understand which programme is appropriate for your child's current grade and interests."],
        ["Q21", "What are the programme fees?", "Fees vary as per the program, kindly check details of each program."],
        ["Q22", "Are there any additional costs apart from the programme fee?", "No"],
        ["Q23", "Where is PRSSE located?", "2nd Floor, Tarkunde Dharampeth High School, near Shankar Nagar Metro Station, North Ambazari Road, Nagpur – 440010."],
        ["Q24", "How can parents contact PRSSE?", "Phone/WhatsApp: 7249811866\nEmail: [prsscienceexploratory@gmail.com](mailto:prsscienceexploratory@gmail.com)\nWebsite: [www.prsscienceexploratory.in](http://www.prsscienceexploratory.in)"],
        ["Q25", "Can schools arrange a laboratory visit for their students?", "Yes. PRSSE offers one-day school visits that give students practical laboratory experiences in Physics, Chemistry, Biology and STEM/DIY activities. Schools can contact PRSSE to discuss available dates and suitable themes."],
        ["Q26", "Which grades can participate in a school laboratory visit?", "The one-day laboratory experience is designed for students in Grades 5–10, with activities planned for different grade groups. Confirm the current offering before publishing."],
        ["Q27", "How can a school arrange a visit to PRSSE?", "The school can contact PRSSE to discuss the number of students, preferred date and grade group. The centre can then help coordinate a suitable visit."],
        ["Q28", "Can teachers bring students for experiments related to their school syllabus?", "Yes. PRSSE's activities are designed to complement school learning. Schools can discuss their curriculum requirements with the PRSSE team while planning a visit."],
        ["Q29", "Does PRSSE conduct teacher training programmes?", "Yes. PRSSE conducts teacher development programmes that focus on experiential learning, inquiry-based teaching, hands-on activities, innovative teaching methods and effective classroom practices."],
        ["Q30", "Can PRSSE conduct a customised workshop for our school?", "Schools can contact PRSSE to discuss their requirements, such as the subject, grade group, teacher training needs or desired learning outcomes. The centre can then explore suitable workshop arrangements."],
        ["Q31", "What is the RAISE programme?", "RAISE is a teacher development initiative that promotes innovative, hands-on and inquiry-driven approaches to teaching Science and Mathematics. It helps teachers design engaging learning experiences and apply experiential learning strategies in their classrooms."],
        ["Q32", "Can teachers participate in PRSSE programmes even if they do not teach science?", "Some programmes may be suitable for teachers from different disciplines, particularly those involving experiential learning, design thinking and interdisciplinary activities. Teachers should check the eligibility and focus of the specific programme."],
        ["Q33", "What makes PRSSE's learning approach unique?", "PRSSE encourages students to learn by doing. Instead of simply memorising scientific facts, students are encouraged to observe, ask questions, explore, experiment, analyse, discuss and apply what they learn."],
        ["Q34", "What facilities are available at PRSSE?", "PRSSE provides laboratory facilities and learning resources for hands-on exploration across multiple scientific disciplines. Students can participate in practical experiments, workshops, research projects and exploratory activities."],
        ["Q35", "Do students get opportunities to interact with scientists and experts?", "Yes. PRSSE organises expert talks, webinars, workshops and other learning opportunities involving experienced educators, scientists and researchers."],
        ["Q36", "Does PRSSE organise activities outside regular laboratory sessions?", "Yes. Activities include sky-watching sessions, science shows, workshops, science competitions, exhibitions and other enrichment events."],
        ["Q37", "Can parents participate in any PRSSE activities?", "Yes. PRSSE also conducts community-oriented activities, including Citizen Science programmes and workshops that encourage families to engage with science through observation, exploration and hands-on learning."],
        ["Q38", "How can I stay updated about upcoming programmes and events?", "Visitors can check the PRSSE website and instagram handle https://www.instagram.com/prs_science_exploratory/?hl=en for programme announcements, admission notifications and event updates. They can also contact the centre directly for information about upcoming activities."],
        ["Q39", "I am interested in PRSSE. What should I do first?", "Explore the programmes section of the website to understand the available opportunities. If you are a student or parent, check the eligibility criteria and admission schedule. If you are a teacher or school representative, contact PRSSE to discuss your requirements."],
        ["Q40", "Can I contact PRSSE if I have a question that is not answered on the website?", "Absolutely. You can contact the PRSSE team by phone or email for information about programmes, admission, school visits, teacher training and other activities."],
        ["Q41", "Can I recommend PRSSE to my school or friends?", "Yes. Students, parents and teachers are welcome to share information about PRSSE's programmes with others who may be interested in experiential science learning."],
        ["Q42", "What is the best way to understand what PRSSE does?", "Explore the programme details, photographs, event reports and student learning experiences on the website. You can also contact the centre to enquire about a visit and experience the learning environment firsthand."],
        ["Q43", "What is the current admission schedule?", "June 2026 - March 2027"],
        ["Q44", "What is the entrance examination syllabus and pattern?", "Pattern may vary every year, syllabus is of middle school science Maharashtra State Board and CBSE"],
        ["Q45", "What are the current programme fees and payment options?", "Contact PRSSE office"],
        ["Q47", "What happens if a student misses a session?", "Few extra sessions are conducted throughout the year, students can attend those sessions to cover his/her missed part."],
        ["Q48", "What safety measures and supervision are in place for laboratory activities?", "All the sessions are conducted in the presence of the teacher only, no student can do anything with chemicals/instruments without the teacher's permission. All lab sessions are guided. Students wear aprons while working in the Chemistry Lab"],
        ["Q49", "Are transport facilities available, or must parents arrange transport?", "Currently, no such facilities are available, parents must arrange transport."],
        ["Q50", "How can a student continue after completing one programme?", "Student may continue after completing one program, his/her behaviour, attendance and performance is considered throughout the year for admission in the another program"],
        ["Q51", "Are programmes available for students who live outside Nagpur?", "Yes, one day school visits and open workshops for all are available for outside students."],
        ["Q52", "How can schools and teachers collaborate with PRSSE?", "Contact PRSSE office"],
        ["Q53", "Are there scholarships, concessions or financial assistance options?", "Yes"],
        ["Q54", "How are students selected for each programme?", "Entrance exam and personal interview"],
        ["Q56-A", "Are there waiting lists if a programme is full?", "Yes"],
        ["Q56-B", "Where can visitors find the latest admission notices, forms and programme updates?", "On website’s announcement section"]
    ];

    assert.equal(engine.curatedQA.length, 55);
    assert.equal(expectedEntries.length, 55);

    const ids = new Set(engine.curatedQA.map((entry) => entry.id));
    assert.equal(ids.size, 55);

    expectedEntries.forEach(([id, question, answer], index) => {
        const stored = engine.curatedQA[index];
        assert.equal(stored.id, id);
        assert.equal(stored.question, question);
        assert.strictEqual(stored.answer, answer);

        // Exact match
        const exactResult = engine.answerWithPriority(question, {});
        assert.equal(exactResult.source, "curated", id);
        assert.equal(exactResult.curatedId, id);
        assert.strictEqual(exactResult.answer.text, answer);

        // Case-insensitive & punctuation variation match
        const variedQuestion = "  " + question.toLowerCase().replace(/[?.,]+$/, "") + "!!  ";
        const variedResult = engine.answerWithPriority(variedQuestion, {});
        assert.equal(variedResult.source, "curated", variedQuestion);
        assert.equal(variedResult.curatedId, id);
        assert.strictEqual(variedResult.answer.text, answer);
    });
});

test("curated Q&A matches short queries, synonyms, paraphrases, and disambiguates overlapping topics", () => {
    const variationCases = [
        ["Syllabus?", "Q44"],
        ["Courses offered?", "Q3"],
        ["What courses are available?", "Q3"],
        ["Admission process?", "Q8"],
        ["How do I get admission?", "Q8"],
        ["Fees?", "Q21"],
        ["Any extra charges?", "Q22"],
        ["Where are you located?", "Q23"],
        ["Contact details?", "Q24"],
        ["Missed a class. What now?", "Q47"],
        ["Is transport available?", "Q49"],
        ["Can I join after completing the course?", "Q50"],
        ["Any scholarship?", "Q53"],
        ["What if seats are full?", "Q56-A"],
        ["Do we need high marks to join?", "Q4"],
        ["Do students perform experiments or just watch demos?", "Q5"],
        ["I am not sure if I want to become a scientist, can I join?", "Q6"],
        ["Can I join if I don't want to pursue science?", "Q16"],
        ["Difference between LTP and LEP?", "Q17"],
        ["Are there completion certificates?", "Q12"],
        ["What is the WhatsApp number?", "Q24"],
        ["Can PRSSE run a customized workshop for our school?", "Q30"],
        ["Can non-science teachers attend?", "Q32"],
        ["How to pay fees? Payment options?", "Q45"],
        ["Is the lab safe? What about aprons and supervision?", "Q48"],
        ["Are there programmes for students from outside Nagpur?", "Q51"],
        ["How can schools collaborate with PRSSE?", "Q52"],
        ["What is the selection process? Is there a personal interview?", "Q54"],
        ["Where can I check latest admission notices and forms?", "Q56-B"],
        ["How can I stay updated on Instagram?", "Q38"],
        ["What are the admission dates?", "Q43"]
    ];

    variationCases.forEach(([query, expectedId]) => {
        const result = engine.answerWithPriority(query, {});
        assert.equal(result.source, "curated", query);
        assert.equal(result.curatedId, expectedId, query);
        const expected = engine.curatedQA.find((entry) => entry.id === expectedId);
        assert.strictEqual(result.answer.text, expected.answer, query);
    });
});

test("curated Q&A handles short follow-ups with context and avoids rewriting", () => {
    // Emotional cue must NOT rewrite or prepend to a curated answer
    const confused = engine.answerWithPriority("I am confused. What is PRSSE?", {});
    assert.equal(confused.source, "curated");
    assert.equal(confused.curatedId, "Q1");
    assert.strictEqual(confused.answer.text, engine.curatedQA.find((e) => e.id === "Q1").answer);
    assert.doesNotMatch(confused.answer.text, /^Let me make that clearer/);

    // Standalone grade queries resolve consistently to Q7; incomplete contextual grade/arrange follow-ups use school visit context
    const standaloneGrades = engine.answerWithPriority("Which classes can join?", {});
    assert.equal(standaloneGrades.curatedId, "Q7");

    const schoolVisit = engine.answerWithPriority("Can schools arrange a laboratory visit for their students?", {});
    assert.equal(schoolVisit.curatedId, "Q25");
    assert.equal(engine.answerWithPriority("Which grades?", schoolVisit.context).curatedId, "Q7");
    assert.equal(engine.answerWithPriority("And which grades?", schoolVisit.context).curatedId, "Q26");
    const arrangeVisit = engine.answerWithPriority("How can we arrange it?", schoolVisit.context);
    assert.equal(arrangeVisit.curatedId, "Q27");

    // Fee follow-up
    const feeFollowUp = engine.answerWithPriority("What about fees?", { programme: "Laboratory Training Programme" });
    assert.equal(feeFollowUp.source, "curated");
    assert.equal(feeFollowUp.curatedId, "Q21");
});

test("curated priority preserves website-derived knowledge as second priority and existing fallback as final fallback", () => {
    // Curated Priority 1 overrides old website policy for curated topics
    const location = engine.answerWithPriority("Where is PRSSE located?", {});
    assert.equal(location.source, "curated");
    assert.equal(location.curatedId, "Q23");
    assert.strictEqual(location.answer.text, "2nd Floor, Tarkunde Dharampeth High School, near Shankar Nagar Metro Station, North Ambazari Road, Nagpur – 440010.");

    // Priority 2: Website-derived knowledge still handles non-curated queries cleanly
    const openingHours = engine.answerWithPriority("What are PRSSE’s opening hours?", {});
    assert.equal(openingHours.source, "website");
    assert.match(openingHours.answer.text, /Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/);

    const examFee = engine.answerWithPriority("What is the fee for the Entrance Exam?", {});
    assert.equal(examFee.source, "website");
    assert.match(examFee.answer.text, /₹50/);

    const lepEligibility = engine.answerWithPriority("Who can join LEP?", {});
    assert.equal(lepEligibility.source, "website");
    assert.match(lepEligibility.answer.text, /Laboratory Exposure Programme is for students in Grades 6–8/);

    const class6Join = engine.answerWithPriority("My son is in class 6. Can he join?", {});
    assert.equal(class6Join.source, "website");
    assert.match(class6Join.answer.text, /Homi Bhabha Explorer Programme/);

    const facilitiesCount = engine.matchCuratedQA("How many laboratories are there?", {});
    assert.equal(facilitiesCount, null);

    const studentProgrammes = engine.matchCuratedQA("What programmes are available for students?", {});
    assert.equal(studentProgrammes, null);

    const scienceFairContext = {
        lastTopic: {
            intent: "CONTENT_LOOKUP",
            title: "Science Fair 2026 - Call for Entries",
            sources: [{ title: "Science Fair 2026 - Call for Entries", url: "notices.html" }]
        },
        lastEvidence: [{
            heading: "Science Fair 2026 - Call for Entries",
            text: "Students are invited to participate in the Annual Science Fair 2026. Projects can be submitted from May 15 to June 30, 2026.",
            url: "https://www.prsscienceexploratory.in/notices.html"
        }]
    };
    assert.equal(engine.matchCuratedQA("When is the last date?", scienceFairContext), null);
    assert.equal(engine.matchCuratedQA("How can I participate?", scienceFairContext), null);

    // Priority 3: Existing fallback & clarification remain intact
    const unknownProgramme = engine.answerWithPriority("Tell me about the Quantum Discovery Programme", {});
    assert.equal(unknownProgramme.source, "website");
    assert.equal(unknownProgramme.questionState.state, "UNKNOWN_INFORMATION");
    assert.match(unknownProgramme.answer.text, /can’t find verified PRSSE information/);

    const ambiguousVague = engine.answerWithPriority("What is it all about?", {});
    assert.equal(ambiguousVague.questionState.state, "AMBIGUOUS");
    assert.match(ambiguousVague.answer.text, /What would you like me to explain/);

    const timings = engine.answerWithPriority("Timings?", {});
    assert.equal(timings.source, "curated");
    assert.equal(timings.curatedId, "Q10");
    assert.strictEqual(timings.answer.text, "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.");

    const gibberish = engine.answerWithPriority("canary", {});
    assert.equal(gibberish.questionState.state, "AMBIGUOUS");
    assert.match(gibberish.answer.text, /What would you like me to explain/);

    const unhandledLookup = engine.answerWithPriority("Tell me about astrophysics rockets", {});
    assert.equal(unhandledLookup.source, "fallback");
    assert.equal(unhandledLookup.handled, false);

    // Browser integration check: findAnswer checks curated match before classifyQuestion and bypasses adaptTone
    const findAnswerStart = chatbotSource.indexOf("function findAnswer(query)");
    const findAnswerEnd = chatbotSource.indexOf("\n    addMessage(welcomeMessage", findAnswerStart);
    const findAnswerSource = chatbotSource.slice(findAnswerStart, findAnswerEnd);
    assert.ok(
        findAnswerSource.indexOf("chatbotEngine.matchCuratedQA(query, conversationContext)") <
        findAnswerSource.indexOf("chatbotEngine.classifyQuestion(query, conversationContext)")
    );
    assert.ok(
        findAnswerSource.indexOf("chatbotEngine.matchCuratedQA(query, conversationContext)") <
        findAnswerSource.indexOf("questionState.state === \"AMBIGUOUS\"")
    );
});

test("browser chat widget renders curated exact answers, multi-line links, website answers, and fallback end-to-end", async () => {
    const vm = require("node:vm");
    function createEl(tagName) {
        const el = {
            tagName: String(tagName).toUpperCase(),
            children: [],
            attributes: {},
            listeners: {},
            className: "",
            _innerHTML: "",
            _textContent: "",
            style: {},
            hidden: false,
            disabled: false,
            value: "",
            scrollTop: 0,
            scrollHeight: 0,
            classList: {
                toggle: () => {},
                add: () => {},
                remove: () => {},
                contains: (c) => String(el.className).split(/\s+/).includes(c)
            },
            setAttribute: (k, v) => { el.attributes[k] = String(v); },
            getAttribute: (k) => el.attributes[k] || null,
            addEventListener: (ev, fn) => { el.listeners[ev] = el.listeners[ev] || []; el.listeners[ev].push(fn); },
            appendChild: (child) => { el.children.push(child); return child; },
            replaceChildren: () => { el.children = []; },
            remove: () => {},
            focus: () => {},
            animate: () => ({ cancel: () => {}, onfinish: null }),
            closest: () => null,
            querySelectorAll: (sel) => {
                if (sel === ".prsse-chat__typing") return [];
                if (sel === ".prsse-chat__suggestions button") return [];
                return [];
            },
            querySelector: (sel) => {
                if (sel === ".prsse-chat__launcher") return createEl("button");
                if (sel === ".prsse-chat__panel") return createEl("div");
                if (sel === ".prsse-chat__close") return createEl("button");
                if (sel === ".prsse-chat__clear") return clearBtnEl;
                if (sel === ".prsse-chat__status") return createEl("div");
                if (sel === ".prsse-chat__messages") return messagesEl;
                if (sel === ".prsse-chat__form") return formEl;
                if (sel === "#prsse-chat-input") return inputEl;
                if (sel === 'button[type="submit"]') return submitBtnEl;
                return null;
            }
        };
        Object.defineProperty(el, "textContent", {
            get: () => el._textContent + el.children.map((c) => c.textContent).join(""),
            set: (v) => { el._textContent = String(v); el.children = []; }
        });
        Object.defineProperty(el, "innerHTML", {
            get: () => el._innerHTML,
            set: (v) => { el._innerHTML = String(v); }
        });
        Object.defineProperty(el, "childElementCount", {
            get: () => el.children.length
        });
        return el;
    }

    const clearBtnEl = createEl("button");
    const messagesEl = createEl("div");
    const formEl = createEl("form");
    const inputEl = createEl("input");
    const submitBtnEl = createEl("button");
    const mainEl = htmlNode("main", {
        children: [
            htmlNode("h1", { text: "About PRSSE" }),
            htmlNode("p", { text: "PRSSE offers hands-on science learning in Nagpur." })
        ]
    });

    const windowObj = {
        location: { href: "https://www.prsscienceexploratory.in/index.html", pathname: "/index.html", origin: "https://www.prsscienceexploratory.in" },
        matchMedia: () => ({ matches: false }),
        requestAnimationFrame: (fn) => { fn(); return 1; },
        cancelAnimationFrame: () => {},
        setTimeout: (fn) => { fn(); return 1; }
    };
    const documentObj = {
        currentScript: { src: "https://www.prsscienceexploratory.in/assets/js/chatbot.js" },
        title: "PRSSE",
        head: createEl("head"),
        body: createEl("body"),
        createElement: (tag) => createEl(tag),
        createTextNode: (txt) => ({ tagName: "#TEXT", textContent: String(txt), children: [] }),
        querySelector: (sel) => (sel.includes("main") ? mainEl : null),
        addEventListener: () => {}
    };

    const sandbox = {
        window: windowObj,
        document: documentObj,
        URL: URL,
        Promise: Promise,
        Set: Set,
        Map: Map,
        Array: Array,
        Object: Object,
        Number: Number,
        String: String,
        Boolean: Boolean,
        RegExp: RegExp,
        Math: Math,
        Date: Date,
        Error: Error,
        encodeURIComponent: encodeURIComponent,
        console: console,
        DOMParser: function () {
            return {
                parseFromString: () => ({
                    body: mainEl,
                    querySelector: () => mainEl
                })
            };
        },
        fetch: async () => ({
            ok: true,
            status: 200,
            text: async () => "<html><body><main><h1>PRSSE</h1></main></body></html>"
        })
    };
    windowObj.window = windowObj;
    vm.runInNewContext(chatbotSource, sandbox);

    async function askInBrowser(q) {
        inputEl.value = q;
        const submitHandler = formEl.listeners.submit[0];
        await submitHandler({ preventDefault: () => {} });
        const lastAssistant = messagesEl.children[messagesEl.children.length - 1];
        return lastAssistant;
    }

    // 1. Curated Q24 multi-line + links rendered cleanly
    const contactMsg = await askInBrowser("Contact details?");
    const answerDiv = contactMsg.children[0];
    assert.equal(answerDiv.children.length, 3);
    assert.equal(answerDiv.children[0].textContent, "Phone/WhatsApp: 7249811866");
    assert.equal(answerDiv.children[1].children[1].tagName, "A");
    assert.equal(answerDiv.children[1].children[1].href, "mailto:prsscienceexploratory@gmail.com");
    assert.equal(answerDiv.children[2].children[1].href, "http://www.prsscienceexploratory.in");

    // 2. Curated Q43 retained exact
    const scheduleMsg = await askInBrowser("What is the current admission schedule?");
    assert.equal(scheduleMsg.children[0].textContent, "June 2026 - March 2027");

    // 3. Priority 2 website policy still works in browser
    const hoursMsg = await askInBrowser("What are your visiting hours?");
    assert.match(hoursMsg.children[0].textContent, /Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/);

    const examFeeMsg = await askInBrowser("What is the fee for the Entrance Exam?");
    assert.match(examFeeMsg.children[0].textContent, /₹50/);

    // 4. Priority 3 fallback still works in browser
    const fallbackMsg = await askInBrowser("Tell me about the Quantum Discovery Programme");
    assert.match(fallbackMsg.children[0].textContent, /can’t find verified PRSSE information/);
});

test("comprehensive custom keywords, short phrases, abbreviations, and spelling variants resolve accurately", () => {
    const singleAndShortCurated = [
        ["Admission?", "Q8"],
        ["Admissions?", "Q8"],
        ["Pattern?", "Q44"],
        ["Entrance pattern?", "Q44"],
        ["Selection?", "Q54"],
        ["Interview?", "Q54"],
        ["Certificates?", "Q12"],
        ["Certificate?", "Q12"],
        ["Safety?", "Q48"],
        ["Supervision?", "Q48"],
        ["Waiting list?", "Q56-A"],
        ["Waitlist?", "Q56-A"],
        ["Phone?", "Q24"],
        ["Email?", "Q24"],
        ["WhatsApp?", "Q24"],
        ["Address?", "Q23"],
        ["Directions?", "Q23"],
        ["Lab facilities?", "Q34"],
        ["Facilities?", "Q34"],
        ["Experiments?", "Q5"],
        ["Guidance?", "Q18"],
        ["Competitions?", "Q11"],
        ["Olympiads?", "Q11"],
        ["School visits?", "Q25"],
        ["Benefits?", "Q14"],
        ["RAISE?", "Q31"],
        ["What is the difference between LTP and LEP?", "Q17"],
        ["What subjects will students learn?", "Q3"],
        ["Can students from outside Nagpur participate?", "Q51"],
        ["SYLLABOUS?", "Q44"],
        ["SCHOLARSHIP?", "Q53"],
        ["PAYMENT?", "Q45"],
        ["cost?", "Q21"]
    ];

    singleAndShortCurated.forEach(([query, expectedId]) => {
        const result = engine.answerWithPriority(query, {});
        assert.equal(result.source, "curated", query);
        assert.equal(result.curatedId, expectedId, query);
    });

    // Website-derived single keywords & abbreviations
    const ltp = engine.answerWithPriority("LTP?", {});
    assert.equal(ltp.source, "website");
    assert.match(ltp.answer.text, /Laboratory Training Programme/i);

    const lep = engine.answerWithPriority("LEP?", {});
    assert.equal(lep.source, "website");
    assert.equal(lep.questionState.informationAttribute, "PROGRAMMES");

    // "What are PRSSE's opening hours?" no longer gets misclassified as ABOUT
    assert.equal(engine.recognizeInformationAttribute("What are PRSSE’s opening hours?"), "OPENING_HOURS");
    const prsseHours = engine.answerWithPriority("What are PRSSE’s opening hours?", {});
    assert.equal(prsseHours.source, "website");
    assert.match(prsseHours.answer.text, /Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/);

    // "How can I register?" resolves via website registration
    const register = engine.answerWithPriority("How can I register?", {});
    assert.equal(register.source, "website");
    assert.match(register.answer.text, /Announcements page/i);

    // Spelling variant in normalize
    assert.equal(engine.normalize("syllabous"), "syllabus");
    assert.equal(engine.normalize("scholarshp"), "scholarship");
});

test("contextual follow-ups and topic switching work cleanly across curated and website knowledge", () => {
    // 1. LTP -> standalone Timing? stays Q10, while incomplete anaphoric follow-ups resolve LTP context
    const ltpIntro = engine.answerWithPriority("Tell me about the Laboratory Training Programme.", {});
    assert.equal(ltpIntro.context.programme, "Laboratory Training Programme");

    const ltpStandaloneTiming = engine.answerWithPriority("Timing?", ltpIntro.context);
    assert.equal(ltpStandaloneTiming.source, "curated");
    assert.equal(ltpStandaloneTiming.curatedId, "Q10");

    const ltpItsTiming = engine.answerWithPriority("What about its timing?", ltpIntro.context);
    assert.match(ltpItsTiming.answer.text, /35–40 sessions per year, with a two-hour session each week/);

    const ltpClass8 = engine.answerWithPriority("Is it available for class 8?", ltpIntro.context);
    assert.match(ltpClass8.answer.text, /Yes, Grade 8 students can join.*Grades 6, 7, or 8/i);

    const ltpCost = engine.answerWithPriority("How much does it cost?", ltpIntro.context);
    assert.equal(ltpCost.source, "curated");
    assert.equal(ltpCost.curatedId, "Q21");

    const ltpSyllabus = engine.answerWithPriority("And the syllabus?", ltpIntro.context);
    assert.equal(ltpSyllabus.source, "curated");
    assert.equal(ltpSyllabus.curatedId, "Q44");

    // 2. RAISE -> Who can attend?
    const raiseIntro = engine.answerWithPriority("What is the RAISE programme?", {});
    assert.equal(raiseIntro.source, "curated");
    assert.equal(raiseIntro.curatedId, "Q31");
    assert.equal(raiseIntro.context.programme, "RAISE Teacher Development");

    const raiseEligibility = engine.answerWithPriority("Who can attend?", raiseIntro.context);
    assert.equal(raiseEligibility.source, "website");
    assert.match(raiseEligibility.answer.text, /Science and Mathematics teachers/i);

    // 3. Exhibition / Event context -> When? / What about its timing? (while standalone Timing? stays Q10)
    const eventContext = {
        lastTopic: {
            intent: "EVENTS",
            title: "Upcoming Science Exhibition 2026",
            sources: [{ title: "Events", url: "events.html" }]
        },
        lastEvidence: [{
            heading: "Upcoming Science Exhibition 2026",
            text: "Join the Upcoming Science Exhibition on October 18, 2026 from 10:00 AM to 4:00 PM at PRSSE.",
            dates: ["October 18, 2026", "10:00 AM to 4:00 PM"],
            url: "https://www.prsscienceexploratory.in/events.html"
        }]
    };
    const whenEvent = engine.answerWithPriority("When?", eventContext);
    assert.match(whenEvent.answer.text, /October 18, 2026/);
    assert.match(whenEvent.answer.text, /10:00 AM to 4:00 PM/);

    const timingEventFollowUp = engine.answerWithPriority("What about its timing?", eventContext);
    assert.match(timingEventFollowUp.answer.text, /October 18, 2026/);
    assert.equal(engine.answerWithPriority("Timing?", eventContext).curatedId, "Q10");

    // 4. Similar keywords with different contexts (standalone stays context-independent; anaphoric uses context)
    const examContext = { lastTopic: { title: "Entrance Exam", intent: "FEES" } };
    assert.equal(engine.answerWithPriority("Fees?", examContext).curatedId, "Q21");
    const examFeeFollowUp = engine.answerWithPriority("What about its fee?", examContext);
    assert.equal(examFeeFollowUp.source, "website");
    assert.match(examFeeFollowUp.answer.text, /₹50/);

    const fairContext = { lastTopic: { title: "Science Fair 2026", intent: "EVENTS" } };
    assert.equal(engine.matchCuratedQA("Admission?", fairContext).entry.id, "Q8");
    assert.equal(engine.matchCuratedQA("How can I participate?", fairContext), null);

    // 5. Topic switching: LTP -> Location -> Visiting hours (no stale LTP leakage)
    const switchedToLocation = engine.answerWithPriority("Where is PRSSE located?", ltpIntro.context);
    assert.equal(switchedToLocation.curatedId, "Q23");
    const switchedToHours = engine.answerWithPriority("When can I visit?", switchedToLocation.context);
    assert.match(switchedToHours.answer.text, /Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/);
});

test("browser sandbox resolves website-only single keywords, STEM, exhibition timing, and unknown fallback", async () => {
    const vm = require("node:vm");
    function createEl(tagName) {
        const el = {
            tagName: String(tagName).toUpperCase(),
            children: [],
            attributes: {},
            listeners: {},
            className: "",
            _innerHTML: "",
            _textContent: "",
            style: {},
            hidden: false,
            disabled: false,
            value: "",
            scrollTop: 0,
            scrollHeight: 0,
            classList: {
                toggle: () => {},
                add: () => {},
                remove: () => {},
                contains: (c) => String(el.className).split(/\s+/).includes(c)
            },
            setAttribute: (k, v) => { el.attributes[k] = String(v); },
            getAttribute: (k) => el.attributes[k] || null,
            addEventListener: (ev, fn) => { el.listeners[ev] = el.listeners[ev] || []; el.listeners[ev].push(fn); },
            appendChild: (child) => { el.children.push(child); return child; },
            replaceChildren: () => { el.children = []; },
            remove: () => {},
            focus: () => {},
            animate: () => ({ cancel: () => {}, onfinish: null }),
            closest: () => null,
            querySelectorAll: () => [],
            querySelector: (sel) => {
                if (sel === ".prsse-chat__launcher") return createEl("button");
                if (sel === ".prsse-chat__panel") return createEl("div");
                if (sel === ".prsse-chat__close") return createEl("button");
                if (sel === ".prsse-chat__clear") return clearBtnEl;
                if (sel === ".prsse-chat__status") return createEl("div");
                if (sel === ".prsse-chat__messages") return messagesEl;
                if (sel === ".prsse-chat__form") return formEl;
                if (sel === "#prsse-chat-input") return inputEl;
                if (sel === 'button[type="submit"]') return submitBtnEl;
                return null;
            }
        };
        Object.defineProperty(el, "textContent", {
            get: () => el._textContent + el.children.map((c) => c.textContent).join(""),
            set: (v) => { el._textContent = String(v); el.children = []; }
        });
        Object.defineProperty(el, "innerHTML", {
            get: () => el._innerHTML,
            set: (v) => { el._innerHTML = String(v); }
        });
        Object.defineProperty(el, "childElementCount", {
            get: () => el.children.length
        });
        return el;
    }

    const clearBtnEl = createEl("button");
    const messagesEl = createEl("div");
    const formEl = createEl("form");
    const inputEl = createEl("input");
    const submitBtnEl = createEl("button");

    const siteRootNode = htmlNode("main", {
        children: [
            htmlNode("h1", { text: "PRSSE Overview" }),
            htmlNode("p", { text: "PRSSE provides hands-on learning experiences across Chemistry, Physics, Biology, Astronomy, Mathematics, and Design Thinking." }),
            htmlNode("h2", { text: "Core Annual Student Programmes" }),
            htmlNode("p", { text: "This flagship programme gives systematic laboratory training across Physics, Chemistry, Biology, Mathematics, Electronics, and DIY activities." }),
            htmlNode("h2", { text: "SEELAB" }),
            htmlNode("p", { text: "SEELAB is PRSSE's hands-on science experimental lab programme for curious students." }),
            htmlNode("h2", { text: "Webinars" }),
            htmlNode("p", { text: "PRSSE conducts expert science webinars for students and teachers." }),
            htmlNode("h2", { text: "Upcoming Science Exhibition" }),
            htmlNode("div", {
                className: "notice-item",
                children: [
                    htmlNode("span", { className: "notice-date", text: "December 20, 2026" }),
                    htmlNode("h3", { className: "notice-title", text: "Annual Science Exhibition" }),
                    htmlNode("div", {
                        className: "notice-content",
                        children: [htmlNode("p", { text: "The Annual Science Exhibition will be held on December 20, 2026 from 11:00 AM to 5:00 PM." })]
                    })
                ]
            })
        ]
    });

    const windowObj = {
        location: { href: "https://www.prsscienceexploratory.in/about.html", pathname: "/about.html", origin: "https://www.prsscienceexploratory.in" },
        matchMedia: () => ({ matches: false }),
        requestAnimationFrame: (fn) => { fn(); return 1; },
        cancelAnimationFrame: () => {},
        setTimeout: (fn) => { fn(); return 1; }
    };
    const documentObj = {
        currentScript: { src: "https://www.prsscienceexploratory.in/assets/js/chatbot.js" },
        title: "About PRSSE",
        head: createEl("head"),
        body: createEl("body"),
        createElement: (tag) => createEl(tag),
        createTextNode: (txt) => ({ tagName: "#TEXT", textContent: String(txt), children: [] }),
        querySelector: (sel) => (sel.includes("main") ? siteRootNode : null),
        addEventListener: () => {}
    };

    const sandbox = {
        window: windowObj,
        document: documentObj,
        URL: URL,
        Promise: Promise,
        Set: Set,
        Map: Map,
        Array: Array,
        Object: Object,
        Number: Number,
        String: String,
        Boolean: Boolean,
        RegExp: RegExp,
        Math: Math,
        Date: Date,
        Error: Error,
        encodeURIComponent: encodeURIComponent,
        console: console,
        DOMParser: function () {
            return {
                parseFromString: () => ({
                    body: siteRootNode,
                    querySelector: () => siteRootNode
                })
            };
        },
        fetch: async () => ({
            ok: true,
            status: 200,
            text: async () => "<html><body><main></main></body></html>"
        })
    };
    windowObj.window = windowObj;
    vm.runInNewContext(chatbotSource, sandbox);

    async function askInBrowser(q) {
        inputEl.value = q;
        await formEl.listeners.submit[0]({ preventDefault: () => {} });
        return messagesEl.children[messagesEl.children.length - 1].children[0].textContent;
    }

    // Website-only single custom keywords
    assert.match(await askInBrowser("SEELAB?"), /SEELAB is PRSSE's hands-on science experimental lab programme/);
    assert.match(await askInBrowser("Webinars?"), /expert science webinars/i);
    assert.match(await askInBrowser("STEM?"), /STEM and DIY activities/i);
    assert.match(await askInBrowser("Physics?"), /Physics is included in PRSSE’s hands-on learning areas/);

    // Contextual exhibition follow-up in browser
    const exhibitionReply = await askInBrowser("Tell me about the upcoming science exhibition.");
    assert.match(exhibitionReply, /Annual Science Exhibition/i);
    const whenReply = await askInBrowser("When?");
    assert.match(whenReply, /December 20, 2026/);

    // Topic switch clears exhibition context and answers PRSSE opening hours; standalone Timings? stays context-independent Q10
    const hoursReply = await askInBrowser("What are PRSSE’s opening hours?");
    assert.match(hoursReply, /Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/);
    assert.strictEqual(
        await askInBrowser("Timings?"),
        "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions."
    );

    // Reset conversation, then verify genuinely unknown keyword & fresh-chat curated timing answer
    clearBtnEl.listeners.click[0]();
    const unknownReply = await askInBrowser("canary");
    assert.match(unknownReply, /What would you like me to explain/);

    const curatedTimingReply = await askInBrowser("Timings?");
    assert.strictEqual(
        curatedTimingReply,
        "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions."
    );
});

test("real 16-HTML-page browser E2E suite verifies custom keywords, contextual Timing?, topic switching, and curated Priority 1", async () => {
    const vm = require("node:vm");
    const rootDir = path.join(__dirname, "..");

    function decodeHtmlEntities(str) {
        return str
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&#39;|&apos;/g, "'")
            .replace(/&nbsp;/g, " ")
            .replace(/&ndash;/g, "–")
            .replace(/&mdash;/g, "—")
            .replace(/&rsquo;/g, "’")
            .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
            .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    }

    function parseHtmlToNodeTree(htmlString) {
        const cleaned = String(htmlString || "")
            .replace(/<!--[\s\S]*?-->/g, "")
            .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
        const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
        function makeNode(tagName, attrs, parent) {
            const attributes = attrs || {};
            const classSet = new Set(String(attributes.class || "").split(/\s+/).filter(Boolean));
            const node = {
                tagName: String(tagName).toUpperCase(),
                children: [],
                _text: "",
                parentNode: parent || null,
                attributes: attributes,
                href: attributes.href || "",
                classList: { contains: (c) => classSet.has(c) },
                getAttribute: (name) => (Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null),
                closest: (sel) => {
                    const wanted = String(sel || "").toLowerCase().split(",").map((s) => s.trim());
                    let cur = node;
                    while (cur) {
                        const t = cur.tagName.toLowerCase();
                        for (const w of wanted) {
                            if (w === t || (w.startsWith(".") && cur.classList.contains(w.slice(1)))) return cur;
                        }
                        cur = cur.parentNode;
                    }
                    return null;
                },
                querySelector: (sel) => findAll(node, sel)[0] || null,
                querySelectorAll: (sel) => findAll(node, sel),
                get textContent() {
                    return node.children.map((c) => c.textContent).join("");
                }
            };
            return node;
        }
        function matchesSimple(node, selector) {
            if (!node.tagName || node.tagName === "#TEXT") return false;
            const s = selector.trim();
            if (!s) return false;
            if (s === "[role='main']" || s === '[role="main"]') return node.getAttribute("role") === "main";
            const dot = s.indexOf(".");
            if (dot > 0) {
                return node.tagName.toLowerCase() === s.slice(0, dot).toLowerCase() &&
                    node.classList.contains(s.slice(dot + 1));
            }
            if (s.startsWith(".")) return node.classList.contains(s.slice(1));
            return node.tagName.toLowerCase() === s.toLowerCase();
        }
        function findAll(root, selectorList) {
            const selectors = String(selectorList || "").split(",").map((s) => s.trim()).filter(Boolean);
            const results = [];
            (function walk(cur) {
                for (const child of cur.children || []) {
                    if (child.tagName === "#TEXT") continue;
                    if (selectors.some((sel) => matchesSimple(child, sel))) results.push(child);
                    walk(child);
                }
            })(root);
            return results;
        }

        const root = makeNode("DOCUMENT", {}, null);
        const stack = [root];
        const tokenRe = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>|([^<]+)/g;
        let match;
        while ((match = tokenRe.exec(cleaned))) {
            const top = stack[stack.length - 1];
            if (match[4]) {
                top.children.push({ tagName: "#TEXT", textContent: decodeHtmlEntities(match[4]), children: [] });
                continue;
            }
            const isClose = match[1] === "/";
            const tag = match[2].toLowerCase();
            const rawAttrs = match[3] || "";
            if (isClose) {
                for (let i = stack.length - 1; i > 0; i -= 1) {
                    if (stack[i].tagName.toLowerCase() === tag) {
                        stack.length = i;
                        break;
                    }
                }
                continue;
            }
            const attrs = {};
            const attrRe = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
            let am;
            while ((am = attrRe.exec(rawAttrs))) {
                attrs[am[1].toLowerCase()] = decodeHtmlEntities(am[2] || am[3] || am[4] || "");
            }
            const el = makeNode(tag, attrs, top);
            top.children.push(el);
            if (!voidTags.has(tag) && !/\/\s*$/.test(rawAttrs)) {
                stack.push(el);
            }
        }
        const body = findAll(root, "body")[0] || root;
        const titleEl = findAll(root, "title")[0];
        return {
            body: body,
            title: titleEl ? titleEl.textContent : "",
            querySelector: (sel) => findAll(root, sel)[0] || null,
            querySelectorAll: (sel) => findAll(root, sel)
        };
    }

    function createWidgetEl(tagName) {
        const el = {
            tagName: String(tagName).toUpperCase(),
            children: [],
            attributes: {},
            listeners: {},
            className: "",
            _innerHTML: "",
            _textContent: "",
            style: {},
            hidden: false,
            disabled: false,
            value: "",
            scrollTop: 0,
            scrollHeight: 0,
            classList: {
                toggle: () => {},
                add: () => {},
                remove: () => {},
                contains: (c) => String(el.className).split(/\s+/).includes(c)
            },
            setAttribute: (k, v) => { el.attributes[k] = String(v); },
            getAttribute: (k) => el.attributes[k] || null,
            addEventListener: (ev, fn) => { el.listeners[ev] = el.listeners[ev] || []; el.listeners[ev].push(fn); },
            appendChild: (child) => { el.children.push(child); return child; },
            replaceChildren: () => { el.children = []; },
            remove: () => {},
            focus: () => {},
            animate: () => ({ cancel: () => {}, onfinish: null }),
            closest: () => null,
            querySelectorAll: () => [],
            querySelector: (sel) => {
                if (sel === ".prsse-chat__launcher") return launcherBtnEl;
                if (sel === ".prsse-chat__panel") return createWidgetEl("div");
                if (sel === ".prsse-chat__close") return createWidgetEl("button");
                if (sel === ".prsse-chat__clear") return clearBtnEl;
                if (sel === ".prsse-chat__status") return statusEl;
                if (sel === ".prsse-chat__messages") return messagesEl;
                if (sel === ".prsse-chat__form") return formEl;
                if (sel === "#prsse-chat-input") return inputEl;
                if (sel === 'button[type="submit"]') return submitBtnEl;
                return null;
            }
        };
        Object.defineProperty(el, "textContent", {
            get: () => el._textContent + el.children.map((c) => c.textContent).join(""),
            set: (v) => { el._textContent = String(v); el.children = []; }
        });
        Object.defineProperty(el, "innerHTML", {
            get: () => el._innerHTML,
            set: (v) => { el._innerHTML = String(v); }
        });
        Object.defineProperty(el, "childElementCount", {
            get: () => el.children.length
        });
        return el;
    }

    const launcherBtnEl = createWidgetEl("button");
    const clearBtnEl = createWidgetEl("button");
    const statusEl = createWidgetEl("div");
    const messagesEl = createWidgetEl("div");
    const formEl = createWidgetEl("form");
    const inputEl = createWidgetEl("input");
    const submitBtnEl = createWidgetEl("button");
    let sectionWidgetEl = null;

    const indexDoc = parseHtmlToNodeTree(fs.readFileSync(path.join(rootDir, "index.html"), "utf8"));
    const windowObj = {
        location: { href: "https://www.prsscienceexploratory.in/index.html", pathname: "/index.html", origin: "https://www.prsscienceexploratory.in" },
        matchMedia: () => ({ matches: false }),
        requestAnimationFrame: (fn) => { fn(); return 1; },
        cancelAnimationFrame: () => {},
        setTimeout: (fn) => { fn(); return 1; }
    };
    const documentObj = {
        currentScript: { src: "https://www.prsscienceexploratory.in/assets/js/chatbot.js" },
        title: indexDoc.title,
        head: createWidgetEl("head"),
        body: Object.assign(createWidgetEl("body"), {
            appendChild: (node) => {
                if (node && node.className && node.className.includes("prsse-chat")) sectionWidgetEl = node;
                return node;
            }
        }),
        createElement: (tag) => createWidgetEl(tag),
        createTextNode: (txt) => ({ tagName: "#TEXT", textContent: String(txt), children: [] }),
        querySelector: (sel) => indexDoc.querySelector(sel),
        addEventListener: () => {}
    };

    const sandbox = {
        window: windowObj,
        document: documentObj,
        URL: URL,
        Promise: Promise,
        Set: Set,
        Map: Map,
        Array: Array,
        Object: Object,
        Number: Number,
        String: String,
        Boolean: Boolean,
        RegExp: RegExp,
        Math: Math,
        Date: Date,
        Error: Error,
        encodeURIComponent: encodeURIComponent,
        console: console,
        DOMParser: function () {
            return { parseFromString: (html) => parseHtmlToNodeTree(html) };
        },
        fetch: async (urlStr) => {
            const pageName = String(urlStr).split("/").pop().split("?")[0] || "index.html";
            fetchedPages.push(pageName);
            const filePath = path.join(rootDir, pageName);
            const html = fs.readFileSync(filePath, "utf8");
            return { ok: true, status: 200, text: async () => html };
        }
    };
    const fetchedPages = [];
    windowObj.window = windowObj;
    vm.runInNewContext(chatbotSource, sandbox);

    // Wait for async page indexing across all 15 indexed HTML pages (excluding notices.html)
    await new Promise((resolve) => setImmediate(resolve));
    assert.ok(!fetchedPages.includes("notices.html"), "notices.html must be excluded from chatbot page indexing");
    assert.ok(fetchedPages.includes("announcements.html"), "announcements.html must still be indexed");

    // Verify UI subtitle, welcome greeting (including bold prompt), and safe DOM rendering
    assert.ok(sectionWidgetEl);
    assert.match(sectionWidgetEl._innerHTML, /Your PRSSE intelligence guide/);
    const welcomeBubble = messagesEl.children[0].children[0];
    assert.match(welcomeBubble.textContent, /Hey there! 👋 Welcome to Ask PRSSE\./);
    assert.ok(welcomeBubble.children.some((p) => /^Curious about our programmes/.test(p.textContent)), "Second sentence should start on a new line/paragraph");
    assert.ok(welcomeBubble.children.some((p) => /^I'm happy to help!$/.test(p.textContent)), "Closing line should start on a new line/paragraph");
    assert.match(welcomeBubble.textContent, /Not sure where to begin\? Try one of the suggested questions below\./);
    assert.ok(!welcomeBubble.textContent.includes("**"), "Bold markdown asterisks should render as <strong>, not literal **");
    assert.ok(welcomeBubble.children.some((p) => (p.children || []).some((c) => c.tagName === "STRONG")));

    async function ask(q) {
        inputEl.value = q;
        await formEl.listeners.submit[0]({ preventDefault: () => {} });
        return messagesEl.children[messagesEl.children.length - 1].children[0];
    }
    function resetChat() {
        clearBtnEl.listeners.click[0]();
    }

    // A. Standalone single custom keywords across real site & curated Q&A
    resetChat();
    assert.strictEqual((await ask("Timing?")).textContent, "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.");
    resetChat();
    assert.strictEqual((await ask("Timings?")).textContent, "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.");
    resetChat();
    assert.strictEqual((await ask("What is the timing?")).textContent, "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.");
    resetChat();
    assert.strictEqual((await ask("What are the timings?")).textContent, "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.");
    resetChat();
    assert.strictEqual((await ask("What are the operating hours?")).textContent, "PRSSE is open Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM.");
    resetChat();
    assert.match((await ask("What time does the cafeteria open?")).textContent, /couldn[’']t find verified PRSSE information|doesn[’']t specify cafeteria arrangements/i);
    assert.match((await ask("Courses?")).textContent, /Physics, Chemistry, Biology.*various programmes and activities/i);
    assert.match((await ask("LTP?")).textContent, /Laboratory Training Programme/i);
    assert.match((await ask("LEP?")).textContent, /Laboratory Exposure Programme/i);
    resetChat();
    assert.match((await ask("Admission?")).textContent, /merit-based entrance examination/i);
    assert.match((await ask("Fees?")).textContent, /Fees vary as per the program/i);
    assert.match((await ask("STEM?")).textContent, /STEM/i);
    assert.match((await ask("SEELAB?")).textContent, /SEELAB/i);
    assert.match((await ask("Webinars?")).textContent, /webinar sessions|YouTube/i);
    assert.match((await ask("Physics?")).textContent, /Physics/i);
    assert.match((await ask("Astronomy?")).textContent, /Astronomy/i);
    assert.match((await ask("Scholarship?")).textContent, /^Yes$/);
    assert.match((await ask("Facilities?")).textContent, /Physics, Chemistry, Biology, Mathematics|laboratory/i);
    assert.match((await ask("Transport?")).textContent, /parents must arrange transport/i);

    // B. Contextual conversations (incomplete follow-ups resolve via context; standalone questions stay context-independent)
    resetChat();
    assert.match((await ask("Tell me about the Laboratory Training Programme.")).textContent, /Laboratory Training Programme/i);
    assert.match((await ask("What about its timing?")).textContent, /two-hour session each week|weekday|1 hour 45 minutes|Sunday|10:00 AM/i);
    assert.match((await ask("How much does it cost?")).textContent, /Fees vary as per the program|free|cost/i);
    assert.match((await ask("Which classes?")).textContent, /Grades?\s*6.*9|Grades?\s*6\s*[–-]\s*9/i);

    resetChat();
    assert.match((await ask("Tell me about Bose Explorer.")).textContent, /Bose Explorer/i);
    assert.match((await ask("What about its timing?")).textContent, /Grade 8|Bose Explorer|4:30 PM/i);

    resetChat();
    assert.match((await ask("What is RAISE?")).textContent, /RAISE|Teacher Development/i);
    assert.match((await ask("Who can attend?")).textContent, /Science and Mathematics teachers/i);
    assert.match((await ask("Duration?")).textContent, /year-long/i);

    resetChat();
    assert.match((await ask("What happens in the lab?")).textContent, /hands-on|experiments|Physics|Chemistry|Biology/i);
    assert.strictEqual((await ask("Timing?")).textContent, "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.");

    resetChat();
    assert.match((await ask("Where is PRSSE located?")).textContent, /Gandhi Sagar|Nagpur/i);
    assert.match((await ask("When can I visit?")).textContent, /Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/);

    resetChat();
    assert.match((await ask("Tell me about Summer Camp.")).textContent, /Summer Camp/i);
    assert.match((await ask("When?")).textContent, /June 7, 2026|2:00 PM\s*[-–]\s*5:00 PM|9th June/i);

    // C. Topic switching clears stale programme/event/location context
    resetChat();
    await ask("Tell me about LTP.");
    await ask("How do I apply for admission?");
    assert.match((await ask("Tell me about Summer Camp.")).textContent, /Summer Camp/i);
    assert.match((await ask("When?")).textContent, /June 7, 2026|June 15, 2026|2:00 PM/i);
    assert.match((await ask("What about its timing?")).textContent, /June 7, 2026|June 15, 2026|2:00 PM/i);
    assert.match((await ask("Where?")).textContent, /Gandhi Sagar|Nagpur/);

    resetChat();
    await ask("What is RAISE?");
    await ask("Tell me about LTP.");
    assert.match((await ask("What about its timing?")).textContent, /two-hour session each week|weekday|1 hour 45 minutes|Sunday/i);

    // D. Negative / ambiguity / safe rendering checks
    resetChat();
    assert.match((await ask("Programme?")).textContent, /Year-long Laboratory Training.*Teacher Development Programme \(RAISE\)/i);
    resetChat();
    assert.match((await ask("Tell me about that programme.")).textContent, /share its exact name|Which programme|share the programme|clarify/i);
    resetChat();
    assert.match((await ask("Science?")).textContent, /What would you like me to explain/i);
    resetChat();
    assert.match((await ask("canary")).textContent, /What would you like me to explain|share the topic/i);
    resetChat();
    assert.match((await ask("What is the cafeteria menu?")).textContent, /couldn[’']t find verified PRSSE information/i);

    // Verify markdown link rendering creates real <a> element (no raw text/script injection)
    resetChat();
    const contactBubble = await ask("Contact details?");
    const anchorChildren = [];
    (function walkBubble(node) {
        (node.children || []).forEach((child) => {
            if (child.tagName === "A") anchorChildren.push(child);
            walkBubble(child);
        });
    })(contactBubble);
    assert.ok(anchorChildren.length >= 2, "Curated contact markdown links should render as <a> elements");
    assert.equal(anchorChildren[0].href, "mailto:prsscienceexploratory@gmail.com");
    assert.equal(anchorChildren[1].href, "http://www.prsscienceexploratory.in");

    // Verify Try asking contains all 55 Exact Curated questions plus existing non-duplicate starter questions
    const widgetTree = parseHtmlToNodeTree(sectionWidgetEl._innerHTML);
    const suggestionsContainer = widgetTree.querySelector(".prsse-chat__suggestions-list");
    assert.ok(suggestionsContainer, "Try asking suggestions container should exist");
    const suggestionButtons = suggestionsContainer.querySelectorAll("button");
    const buttonLabels = suggestionButtons.map((btn) => btn.textContent.trim());
    assert.equal(new Set(buttonLabels.map((l) => l.toLowerCase())).size, buttonLabels.length, "Suggestion buttons must not contain duplicates");
    assert.equal(buttonLabels.length, 64, "Should include all 55 curated questions + 9 unique starter questions");
    engine.curatedQA.forEach((entry, idx) => {
        assert.equal(buttonLabels[idx], entry.question, "Missing or out-of-order curated suggestion for " + entry.id);
    });
    assert.ok(buttonLabels.includes("What programmes are available for students?"));
    assert.ok(buttonLabels.includes("What are PRSSE’s opening hours?"));

    // Verify clicking/submitting every Exact Curated suggestion resolves sequentially without cross-turn leakage
    resetChat();
    for (const entry of engine.curatedQA) {
        const replyBubble = await ask(entry.question);
        if (entry.id === "Q24") {
            assert.match(replyBubble.textContent, /7249811866/);
            assert.match(replyBubble.textContent, /prsscienceexploratory@gmail\.com/);
        } else {
            const renderedParagraphs = (replyBubble.children || []).map((c) => c.textContent).join(" ");
            assert.equal(
                renderedParagraphs.replace(/\s+/g, " ").trim(),
                entry.answer.replace(/\s+/g, " ").trim(),
                "Curated suggestion click mismatch for " + entry.id + ": " + entry.question
            );
        }
    }

    // Verify Click to Register / Register Here in event chat answers link to their corresponding Google Forms
    function collectLinks(node) {
        const found = [];
        (function walk(cur) {
            (cur.children || []).forEach((child) => {
                if (child.tagName === "A") found.push(child);
                walk(child);
            });
        })(node);
        return found;
    }

    const registrationQueries = [
        ["SEELAB?", "Register Here", ["https://forms.gle/rRKuNcBMwsPsfGzp8"]],
        ["Vigyan Jigyasa?", "Click to Register", ["https://forms.gle/1esbpf1uvDPYSbaS7"]],
        ["Ganesha Idol Making?", "Click to Register", ["https://forms.gle/zCjYFB8mos4aRhjm9"]]
    ];
    for (const [query, expectedLabel, expectedUrls] of registrationQueries) {
        resetChat();
        const bubble = await ask(query);
        const links = collectLinks(bubble);
        const matched = links.find((a) => expectedUrls.includes(a.href));
        assert.ok(matched, "Expected Google Form link " + expectedUrls.join(" or ") + " for query: " + query);
        assert.equal(matched.textContent, expectedLabel);
        assert.equal(matched.target, "_blank");
        assert.equal(matched.rel, "noopener noreferrer");
    }

    for (const eventsQuery of ["Announcements?"]) {
        resetChat();
        const bubble = await ask(eventsQuery);
        const links = collectLinks(bubble);
        assert.ok(links.length >= 1, eventsQuery + " should render clickable Google Form registration links");
        links.forEach((a) => {
            assert.match(a.href, /^https:\/\/(?:forms\.gle|docs\.google\.com\/forms)\//);
            assert.match(a.textContent, /^(?:Click to Register|Register Here)$/i);
            assert.equal(a.target, "_blank");
            assert.equal(a.rel, "noopener noreferrer");
        });
        // Every "Click to Register" / "Register Here" rendered in DOM must be an <a> element, not plain text
        const renderedLines = (bubble.children || []).map((c) => c.textContent).join("\n");
        const inlineCtaMatches = renderedLines.match(/\b(?:Click to Register|Register Here)\b/gi) || [];
        assert.equal(links.length, inlineCtaMatches.length, "All register buttons in " + eventsQuery + " must be links");
    }

    assert.equal(statusEl.textContent, "Online · Ready to help");
    assert.equal(statusEl.attributes["data-online"], "true");

    // Verify bare outside URLs (e.g., Instagram handle in Q38) render as clickable links opening in a new tab
    resetChat();
    const instagramBubble = await ask("How can I stay updated on Instagram?");
    const instagramLinks = collectLinks(instagramBubble);
    const instaLink = instagramLinks.find((a) => a.href === "https://www.instagram.com/prs_science_exploratory/?hl=en");
    assert.ok(instaLink, "Bare Instagram URL in Q38 should render as clickable <a> link");
    assert.equal(instaLink.textContent, "https://www.instagram.com/prs_science_exploratory/?hl=en");
    assert.equal(instaLink.target, "_blank");
    assert.equal(instaLink.rel, "noopener noreferrer");

    // Verify context-independence & specificity across the real 16-page HTML browser widget
    const e2eStandaloneQueries = [
        ["Timing?", (text) => assert.strictEqual(text, "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.")],
        ["Fees?", (text) => assert.strictEqual(text, "Fees vary as per the program, kindly check details of each program.")],
        ["Admission?", (text) => assert.strictEqual(text, "Admission is through a merit-based entrance examination. Students should check the current admission notification for eligible grades, examination date, syllabus and registration procedure.")],
        ["Which classes?", (text) => assert.strictEqual(text, "PRSSE offers programmes for students from middle school to high school. The year-long Laboratory Training Programme is designed for Grades 6–9, while other programmes and camps cater to different grades. Eligibility depends on the programme. Please confirm current eligibility before publishing.")],
        ["Admission dates?", (text) => assert.strictEqual(text, "June 2026 - March 2027")],
        ["LTP?", (text) => assert.match(text, /The Laboratory Training Programme (?:gives students hands-on experience|is for students entering Grades 6)/i)],
        ["LEP?", (text) => assert.match(text, /The Laboratory Exposure Programme (?:provides extended|is for grades 6 to 8)/i)],
        ["RAISE?", (text) => assert.strictEqual(text, "RAISE is a teacher development initiative that promotes innovative, hands-on and inquiry-driven approaches to teaching Science and Mathematics. It helps teachers design engaging learning experiences and apply experiential learning strategies in their classrooms.")],
        ["STEM?", (text) => assert.match(text, /STEM/i)],
        ["SEELAB?", (text) => assert.match(text, /SEELAB/i)],
        ["Scholarship?", (text) => assert.strictEqual(text, "Yes")],
        ["Opening hours?", (text) => assert.strictEqual(text, "PRSSE is open Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM.")],
        ["Science subjects?", (text) => assert.strictEqual(text, "Students can explore Physics, Chemistry, Biology, Astronomy, Mathematics, Electronics, Technology and Design Thinking through various programmes and activities.")],
        ["Science Fair?", (text) => {
            assert.match(text, /events|science shows|olympiad/i);
            assert.doesNotMatch(text, /May 15 to June 30, 2026/);
        }],
        ["What happens in the laboratory?", (text) => assert.match(text, /lab programmes are designed for students to learn by doing|perform experiments/i)]
    ];
    const renderedText = (bubble) => ((bubble.children || []).map((c) => c.textContent).join(" ") || bubble.textContent)
        .replace(/\s+/g, " ")
        .trim();

    const baselineRendered = new Map();
    for (const [query, validator] of e2eStandaloneQueries) {
        resetChat();
        const text = renderedText(await ask(query));
        validator(text);
        baselineRendered.set(query, text);
    }
    for (const seedPrompt of [
        "Tell me about the Laboratory Training Programme.",
        "What is RAISE?",
        "Tell me about Summer Camp.",
        "What are PRSSE’s opening hours?",
        "Where is PRSSE located?"
    ]) {
        for (const [query] of e2eStandaloneQueries) {
            resetChat();
            await ask(seedPrompt);
            const afterSeedText = renderedText(await ask(query));
            assert.strictEqual(
                afterSeedText,
                baselineRendered.get(query),
                `Real-HTML E2E drift for "${query}" after "${seedPrompt}"`
            );
        }
    }

    // Verify Specificity Pairs remain completely distinct in real 16-page HTML E2E
    resetChat();
    assert.notEqual(
        renderedText(await ask("Timing?")),
        renderedText(await ask("What are the LTP timings?"))
    );
    resetChat();
    const genericFeeText = renderedText(await ask("Fees?"));
    resetChat();
    const raiseFeeText = renderedText(await ask("What is the RAISE programme fee?"));
    assert.strictEqual(genericFeeText, "Fees vary as per the program, kindly check details of each program.");
    assert.match(raiseFeeText, /RAISE Teacher Development.*not confirmed/i);
    assert.notEqual(genericFeeText, raiseFeeText);

    resetChat();
    const genericAdmissionText = renderedText(await ask("Admission?"));
    resetChat();
    const eventRegText = renderedText(await ask("How do I register for an event?"));
    assert.match(eventRegText, /Announcements page/i);
    assert.notEqual(genericAdmissionText, eventRegText);

    resetChat();
    assert.notEqual(
        renderedText(await ask("Opening hours?")),
        renderedText(await ask("What happens in the laboratory?"))
    );
    resetChat();
    assert.notEqual(
        renderedText(await ask("Science Fair?")),
        renderedText(await ask("Science subjects?"))
    );
    resetChat();
    assert.match(renderedText(await ask("Which grades for school visit?")), /Grades 5–10/);
    resetChat();
    assert.match(renderedText(await ask("Syllabus experiments for school?")), /complement school learning/i);

    // Verify controlled spelling variants and natural variations in real 16-page HTML E2E
    const e2eVariations = [
        ["syllabous?", "Q44"],
        ["scholarshp?", "Q53"],
        ["certifcate?", "Q12"],
        ["computition?", "Q11"],
        ["exhibitoin?", "Q36"],
        ["collaborat?", "Q52"],
        ["waitlist?", "Q56-A"],
        ["LTP vs LEP?", "Q17"],
        ["Only for toppers?", "Q4"],
        ["Not decided career?", "Q6"],
        ["LTP admission?", "Q8"],
        ["Middle year admission?", "Q9"],
        ["Teaching methodology?", "Q33"],
        ["Infrastructure?", "Q34"],
        ["Chemicals safety?", "Q48"]
    ];
    for (const [query, expectedId] of e2eVariations) {
        resetChat();
        const expectedAnswer = engine.curatedQA.find((e) => e.id === expectedId).answer.replace(/\s+/g, " ").trim();
        assert.strictEqual(renderedText(await ask(query)), expectedAnswer, `Real-HTML E2E variation mismatch for "${query}"`);
    }
});

test("status indicator stays healthy across clean URLs, file:// local preview, and offline HTTP errors", async () => {
    const vm = require("node:vm");

    async function runWidgetScenario({ href, scriptSrc, fetchImpl }) {
        function createEl(tagName) {
            const el = {
                tagName: String(tagName).toUpperCase(),
                children: [],
                listeners: {},
                className: "",
                _textContent: "",
                style: {},
                hidden: false,
                disabled: false,
                value: "",
                classList: { toggle: () => {}, add: () => {}, remove: () => {}, contains: () => false },
                setAttribute: () => {},
                getAttribute: () => null,
                addEventListener: (ev, fn) => { el.listeners[ev] = el.listeners[ev] || []; el.listeners[ev].push(fn); },
                appendChild: (c) => { el.children.push(c); return c; },
                replaceChildren: () => { el.children = []; },
                remove: () => {},
                focus: () => {},
                animate: () => ({ cancel: () => {}, onfinish: null }),
                closest: () => null,
                querySelectorAll: () => [],
                querySelector: (sel) => {
                    if (sel === ".prsse-chat__launcher") return createEl("button");
                    if (sel === ".prsse-chat__panel") return createEl("div");
                    if (sel === ".prsse-chat__close") return createEl("button");
                    if (sel === ".prsse-chat__clear") return createEl("button");
                    if (sel === ".prsse-chat__status") return statusEl;
                    if (sel === ".prsse-chat__messages") return messagesEl;
                    if (sel === ".prsse-chat__form") return formEl;
                    if (sel === "#prsse-chat-input") return inputEl;
                    if (sel === 'button[type="submit"]') return submitBtnEl;
                    return null;
                }
            };
            Object.defineProperty(el, "textContent", {
                get: () => el._textContent + el.children.map((c) => c.textContent).join(""),
                set: (v) => { el._textContent = String(v); el.children = []; }
            });
            return el;
        }
        const statusEl = createEl("div");
        const messagesEl = createEl("div");
        const formEl = createEl("form");
        const inputEl = createEl("input");
        const submitBtnEl = createEl("button");
        const mainEl = htmlNode("main", {
            children: [htmlNode("h1", { text: "Announcements" }), htmlNode("p", { text: "PRSSE updates and activities." })]
        });
        const parsedUrl = new URL(href);
        const windowObj = {
            location: {
                href: parsedUrl.href,
                pathname: parsedUrl.pathname,
                origin: parsedUrl.origin,
                protocol: parsedUrl.protocol
            },
            matchMedia: () => ({ matches: false }),
            requestAnimationFrame: (fn) => { fn(); return 1; },
            cancelAnimationFrame: () => {},
            setTimeout: (fn) => { fn(); return 1; }
        };
        const documentObj = {
            currentScript: { src: scriptSrc },
            title: "Announcements",
            head: createEl("head"),
            body: createEl("body"),
            createElement: (tag) => createEl(tag),
            createTextNode: (txt) => ({ tagName: "#TEXT", textContent: String(txt), children: [] }),
            querySelector: (sel) => (sel.includes("main") ? mainEl : null),
            addEventListener: () => {}
        };
        const sandbox = {
            window: windowObj,
            document: documentObj,
            URL: URL,
            Promise: Promise,
            Set: Set,
            Map: Map,
            Array: Array,
            Object: Object,
            Number: Number,
            String: String,
            Boolean: Boolean,
            RegExp: RegExp,
            Math: Math,
            Date: Date,
            Error: Error,
            encodeURIComponent: encodeURIComponent,
            console: console,
            DOMParser: function () {
                return { parseFromString: () => ({ body: mainEl, querySelector: () => mainEl }) };
            },
            fetch: fetchImpl
        };
        windowObj.window = windowObj;
        vm.runInNewContext(chatbotSource, sandbox);
        await new Promise((resolve) => setImmediate(resolve));
        return { statusText: statusEl.textContent, formEl, inputEl, messagesEl };
    }

    // 1. file:// local preview avoids CORS fetch errors and stays Online · Ready to help
    let fileFetchCalled = false;
    const fileResult = await runWidgetScenario({
        href: "file:///Users/demo/PRSSE-GIT/announcements.html",
        scriptSrc: "file:///Users/demo/PRSSE-GIT/assets/js/chatbot.js",
        fetchImpl: async () => {
            fileFetchCalled = true;
            throw new Error("CORS blocked on file://");
        }
    });
    assert.equal(fileFetchCalled, false);
    assert.equal(fileResult.statusText, "Online · Ready to help");

    // 2. Clean extensionless URL fallback recovers from .html 404s
    const cleanUrlResult = await runWidgetScenario({
        href: "https://www.prsscienceexploratory.in/announcements",
        scriptSrc: "https://www.prsscienceexploratory.in/assets/js/chatbot.js",
        fetchImpl: async (urlStr) => {
            if (urlStr.endsWith(".html")) {
                return { ok: false, status: 404, text: async () => "" };
            }
            return { ok: true, status: 200, text: async () => "<html><body><main><h1>PRSSE</h1><p>Info</p></main></body></html>" };
        }
    });
    assert.equal(cleanUrlResult.statusText, "Online · Ready to help");

    // 3. Offline / all remote HTTP fetches failing falls back gracefully without alarming errors
    const offlineResult = await runWidgetScenario({
        href: "https://www.prsscienceexploratory.in/announcements.html",
        scriptSrc: "https://www.prsscienceexploratory.in/assets/js/chatbot.js",
        fetchImpl: async () => ({ ok: false, status: 503, text: async () => "" })
    });
    assert.equal(offlineResult.statusText, "Online · Using current page & curated Q&A");
    offlineResult.inputEl.value = "What is PRSSE?";
    await offlineResult.formEl.listeners.submit[0]({ preventDefault: () => {} });
    assert.match(offlineResult.messagesEl.children[offlineResult.messagesEl.children.length - 1].children[0].textContent, /Prof\. Rajendra Singh Science Exploratory/);
});

test("curated timing priority resolves generic timing queries in fresh chats while preserving context and visitor hours", async () => {
    const exactQ10Answer = "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.";

    // 1. Fresh-chat generic timing questions return exact approved curated Q10 verbatim
    for (const genericTimingQuery of [
        "What is the timing?",
        "Timing?",
        "What are the timings?",
        "Timings?",
        "What are the class timings?",
        "Session timings?",
        "How much time will I need to spend at PRSSE?"
    ]) {
        const res = engine.answerWithPriority(genericTimingQuery, {});
        assert.equal(res.source, "curated", genericTimingQuery);
        assert.equal(res.curatedId, "Q10", genericTimingQuery);
        assert.strictEqual(res.answer.text, exactQ10Answer, genericTimingQuery);
    }

    // 2. Fresh-chat curated admission schedule stays exact Q43
    const admissionSchedule = engine.answerWithPriority("What is the admission schedule?", {});
    assert.equal(admissionSchedule.source, "curated");
    assert.equal(admissionSchedule.curatedId, "Q43");
    assert.strictEqual(admissionSchedule.answer.text, "June 2026 - March 2027");

    // 3. Standalone "Timing?" remains context-independent (Q10), while anaphoric "What about its timing?" resolves LTP's schedule
    const ltpIntro = engine.answerWithPriority("Tell me about LTP.", {});
    assert.strictEqual(engine.answerWithPriority("Timing?", ltpIntro.context).answer.text, exactQ10Answer);
    const ltpTiming = engine.answerWithPriority("What about its timing?", ltpIntro.context);
    assert.equal(ltpTiming.source, "website");
    assert.strictEqual(
        ltpTiming.answer.text,
        "The Laboratory Training Programme has 35–40 sessions per year, with a two-hour session each week."
    );

    // 4. Anaphoric "When?" and "What about its timing?" after discussing an event resolve event dates/timings, while standalone "Timing?" stays Q10
    const eventContext = {
        lastTopic: {
            title: "Annual Science Exhibition",
            intent: "EVENTS",
            sources: [{ title: "Events", url: "events.html" }]
        },
        lastEvidence: [{
            heading: "Annual Science Exhibition",
            kind: "event",
            text: "The Annual Science Exhibition will be held on December 20, 2026 from 11:00 AM to 5:00 PM.",
            dates: ["December 20, 2026"]
        }]
    };
    assert.strictEqual(engine.answerWithPriority("Timing?", eventContext).answer.text, exactQ10Answer);
    const eventTiming = engine.answerWithPriority("What about its timing?", eventContext);
    assert.equal(eventTiming.source, "website");
    assert.strictEqual(
        eventTiming.answer.text,
        "For Annual Science Exhibition, the published details list: December 20, 2026, 11:00 AM to 5:00 PM."
    );

    // 5. Visitor opening-hours questions resolve to visitor opening hours without confusing with programme schedules
    for (const hoursQuery of [
        "What are the operating hours?",
        "What are PRSSE’s opening hours?",
        "Opening hours?",
        "Operating hours?",
        "Visiting hours?",
        "Visitor timings?",
        "Centre timings?",
        "When is PRSSE open?"
    ]) {
        const hoursRes = engine.answerWithPriority(hoursQuery, {});
        assert.equal(hoursRes.source, "website", hoursQuery);
        assert.strictEqual(hoursRes.answer.text, "PRSSE is open Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM.", hoursQuery);
    }

    // 6. Genuinely ambiguous start-date / unanchored session queries retain safe clarification
    const unanchoredStart = engine.answerWithPriority("When does it start?", {});
    assert.equal(unanchoredStart.source, "website");
    assert.equal(unanchoredStart.questionState.state, "AMBIGUOUS");
    assert.strictEqual(
        unanchoredStart.answer.text,
        "Which programme or event are you asking about? Start dates vary, and I want to check the right notice."
    );

    const unanchoredSessions = engine.answerWithPriority("What time do sessions run?", {});
    assert.equal(unanchoredSessions.source, "website");
    assert.equal(unanchoredSessions.questionState.state, "AMBIGUOUS");
    assert.strictEqual(
        unanchoredSessions.answer.text,
        "Which programme’s session schedule would you like? PRSSE’s Laboratory Training and Laboratory Exposure programmes have different schedules."
    );

    // 7. Unrelated questions containing "time" never get hijacked by Q10 or visitor hours
    for (const unrelatedQuery of [
        "Once upon a time?",
        "How much time does the moon take?",
        "Is this a good time?",
        "Full time work at PRSSE?",
        "What time does the cafeteria open?"
    ]) {
        const unrelatedRes = engine.answerWithPriority(unrelatedQuery, {});
        assert.notEqual(unrelatedRes.curatedId, "Q10", unrelatedQuery);
        if (unrelatedRes.answer) {
            assert.notEqual(unrelatedRes.answer.text, exactQ10Answer, unrelatedQuery);
            assert.notEqual(unrelatedRes.answer.text, "PRSSE is open Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM.", unrelatedQuery);
        }
    }
});

test("data-driven regression suite covers all 55 curated Q&A entries across variations, keywords, and contexts", () => {
    const curatedMatrix = [
        { id: "Q1", variation: "Tell me about PRSSE", shortPhrase: "Prof. Rajendra Singh Science Exploratory?" },
        { id: "Q2", variation: "How does PRSSE compare with school?", shortPhrase: "School vs PRSSE" },
        { id: "Q3", variation: "What subjects are taught at PRSSE?", shortPhrase: "Science subjects?" },
        { id: "Q4", variation: "Is PRSSE only for toppers?", shortPhrase: "Only for toppers?" },
        { id: "Q5", variation: "Will students perform experiments themselves?", shortPhrase: "Hands-on experiments?" },
        { id: "Q6", variation: "Must I become a scientist to join PRSSE?", shortPhrase: "Unsure about science career?" },
        { id: "Q7", variation: "Which grades can join PRSSE programmes?", shortPhrase: "Eligible classes?" },
        { id: "Q8", variation: "How do I get admission to LTP?", shortPhrase: "LTP admission?" },
        { id: "Q9", variation: "Can we join during the academic year?", shortPhrase: "Middle year admission?" },
        { id: "Q10", variation: "What are the class timings?", shortPhrase: "Session schedule?" },
        { id: "Q11", variation: "Do you prepare students for science olympiads?", shortPhrase: "Science competitions?" },
        { id: "Q12", variation: "Do students get certificates after completing a programme?", shortPhrase: "Certificate?" },
        { id: "Q13", variation: "Can we tour PRSSE prior to admission?", shortPhrase: "Pre-admission visit?" },
        { id: "Q14", variation: "How will it benefit students?", shortPhrase: "Student benefits?" },
        { id: "Q15", variation: "Will PRSSE clash with regular school studies?", shortPhrase: "Clash with school?" },
        { id: "Q16", variation: "Is PRSSE helpful for students with other career interests?", shortPhrase: "Non-science students?" },
        { id: "Q17", variation: "How is LTP different from LEP?", shortPhrase: "LTP vs LEP?" },
        { id: "Q18", variation: "Do trainers help students during lab activities?", shortPhrase: "Mentoring in lab?" },
        { id: "Q19", variation: "Will my child get personal attention?", shortPhrase: "Personal attention?" },
        { id: "Q20", variation: "Which programme is right for my child's readiness?", shortPhrase: "Programme readiness?" },
        { id: "Q21", variation: "What is the cost of PRSSE programmes?", shortPhrase: "Fees?" },
        { id: "Q22", variation: "Are there any extra charges besides the fee?", shortPhrase: "Hidden charges?" },
        { id: "Q23", variation: "What is the address of PRSSE?", shortPhrase: "Location?" },
        { id: "Q24", variation: "How can I contact the PRSSE team?", shortPhrase: "WhatsApp?" },
        { id: "Q25", variation: "Can our school book a one-day lab visit?", shortPhrase: "School laboratory visit?" },
        { id: "Q26", variation: "Which grades for school visit?", shortPhrase: "School visit grades?" },
        { id: "Q27", variation: "How can we coordinate a school visit?", shortPhrase: "Arrange school visit?" },
        { id: "Q28", variation: "Can students perform curriculum experiments during a visit?", shortPhrase: "Syllabus experiments for school?" },
        { id: "Q29", variation: "Do you offer development programmes for teachers?", shortPhrase: "Teacher training?" },
        { id: "Q30", variation: "Can PRSSE organise a tailored workshop for our school?", shortPhrase: "Tailored school workshop?" },
        { id: "Q31", variation: "Tell me about the RAISE teacher initiative", shortPhrase: "RAISE?" },
        { id: "Q32", variation: "Can other subject teachers join PRSSE programmes?", shortPhrase: "Non-science teachers?" },
        { id: "Q33", variation: "Why is PRSSE's learning methodology unique?", shortPhrase: "Teaching methodology?" },
        { id: "Q34", variation: "What lab facilities and resources do you have?", shortPhrase: "Infrastructure?" },
        { id: "Q35", variation: "Do students get to meet scientists and experts?", shortPhrase: "Expert talks?" },
        { id: "Q36", variation: "Are there activities apart from regular lab sessions?", shortPhrase: "Outside regular lab activities?" },
        { id: "Q37", variation: "Do you conduct family or citizen science activities for parents?", shortPhrase: "Parents participate?" },
        { id: "Q38", variation: "How can I keep updated on upcoming PRSSE events?", shortPhrase: "Instagram?" },
        { id: "Q39", variation: "I'm new to PRSSE, where do I start?", shortPhrase: "Get started?" },
        { id: "Q40", variation: "What if I have an unanswered question not on the website?", shortPhrase: "Ask unlisted question?" },
        { id: "Q41", variation: "Can I share PRSSE programmes with my friends or school?", shortPhrase: "Refer to school or friends?" },
        { id: "Q42", variation: "How can we experience PRSSE's learning environment firsthand?", shortPhrase: "Experience PRSSE firsthand?" },
        { id: "Q43", variation: "When does admission open?", shortPhrase: "Admission dates?" },
        { id: "Q44", variation: "What is the syllabus and pattern for the entrance test?", shortPhrase: "Entrance syllabus?" },
        { id: "Q45", variation: "What payment options are available for current programme fees?", shortPhrase: "Payment options?" },
        { id: "Q47", variation: "What if a student is absent from a lab session?", shortPhrase: "Missed class?" },
        { id: "Q48", variation: "What supervision and lab safety rules do you follow?", shortPhrase: "Chemicals safety?" },
        { id: "Q49", variation: "Is bus or van transport provided by PRSSE?", shortPhrase: "Transport?" },
        { id: "Q50", variation: "How can a student rejoin after finishing one programme?", shortPhrase: "Continue after completing programme?" },
        { id: "Q51", variation: "Can outstation students outside Nagpur attend?", shortPhrase: "Outside Nagpur?" },
        { id: "Q52", variation: "How can a school partner with PRSSE?", shortPhrase: "Collaborate?" },
        { id: "Q53", variation: "Does PRSSE offer fee concessions or scholarships?", shortPhrase: "Scholarship?" },
        { id: "Q54", variation: "What is the student selection criteria and interview process?", shortPhrase: "Selection criteria?" },
        { id: "Q56-A", variation: "Is there a waitlist if batch seats are full?", shortPhrase: "Waitlist?" },
        { id: "Q56-B", variation: "Where can visitors check latest admission notices and forms?", shortPhrase: "Admission notices?" }
    ];

    assert.equal(curatedMatrix.length, engine.curatedQA.length);
    const byId = new Map(engine.curatedQA.map((entry) => [entry.id, entry]));

    const contexts = {
        fresh: {},
        unrelated: {
            lastTopic: { title: "PRSSE location", intent: "LOCATION" },
            lastPrimaryIntent: "LOCATION",
            lastPrimaryFact: "LOCATION"
        },
        programmeLTP: engine.answerWithPriority("Tell me about LTP.", {}).context,
        programmeRAISE: engine.answerWithPriority("What is RAISE?", {}).context,
        eventScienceFair: {
            lastTopic: { title: "Science Fair 2026 - Call for Entries", intent: "EVENTS" },
            lastEvidence: [{ heading: "Science Fair 2026", kind: "event", text: "May 15 to June 30, 2026" }]
        },
        visitorHours: engine.answerWithPriority("What are PRSSE opening hours?", {}).context
    };

    curatedMatrix.forEach(({ id, variation, shortPhrase }) => {
        const expected = byId.get(id);
        assert.ok(expected, "Missing curated record for " + id);

        for (const [ctxName, ctx] of Object.entries(contexts)) {
            for (const [label, query] of [
                ["canonical", expected.question],
                ["variation", variation],
                ["shortPhrase", shortPhrase]
            ]) {
                const res = engine.answerWithPriority(query, ctx);
                assert.equal(res.source, "curated", `${id} [${label}] (${ctxName}): "${query}" returned ${res.source}`);
                assert.equal(res.curatedId, id, `${id} [${label}] (${ctxName}): "${query}" mapped to ${res.curatedId}`);
                assert.strictEqual(res.answer.text, expected.answer, `${id} [${label}] (${ctxName}) answer text mismatch`);
            }
        }
    });
});

test("global 5-tier priority preserves specificity, false-positive safety, and Priority 3 context follow-ups", () => {
    // Priority 2 specific queries override generic curated matches without false overlap
    assert.equal(engine.matchCuratedQA("What is the RAISE programme fee?", {}), null);
    const raiseFee = engine.answerWithPriority("What is the RAISE programme fee?", {});
    assert.equal(raiseFee.source, "website");
    assert.match(raiseFee.answer.text, /RAISE Teacher Development.*not confirmed/i);

    const raiseEligibility = engine.answerWithPriority("Who can attend RAISE?", {});
    assert.equal(raiseEligibility.source, "website");
    assert.match(raiseEligibility.answer.text, /Science and Mathematics teachers/i);

    const ltpTimings = engine.answerWithPriority("What are the LTP timings?", {});
    assert.equal(ltpTimings.source, "website");
    assert.strictEqual(ltpTimings.answer.text, "The Laboratory Training Programme has 35–40 sessions per year, with a two-hour session each week.");

    const eventReg = engine.answerWithPriority("How do I register for an event?", {});
    assert.equal(eventReg.source, "website");
    assert.match(eventReg.answer.text, /Announcements page/i);

    // Contextual Priority 3 incomplete follow-ups enrich active conversation context cleanly
    const ltpCtx = engine.answerWithPriority("Tell me about LTP.", {}).context;
    assert.match(engine.answerWithPriority("What about its timing?", ltpCtx).answer.text, /35–40 sessions per year/);
    assert.equal(engine.answerWithPriority("And the syllabus?", ltpCtx).curatedId, "Q44");

    const raiseCtx = engine.answerWithPriority("What is RAISE?", {}).context;
    assert.match(engine.answerWithPriority("Who can attend?", raiseCtx).answer.text, /Science and Mathematics teachers/i);

    const examCtx = { lastTopic: { title: "Entrance Exam", intent: "FEES" } };
    assert.match(engine.answerWithPriority("What about its fee?", examCtx).answer.text, /₹50/);
    assert.equal(engine.answerWithPriority("Fees?", examCtx).curatedId, "Q21");

    // False-positive & over-broad keyword prevention
    for (const ambiguousOrUnsupported of [
        "Once upon a time?",
        "What is it all about?",
        "Science?",
        "canary",
        "What time does the cafeteria open?"
    ]) {
        const res = engine.answerWithPriority(ambiguousOrUnsupported, {});
        assert.notEqual(res.source, "curated", `False curated match for "${ambiguousOrUnsupported}"`);
    }
});

test("chat window maximize and restore controls work across states, keyboard, focus, and responsive CSS", async () => {
    const vm = require("node:vm");
    let focusedEl = null;
    let keydownHandlers = [];

    function makeNode(tagName) {
        const classes = new Set();
        const attrs = {};
        const el = {
            tagName: String(tagName).toUpperCase(),
            children: [],
            listeners: {},
            style: {},
            hidden: false,
            disabled: false,
            inert: false,
            value: "",
            _textContent: "",
            _innerHTML: "",
            _animations: [],
            scrollTop: 0,
            scrollHeight: 420,
            classList: {
                add: (...names) => names.forEach((n) => classes.add(n)),
                remove: (...names) => names.forEach((n) => classes.delete(n)),
                toggle: (name, force) => {
                    const next = force === undefined ? !classes.has(name) : Boolean(force);
                    if (next) classes.add(name);
                    else classes.delete(name);
                    return next;
                },
                contains: (name) => classes.has(name)
            },
            setAttribute: (k, v) => { attrs[k] = String(v); },
            getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
            addEventListener: (ev, fn) => {
                el.listeners[ev] = el.listeners[ev] || [];
                el.listeners[ev].push(fn);
            },
            appendChild: (child) => { el.children.push(child); return child; },
            replaceChildren: () => { el.children = []; },
            remove: () => {},
            focus: () => { focusedEl = el; },
            closest: () => null,
            animate: () => {
                const anim = { cancel: () => {}, onfinish: null };
                el._animations.push(anim);
                return anim;
            },
            querySelectorAll: () => [],
            querySelector: (sel) => {
                if (sel === ".prsse-chat__launcher") return launcherEl;
                if (sel === ".prsse-chat__panel") return panelEl;
                if (sel === ".prsse-chat__maximize") return maximizeBtnEl;
                if (sel === ".prsse-chat__clear") return clearBtnEl;
                if (sel === ".prsse-chat__close") return closeBtnEl;
                if (sel === ".prsse-chat__status") return statusEl;
                if (sel === ".prsse-chat__messages") return messagesEl;
                if (sel === ".prsse-chat__form") return formEl;
                if (sel === "#prsse-chat-input") return inputEl;
                if (sel === 'button[type="submit"]') return submitBtnEl;
                return null;
            }
        };
        Object.defineProperty(el, "className", {
            get: () => Array.from(classes).join(" "),
            set: (v) => {
                classes.clear();
                String(v || "").split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
            }
        });
        Object.defineProperty(el, "textContent", {
            get: () => el._textContent + el.children.map((c) => c.textContent).join(""),
            set: (v) => { el._textContent = String(v); el.children = []; }
        });
        Object.defineProperty(el, "innerHTML", {
            get: () => el._innerHTML,
            set: (v) => { el._innerHTML = String(v); }
        });
        Object.defineProperty(el, "childElementCount", {
            get: () => el.children.length
        });
        return el;
    }

    const widgetContainer = { sections: [] };
    const launcherEl = makeNode("button");
    const panelEl = makeNode("div");
    const maximizeBtnEl = makeNode("button");
    const clearBtnEl = makeNode("button");
    const closeBtnEl = makeNode("button");
    const statusEl = makeNode("div");
    const messagesEl = makeNode("div");
    const formEl = makeNode("form");
    const inputEl = makeNode("input");
    const submitBtnEl = makeNode("button");
    const maxPathEl = makeNode("path");
    maximizeBtnEl.querySelector = (sel) => (sel === "path" ? maxPathEl : null);

    // Seed hidden state per initial rendered HTML markup
    panelEl.hidden = true;
    panelEl.setAttribute("aria-hidden", "true");
    launcherEl.setAttribute("aria-expanded", "false");
    maximizeBtnEl.setAttribute("aria-pressed", "false");

    const documentObj = {
        currentScript: { src: "https://www.prsscienceexploratory.in/assets/js/chatbot.js" },
        title: "Contact PRSSE",
        body: {
            appendChild: (node) => { widgetContainer.sections.push(node); return node; },
            classList: { contains: () => false }
        },
        head: makeNode("head"),
        createElement: (tag) => makeNode(tag),
        createTextNode: () => makeNode("#TEXT"),
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: (ev, fn) => {
            if (ev === "keydown") keydownHandlers.push(fn);
        }
    };

    const windowObj = {
        location: { href: "https://www.prsscienceexploratory.in/contact.html", pathname: "/contact.html", origin: "https://www.prsscienceexploratory.in" },
        matchMedia: () => ({ matches: false }),
        requestAnimationFrame: (fn) => { fn(); return 1; },
        cancelAnimationFrame: () => {},
        setTimeout: (fn) => { fn(); return 1; },
        PRSSESiteSearch: { sources: ["contact.html"] }
    };
    windowObj.window = windowObj;
    windowObj.document = documentObj;
    windowObj.Element = function () {};
    windowObj.Element.prototype.closest = () => null;
    const context = {
        window: windowObj,
        document: documentObj,
        Element: windowObj.Element,
        DOMParser: function () { return { parseFromString: () => makeNode("div") }; },
        URL,
        Promise,
        Set,
        Map,
        Array,
        Object,
        Number,
        String,
        Boolean,
        RegExp,
        Math,
        Date,
        Error,
        encodeURIComponent,
        fetch: async () => ({ ok: true, status: 200, text: async () => "<html><main><h1>Contact</h1></main></html>" }),
        setTimeout: windowObj.setTimeout,
        clearTimeout: () => {},
        console
    };
    vm.runInNewContext(chatbotSource, context);
    const capturedMarkup = widgetContainer.sections[0]._innerHTML;

    // 1. Markup & accessibility attribute checks (no separate minimize icon button)
    assert.doesNotMatch(capturedMarkup, /prsse-chat__minimize/);
    assert.match(capturedMarkup, /<button class="prsse-chat__maximize" type="button" aria-label="Maximize chat" title="Maximize chat" aria-pressed="false">/);
    assert.match(capturedMarkup, /<button class="prsse-chat__close" type="button" aria-label="Close chat" title="Close chat">/);

    // 2. Negative check: clicking maximize while panel is closed does nothing
    maximizeBtnEl.listeners.click[0]();
    assert.equal(panelEl.hidden, true);
    assert.equal(panelEl.classList.contains("is-maximized"), false);

    // 3. Open panel via launcher & verify Maximize / Restore cycle
    launcherEl.listeners.click[0]();
    assert.equal(panelEl.hidden, false);
    assert.equal(launcherEl.getAttribute("aria-expanded"), "true");
    assert.equal(focusedEl, inputEl);

    maximizeBtnEl.listeners.click[0]();
    assert.equal(panelEl.classList.contains("is-maximized"), true);
    assert.equal(widgetContainer.sections[0].classList.contains("is-maximized"), true);
    assert.equal(maximizeBtnEl.getAttribute("aria-pressed"), "true");
    assert.equal(maximizeBtnEl.getAttribute("aria-label"), "Restore chat size");
    assert.equal(maximizeBtnEl.getAttribute("title"), "Restore chat size");
    assert.equal(maxPathEl.getAttribute("d"), "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5");
    assert.equal(focusedEl, maximizeBtnEl);

    // Toggle Maximize off -> Restore normal window
    maximizeBtnEl.listeners.click[0]();
    assert.equal(panelEl.classList.contains("is-maximized"), false);
    assert.equal(maximizeBtnEl.getAttribute("aria-pressed"), "false");
    assert.equal(maximizeBtnEl.getAttribute("aria-label"), "Maximize chat");
    assert.equal(maxPathEl.getAttribute("d"), "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");

    // 4. Clear while maximized preserves maximized state
    maximizeBtnEl.listeners.click[0]();
    clearBtnEl.listeners.click[0]();
    assert.equal(panelEl.classList.contains("is-maximized"), true);

    // 5. Escape & Close cleanup + reopening resets maximized cleanly
    const lastEsc = keydownHandlers[keydownHandlers.length - 1];
    lastEsc({ key: "Escape" });
    assert.equal(panelEl.classList.contains("is-open"), false);
    assert.equal(panelEl.getAttribute("aria-hidden"), "true");
    assert.equal(focusedEl, launcherEl);
    const hideAnim = panelEl._animations[panelEl._animations.length - 1];
    hideAnim.onfinish();
    assert.equal(panelEl.hidden, true);
    assert.equal(panelEl.classList.contains("is-maximized"), false);

    // Interrupt close mid-animation while maximized, then reopen via launcher
    launcherEl.listeners.click[0]();
    maximizeBtnEl.listeners.click[0]();
    closeBtnEl.listeners.click[0]();
    assert.equal(focusedEl, launcherEl);
    launcherEl.listeners.click[0]();
    assert.equal(panelEl.hidden, false);
    assert.equal(panelEl.classList.contains("is-maximized"), false);

    // 6. Verify Desktop, Android mobile, container query, coarse pointer, and reduced-motion CSS rules
    const chatCss = fs.readFileSync(path.join(__dirname, "../assets/css/chatbot.css"), "utf8");
    assert.doesNotMatch(chatCss, /prsse-chat__minimize|is-minimized/);
    assert.match(chatCss, /\.prsse-chat__panel\.is-open\.is-maximized\s*\{[\s\S]*?100dvh[\s\S]*?position:\s*fixed/);
    assert.match(chatCss, /@container prsse-panel \(inline-size >= 620px\)/);
    assert.match(chatCss, /@media \(max-width:\s*640px\)\s*\{[\s\S]*?100dvw[\s\S]*?safe-area-inset-top/);
    assert.match(chatCss, /@media \(pointer:\s*coarse\)\s*\{[\s\S]*?\.prsse-chat__maximize::after/);
});

test("notices.html is excluded from chatbot loader, widget initialization, indexing, and links", () => {
    const vm = require("node:vm");

    // 1. script.js loader must NOT inject chatbot.js on notices.html, while still loading on active pages
    function runLoader(pathname) {
        const appended = [];
        const win = {
            location: { pathname: pathname, origin: "https://www.prsscienceexploratory.in" },
            addEventListener: () => {}
        };
        win.window = win;
        const doc = {
            currentScript: { src: "https://www.prsscienceexploratory.in/assets/js/script.js" },
            readyState: "loading",
            head: { appendChild: (el) => appended.push(el) },
            body: { appendChild: () => {} },
            createElement: (tag) => ({ tagName: tag, setAttribute: () => {}, classList: { contains: () => false, add: () => {}, toggle: () => {} } }),
            addEventListener: () => {},
            querySelector: () => null,
            querySelectorAll: () => []
        };
        win.document = doc;
        const sb = {
            window: win,
            document: doc,
            URL,
            Date,
            Error,
            Object,
            Array,
            Set,
            console,
            setTimeout: () => 1,
            clearTimeout: () => {}
        };
        const loaderOnly = loaderSource.split("\n").slice(0, 2).join("\n");
        vm.runInNewContext(loaderOnly, sb);
        return { appended, loaderAdded: Boolean(win.PRSSEChatbotLoaderAdded) };
    }

    const noticesLoad = runLoader("/notices.html");
    assert.equal(noticesLoad.appended.length, 0);
    assert.equal(noticesLoad.loaderAdded, false);

    const announcementsLoad = runLoader("/announcements.html");
    assert.equal(announcementsLoad.appended.length, 1);
    assert.match(announcementsLoad.appended[0].src, /assets\/js\/chatbot\.js$/);
    assert.equal(announcementsLoad.loaderAdded, true);

    // 2. Direct load guard: chatbot.js itself refuses to mount widget on notices.html
    const appendedOnNotices = [];
    const noticesDoc = {
        currentScript: { src: "https://www.prsscienceexploratory.in/assets/js/chatbot.js" },
        head: { appendChild: () => {} },
        body: { appendChild: (el) => appendedOnNotices.push(el) },
        createElement: () => ({ setAttribute: () => {}, style: {} }),
        querySelector: () => null,
        querySelectorAll: () => []
    };
    const noticesWin = {
        location: { href: "https://www.prsscienceexploratory.in/notices.html", pathname: "/notices.html", origin: "https://www.prsscienceexploratory.in" },
        matchMedia: () => ({ matches: false })
    };
    noticesWin.window = noticesWin;
    noticesWin.document = noticesDoc;
    vm.runInNewContext(chatbotSource, { window: noticesWin, document: noticesDoc, URL, Set, Map, Array, Object, Promise, console });
    assert.equal(appendedOnNotices.length, 0);

    // 3. Policy and source links must not point visitors to notices.html
    assert.doesNotMatch(chatbotSource, /url:\s*new URL\(["']notices\.html["']/);
    const eventsPolicy = engine.composePolicyAnswer([{ intent: "EVENTS" }], {});
    assert.ok(eventsPolicy && eventsPolicy.text);
    assert.match(eventsPolicy.text, /Events and Announcements pages/i);
    assert.doesNotMatch(eventsPolicy.text, /\bNotices\b/);
});

test("landing announcement modal markup, poster asset, accessibility, and responsive CSS rules", () => {
    const indexPath = path.join(__dirname, "../index.html");
    const html = fs.readFileSync(indexPath, "utf8");
    const mainCloseIdx = html.lastIndexOf("</main>");
    const dialogIdx = html.indexOf('<dialog id="prsseAnnouncementDialog"');
    assert.ok(mainCloseIdx > 0 && dialogIdx > mainCloseIdx, "Modal dialog should sit outside <main>");

    const dialogTagMatch = html.match(/<dialog\b[^>]*id="prsseAnnouncementDialog"[^>]*>/);
    assert.ok(dialogTagMatch);
    assert.match(dialogTagMatch[0], /\bclosedby="any"/);
    assert.match(dialogTagMatch[0], /\baria-labelledby="prsseAnnouncementTitle"/);
    assert.doesNotMatch(dialogTagMatch[0], /\brole="dialog"|\baria-modal=/);

    assert.match(html, /<h2 id="prsseAnnouncementTitle"[^>]*>[\s\S]*?Homi Bhabha[\s\S]*?<\/h2>/);
    assert.match(html, /<button type="button" id="prsseAnnouncementClose"[^>]*aria-label="Close announcement"/);
    assert.match(html, /<img src="assets\/images\/homi-bhabha-phase2-2026-27\.webp"[\s\S]*?width="2000" height="1325"[\s\S]*?fetchpriority="high"/);

    const posterPath = path.join(__dirname, "../assets/images/homi-bhabha-phase2-2026-27.webp");
    assert.ok(fs.existsSync(posterPath) && fs.statSync(posterPath).size > 10000);

    assert.match(html, /#prsseAnnouncementDialog[\s\S]*?transition-property:\s*opacity,\s*transform,\s*display,\s*overlay;\s*[\s\S]*?transition-behavior:\s*allow-discrete;/);
    assert.match(html, /#prsseAnnouncementDialog::backdrop[\s\S]*?overflow:\s*hidden;[\s\S]*?overscroll-behavior:\s*contain;[\s\S]*?transition-property:\s*background-color,\s*backdrop-filter,\s*display,\s*overlay;[\s\S]*?transition-behavior:\s*allow-discrete;/);
    assert.match(html, /#prsseAnnouncementDialog:modal\s*\{\s*overscroll-behavior:\s*contain;\s*\}/);
    assert.match(html, /@starting-style\s*\{\s*#prsseAnnouncementDialog:where\(\[open\]\):not\(\[data-closing\]\)/);
    assert.match(html, /@media \(prefers-reduced-motion:\s*no-preference\)[\s\S]*?transform:\s*scale\(0\.9\) translateY\(18px\)/);
    assert.match(html, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?transition-duration:\s*0\.1s;/);
    assert.match(html, /@media \(pointer:\s*coarse\)[\s\S]*?#prsseAnnouncementDialog \.prsse-announcement-close::after[\s\S]*?inset:\s*-8px;/);
    assert.match(html, /@media \(max-width:\s*560px\)[\s\S]*?calc\(100dvw - 28px\)[\s\S]*?calc\(100dvh - 36px\)/);
    assert.match(html, /role="tablist" aria-label="Announcement views"/);
    assert.match(html, /id="prsseTabPoster" role="tab" data-tab="achievements" aria-selected="true"/);
    assert.match(html, /id="prsseTabVideo" role="tab" data-tab="parents-feedback" aria-selected="false"/);
    assert.match(html, /id="prssePanelVideo" role="tabpanel" aria-labelledby="prsseTabVideo" hidden>/);
    assert.match(html, /\.prsse-announcement-tablist\s*\{[\s\S]*?display:\s*grid;[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/);
    assert.match(html, /#prsseAnnouncementDialog \[role="tab"\]\[aria-selected="true"\]::after[\s\S]*?border-block-end:\s*3px solid/);
    assert.match(html, /id="prsseTabVideo"[\s\S]*?<svg[^>]*aria-hidden="true"[\s\S]*?<span>Parents' Feedback<\/span>/);
    assert.doesNotMatch(html, /prsse-announcement-badge/);
    assert.match(html, /#prsseAnnouncementDialog\s*\{[\s\S]*?width:\s*min\(940px,\s*calc\(100dvw - 32px\)\);/);
    assert.match(html, /\.prsse-announcement-video-frame\s*\{[\s\S]*?width:\s*min\(340px,\s*100%,\s*calc\(\(100dvh - 255px\) \* 9 \/ 16\)\);[\s\S]*?aspect-ratio:\s*9 \/ 16;/);
    assert.match(html, /@media \(max-width:\s*560px\)[\s\S]*?\.prsse-announcement-video-frame\s*\{[\s\S]*?width:\s*min\(280px,\s*100%,\s*calc\(\(100dvh - 285px\) \* 9 \/ 16\)\);/);
    assert.match(html, /id="prsseAnnouncementVideoFrame"[\s\S]*?data-src="https:\/\/www\.youtube-nocookie\.com\/embed\/LqNUf2FiTCE\?rel=0"/);
    assert.equal(fs.existsSync(path.join(__dirname, "../test-modal.html")), false, "Temporary test-modal.html should be removed");

    const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
    assert.ok(styleMatch, "Expected inline <style> block");
    assert.doesNotMatch(styleMatch[1], /transition:[^;]*allow-discrete/);
    assert.doesNotMatch(styleMatch[1], /(?:html|body)\s*\{[^}]*overflow:\s*hidden/);
    assert.doesNotMatch(styleMatch[1], /\.prsse-announcement-title\s*\{[^}]*(?:white-space:\s*nowrap|text-overflow:\s*ellipsis)/);
    assert.doesNotMatch(styleMatch[1], /\.prsse-announcement-tablist\s*\{[^}]*overflow-x:\s*auto/);
});

test("landing announcement modal opens on load, syncs tab URLs & deep links, and handles dismiss paths", async () => {
    const vm = require("node:vm");
    const indexHtml = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
    const scriptMatch = indexHtml.match(/<script>\s*\/\/ Scroll to top on page load[\s\S]*?<\/script>/);
    assert.ok(scriptMatch, "Inline landing script not found");
    const scriptBody = scriptMatch[0].replace(/^<script>|<\/script>$/g, "");

    function createHarness({ initialHref = "https://www.prsscienceexploratory.in/index.html", supportsClosedBy = true, supportsOverlay = true, hasShowModal = true, throwOnShow = false, throwHistory = false } = {}) {
        const docListeners = {};
        const winListeners = {};
        const historyOps = [];

        const createStubElement = (id = "", initialAttrs = {}, initialHidden = false) => {
            const attrs = { ...initialAttrs };
            const listeners = {};
            const classes = new Set();
            return {
                id,
                open: false,
                hidden: initialHidden,
                tabIndex: 0,
                focused: false,
                style: { cssText: "", display: "block" },
                classList: {
                    add: (c) => classes.add(c),
                    remove: (c) => classes.delete(c),
                    contains: (c) => classes.has(c)
                },
                addEventListener: (evt, fn) => {
                    listeners[evt] = listeners[evt] || [];
                    listeners[evt].push(fn);
                },
                dispatchEvent: (evt) => {
                    (listeners[evt.type] || []).forEach((fn) => fn(evt));
                },
                setAttribute: (k, v) => { attrs[k] = String(v); },
                getAttribute: (k) => (k in attrs ? attrs[k] : null),
                removeAttribute: (k) => { delete attrs[k]; },
                hasAttribute: (k) => Object.prototype.hasOwnProperty.call(attrs, k),
                getBoundingClientRect: () => ({ top: 100, left: 100, width: 400, height: 300 }),
                getAnimations: () => [{ finished: Promise.resolve() }],
                closest: () => null,
                focus() { this.focused = true; },
                remove: () => {},
                attrs,
                listeners
            };
        };

        const dialog = createStubElement("prsseAnnouncementDialog");
        if (hasShowModal) {
            dialog.showModal = () => {
                if (throwOnShow) throw new Error("top layer busy");
                dialog.open = true;
            };
        }
        dialog.close = () => {
            dialog.open = false;
            dialog.dispatchEvent({ type: "close" });
        };
        const closeBtn = createStubElement("prsseAnnouncementClose");
        const tabPoster = createStubElement("prsseTabPoster", { "aria-selected": "true", "data-tab": "achievements" });
        const tabVideo = createStubElement("prsseTabVideo", { "aria-selected": "false", "data-tab": "parents-feedback" });
        const panelPoster = createStubElement("prssePanelPoster", {}, false);
        const panelVideo = createStubElement("prssePanelVideo", {}, true);
        const videoFrame = createStubElement("prsseAnnouncementVideoFrame", {
            "data-src": "https://www.youtube-nocookie.com/embed/LqNUf2FiTCE?rel=0"
        });
        const jumpVideo = createStubElement("prsseJumpVideo");
        const jumpPoster = createStubElement("prsseJumpPoster");

        const byId = {
            prsseAnnouncementDialog: dialog,
            prsseAnnouncementClose: closeBtn,
            prsseTabPoster: tabPoster,
            prsseTabVideo: tabVideo,
            prssePanelPoster: panelPoster,
            prssePanelVideo: panelVideo,
            prsseAnnouncementVideoFrame: videoFrame,
            prsseJumpVideo: jumpVideo,
            prsseJumpPoster: jumpPoster
        };

        let currentUrl = new URL(initialHref);
        const locationObj = {
            get href() { return currentUrl.href; },
            set href(val) { currentUrl = new URL(val, currentUrl.href); },
            get origin() { return currentUrl.origin; },
            get pathname() { return currentUrl.pathname; },
            get search() { return currentUrl.search; },
            get hash() { return currentUrl.hash; },
            set hash(val) { currentUrl.hash = val ? (String(val).startsWith("#") ? val : "#" + val) : ""; }
        };

        const historyObj = {
            pushState: (_state, _title, nextUrl) => {
                if (throwHistory) throw new Error("SecurityError");
                currentUrl = new URL(nextUrl, currentUrl.href);
                historyOps.push({ mode: "push", url: currentUrl.pathname + currentUrl.search + currentUrl.hash });
            },
            replaceState: (_state, _title, nextUrl) => {
                if (throwHistory) throw new Error("SecurityError");
                currentUrl = new URL(nextUrl, currentUrl.href);
                historyOps.push({ mode: "replace", url: currentUrl.pathname + currentUrl.search + currentUrl.hash });
            }
        };

        const win = {
            location: locationObj,
            history: historyObj,
            scrollTo: () => {},
            requestAnimationFrame: (cb) => cb(),
            CSS: { supports: () => supportsOverlay },
            getComputedStyle: () => ({ display: supportsOverlay ? "block" : "none" }),
            HTMLDialogElement: { prototype: supportsClosedBy ? { closedBy: "any" } : {} },
            matchMedia: () => ({ matches: false }),
            addEventListener: (evt, fn) => { winListeners[evt] = winListeners[evt] || []; winListeners[evt].push(fn); }
        };
        const doc = {
            readyState: "loading",
            body: { appendChild: () => {} },
            getElementById: (id) => byId[id] || null,
            querySelectorAll: () => [],
            createElement: () => createStubElement(),
            addEventListener: (evt, fn) => { docListeners[evt] = docListeners[evt] || []; docListeners[evt].push(fn); }
        };
        win.window = win;
        win.document = doc;

        vm.runInNewContext(scriptBody, { window: win, document: doc, URL, decodeURIComponent, Promise, setTimeout: (fn) => { fn(); return 1; }, clearTimeout: () => {}, Error, Boolean, Object, String });
        return { dialog, closeBtn, tabPoster, tabVideo, panelPoster, panelVideo, videoFrame, jumpVideo, jumpPoster, docListeners, winListeners, locationObj, historyOps };
    }

    // 1. Opens cleanly on Achievements tab, sets ?tab=achievements via replaceState; switching tabs generates ?tab=parents-feedback & ?tab=achievements via pushState
    const h1 = createHarness({ initialHref: "https://www.prsscienceexploratory.in/index.html?utm_source=ig", supportsClosedBy: true, supportsOverlay: true });
    assert.equal(h1.dialog.open, false);
    h1.docListeners.DOMContentLoaded.forEach((fn) => fn());
    assert.equal(h1.dialog.open, true);
    assert.equal(h1.panelPoster.hidden, false);
    assert.equal(h1.panelVideo.hidden, true);
    assert.equal(h1.videoFrame.getAttribute("src"), null);
    assert.equal(h1.locationObj.href, "https://www.prsscienceexploratory.in/index.html?utm_source=ig&tab=achievements");

    // Arrow key moves roving tabindex without auto-loading video media or mutating URL
    h1.tabPoster.dispatchEvent({ type: "keydown", key: "ArrowRight", preventDefault: () => {} });
    assert.equal(h1.tabVideo.focused, true);
    assert.equal(h1.tabVideo.tabIndex, 0);
    assert.equal(h1.videoFrame.getAttribute("src"), null);

    // Clicking "Watch Parents' Feedback" generates ?tab=parents-feedback while keeping unrelated UTM query params
    h1.jumpVideo.dispatchEvent({ type: "click" });
    assert.equal(h1.panelPoster.hidden, true);
    assert.equal(h1.panelVideo.hidden, false);
    assert.equal(h1.tabVideo.getAttribute("aria-selected"), "true");
    assert.equal(h1.videoFrame.getAttribute("src"), "https://www.youtube-nocookie.com/embed/LqNUf2FiTCE?rel=0");
    assert.equal(h1.locationObj.href, "https://www.prsscienceexploratory.in/index.html?utm_source=ig&tab=parents-feedback");
    assert.equal(h1.historyOps[h1.historyOps.length - 1].mode, "push");

    // Switching back to achievements tab generates ?tab=achievements cleanly and unloads video
    h1.jumpPoster.dispatchEvent({ type: "click" });
    assert.equal(h1.panelPoster.hidden, false);
    assert.equal(h1.panelVideo.hidden, true);
    assert.equal(h1.videoFrame.getAttribute("src"), null);
    assert.equal(h1.locationObj.href, "https://www.prsscienceexploratory.in/index.html?utm_source=ig&tab=achievements");

    // Browser Back/Forward (popstate) switches straight to URL's tab
    h1.locationObj.href = "https://www.prsscienceexploratory.in/index.html?utm_source=ig&tab=parents-feedback";
    h1.winListeners.popstate.forEach((fn) => fn());
    assert.equal(h1.panelVideo.hidden, false);
    assert.equal(h1.videoFrame.getAttribute("src"), "https://www.youtube-nocookie.com/embed/LqNUf2FiTCE?rel=0");

    // Closing dialog unloads video and clears tab param cleanly without touching unrelated query params
    h1.closeBtn.dispatchEvent({ type: "click" });
    assert.equal(h1.dialog.open, false);
    assert.equal(h1.videoFrame.getAttribute("src"), null);
    assert.equal(h1.locationObj.href, "https://www.prsscienceexploratory.in/index.html?utm_source=ig");

    // Clicking an in-page direct link re-opens modal directly on Parents' Feedback tab; unrelated FAQ/page links are ignored
    let preventedDirect = false;
    const directLink = {
        target: "",
        getAttribute: (k) => (k === "href" ? "?tab=parents-feedback" : null),
        hasAttribute: () => false
    };
    h1.docListeners.click.forEach((fn) => fn({
        defaultPrevented: false,
        button: 0,
        preventDefault: () => { preventedDirect = true; },
        target: { closest: () => directLink }
    }));
    assert.equal(preventedDirect, true);
    assert.equal(h1.dialog.open, true);
    assert.equal(h1.panelVideo.hidden, false);

    let preventedFaq = false;
    const faqLink = {
        target: "",
        getAttribute: (k) => (k === "href" ? "#collapseTwo" : null),
        hasAttribute: () => false
    };
    h1.docListeners.click.forEach((fn) => fn({
        defaultPrevented: false,
        button: 0,
        preventDefault: () => { preventedFaq = true; },
        target: { closest: () => faqLink }
    }));
    assert.equal(preventedFaq, false);

    // 2. Direct URL entry opens matching tab immediately on load (query param OR hash)
    const directQueryHarness = createHarness({ initialHref: "https://www.prsscienceexploratory.in/?tab=parents-feedback" });
    directQueryHarness.docListeners.DOMContentLoaded.forEach((fn) => fn());
    assert.equal(directQueryHarness.dialog.open, true);
    assert.equal(directQueryHarness.tabVideo.getAttribute("aria-selected"), "true");
    assert.equal(directQueryHarness.panelVideo.hidden, false);
    assert.equal(directQueryHarness.videoFrame.getAttribute("src"), "https://www.youtube-nocookie.com/embed/LqNUf2FiTCE?rel=0");

    const directHashHarness = createHarness({ initialHref: "https://www.prsscienceexploratory.in/index.html#parents-feedback" });
    directHashHarness.docListeners.DOMContentLoaded.forEach((fn) => fn());
    assert.equal(directHashHarness.dialog.open, true);
    assert.equal(directHashHarness.panelVideo.hidden, false);
    assert.equal(directHashHarness.locationObj.href, "https://www.prsscienceexploratory.in/index.html?tab=parents-feedback");

    const directAchievementsHarness = createHarness({ initialHref: "https://www.prsscienceexploratory.in/?tab=achievements" });
    directAchievementsHarness.docListeners.DOMContentLoaded.forEach((fn) => fn());
    assert.equal(directAchievementsHarness.dialog.open, true);
    assert.equal(directAchievementsHarness.panelPoster.hidden, false);
    assert.equal(directAchievementsHarness.locationObj.href, "https://www.prsscienceexploratory.in/?tab=achievements");

    // Unknown tab query safely falls back to Achievements tab
    const unknownTabHarness = createHarness({ initialHref: "https://www.prsscienceexploratory.in/?tab=invalid" });
    unknownTabHarness.docListeners.DOMContentLoaded.forEach((fn) => fn());
    assert.equal(unknownTabHarness.dialog.open, true);
    assert.equal(unknownTabHarness.panelPoster.hidden, false);
    assert.equal(unknownTabHarness.locationObj.href, "https://www.prsscienceexploratory.in/?tab=achievements");

    // 3. Fallback light-dismiss (Safari / no closedBy) + hash fallback when History API throws SecurityError (file://)
    const h2 = createHarness({ supportsClosedBy: false, supportsOverlay: false, throwHistory: true });
    h2.docListeners.DOMContentLoaded.forEach((fn) => fn());
    assert.equal(h2.dialog.open, true);
    assert.equal(h2.locationObj.hash, "#achievements");

    h2.tabVideo.dispatchEvent({ type: "click" });
    assert.equal(h2.locationObj.hash, "#parents-feedback");

    h2.dialog.dispatchEvent({ type: "click", target: h2.closeBtn, clientX: 50, clientY: 50 });
    assert.equal(h2.dialog.open, true, "Click on child node should not light-dismiss");

    h2.dialog.dispatchEvent({ type: "click", target: h2.dialog, clientX: 250, clientY: 200 });
    assert.equal(h2.dialog.open, true, "Click inside dialog rect should not light-dismiss");

    h2.dialog.dispatchEvent({ type: "click", target: h2.dialog, clientX: 20, clientY: 20 });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(h2.dialog.open, false, "Backdrop click outside rect should close via top-layer exit fallback");
    assert.equal(h2.locationObj.hash, "");

    // 4. Cancel event prevents abrupt snap when exit transitions need data-closing await, and closes once settled
    const h3 = createHarness({ supportsClosedBy: false, supportsOverlay: false });
    h3.docListeners.DOMContentLoaded.forEach((fn) => fn());
    let prevented = false;
    h3.dialog.dispatchEvent({ type: "cancel", preventDefault: () => { prevented = true; } });
    assert.equal(prevented, true);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(h3.dialog.open, false);

    // 5. Negative paths: missing showModal or throwing showModal never throws uncaught errors
    const h4 = createHarness({ hasShowModal: false });
    assert.equal(h4.dialog.open, false);
    const h5 = createHarness({ throwOnShow: true });
    assert.doesNotThrow(() => h5.docListeners.DOMContentLoaded.forEach((fn) => fn()));
    assert.equal(h5.dialog.open, false);
});
