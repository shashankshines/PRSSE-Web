(function () {
    "use strict";

    const queryAttributeTerms = {
        SUBJECTS: ["subject", "subjects", "discipline", "disciplines", "curriculum", "curricula", "syllabus", "field", "fields", "study", "studies", "learn", "teach", "taught"],
        PROGRAMMES: ["programme", "programmes", "program", "programs", "course", "courses", "training", "camp", "camps", "offering", "option", "options"],
        ELIGIBILITY: ["eligible", "eligibility", "qualify", "criteria", "requirement", "requirements", "grade", "grades", "class", "classes", "age", "selection", "selected", "entrance exam"],
        FEES: ["fee", "fees", "cost", "price", "charge", "payment", "amount"],
        SCHEDULE: ["timing", "timings", "schedule", "timetable", "frequency", "session", "sessions", "duration"],
        ACTIVITIES: ["activity", "activities", "experiment", "experiments", "workshop", "workshops", "practical", "practicals", "lab work"],
        REGISTRATION: ["register", "registration", "apply", "application", "admission", "form", "forms", "sign up"],
        FACILITIES: ["facility", "facilities", "equipment", "infrastructure", "classroom", "library", "resources", "laboratory", "laboratories", "lab", "labs", "sky-watching", "sky watching", "open space", "seating"],
        TEACHERS: ["teacher", "teachers", "educator", "educators", "scientist", "scientists", "trainer", "trainers", "staff"],
        CITIZENS: ["citizen", "citizens", "community", "family", "families", "parent", "parents"],
        VISITORS: ["visit", "visits", "visiting", "visitor", "visitors", "tour", "school group", "booking a visit"],
        EVENTS: ["event", "events", "webinar", "competition", "announcement", "notice"],
        LOCATION: ["where", "location", "address", "located", "city", "directions", "reach"],
        CONTACT: ["contact", "phone", "telephone", "email", "call"],
        ABOUT: ["prsse", "about prsse", "centre", "center", "exploratory", "institution"],
        OBJECTIVES: ["objective", "objectives", "aim", "aims", "goal", "goals", "mission"],
        APPROACH: ["approach", "method", "methodology", "pedagogy", "hands-on learning", "learning approach"]
    };
    const attributeSearchTerms = {
        SUBJECTS: ["subject", "curriculum", "physics", "chemistry", "biology"],
        PROGRAMMES: ["programme", "program", "course", "training", "camp", "explorer", "workshop", "exposure", "initiative"],
        ELIGIBILITY: ["eligible", "grade", "entrance", "admission", "selection", "requirements"],
        FEES: ["fee", "cost", "exam"],
        SCHEDULE: ["schedule", "session", "hours", "weekly", "monthly"],
        ACTIVITIES: ["activity", "experiment", "workshop", "practical", "laboratory", "hands-on"],
        REGISTRATION: ["register", "application", "form"],
        FACILITIES: ["infrastructure", "equipment", "laboratory", "classroom", "library", "sky-watching", "seating"],
        TEACHERS: ["teacher", "educator", "scientist", "trainer"],
        CITIZENS: ["citizen", "community", "family", "parent"],
        VISITORS: ["visit", "visitor", "parent", "student", "school", "hours"],
        EVENTS: ["event", "announcement", "competition", "webinar"],
        LOCATION: ["location", "address", "nagpur"],
        CONTACT: ["contact", "phone", "email"],
        ABOUT: ["prsse", "exploratory", "science", "learning"],
        OBJECTIVES: ["scientific", "literacy", "critical", "thinking", "knowledge", "skills", "career", "competition", "olympiad", "scientists", "educators"],
        APPROACH: ["hands-on", "exploratory", "questions", "open-ended", "investigations", "experiential", "inquiry", "practical"]
    };
    const querySpellingTerms = Array.from(new Set(
        Object.keys(queryAttributeTerms).reduce(function (terms, attribute) {
            return terms.concat(queryAttributeTerms[attribute]);
        }, []).concat([
            "astronomy", "mathematics", "electronics", "laboratory", "eligibility",
            "registration", "facilities", "programme", "announcement", "teacher",
            "syllabus", "timetable", "infrastructure", "exploratory"
        ])
    ));
    const programmeAliases = [
        { name: "Laboratory Training Programme", aliases: ["ltp", "laboratory training", "lab training", "laboratory programme", "lab programme", "year-long laboratory training"] },
        { name: "Laboratory Exposure Programme", aliases: ["lep", "laboratory exposure", "lab exposure", "monthly lab exposure"] },
        { name: "Core Annual Student Programme", aliases: ["core annual student programme", "core annual student programmes", "annual student programme", "annual student programmes"] },
        { name: "Homi Bhabha Explorer", aliases: ["homi bhabha", "homi bhabha explorer"] },
        { name: "Ramanujan Explorer", aliases: ["ramanujan", "ramanujan explorer"] },
        { name: "Bose Explorer", aliases: ["bose", "bose explorer"] },
        { name: "Raman Explorer", aliases: ["raman", "raman explorer"] },
        { name: "RAISE Teacher Development Programme", aliases: ["raise", "raise programme", "raise program"] }
    ];

    function editDistanceAtMostOne(left, right) {
        if (Math.abs(left.length - right.length) > 1) return false;
        let leftIndex = 0;
        let rightIndex = 0;
        let edits = 0;
        while (leftIndex < left.length && rightIndex < right.length) {
            if (left[leftIndex] === right[rightIndex]) {
                leftIndex += 1;
                rightIndex += 1;
                continue;
            }
            edits += 1;
            if (edits > 1) return false;
            if (left.length > right.length) leftIndex += 1;
            else if (right.length > left.length) rightIndex += 1;
            else {
                leftIndex += 1;
                rightIndex += 1;
            }
        }
        return edits + (leftIndex < left.length || rightIndex < right.length ? 1 : 0) <= 1;
    }

    function correctKnownKeywordTypos(text) {
        return text.replace(/\b[a-z]{6,}\b/g, function (word) {
            const matches = querySpellingTerms.filter(function (candidate) {
                return candidate.length >= 6 && editDistanceAtMostOne(word, candidate);
            });
            return matches.length === 1 ? matches[0] : word;
        });
    }

    const chatbotEngine = {
        policies: {
            LOCATION: {
                requiredFactTypes: ["physicalAddress", "landmark", "city", "postalCode"],
                priority: 100,
                allowedSupplementaryFactTypes: ["directions"],
                excludedFactTypes: ["phoneNumber", "emailAddress"],
                structure: "address-first"
            },
            PHONE_NUMBER: {
                requiredFactTypes: ["phoneNumber"],
                priority: 100,
                allowedSupplementaryFactTypes: [],
                excludedFactTypes: ["physicalAddress", "emailAddress", "programmeDetails"],
                structure: "phone-first"
            },
            EMAIL_ADDRESS: {
                requiredFactTypes: ["emailAddress"],
                priority: 100,
                allowedSupplementaryFactTypes: [],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "programmeDetails"],
                structure: "email-first"
            },
            OPENING_HOURS: {
                requiredFactTypes: ["openingHours"],
                priority: 100,
                allowedSupplementaryFactTypes: [],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "emailAddress"],
                structure: "hours-first"
            },
            REGISTRATION: {
                requiredFactTypes: ["registrationProcess"],
                priority: 100,
                allowedSupplementaryFactTypes: ["registrationLinks"],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "emailAddress"],
                structure: "process-first"
            },
            FEES: {
                requiredFactTypes: ["feeStatus"],
                priority: 100,
                allowedSupplementaryFactTypes: ["contactRoute"],
                excludedFactTypes: ["unverifiedFeeAmount"],
                structure: "fee-first"
            },
            TEACHER_PROGRAMMES: {
                requiredFactTypes: ["teacherProgrammeDetails"],
                priority: 100,
                allowedSupplementaryFactTypes: [],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "emailAddress"],
                structure: "teacher-programme-first"
            },
            CITIZEN_ACTIVITIES: {
                requiredFactTypes: ["citizenActivityDetails"],
                priority: 100,
                allowedSupplementaryFactTypes: [],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "emailAddress"],
                structure: "citizen-activity-first"
            },
            ELIGIBILITY: {
                requiredFactTypes: ["publishedEligibility"],
                priority: 100,
                allowedSupplementaryFactTypes: ["programmeDetails"],
                excludedFactTypes: ["unverifiedEligibility"],
                structure: "eligibility-first"
            },
            PROGRAMME_DETAILS: {
                requiredFactTypes: ["programmeDetails"],
                priority: 100,
                allowedSupplementaryFactTypes: ["publishedEligibility"],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "emailAddress"],
                structure: "programme-first"
            },
            EVENTS: {
                requiredFactTypes: ["publishedEvent"],
                priority: 100,
                allowedSupplementaryFactTypes: ["registrationLinks"],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "emailAddress"],
                structure: "event-first"
            },
            SESSION_SCHEDULE: {
                requiredFactTypes: ["sessionSchedule"],
                priority: 100,
                allowedSupplementaryFactTypes: [],
                excludedFactTypes: ["physicalAddress", "phoneNumber", "emailAddress"],
                structure: "schedule-first"
            },
            CONTACT_INFORMATION: {
                requiredFactTypes: ["phoneNumber", "emailAddress"],
                priority: 100,
                allowedSupplementaryFactTypes: [],
                excludedFactTypes: ["programmeDetails"],
                structure: "contact-first"
            }
        },
        facts: {
            physicalAddress: "Professor Rajendra Singh Science Exploratory, 2nd floor, Tarkunde Dharampeth High School, North Ambazari Road",
            landmark: "Near Shankar Nagar Metro Station",
            city: "Nagpur",
            postalCode: "440010",
            phoneNumber: "+91 72498 11866",
            emailAddress: "prsscienceexploratory@gmail.com",
            openingHours: "Tuesday to Sunday, 10:00 AM–6:00 PM",
            entranceExamFee: "The Laboratory Training Programme entrance exam fee is ₹50, payable online via UPI.",
            registrationProcess: "Online registration forms for selected PRSSE activities are listed on the Announcements page. Choose the form for your activity, then check its notice or contact PRSSE to confirm registration is still open.",
            feeStatus: "A current programme fee is not confirmed in the published information available here. Please contact PRSSE and mention the programme so the team can confirm the correct fee.",
            programmeDetails: "PRSSE offers programmes for students, teachers, and citizens, including laboratory learning, Explorer batches, summer courses and camps, teacher development, and Citizen Science activities.",
            teacherProgrammeDetails: "For teachers, PRSSE lists the RAISE Teacher Development Programme, teacher induction, and one-day upskilling programmes focused on inquiry-based teaching and practical classroom activities.",
            citizenActivityDetails: "PRSSE’s Citizen Science activities include interactive workshops and hands-on community activities.",
            laboratoryTrainingDetails: "The Laboratory Training Programme gives students hands-on experience in Biology, Chemistry, Physics, and Mathematics through experiments. It is a year-long programme with weekly two-hour visits.",
            laboratoryTrainingSchedule: "The Laboratory Training Programme has 35–40 sessions per year, with a two-hour session each week.",
            laboratoryExposureSchedule: "The Laboratory Exposure Programme has about 10 extended sessions per year, roughly six hours once a month from June to April.",
            explorerSchedules: {
                "6": "The Grade 6 Homi Bhabha Explorer track has 70–80 sessions, with two two-hour sessions each week.",
                "7": "The Grade 7 Ramanujan Explorer track has 70–80 sessions, with two two-hour sessions each week.",
                "8": "The Grade 8 Bose Explorer track has about 150 sessions, with four two-hour sessions each week.",
                "9": "The Grade 9 Raman Explorer track has about 150 sessions, with four two-hour sessions each week."
            }
        },
        pageKindForPathname: function (pathname, knownPages) {
            const path = String(pathname || "").toLowerCase();
            if (path === "/" || /\/index\.html$/.test(path)) return "general";
            if (/\b(announcements|notices|events)\.html$/.test(path)) return "announcement-list";
            if (/\bprograms(?:-backup)?\.html$/.test(path)) return "programme-list";
            if (/\babout\.html$/.test(path)) return "detail";
            return (knownPages || []).some(function (page) {
                return path.endsWith("/" + page);
            }) ? "general" : "detail";
        },
        resolveIntents: function (query, context) {
            const text = this.normalize(query);
            const found = [];
            const add = function (intent, match) {
                if (match && !found.some(function (item) { return item.intent === intent; })) {
                    found.push({ intent: intent, index: match.index });
                }
            };
            const firstMatch = function (pattern) { return pattern.exec(text); };

            const emailAddressQuestion = /\b(email|e-mail)\s+address\b/.test(text);
            const applicationQuestion = /\bwhere\b.{0,30}\b(?:apply|register|registration|enrol|enroll|form)\b/.test(text);
            const applicationFeeQuestion = /\b(application|registration)\s+fee\b|\bfee\s+for\s+(?:an?\s+)?(?:application|registration)\b/.test(text);
            const registrationWindowQuestion = /\b(?:registration|register|application|apply)\b.{0,30}\b(?:open|opens|opening|close|closing)\b|\bwhen\b.{0,30}\b(?:registration|register|application|apply)\b.{0,20}\b(?:open|opens|opening|close|closing)\b/.test(text);
            const asksAboutSubjects = this.recognizeInformationAttribute(query) === "SUBJECTS";
            add("LOCATION", emailAddressQuestion || applicationQuestion
                ? null
                : firstMatch(/\b(where|located|location|address|near|directions|reach)\b/));
            add("PHONE_NUMBER", firstMatch(/\b(phone|telephone|mobile|call|contact number|contact no|speak to someone|talk to someone)\b/));
            add("EMAIL_ADDRESS", firstMatch(/\b(email|e-mail|mail address)\b/));
            add("OPENING_HOURS", registrationWindowQuestion
                ? null
                : firstMatch(/\b(hours|opening|open|visiting hours|when can i (?:visit|come))\b/));
            add("REGISTRATION", firstMatch(/\b(register|registration|apply|application|admission|enrol|enroll|form|signup|sign up|sign-up)\b/));
            add("FEES", firstMatch(/\b(fee|fees|cost|price|charges|payment|amount|free|how much)\b/));
            const gradeEligibilityQuestion = /\b(?:what|which)\s+grades?\b/.test(text) &&
                /\b(apply|join|eligible|admission|entry|accept|enrol|enroll)\b/.test(text);
            add("ELIGIBILITY", firstMatch(/\b(eligible|eligibility|who can join|qualify|qualifies|selection|selected|entrance exam)\b|(?:can|could|may)\b.{0,30}\bjoin\b/) ||
                (gradeEligibilityQuestion ? firstMatch(/\b(?:what|which)\s+grades?\b/) : null));
            const asksProgrammeDetails = /\b(what|which|about|offer|offers|include|includes|available|learn|learning|activities|happen|details|tell|list)\b/.test(text);
            add("PROGRAMME_DETAILS", asksProgrammeDetails && !asksAboutSubjects
                ? firstMatch(/\b(programmes?|programs?|courses?|training|camps?|activities|laboratories|labs?)\b/)
                : null);
            add("TEACHER_PROGRAMMES", firstMatch(/\b(teacher|teachers|educator|educators)\b/));
            add("CITIZEN_ACTIVITIES", firstMatch(/\b(citizen|citizens|community|family|families|parent|parents)\b/));
            add("EVENTS", firstMatch(/\b(event|webinar|competition|announcement|notice)\b/));
            add("SESSION_SCHEDULE", firstMatch(/\b(session|sessions|schedule|timetable|timings?|how often|frequency|weekly|monthly)\b/));
            add("PROGRAMME_START", firstMatch(/\bwhen\b.{0,30}\b(start|starting|begin|begins|commence|commences)\b/));
            add("DEADLINE", firstMatch(/\b(deadline|last date|due date|closing date|submission date|when is the last)\b/));

            if (/\bhow can i reach\b/.test(text) && !found.some(function (item) { return item.intent === "LOCATION"; })) {
                found.push({ intent: "LOCATION", index: text.indexOf("reach") });
            }
            if (/\bcontact\b/.test(text) &&
                !found.some(function (item) { return item.intent === "PHONE_NUMBER" || item.intent === "EMAIL_ADDRESS"; })) {
                found.push({ intent: "CONTACT_INFORMATION", index: text.indexOf("contact") });
            }
            if (context && context.lastPrimaryIntent === "LOCATION" &&
                /\b(call|phone|them|before visiting)\b/.test(text) &&
                !found.some(function (item) { return item.intent === "PHONE_NUMBER"; })) {
                found.push({ intent: "PHONE_NUMBER", index: text.search(/\b(call|phone|them|before visiting)\b/) });
            }
            if (context && context.lastPrimaryIntent &&
                /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.test(text) &&
                !found.some(function (item) { return item.intent === "OPENING_HOURS"; })) {
                found.push({ intent: "OPENING_HOURS", index: text.search(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/) });
            }
            if (found.some(function (item) { return item.intent === "TEACHER_PROGRAMMES" || item.intent === "CITIZEN_ACTIVITIES"; })) {
                for (let index = found.length - 1; index >= 0; index -= 1) {
                    if (found[index].intent === "PROGRAMME_DETAILS") found.splice(index, 1);
                }
            }
            const entities = this.extractEntities(query);
            if (applicationFeeQuestion) {
                for (let index = found.length - 1; index >= 0; index -= 1) {
                    if (found[index].intent === "REGISTRATION") found.splice(index, 1);
                }
            }
            if (registrationWindowQuestion) {
                for (let index = found.length - 1; index >= 0; index -= 1) {
                    if (found[index].intent === "OPENING_HOURS") found.splice(index, 1);
                }
            }
            return found.sort(function (left, right) { return left.index - right.index; }).map(function (item) {
                item.grade = entities.grade || (context && context.grade) || null;
                item.programme = entities.programme || (context && context.programme) ||
                    this.extractEntities((context && context.lastTopic && context.lastTopic.title) || "").programme;
                item.feeType = item.intent !== "FEES"
                    ? null
                    : applicationFeeQuestion
                        ? "application"
                        : /\b(exam|examination|entrance test|skill test)\b/.test(text)
                            ? "entranceExam"
                            : "programme";
                item.registrationWindow = item.intent === "REGISTRATION" && registrationWindowQuestion;
                return item;
            }, this);
        },
        recognizeInformationAttribute: function (query) {
            const text = this.normalize(query);
            const entity = this.extractEntities(query);
            const eligibilityQuestion = /\b(eligible|eligibility|who can join|qualify|grade|grades|class|age|selection|selected|entrance exam|admission|entry)\b/.test(text);
            if (entity.programme && eligibilityQuestion) return "ELIGIBILITY";
            const labSubjectQuestion = /\b(lab|laboratory)\b/.test(text) &&
                /\b(subject|subjects|syllabus|curriculum|teach|taught|learn|learning)\b/.test(text);
            if (labSubjectQuestion) return "SUBJECTS";
            const specificFacilityQuestion = /\b(facilit|laborator|labs?|equipment|infrastructure|classroom|library|sky.?watch|open space|seating)\b/.test(text);
            const scheduleOrActivityQuestion = /\b(timing|timings|schedule|session|sessions|workshop|workshops|experiment|experiments|practical|practicals|activity|activities)\b/.test(text);
            if (!entity.programme && specificFacilityQuestion && !scheduleOrActivityQuestion) {
                return "FACILITIES";
            }
            const terms = {
                SUBJECTS: queryAttributeTerms.SUBJECTS.concat([
                    "physics", "chemistry", "biology", "astronomy", "mathematics",
                    "electronics", "design thinking", "diy"
                ]),
                PROGRAMMES: queryAttributeTerms.PROGRAMMES.concat(["offerings", "available"]),
                ELIGIBILITY: queryAttributeTerms.ELIGIBILITY.concat(["who can join", "age criteria", "class requirements"]),
                FEES: queryAttributeTerms.FEES.concat(["how much", "rupees"]),
                SCHEDULE: queryAttributeTerms.SCHEDULE.concat(["how often", "weekly", "monthly"]),
                ACTIVITIES: queryAttributeTerms.ACTIVITIES,
                REGISTRATION: queryAttributeTerms.REGISTRATION.concat(["enrol", "enroll", "sign up"]),
                FACILITIES: queryAttributeTerms.FACILITIES,
                TEACHERS: queryAttributeTerms.TEACHERS,
                CITIZENS: queryAttributeTerms.CITIZENS,
                VISITORS: queryAttributeTerms.VISITORS,
                EVENTS: queryAttributeTerms.EVENTS,
                LOCATION: queryAttributeTerms.LOCATION,
                CONTACT: queryAttributeTerms.CONTACT,
                ABOUT: queryAttributeTerms.ABOUT.concat(["what is prsse", "what does prsse do", "tell me about prsse"]),
                OBJECTIVES: queryAttributeTerms.OBJECTIVES,
                APPROACH: queryAttributeTerms.APPROACH
            };
            const priority = [
                "APPROACH", "OBJECTIVES", "SUBJECTS", "ELIGIBILITY", "FEES", "SCHEDULE", "REGISTRATION",
                "LOCATION", "CONTACT", "FACILITIES", "VISITORS", "EVENTS",
                "PROGRAMMES", "TEACHERS", "CITIZENS", "ACTIVITIES", "ABOUT"
            ];
            if (/\bhow\b/.test(text) && /\b(teach|teaching|learn|learning|science)\b/.test(text)) {
                return "APPROACH";
            }
            const matchedAttribute = priority.find(function (attribute) {
                if (attribute === "FACILITIES" && entity.programme &&
                    !/\b(facilit|labs?|equipment|infrastructure|classroom|library|sky.?watch|open space|seating)\b/i.test(query)) {
                    return false;
                }
                return terms[attribute].some(function (term) {
                    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
                    return new RegExp("\\b" + escaped + "\\b").test(text);
                });
            });
            if (matchedAttribute) return matchedAttribute;
            if (entity.programme === "RAISE Teacher Development") return "TEACHERS";
            return entity.programme ? "PROGRAMMES" : null;
        },
        understandQuery: function (query, context) {
            const normalized = this.normalize(query);
            const entities = this.extractEntities(query);
            const informationAttribute = this.recognizeInformationAttribute(query);
            const expansionRequest = this.isExpansionRequest(query);
            const session = context || {};
            const contextTopic = session.lastTopic || {};
            return {
                normalized: normalized,
                informationAttribute: informationAttribute,
                entities: entities,
                topic: entities.programme ||
                    (expansionRequest && contextTopic.title ? contextTopic.title : null),
                explicitTopic: Boolean(entities.programme),
                audience: entities.role,
                expansionRequest: expansionRequest,
                searchTerms: (informationAttribute ? attributeSearchTerms[informationAttribute] || [] : []).slice()
            };
        },
        isExpansionRequest: function (query) {
            return /^(?:tell me more|more about(?: it| that| this)?|explain further|what else|anything else|why)(?:\b|$)/.test(this.normalize(query));
        },
        composeOverviewAnswer: function (query) {
            const text = this.normalize(query);
            const namesInstitution = /\b(prsse|science exploratory|centre|center|exploratory)\b/.test(text);
            const asksAboutInstitution = namesInstitution &&
                /\b(what|about|tell|explain|describe|who|when|established|founded|does|simple|plain|school|science)\b/.test(text);
            if (!asksAboutInstitution && text !== "prsse") {
                return null;
            }
            if (/\b(established|founded|when was)\b/.test(text)) {
                return "PRSSE was established in 2015.";
            }
            if (/\b(simple|simply|plain words)\b/.test(text)) {
                return "PRSSE is a science learning centre where students explore science through hands-on activities and investigations.";
            }
            if (/\bschool\b/.test(text)) {
                return "PRSSE is a science learning centre, not a school; it offers hands-on science programmes and activities for students.";
            }
            return "PRSSE (Professor Rajendra Singh Science Exploratory) is a Nagpur-based science learning centre. It helps students explore science through hands-on learning, questions, and open-ended investigations.";
        },
        classifyQuestion: function (query, context) {
            const text = this.normalize(query);
            const session = context || {};
            const explicitUnknown = /\b(unpublished|unlisted|not published|not listed|not on (?:the )?website)\b/.test(text);
            const genericTimingsQuestion = /\btimings?\b/.test(text) &&
                !/\b(opening|visiting|visit|centre|center|laboratory|lab|programme|program|session|class|schedule|weekly|monthly)\b/.test(text) &&
                !this.extractEntities(query).programme &&
                !(session.programme || session.lastTopic && (
                    session.lastTopic.programme ||
                    session.lastTopic.informationAttribute === "SCHEDULE"
                ));
            if (genericTimingsQuestion) {
                return {
                    state: "AMBIGUOUS",
                    reason: "multiple-timing-types",
                    intentConfidence: 0.8,
                    contextReferenceConfidence: 0,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }
            const namedProgramme = String(query || "").match(
                /\b(?:about|called|named)\s+(?:the\s+)?([^,.!?;:]{1,60}?)\s+(?:programme|program|course)\b/i
            );
            const requests = this.resolveIntents(query, session);
            const knownTopics = (session.knownTopics || []).map(function (topic) {
                return chatbotEngine.normalize(topic);
            });
            const knownProgramme = this.extractEntities(query).programme;
            const unknownNamedProgramme = namedProgramme && !knownProgramme && !knownTopics.some(function (topic) {
                const candidate = chatbotEngine.normalize(namedProgramme[1]);
                return topic.includes(candidate) || candidate.includes(topic);
            });
            if (explicitUnknown || unknownNamedProgramme) {
                return {
                    state: "UNKNOWN_INFORMATION",
                    reason: explicitUnknown ? "explicitly-unsupported-information" : "unknown-named-programme",
                    intentConfidence: 0.95,
                    contextReferenceConfidence: 1,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }

            if (this.recognizeInformationAttribute(query) === "ABOUT") {
                return {
                    state: "CLEAR_INTENT",
                    reason: null,
                    intent: "CONTENT_LOOKUP",
                    informationAttribute: "ABOUT",
                    intentConfidence: 0.9,
                    contextReferenceConfidence: 1,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }

            if (this.isExpansionRequest(query)) {
                if (session.lastTopic || session.lastEvidence && session.lastEvidence.length) {
                    return {
                        state: "CONTEXT_RESOLVABLE",
                        reason: "context-expansion",
                        intent: "CONTENT_LOOKUP",
                        informationAttribute: session.lastTopic && session.lastTopic.informationAttribute || null,
                        expansionRequest: true,
                        intentConfidence: 0.85,
                        contextReferenceConfidence: 0.95,
                        retrievalRelevance: 0,
                        factVerification: Boolean(session.lastEvidence && session.lastEvidence.length)
                    };
                }
                return {
                    state: "AMBIGUOUS",
                    reason: "unresolved-context-expansion",
                    intentConfidence: 0.2,
                    contextReferenceConfidence: 0,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }

            const hasContextReference = /\b(it|this|that|they|them|here)\b/.test(text) ||
                /\bthe\s+(?:(?:annual|student|laboratory|lab)\s+)?(?:programme|program|course|activity|event)\b/.test(text) ||
                /\bwhat happens next\b/.test(text) ||
                /\bhow can i participate\b/.test(text);
            const hasSpecificIntent = requests.some(function (request) {
                return request.intent !== "PROGRAMME_DETAILS";
            });
            if (hasContextReference && !hasSpecificIntent) {
                const hasSessionTopic = Boolean(session.lastTopic || session.lastEvidence && session.lastEvidence.length);
                const page = session.currentPage || {};
                const pageCanResolve = page.kind === "detail" && Array.isArray(page.evidence) && page.evidence.length > 0;
                if (hasSessionTopic) {
                    return {
                        state: "CONTEXT_RESOLVABLE",
                        reason: "conversation-evidence-reference",
                        intentConfidence: 0.8,
                        contextReferenceConfidence: 0.9,
                        retrievalRelevance: 0,
                        factVerification: Boolean(session.lastEvidence && session.lastEvidence.length)
                    };
                }
                if (pageCanResolve) {
                    return {
                        state: "CONTEXT_RESOLVABLE",
                        reason: "current-page-evidence-reference",
                        intentConfidence: 0.7,
                        contextReferenceConfidence: 0.85,
                        retrievalRelevance: 0,
                        factVerification: true
                    };
                }
                return {
                    state: "AMBIGUOUS",
                    reason: "unresolved-context-reference",
                    intentConfidence: 0.15,
                    contextReferenceConfidence: 0,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }

            if (requests.length) {
                return {
                    state: "CLEAR_INTENT",
                    reason: null,
                    intent: requests[0].intent,
                    informationAttribute: this.recognizeInformationAttribute(query),
                    topic: this.extractEntities(query).programme,
                    intentConfidence: 0.95,
                    contextReferenceConfidence: 1,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }

            const informationAttribute = this.recognizeInformationAttribute(query);
            if (informationAttribute) {
                return {
                    state: "CLEAR_INTENT",
                    reason: null,
                    intent: "CONTENT_LOOKUP",
                    informationAttribute: informationAttribute,
                    topic: this.extractEntities(query).programme,
                    intentConfidence: 0.85,
                    contextReferenceConfidence: 1,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }

            const distinctiveTerms = text.split(/\s+/).filter(function (word) {
                return word.length >= 4 && !["what", "about", "tell", "please", "this", "that", "have"].includes(word);
            });
            if (distinctiveTerms.length >= 2) {
                const entities = this.extractEntities(query);
                return {
                    state: "CLEAR_INTENT",
                    reason: null,
                    intent: "CONTENT_LOOKUP",
                    informationAttribute: this.recognizeInformationAttribute(query),
                    topic: entities.programme,
                    intentConfidence: 0.7,
                    contextReferenceConfidence: 1,
                    retrievalRelevance: 0,
                    factVerification: false
                };
            }
            return {
                state: "AMBIGUOUS",
                reason: "insufficient-intent-evidence",
                intentConfidence: 0.2,
                contextReferenceConfidence: 0,
                retrievalRelevance: 0,
                factVerification: false
            };
        },
        composeClarification: function (context, query) {
            if (/\btimings?\b/i.test(query || "")) {
                return "Are you asking about PRSSE’s visitor opening hours or a student programme’s session schedule?";
            }
            const page = context && context.currentPage;
            if (page && page.kind === "announcement-list") {
                return "Are you asking what PRSSE does in general, or about a particular announcement on this page?";
            }
            if (page && page.kind === "programme-list") {
                return "Are you asking about PRSSE’s programmes overall, or a particular programme?";
            }
            return "What would you like me to explain? You can name a PRSSE programme, announcement, or another topic.";
        },
        composeContextualAnswer: function (query, context) {
            const session = context || {};
            const text = this.normalize(query);
            const topic = session.lastTopic || {};
            const evidence = session.lastEvidence || [];
            if (this.isExpansionRequest(query)) {
                if (topic.informationAttribute === "FEES" || topic.intent === "FEES" ||
                    /\b(fee|fees|cost|price)\b/i.test(session.lastAnswer || "")) {
                    return "I don’t have additional verified programme-fee details. The published information lists a separate ₹50 fee for the Laboratory Training Programme entrance exam; that is not the programme participation fee.";
                }
                const previousAnswer = this.normalize(session.lastAnswer || "");
                const subjectTerms = ["physics", "chemistry", "biology", "astronomy", "mathematics", "electronics", "design thinking", "diy"];
                const hasSubjectSummary = evidence.some(function (entry) {
                    return subjectTerms.filter(function (term) {
                        return new RegExp("\\b" + term + "\\b", "i").test(entry.text || "");
                    }).length >= 2;
                });
                const expansionEvidence = hasSubjectSummary
                    ? evidence.filter(function (entry) {
                        return !/about\.html(?:$|[?#])/i.test(entry.url || "") &&
                            !/hands-on learning experiences across/i.test(entry.text || "");
                    })
                    : evidence;
                const sentences = expansionEvidence.reduce(function (all, entry) {
                    return all.concat((entry.text || "").match(/[^.!?]+[.!?]?/g) || []);
                }, []).map(function (sentence) {
                    return sentence.replace(/\s+/g, " ").trim();
                }).filter(function (sentence) {
                    const normalizedSentence = chatbotEngine.normalize(sentence);
                    const subjectMatches = subjectTerms.filter(function (term) {
                        return new RegExp("\\b" + term + "\\b", "i").test(sentence);
                    }).length;
                    return normalizedSentence.length > 25 &&
                        subjectMatches < 2 &&
                        (!previousAnswer || (!previousAnswer.includes(normalizedSentence) &&
                            !normalizedSentence.includes(previousAnswer)));
                });
                const additional = sentences.find(function (sentence) {
                    return !/^question:/i.test(sentence) &&
                        (!/^why\b/.test(text) || /\b(because|help|develop|promot|encourag|purpose|designed)\b/i.test(sentence));
                });
                if (additional) return additional;
                const topicName = topic.title ? " about " + topic.title : "";
                return "I don’t have further verified details" + topicName + " beyond what I’ve shared.";
            }
            if (this.recognizeInformationAttribute(query) === "SUBJECTS" && evidence.length) {
                return this.composeSubjectAnswer(query, evidence);
            }
            if (evidence.length && /\b(explain|again|more about)\b/.test(text)) {
                const subjectAnswer = this.composeSubjectAnswer("subjects", evidence);
                if (subjectAnswer) {
                    return /\b(explain|again)\b/.test(text)
                        ? "In simple terms, " + subjectAnswer
                        : subjectAnswer;
                }
            }
            if (topic.intent === "LOCATION" && /\b(call|phone|them|speak to someone|talk to someone)\b/.test(text)) {
                return "You can call PRSSE at " + this.facts.phoneNumber + ".";
            }
            if (/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.test(text) &&
                topic.intent === "OPENING_HOURS") {
                return "PRSSE is open " + this.facts.openingHours + ".";
            }
            if (/\bwhat happens next\b/.test(text) && topic.intent === "REGISTRATION") {
                return "Next, choose the registration form for your activity on the Announcements page, follow its instructions, and check the notice to make sure registration is still open.";
            }
            if (/\bparticipate|take part|join\b/.test(text) && evidence.length) {
                const sourceText = evidence.map(function (entry) { return entry.text || ""; }).join(" ");
                if (/\b(submi\w*|submission\w*|entr(?:y|ies))\b/i.test(sourceText)) {
                    return chatbotEngine.composeEvidenceAnswer(evidence[0]) +
                        " It doesn’t state how to submit a project, so please contact PRSSE to confirm the entry process.";
                }
            }
            if (/\b(useful|good|suitable)\b/.test(text) && /\b(child|student|son|daughter)\b/.test(text)) {
                const priorText = (session.lastAnswer || "") + " " + evidence.map(function (entry) {
                    return entry.text || "";
                }).join(" ");
                if (/\b(science fair|event|announcement|notice)\b/i.test(priorText) &&
                    !/\b(laboratory|lab|programme|program)\b/i.test(priorText)) {
                    return "The notice invites students to take part, but it doesn’t specify eligible grades. Please check with PRSSE to confirm whether it is suitable for your child.";
                }
                if (/\b(laboratory|lab|programme|program)\b/i.test(priorText) &&
                    /\b(experiment|hands-on|practical|critical thinking|grade)\b/i.test(priorText)) {
                    const sentences = priorText.match(/[^.!?]+[.!?]?/g) || [];
                    const cleanedSentences = sentences.map(function (sentence) { return sentence.trim(); });
                    const gradeDetail = cleanedSentences.find(function (sentence) { return /\bgrade\b/i.test(sentence); });
                    const benefitDetail = cleanedSentences.find(function (sentence) {
                        return /\b(critical thinking|teamwork|curiosity|research|creativity|communication)\b/i.test(sentence);
                    });
                    const activityDetail = cleanedSentences.find(function (sentence) {
                        return /\b(experiment|hands-on|practical|analyse|analyze)\b/i.test(sentence);
                    });
                    const usefulDetails = [gradeDetail, benefitDetail || activityDetail].filter(Boolean);
                    if (usefulDetails.length) {
                        return "It may be a good fit if the programme matches your child’s grade and interests. " + usefulDetails.join(" ");
                    }
                }
                return "I can help check that, but I need to know which programme you mean and your child’s grade.";
            }
            if (/\b(explain|simply|simple)\b/.test(text) && evidence.length) {
                return "In simple terms, " + chatbotEngine.composeEvidenceAnswer(evidence[0]);
            }
            if (evidence.length) {
                return chatbotEngine.composeEvidenceAnswer(evidence[0]);
            }
            if (session.lastAnswer) {
                return session.lastAnswer;
            }
            const page = session.currentPage || {};
            if (page.kind === "detail" && page.evidence && page.evidence.length) {
                return chatbotEngine.composeEvidenceAnswer(page.evidence[0]);
            }
            return null;
        },
        composeEvidenceAnswer: function (entry) {
            if (!entry || !entry.text) return null;
            const text = entry.text.replace(/\s+/g, " ").trim();
            const faq = text.match(/^Question:\s*(.*?)\s+Answer:\s*([\s\S]*)$/i);
            if (faq) return faq[2].trim();
            const invitation = text.match(/^(?:students|participants)\s+are invited to participate in (.+?)[.!?]\s*(.*)$/i);
            if (invitation) {
                const remaining = invitation[2].split(/(?<=[.!?])\s+/).filter(Boolean);
                const submission = remaining.find(function (sentence) {
                    return /\b(project\w*|submi\w*|submission\w*|entr(?:y|ies))\b/i.test(sentence);
                });
                const category = remaining.find(function (sentence) {
                    return /\b(categories|category)\b/i.test(sentence);
                });
                return "The " + invitation[1].replace(/^(?:(?:the\s+)?annual\s+|the\s+)/i, "") +
                    " invites students to take part." +
                    (submission ? " " + submission : "") +
                    (category ? " " + category.replace(/All categories welcome!?/i, "Projects in all categories are welcome.") : "");
            }
            return text;
        },
        composeSubjectAnswer: function (query, entries) {
            const text = this.normalize(query);
            const subjectNames = [
                { key: "chemistry", label: "Chemistry" },
                { key: "physics", label: "Physics" },
                { key: "biology", label: "Biology" },
                { key: "astronomy", label: "Astronomy" },
                { key: "mathematics", label: "Mathematics" },
                { key: "electronics", label: "Electronics Technology" },
                { key: "design thinking", label: "Design Thinking" },
                { key: "diy", label: "DIY" }
            ];
            const facts = (entries || []).map(function (entry) {
                const content = (entry.text || "").toLowerCase();
                return {
                    entry: entry,
                    subjects: subjectNames.filter(function (subject) {
                        return new RegExp("\\b" + subject.key + "\\b", "i").test(content);
                    })
                };
            }).filter(function (fact) {
                return fact.subjects.length >= 2;
            });
            const formatList = function (names) {
                if (names.length < 2) return names[0] || "";
                return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
            };
            const general = facts.find(function (fact) {
                return /about\.html(?:$|[?#])/i.test(fact.entry.url || "") ||
                    /\bhands-on learning experiences across\b/i.test(fact.entry.text || "");
            });
            const laboratory = facts.find(function (fact) {
                return /core annual student programmes?/i.test(fact.entry.heading || "") ||
                    /\bsystematic laboratory training across\b/i.test(fact.entry.text || "");
            });
            const asksAboutLaboratory = /\b(lab|laboratory|ltp)\b/.test(text);
            const requested = subjectNames.filter(function (subject) {
                return new RegExp("\\b" + subject.key + "\\b", "i").test(text);
            });

            if (requested.length) {
                const evidence = asksAboutLaboratory ? laboratory : general || laboratory;
                const confirmed = evidence
                    ? requested.filter(function (subject) {
                        return evidence.subjects.some(function (item) { return item.key === subject.key; });
                    })
                    : [];
                if (!confirmed.length) {
                    if (asksAboutLaboratory && general && requested.some(function (subject) {
                        return general.subjects.some(function (item) { return item.key === subject.key; });
                    })) {
                        return "PRSSE includes " +
                            formatList(requested.map(function (subject) { return subject.label; })) +
                            " among its hands-on learning areas, but the published Laboratory Training Programme details don’t confirm " +
                            formatList(requested.map(function (subject) { return subject.label; })) +
                            " as laboratory subjects.";
                    }
                    return null;
                }
                const names = confirmed.map(function (subject) { return subject.label; });
                if (asksAboutLaboratory) {
                    if (confirmed.length !== requested.length) {
                        const missing = requested.filter(function (subject) {
                            return !confirmed.includes(subject);
                        }).map(function (subject) { return subject.label; });
                        return "The Laboratory Training Programme covers " + formatList(names) +
                            "; the published programme details don’t confirm " + formatList(missing) +
                            " as laboratory subjects.";
                    }
                    return "The Laboratory Training Programme covers " + formatList(names) + ".";
                }
                return "Yes. " + formatList(names) +
                    (names.length === 1 ? " is" : " are") + " included in PRSSE’s hands-on learning areas.";
            }

            if (asksAboutLaboratory) {
                if (!laboratory) return null;
                const names = laboratory.subjects.filter(function (subject) {
                    return subject.key !== "diy";
                }).map(function (subject) { return subject.label; });
                return "The Laboratory Training Programme within the Core Annual Student Programme provides systematic laboratory training in " +
                    formatList(names) +
                    ", along with DIY activities.";
            }

            const answers = [];
            if (general) {
                const names = general.subjects.map(function (subject) { return subject.label; });
                answers.push("PRSSE offers hands-on learning across " +
                    formatList(names) + ".");
            }
            if (laboratory) {
                const names = laboratory.subjects.filter(function (subject) {
                    return subject.key !== "diy";
                }).map(function (subject) { return subject.label; });
                answers.push("Its Core Annual Student Programme provides systematic laboratory training in " +
                    formatList(names) +
                    ", along with DIY activities.");
            }
            return answers.length ? answers.join(" ") : null;
        },
        composeDeadlineAnswer: function (entry, today) {
            if (!entry || !entry.text) return null;
            const text = entry.text.replace(/\s+/g, " ").trim();
            const dateRange = text.match(/\b([A-Z][a-z]+\s+\d{1,2}(?:,?\s+\d{4})?)\s+to\s+([A-Z][a-z]+\s+\d{1,2},?\s+\d{4})\b/);
            const deadline = text.match(/\b(?:deadline|last date|by|until|through)\b[^.!?]{0,80}\b([A-Z][a-z]+\s+\d{1,2},?\s+\d{4})\b/i);
            const date = dateRange && dateRange[2] || deadline && deadline[1];
            if (!date) {
                return "I couldn’t find a confirmed deadline in the published " +
                    (entry.heading || entry.title || "information") +
                    ". Please check the latest announcement or contact PRSSE.";
            }
            const parsedDate = Date.parse(date);
            if (Number.isNaN(parsedDate)) return null;
            const currentDate = today ? new Date(today) : new Date();
            const rangeStart = dateRange && /\d{4}/.test(dateRange[1])
                ? dateRange[1]
                : dateRange && dateRange[1] + ", " + date.match(/\d{4}/)[0];
            const dateLabel = dateRange ? rangeStart + " to " + dateRange[2] : date;
            const detail = "The published " + (entry.heading || entry.title || "notice") +
                " lists " + dateLabel + ".";
            if (parsedDate < currentDate.setHours(0, 0, 0, 0)) {
                return detail + " That date has passed, so I can’t confirm whether a newer deadline is open. Please check the latest Announcements or contact PRSSE.";
            }
            return detail + " Please check the latest notice to confirm the current status.";
        },
        assessRetrievalConfidence: function (query, ranked, questionState, currentOrigin) {
            const excluded = ["what", "about", "tell", "please", "this", "that", "have", "all", "mean", "means"];
            const baseTerms = this.normalize(query).match(/[a-z0-9]+/g) || [];
            const distinctiveTerms = baseTerms.filter(function (word) {
                return word.length >= 3 && !excluded.includes(word);
            });
            const queryUnderstanding = this.understandQuery(query);
            const informationAttribute = questionState.informationAttribute ||
                queryUnderstanding.informationAttribute ||
                (questionState.topic || queryUnderstanding.entities.programme ? "PROGRAMMES" : null);
            if (!ranked.length || (distinctiveTerms.length < 2 && !informationAttribute)) {
                return {
                    accepted: false,
                    intentConfidence: questionState.intentConfidence,
                    contextReferenceConfidence: questionState.contextReferenceConfidence,
                    factRelevance: 0,
                    factVerification: false,
                    rejectionReasons: [
                        !ranked.length ? "no-ranked-candidates" : null,
                        distinctiveTerms.length < 2 && !informationAttribute ? "insufficient-distinctive-terms" : null
                    ].filter(Boolean)
                };
            }

            const best = ranked[0];
            const bestText = (best.entry.title + " " + best.entry.heading + " " + best.entry.text).toLowerCase();
            const bestHeading = (best.entry.heading + " " + best.entry.title).toLowerCase().match(/[a-z0-9]+/g) || [];
            const matchedTerms = distinctiveTerms.filter(function (term) {
                return bestText.includes(term);
            });
            const titleMatches = distinctiveTerms.filter(function (term) {
                return bestHeading.includes(term);
            });
            const relevance = matchedTerms.length / distinctiveTerms.length;
            const alternative = ranked.find(function (result) {
                return result.entry.url !== best.entry.url || result.entry.heading !== best.entry.heading;
            });
            const margin = alternative ? best.score - alternative.score : best.score;
            const exactTopicEvidence = titleMatches.length >= 2 && relevance >= 0.6;
            const distinctWinner = margin >= 1.5 && titleMatches.length >= 2 && relevance >= 0.7;
            let verifiedSource = false;
            try {
                const sourceUrl = new URL(best.entry.url);
                verifiedSource = /^https?:$/.test(sourceUrl.protocol) && sourceUrl.origin === currentOrigin;
            } catch (error) {
                verifiedSource = false;
            }
            const evidenceSupportsAttribute = function (result) {
                const entry = result.entry;
                const text = (entry.heading + " " + entry.text).toLowerCase();
                const countTerms = function (terms) {
                    return terms.filter(function (term) {
                        return new RegExp("\\b" + term + "\\b").test(text);
                    }).length;
                };
                if (informationAttribute === "SUBJECTS") {
                    return countTerms([
                        "physics", "chemistry", "biology", "astronomy", "mathematics",
                        "electronics", "design thinking", "diy"
                    ]) >= 2;
                }
                if (informationAttribute === "PROGRAMMES") {
                    const namedProgramme = queryUnderstanding.entities.programme;
                    if (!namedProgramme) return /programme|program|course|training|camp|explorer/.test(text);
                    const topicTerms = chatbotEngine.normalize(namedProgramme)
                        .split(/\s+/)
                        .filter(function (term) { return term.length > 2; });
                    return topicTerms.filter(function (term) {
                        return text.includes(term);
                    }).length >= Math.min(2, topicTerms.length);
                }
                if (informationAttribute === "FACILITIES") {
                    const requestedSpecificFacility = chatbotEngine.normalize(query).match(/\b(seating|parking|wifi|cafeteria|sky watching|sky-watching|laborator(?:y|ies)|labs?)\b/);
                    if (requestedSpecificFacility) {
                        if (/^(?:lab|labs|laboratory|laboratories)$/i.test(requestedSpecificFacility[0])) {
                            return /\b(lab|labs|laborator(?:y|ies))\b/.test(text);
                        }
                        const term = requestedSpecificFacility[0].replace(/[-\s]+/g, "[-\\s]?");
                        return new RegExp("\\b" + term + "\\b").test(text);
                    }
                    return countTerms([
                        "laboratory", "laboratories", "lab", "labs", "equipment",
                        "infrastructure", "classroom", "library", "exhibit"
                    ]) >= 2 || /\bsky.?watching\b/.test(text);
                }
                if (informationAttribute === "ELIGIBILITY") {
                    return /\b(eligible|eligibility|for:\s*(?:grade|class)|entering grades?|classes? \d|entrance exam|merit-based|selection)\b/.test(text);
                }
                if (informationAttribute === "FEES") return /\b(fee|fees|cost|₹\s?\d+|rs\.?\s?\d+)\b/.test(text);
                if (informationAttribute === "SCHEDULE") {
                    return /\b(\d+\s*(?:to|-|–)\s*\d+\s+sessions?|\d+\s*(?:hours?|hrs?)\s+(?:per|a|each)|weekly|monthly|tuesday|saturday|sunday|\d{1,2}:\d{2})\b/.test(text);
                }
                if (informationAttribute === "ACTIVITIES") return countTerms([
                    "experiment", "experiments", "workshop", "workshops", "activity", "activities", "practical", "practicals"
                ]) >= 1;
                if (informationAttribute === "REGISTRATION") return /\b(register|registration|application|form|apply)\b/.test(text);
                if (informationAttribute === "TEACHERS") return /\b(teacher|teachers|educator|educators|scientist|trainer|trainers)\b/.test(text);
                if (informationAttribute === "CITIZENS") return /\b(citizen|community|family|families|parent|parents)\b/.test(text);
                if (informationAttribute === "VISITORS") {
                    return /\b(visit|visiting|visitor|parents?|school group)\b/.test(text) &&
                        /\b(hours?|saturday|sunday|booking|contact|office)\b/.test(text);
                }
                if (informationAttribute === "EVENTS") {
                    return entry.kind === "event" || entry.kind === "notice" ||
                        /\b(event|webinar|competition|announcement|notice)\b/.test(text);
                }
                if (informationAttribute === "LOCATION") return /\b(nagpur|address|ambazari|shankar nagar|440010)\b/.test(text);
                if (informationAttribute === "CONTACT") return /\b(email|phone|telephone|contact)\b/.test(text);
                if (informationAttribute === "ABOUT") {
                    return /about\.html(?:$|[?#])/i.test(entry.url || "") ||
                        /\bscience learning centre\b|\bscience exploratory\b/i.test(text);
                }
                if (informationAttribute === "OBJECTIVES") {
                    return /\b(to promote|to provide|to encourage|objectives?)\b/.test(text) &&
                        /\b(scientific|skills|career|competition|scientist|educator)\b/.test(text);
                }
                if (informationAttribute === "APPROACH") {
                    return /\b(hands-on|exploratory approach|open-ended|inquiry-based|experiential learning)\b/.test(text);
                }
                return false;
            };
            const attributeEvidence = Boolean(informationAttribute) && ranked.some(evidenceSupportsAttribute);
            const sufficientIntentConfidence = questionState.intentConfidence >= 0.65;
            const specificFacilityQuery = informationAttribute === "FACILITIES" &&
                /\b(seating|parking|wifi|cafeteria|sky watching|sky-watching|laborator(?:y|ies)|labs?)\b/.test(this.normalize(query));
            const sufficientTopicEvidence = specificFacilityQuery
                ? attributeEvidence
                : exactTopicEvidence || distinctWinner || attributeEvidence;
            const rejectionReasons = [];
            if (!sufficientIntentConfidence) rejectionReasons.push("intent-confidence-below-threshold");
            if (!verifiedSource) rejectionReasons.push("source-not-verified");
            if (!sufficientTopicEvidence) {
                rejectionReasons.push("insufficient-topic-evidence");
            }
            return {
                accepted: sufficientIntentConfidence && verifiedSource && sufficientTopicEvidence,
                intentConfidence: questionState.intentConfidence,
                contextReferenceConfidence: questionState.contextReferenceConfidence,
                factRelevance: relevance,
                margin: margin,
                titleMatches: titleMatches.length,
                factVerification: verifiedSource,
                attributeEvidence: attributeEvidence,
                rejectionReasons: rejectionReasons
            };
        },
        createDiagnosticTrace: function (query, questionState, context) {
            const state = questionState || {};
            const session = context || {};
            const privacySafeQuestion = String(query || "")
                .replace(/\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi, "[redacted-email]")
                .replace(/\+?\d[\d\s().-]{6,}\d/g, "[redacted-phone]")
                .replace(/\b(i am|i'm|my name is|name is)\s+[a-z][a-z'-]*(?:\s+[a-z][a-z'-]*){0,2}\b/gi, "$1 [redacted]");
            const normalizedQuestion = this.normalize(privacySafeQuestion);
            const evidence = Array.isArray(session.lastEvidence) ? session.lastEvidence : [];
            const resolvedTopic = (session.lastTopic && session.lastTopic.intent) ||
                session.activeTopic ||
                (evidence[0] && evidence[0].id) ||
                null;
            return {
                normalizedQuestion: normalizedQuestion,
                intent: state.intent || (state.state === "CLEAR_INTENT" ? "CONTENT_LOOKUP" : state.state || null),
                intentConfidence: Number.isFinite(state.intentConfidence) ? state.intentConfidence : null,
                resolvedConversationTopic: resolvedTopic,
                executionPath: null,
                candidates: [],
                assessment: null,
                rejectionReason: null,
                selectedEvidenceIds: [],
                compositionPath: null,
                clarificationReason: state.reason || null
            };
        },
        extractContentRecords: function (root, title, url) {
            if (!root) return [];

            const excludedTags = new Set([
                "script", "style", "noscript", "svg", "header", "nav", "footer", "aside"
            ]);
            const excludedClasses = new Set([
                "sidebarmobile", "menu-overlay", "navbar", "dropdown-menu"
            ]);
            const records = [];
            const seen = new Set();
            const pagePath = new URL(url, "https://prsse.invalid").pathname;
            let sectionNumber = 0;
            let recordNumber = 0;

            function hasClass(element, className) {
                return Boolean(element.classList && element.classList.contains(className));
            }

            function childrenOf(element) {
                return Array.from(element.children || []);
            }

            function walkElements(element, callback) {
                childrenOf(element).forEach(function (child) {
                    callback(child);
                    walkElements(child, callback);
                });
            }

            function firstElement(element, predicate) {
                let result = null;
                if (predicate(element)) return element;
                walkElements(element, function (child) {
                    if (!result && predicate(child)) result = child;
                });
                return result;
            }

            function elementsWithClass(element, className) {
                const matches = [];
                if (hasClass(element, className)) matches.push(element);
                walkElements(element, function (child) {
                    if (hasClass(child, className)) matches.push(child);
                });
                return matches;
            }

            function textOf(element) {
                return String(element && element.textContent || "").replace(/\s+/g, " ").trim();
            }

            function tagOf(element) {
                return String(element && element.tagName || "").toLowerCase();
            }

            function attribute(element, name) {
                return element && typeof element.getAttribute === "function"
                    ? element.getAttribute(name) || ""
                    : "";
            }

            function meaningfulImageAlt(element) {
                const image = firstElement(element, function (candidate) {
                    return tagOf(candidate) === "img";
                });
                const alt = image ? attribute(image, "alt").trim() : "";
                return alt && !/^(?:professor rajendra singh|prof\. rajendra singh|prsse)$/i.test(alt)
                    ? alt
                    : "";
            }

            function addRecord(section, kind, heading, text, element) {
                const cleanHeading = heading || section.heading || title;
                const cleanText = String(text || "").replace(/\s+/g, " ").trim();
                if (!cleanText || cleanText.length < 3) return;
                const key = [kind, section.id, cleanHeading, cleanText].join("|");
                if (seen.has(key)) return;
                seen.add(key);

                const links = [];
                walkElements(element, function (child) {
                    if (tagOf(child) !== "a") return;
                    const href = child.href || attribute(child, "href");
                    if (!href) return;
                    const link = {
                        label: textOf(child) || attribute(child, "title") || meaningfulImageAlt(child),
                        url: href
                    };
                    if (link.label && !links.some(function (existing) { return existing.url === link.url; })) {
                        links.push(link);
                    }
                });
                const dates = [];
                ["notice-date", "field-chip"].forEach(function (className) {
                    elementsWithClass(element, className).forEach(function (dateElement) {
                        const date = textOf(dateElement);
                        if (date && !dates.includes(date)) dates.push(date);
                    });
                });
                recordNumber += 1;
                records.push({
                    id: pagePath + "#s" + section.number + "-r" + recordNumber,
                    sectionId: section.id,
                    section: section.heading,
                    kind: kind,
                    title: title,
                    heading: cleanHeading,
                    text: cleanText.slice(0, 1800),
                    dates: dates,
                    links: links,
                    url: url
                });
            }

            function hasAncestorClass(ancestors, className) {
                return ancestors.some(function (ancestor) {
                    return hasClass(ancestor, className);
                });
            }

            function visit(element, section, ancestors) {
                const tag = tagOf(element);
                if (excludedTags.has(tag) ||
                    Array.from(excludedClasses).some(function (className) { return hasClass(element, className); })) {
                    return;
                }

                const accordionButton = hasClass(element, "accordion-item") && firstElement(element, function (candidate) {
                    return hasClass(candidate, "accordion-button");
                });
                if (accordionButton) {
                    const question = textOf(accordionButton);
                    const body = firstElement(element, function (candidate) {
                        return hasClass(candidate, "accordion-body");
                    }) || firstElement(element, function (candidate) {
                        return hasClass(candidate, "accordion-collapse");
                    });
                    const answer = body ? textOf(body) : "";
                    addRecord(
                        section,
                        "accordion",
                        section.heading + " — " + question,
                        "Question: " + question + (answer ? " Answer: " + answer : ""),
                        element
                    );
                    return;
                }

                if (hasClass(element, "notice-item")) {
                    const noticeTitle = firstElement(element, function (candidate) {
                        return hasClass(candidate, "notice-title");
                    });
                    const date = firstElement(element, function (candidate) {
                        return hasClass(candidate, "notice-date");
                    });
                    const body = firstElement(element, function (candidate) {
                        return hasClass(candidate, "notice-content");
                    });
                    const heading = textOf(noticeTitle) || section.heading;
                    const bodyText = textOf(body) || textOf(element);
                    addRecord(
                        section,
                        "notice",
                        section.heading + " — " + heading,
                        "Notice: " + heading +
                            (date ? ". Date: " + textOf(date) : "") +
                            (bodyText ? ". " + bodyText : ""),
                        element
                    );
                    return;
                }

                if (hasClass(element, "timeline-item")) {
                    const eventHeading = firstElement(element, function (candidate) {
                        return /^h[1-6]$/.test(tagOf(candidate));
                    });
                    const heading = textOf(eventHeading) || meaningfulImageAlt(element) || section.heading;
                    const eventText = textOf(element);
                    addRecord(
                        section,
                        "event",
                        section.heading + " — " + heading,
                        "Event: " + (eventText || heading),
                        element
                    );
                    return;
                }

                if (hasClass(element, "item") && hasAncestorClass(ancestors, "masonry")) {
                    const name = firstElement(element, function (candidate) {
                        return /^h[1-6]$/.test(tagOf(candidate));
                    });
                    const role = firstElement(element, function (candidate) {
                        return hasClass(candidate, "label");
                    });
                    const qualifications = [];
                    const descriptions = [];
                    walkElements(element, function (candidate) {
                        if (tagOf(candidate) === "h5") {
                            const qualification = textOf(candidate);
                            if (qualification) qualifications.push(qualification);
                        } else if (tagOf(candidate) === "p") {
                            const description = textOf(candidate);
                            if (description) descriptions.push(description);
                        }
                    });
                    const nameText = textOf(name) || meaningfulImageAlt(element) || section.heading;
                    const roleText = textOf(role);
                    addRecord(
                        section,
                        "staff",
                        section.heading + " — " + nameText,
                        (roleText ? "Role: " + roleText + ". " : "") +
                            "Name: " + nameText + ". " +
                            (qualifications.length ? "Qualifications: " + qualifications.join("; ") + ". " : "") +
                            (descriptions.length ? "Description: " + descriptions.join(" ") : ""),
                        element
                    );
                    return;
                }

                if (/^h[1-5]$/.test(tag)) {
                    const heading = textOf(element);
                    if (heading) {
                        sectionNumber += 1;
                        section.heading = heading;
                        section.number = sectionNumber;
                        section.id = pagePath + "#section-" + sectionNumber;
                    }
                    return;
                }

                if (["p", "li", "td", "th", "dt", "dd", "blockquote"].includes(tag)) {
                    addRecord(section, "text", section.heading, textOf(element), element);
                    return;
                }

                const nextAncestors = ancestors.concat([element]);
                childrenOf(element).forEach(function (child) {
                    visit(child, section, nextAncestors);
                });
            }

            const initialSection = {
                heading: title,
                number: 0,
                id: pagePath + "#section-0"
            };
            if (tagOf(root) === "main" || tagOf(root) === "body") {
                childrenOf(root).forEach(function (child) {
                    visit(child, initialSection, [root]);
                });
            } else {
                visit(root, initialSection, []);
            }
            return records;
        },
        sourcesForRequests: function (requests) {
            const sources = [];
            requests.forEach(function (request) {
                let source = null;
                if (["LOCATION", "PHONE_NUMBER", "EMAIL_ADDRESS", "OPENING_HOURS", "CONTACT_INFORMATION"].includes(request.intent)) {
                    source = { title: "Contact PRSSE", url: "contact.html" };
                } else if (request.intent === "EVENTS") {
                    source = { title: "Events and announcements", url: "events.html" };
                } else if (["PROGRAMME_DETAILS", "ELIGIBILITY", "TEACHER_PROGRAMMES", "CITIZEN_ACTIVITIES", "SESSION_SCHEDULE"].includes(request.intent)) {
                    source = { title: "Programme Overview", url: "programs.html" };
                } else if (request.intent === "FEES" && request.feeType === "application") {
                    source = { title: "Entrance Exam FAQ", url: "index.html" };
                } else if (request.intent === "FEES" && request.feeType === "entranceExam") {
                    source = { title: "Entrance Exam information", url: "index.html" };
                } else if (["REGISTRATION", "FEES"].includes(request.intent)) {
                    source = { title: "Announcements", url: "announcements.html" };
                }
                if (source && !sources.some(function (item) { return item.url === source.url; })) {
                    sources.push(source);
                }
            });
            if (requests.some(function (request) { return request.intent === "FEES"; }) &&
                !sources.some(function (source) { return source.url === "contact.html"; })) {
                sources.push({ title: "Contact PRSSE", url: "contact.html" });
            }
            return sources;
        },
        registrationForms: [
            { title: "Homi Bhabha Competition registration", url: "https://forms.gle/jWMKvWX3Xsfvo8jK7" },
            { title: "SEELAB registration", url: "https://forms.gle/rRKuNcBMwsPsfGzp8" },
            { title: "Vigyan Jigyasa registration", url: "https://forms.gle/1esbpf1uvDPYSbaS7" },
            { title: "Ganesha Idol-Making registration", url: "https://forms.gle/zCjYFB8mos4aRhjm9" }
        ],
        composeRegistrationAnswer: function () {
            return {
                text: "Online registration forms for selected PRSSE activities are listed on the Announcements page. Choose the form for your activity, then check its notice or contact PRSSE to confirm registration is still open.",
                sources: this.registrationForms.map(function (form) {
                    return { title: form.title, url: form.url, external: true };
                }).concat([{ title: "All announcements", url: "announcements.html" }])
            };
        },
        classifyPrimaryFacts: function (query, context) {
            const intentFactTypes = {
                LOCATION: ["physicalAddress", "landmark", "city", "postalCode"],
                PHONE_NUMBER: ["phoneNumber"],
                EMAIL_ADDRESS: ["emailAddress"],
                OPENING_HOURS: ["openingHours"],
                CONTACT_INFORMATION: ["phoneNumber", "emailAddress"]
            };
            return this.resolveIntents(query, context)
                .reduce(function (factTypes, item) {
                    return factTypes.concat(intentFactTypes[item.intent] || []);
                }, []).filter(function (factType, index, all) {
                    return all.indexOf(factType) === index;
                })
        },
        classifyEntryFactTypes: function (entry) {
            const text = (entry.title + " " + entry.heading + " " + entry.text).toLowerCase();
            const facts = [];
            if (/\b(address|located|location|near shankar|north ambazari)\b/.test(text)) facts.push("physicalAddress");
            if (/\b(phone|call|telephone|mobile|72498\s*11866)\b/.test(text)) facts.push("phoneNumber");
            if (/\b(email|e-mail|prsscienceexploratory@gmail\.com)\b/.test(text)) facts.push("emailAddress");
            if (/\b(opening hours|working hours|tuesday\s*(?:-|to)\s*sunday|10:00\s*am)\b/.test(text)) {
                facts.push("openingHours");
            }
            return facts;
        },
        composeContactAnswer: function (query, context) {
            const requests = this.resolveIntents(query, context);
            const factIntents = requests.filter(function (request) {
                return ["LOCATION", "PHONE_NUMBER", "EMAIL_ADDRESS", "OPENING_HOURS", "CONTACT_INFORMATION"].includes(request.intent);
            });
            if (!factIntents.length) return null;
            return this.composePolicyAnswer(factIntents, context);
        },
        scoreFactRelevance: function (factType, requestedFactTypes, contextMatch) {
            if (requestedFactTypes.includes(factType)) return { category: "PRIMARY", score: 100 };
            if (contextMatch) return { category: "SUPPORTING", score: 10 };
            if (["physicalAddress", "landmark", "city", "postalCode", "phoneNumber", "emailAddress", "openingHours"].includes(factType)) {
                return { category: "SUPPLEMENTARY", score: 0.1 };
            }
            return { category: "IRRELEVANT", score: 0 };
        },
        adaptTone: function (text, emotionalCues, query) {
            if (!emotionalCues || !emotionalCues.length) return text;
            if (emotionalCues.includes("confusion")) {
                if (/\b(registration|register|apply|application)\b/i.test(text)) {
                    return "I understand—the registration steps can be unclear. " + text;
                }
                return "Let me make that clearer: " + text;
            }
            if (emotionalCues.includes("frustration")) return "I’m sorry you’ve run into difficulty. " + text;
            if (emotionalCues.includes("excitement") &&
                /\b(son|daughter|child|student)\b/i.test(query || "") &&
                /\b(science|interested|keen|enthusiastic)\b/i.test(query || "")) {
                const person = /\bson\b/i.test(query) ? "your son" :
                    /\bdaughter\b/i.test(query) ? "your daughter" : "your child";
                return "It’s great that " + person + " is interested in science. " + text;
            }
            if (emotionalCues.includes("concern")) {
                if (/\b(eligible|grade|student|programme)\b/i.test(text)) {
                    return "It’s sensible to check the eligibility details. " + text;
                }
                return text;
            }
            return text;
        },
        present: function (answer, query) {
            return {
                text: this.adaptTone(answer.text, this.detectEmotions(query), query),
                sources: answer.sources || []
            };
        },
        validatePolicyAnswer: function (response, requests) {
            if (!response || !Array.isArray(response.parts) ||
                response.parts.length !== requests.length || !response.parts.length) return false;
            const factPatterns = {
                physicalAddress: /\b(Tarkunde Dharampeth High School|North Ambazari Road|Nagpur|440010|Shankar Nagar Metro Station)\b/i,
                phoneNumber: /\+91\s*72498\s*11866/,
                emailAddress: /\bprsscienceexploratory@gmail\.com\b/i,
                openingHours: /\bTuesday to Sunday, 10:00 AM–6:00 PM\b/,
                unverifiedFeeAmount: /(?:₹|Rs\.?\s*\d+|\bINR\s*\d+)/i
            };
            return requests.every(function (request, index) {
                const policy = chatbotEngine.policies[request.intent];
                const part = response.parts[index];
                if (!policy || !part || part.intent !== request.intent) return false;
                if (!policy.requiredFactTypes.every(function (factType) {
                    return part.factTypes.includes(factType);
                })) return false;
                const detectedFactTypes = Object.keys(factPatterns).filter(function (factType) {
                    return factPatterns[factType].test(part.text) &&
                        !(factType === "unverifiedFeeAmount" && part.factTypes.includes("entranceExamFee"));
                });
                if (policy.excludedFactTypes.some(function (factType) {
                    return part.factTypes.includes(factType) || detectedFactTypes.includes(factType);
                })) return false;
                if (part.supplementaryFactTypes && part.supplementaryFactTypes.some(function (factType) {
                    return !policy.allowedSupplementaryFactTypes.includes(factType);
                })) return false;
                if (request.intent === "LOCATION") {
                    return /Shankar Nagar Metro Station/.test(part.text) &&
                        /Nagpur/.test(part.text) && /440010/.test(part.text) &&
                        !/72498|prsscienceexploratory@gmail\.com/i.test(part.text);
                }
                if (request.intent === "PHONE_NUMBER") {
                    return /\+91 72498 11866/.test(part.text) &&
                        !/@|Shankar Nagar|Nagpur|440010/i.test(part.text);
                }
                if (request.intent === "EMAIL_ADDRESS") {
                    return /prsscienceexploratory@gmail\.com/.test(part.text) &&
                        !/72498|Shankar Nagar|Nagpur|440010/i.test(part.text);
                }
                if (request.intent === "OPENING_HOURS") {
                    return /Tuesday to Sunday, 10:00 AM–6:00 PM/.test(part.text) &&
                        !/72498|@|Shankar Nagar|Nagpur|440010/i.test(part.text);
                }
                return true;
            });
        },
        composePolicyAnswer: function (requests, context) {
            const responseContext = context || {};
            const parts = [];
            requests.forEach(function (request) {
                const policy = chatbotEngine.policies[request.intent];
                let part = null;
                if (request.intent === "LOCATION") {
                    const facts = chatbotEngine.facts;
                    part = {
                        intent: request.intent,
                        factTypes: policy.requiredFactTypes.slice(),
                        text: "PRSSE is on the 2nd floor of Tarkunde Dharampeth High School, near Shankar Nagar Metro Station, on North Ambazari Road in " +
                            facts.city + " – " + facts.postalCode + "."
                    };
                } else if (request.intent === "PHONE_NUMBER") {
                    part = {
                        intent: request.intent,
                        factTypes: ["phoneNumber"],
                        text: "You can call PRSSE at " + chatbotEngine.facts.phoneNumber + "."
                    };
                } else if (request.intent === "EMAIL_ADDRESS") {
                    part = {
                        intent: request.intent,
                        factTypes: ["emailAddress"],
                        text: "You can email PRSSE at " + chatbotEngine.facts.emailAddress + "."
                    };
                } else if (request.intent === "OPENING_HOURS") {
                    part = {
                        intent: request.intent,
                        factTypes: ["openingHours"],
                        text: "PRSSE is open " + chatbotEngine.facts.openingHours + "."
                    };
                } else if (request.intent === "CONTACT_INFORMATION") {
                    part = {
                        intent: request.intent,
                        factTypes: ["phoneNumber", "emailAddress"],
                        text: "You can call PRSSE at " + chatbotEngine.facts.phoneNumber +
                            " or use the email address " + chatbotEngine.facts.emailAddress + "."
                    };
                } else if (request.intent === "REGISTRATION") {
                    part = {
                        intent: request.intent,
                        factTypes: ["registrationProcess"],
                        text: request.registrationWindow
                            ? "Registration dates vary by programme or event. Which specific programme or activity are you asking about? I can check its published notice."
                            : "To register, visit the Announcements page and choose the form for the activity you’re interested in. Follow that form’s instructions, then check its notice to confirm registration is still open."
                    };
                } else if (request.intent === "FEES") {
                    const isEntranceExamFee = request.feeType === "entranceExam";
                    part = isEntranceExamFee
                        ? {
                            intent: request.intent,
                            factTypes: ["feeStatus", "entranceExamFee"],
                            text: chatbotEngine.facts.entranceExamFee
                        }
                        : {
                            intent: request.intent,
                            factTypes: request.feeType === "application"
                                ? ["feeStatus", "entranceExamFee"]
                                : ["feeStatus"],
                            text: request.feeType === "application"
                                ? "A separate application fee isn’t listed in the published information. The published ₹50 charge is specifically for the Laboratory Training Programme entrance exam."
                                : responseContext.programme
                                    ? "For the " + responseContext.programme + ", " + chatbotEngine.facts.feeStatus.charAt(0).toLowerCase() +
                                        chatbotEngine.facts.feeStatus.slice(1)
                                    : chatbotEngine.facts.feeStatus
                        };
                } else if (request.intent === "PROGRAMME_DETAILS") {
                    part = {
                        intent: request.intent,
                        factTypes: ["programmeDetails"],
                        text: request.programme === "Laboratory Training Programme"
                            ? chatbotEngine.facts.laboratoryTrainingDetails
                            : chatbotEngine.facts.programmeDetails
                    };
                } else if (request.intent === "EVENTS") {
                    part = {
                        intent: request.intent,
                        factTypes: ["publishedEvent"],
                        text: "For current event dates and availability, check the PRSSE Events, Announcements, and Notices pages. Some listings are time-sensitive, so confirm the details before making plans."
                    };
                } else if (request.intent === "TEACHER_PROGRAMMES") {
                    part = {
                        intent: request.intent,
                        factTypes: ["teacherProgrammeDetails"],
                        text: chatbotEngine.facts.teacherProgrammeDetails
                    };
                } else if (request.intent === "CITIZEN_ACTIVITIES") {
                    part = {
                        intent: request.intent,
                        factTypes: ["citizenActivityDetails"],
                        text: chatbotEngine.facts.citizenActivityDetails
                    };
                } else if (request.intent === "ELIGIBILITY") {
                    const grade = request.grade;
                    const tracks = { "6": "Homi Bhabha Explorer", "7": "Ramanujan Explorer", "8": "Bose Explorer", "9": "Raman Explorer" };
                    const track = tracks[grade];
                    if (request.programme === "Laboratory Training Programme") {
                        part = {
                            intent: request.intent,
                            factTypes: ["publishedEligibility"],
                            text: "The Laboratory Training Programme is open to students entering Grades 6, 7, or 8, who may continue through Grade 9. Admission is merit-based through an entrance exam."
                        };
                    } else if (track) {
                        part = {
                            intent: request.intent,
                            factTypes: ["publishedEligibility", "programmeDetails"],
                            text: "Grade " + grade + " is listed for PRSSE’s " + track +
                                " Programme. The Laboratory Training Programme also accepts students entering Grades 6, 7, or 8, who may continue through Grade 9." +
                                (grade === "6"
                                    ? " Homi Bhabha Explorer entry is through an entrance exam; check the latest notice for current intake details."
                                    : " Check the latest programme notice for current intake requirements.")
                        };
                    } else {
                        part = {
                            intent: request.intent,
                            factTypes: ["publishedEligibility"],
                            text: "Eligibility depends on the programme. The Laboratory Training Programme accepts students entering Grades 6, 7, or 8, who may continue through Grade 9, with merit-based admission through an entrance exam. PRSSE also lists grade-specific Explorer programmes for Grades 6–9; check the current programme notice for the exact intake requirements."
                        };
                    }
                } else if (request.intent === "SESSION_SCHEDULE") {
                    let schedule = null;
                    if (request.programme === "Laboratory Training Programme") {
                        schedule = chatbotEngine.facts.laboratoryTrainingSchedule;
                    } else if (request.programme === "Laboratory Exposure Programme") {
                        schedule = chatbotEngine.facts.laboratoryExposureSchedule;
                    } else if (request.grade && chatbotEngine.facts.explorerSchedules[request.grade]) {
                        const explorer = chatbotEngine.facts.explorerSchedules[request.grade];
                        const lab = ["6", "7", "8", "9"].includes(request.grade)
                            ? " The Laboratory Training Programme is a separate option, with 35–40 two-hour sessions per year, one session each week."
                            : "";
                        schedule = explorer + lab;
                    }
                    if (schedule) {
                        part = {
                            intent: request.intent,
                            factTypes: ["sessionSchedule"],
                            text: schedule
                        };
                    }
                }
                if (part) parts.push(part);
            });

            if (!parts.length) return null;
            const responseText = parts.map(function (part, index) {
                const request = requests[index];
                const previousRequest = requests[index - 1];
                if (index > 0 && previousRequest.intent === "LOCATION" && request.intent === "PHONE_NUMBER") {
                    return "If you’d like to speak with someone before visiting, you can call PRSSE at " +
                        chatbotEngine.facts.phoneNumber + ".";
                }
                if (index > 0 && previousRequest.intent === "PHONE_NUMBER" && request.intent === "EMAIL_ADDRESS") {
                    return "You can also email PRSSE at " + chatbotEngine.facts.emailAddress + ".";
                }
                return part.text;
            }).join("\n\n");
            return {
                parts: parts,
                text: responseText,
                primaryFactTypes: parts.reduce(function (all, part) {
                    return all.concat(part.factTypes);
                }, []),
                supplementaryFactTypes: [],
                sourceTitle: requests.some(function (request) {
                    return request.intent === "PROGRAMME_DETAILS" || request.intent === "ELIGIBILITY";
                }) ? "Student programmes" : "Contact PRSSE"
            };
        },
        respond: function (query, context) {
            const nextContext = Object.assign({
                lastPrimaryIntent: null,
                lastPrimaryFact: null,
                activeTopic: null,
                grade: null,
                programme: null
            }, context || {});
            const questionState = this.classifyQuestion(query, nextContext);
            if (questionState.state === "AMBIGUOUS") {
                return {
                    handled: true,
                    answer: {
                        text: this.composeClarification(nextContext, query),
                        sources: []
                    },
                    context: nextContext,
                    questionState: questionState
                };
            }
            if (questionState.state === "UNKNOWN_INFORMATION") {
                return {
                    handled: true,
                    answer: {
                        text: "I can’t find verified PRSSE information about that programme or topic. If you share its exact name or a related notice, I can check the published details.",
                        sources: [{ title: "Contact PRSSE", url: "contact.html" }]
                    },
                    context: nextContext,
                    questionState: questionState
                };
            }
            if (questionState.state === "CONTEXT_RESOLVABLE") {
                const contextualText = this.composeContextualAnswer(query, nextContext);
                if (contextualText) {
                    const contextSources = (nextContext.lastTopic && nextContext.lastTopic.sources) || [];
                    return {
                        handled: true,
                        answer: {
                            text: contextualText,
                            sources: contextSources
                        },
                        context: nextContext,
                        questionState: questionState
                    };
                }
                return {
                    handled: true,
                    answer: { text: this.composeClarification(nextContext, query), sources: [] },
                    context: nextContext,
                    questionState: Object.assign({}, questionState, {
                        state: "AMBIGUOUS",
                        reason: "contextual-answer-unavailable"
                    })
                };
            }
            if (questionState.expansionRequest) {
                const expansionText = this.composeContextualAnswer(query, nextContext);
                return {
                    handled: true,
                    answer: {
                        text: expansionText || "I don’t have further verified details on that topic.",
                        sources: (nextContext.lastTopic && nextContext.lastTopic.sources) || []
                    },
                    context: nextContext,
                    questionState: questionState
                };
            }
            const requests = this.resolveIntents(query, nextContext);
            if (!requests.length) {
                return { handled: false, context: nextContext, questionState: questionState };
            }
            const scheduleRequest = requests.find(function (request) {
                return request.intent === "SESSION_SCHEDULE";
            });
            if (scheduleRequest && !scheduleRequest.programme && !scheduleRequest.grade) {
                return {
                    handled: true,
                    answer: {
                        text: "Which programme’s session schedule would you like? PRSSE’s Laboratory Training and Laboratory Exposure programmes have different schedules.",
                        sources: [{ title: "Programme Overview", url: "programs.html" }]
                    },
                    context: nextContext,
                    questionState: Object.assign({}, questionState, {
                        state: "AMBIGUOUS",
                        reason: "programme-required-for-schedule"
                    })
                };
            }
            const startRequest = requests.find(function (request) {
                return request.intent === "PROGRAMME_START";
            });
            if (startRequest) {
                const page = nextContext.currentPage || {};
                const topic = startRequest.programme ||
                    (nextContext.lastTopic && nextContext.lastTopic.title) ||
                    (page.kind === "detail" && page.heading);
                if (!topic || /^(?:(?:programme|program)s?(?: overview)?|home|about prsse)$/i.test(topic.trim())) {
                    return {
                        handled: true,
                        answer: {
                            text: "Which programme or event are you asking about? Start dates vary, and I want to check the right notice.",
                            sources: []
                        },
                        context: nextContext,
                        questionState: Object.assign({}, questionState, {
                            state: "AMBIGUOUS",
                            reason: "programme-or-event-required-for-start-date"
                        })
                    };
                }
                return { handled: false, context: nextContext, questionState: questionState };
            }
            if (requests.some(function (request) { return request.intent === "DEADLINE"; })) {
                const hasNamedEvent = /\b(science fair|summer camp|workshop|competition|teacher training)\b/i.test(query);
                const pageEvidence = nextContext.currentPage && nextContext.currentPage.kind === "detail"
                    ? nextContext.currentPage.evidence || []
                    : [];
                const contextualEvidence = nextContext.lastEvidence && nextContext.lastEvidence.length
                    ? nextContext.lastEvidence
                    : pageEvidence;
                const matchingEvidence = contextualEvidence.find(function (entry) {
                    return /\b(deadline|last date|submi\w*|closing date)\b/i.test(entry.text || "");
                });
                const hasEventContext = Boolean(matchingEvidence);
                if (!hasNamedEvent && !hasEventContext) {
                    return {
                        handled: true,
                        answer: {
                            text: "Which programme, event, or application are you asking about? Deadlines vary, and I don’t want to give you a date for the wrong activity.",
                            sources: []
                        },
                        context: nextContext,
                        questionState: Object.assign({}, questionState, {
                            state: "AMBIGUOUS",
                            reason: "activity-required-for-deadline"
                        })
                    };
                }
                if (!hasNamedEvent && matchingEvidence) {
                    const deadlineAnswer = this.composeDeadlineAnswer(matchingEvidence);
                    return {
                        handled: true,
                        answer: {
                            text: deadlineAnswer,
                            sources: (nextContext.lastTopic && nextContext.lastTopic.sources) ||
                                [{ title: matchingEvidence.heading || matchingEvidence.title, url: matchingEvidence.url }]
                        },
                        context: nextContext,
                        questionState: questionState
                    };
                }
                return { handled: false, context: nextContext, questionState: questionState };
            }
            const asksAboutLab = /\b(lab|laboratory|experiment|experiments)\b/.test(this.normalize(query));
            const asksForProgrammeList = /\b(programmes?|programs?|options|available)\b/.test(this.normalize(query)) &&
                /\b(list|which|what are|available)\b/.test(this.normalize(query));
            if (asksAboutLab && requests.length === 1 && !asksForProgrammeList &&
                requests.some(function (request) { return request.intent === "PROGRAMME_DETAILS"; })) {
                return { handled: false, context: nextContext, questionState: questionState };
            }
            const nonContactTopics = requests.filter(function (request) {
                return !["LOCATION", "PHONE_NUMBER", "EMAIL_ADDRESS", "OPENING_HOURS", "CONTACT_INFORMATION"].includes(request.intent);
            });

            if (nonContactTopics.length && !requests.some(function (request) {
                return request.intent === "LOCATION" || request.intent === "PHONE_NUMBER" ||
                    request.intent === "EMAIL_ADDRESS" || request.intent === "OPENING_HOURS" ||
                    request.intent === "CONTACT_INFORMATION";
            })) {
                nextContext.lastPrimaryIntent = nonContactTopics[nonContactTopics.length - 1].intent;
                nextContext.lastPrimaryFact = null;
                nextContext.activeTopic = nextContext.lastPrimaryIntent;
                if (nonContactTopics[0].grade) nextContext.grade = nonContactTopics[0].grade;
                if (nonContactTopics[0].programme) nextContext.programme = nonContactTopics[0].programme;
                const answer = this.composePolicyAnswer(nonContactTopics, nextContext);
                if (answer && this.validatePolicyAnswer(answer, nonContactTopics)) {
                    answer.sources = this.sourcesForRequests(nonContactTopics);
                    return { handled: true, answer: answer, context: nextContext, questionState: questionState };
                }
                return { handled: false, context: nextContext, questionState: questionState };
            }

            const composed = this.composePolicyAnswer(requests, nextContext);
            if (!composed || !this.validatePolicyAnswer(composed, requests)) {
                return {
                    handled: true,
                    answer: {
                        text: "I couldn’t verify the exact detail you asked for from the published PRSSE information. Could you clarify which programme or detail you mean?",
                        sources: [{ title: "Contact PRSSE", url: "contact.html" }]
                    },
                    context: nextContext,
                    questionState: questionState
                };
            }

            nextContext.lastPrimaryIntent = requests[requests.length - 1].intent;
            nextContext.lastPrimaryFact = requests[requests.length - 1].intent;
            nextContext.activeTopic = nextContext.lastPrimaryIntent;
            return {
                handled: true,
                answer: {
                    text: composed.text,
                    sources: this.sourcesForRequests(requests)
                },
                context: nextContext,
                questionState: questionState
            };
        },
        normalize: function (value) {
            const normalized = String(value || "")
                .toLowerCase()
                .normalize("NFKD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/\bke baare mein\b/g, "about")
                .replace(/\b(batao|batayein|bataiye)\b/g, "tell")
                .replace(/\bkya hai\b/g, "what is")
                .replace(/\b(amt|ammount|fee structure|charges?)\b/g, "fee")
                .replace(/\b(admission|admissions|admission process)\b/g, "register")
                .replace(/\b(kid|son|daughter|child|children)\b/g, "student")
                .replace(/\b(registeration|registrtion|rejistration|enrolment|enrollment)\b/g, "registration")
                .replace(/\b(laboratary|laborotary|labrotary|labratory)\b/g, "laboratory")
                .replace(/\b(math|maths)\b/g, "mathematics")
                .replace(/\b(sixth|6th)\b/g, "grade 6")
                .replace(/\b(seventh|7th)\b/g, "grade 7")
                .replace(/\b(eighth|8th)\b/g, "grade 8")
                .replace(/\b(ninth|9th)\b/g, "grade 9")
                .replace(/\b(tenth|10th)\b/g, "grade 10")
                .replace(/\b(class|std|standard)\b/g, "grade")
                .replace(/\bgrade\s+grade\s+/g, "grade ")
                .replace(/\bgrade\s+(5|6|7|8|9|10)\s+grade\b/g, "grade $1")
                .replace(/[?!.,;:]+/g, " ")
                .replace(/\s+/g, " ")
                .trim();
            return correctKnownKeywordTypos(normalized)
                .replace(/\bltp\b/g, "laboratory training programme");
        },
        detectIntents: function (query) {
            const text = this.normalize(query);
            const intents = [];
            const rules = [
                ["GENERAL_INFORMATION", /\b(what is prsse|about prsse|mission)\b/],
                ["STUDENT_ELIGIBILITY", /\b(student|eligible|eligibility|grade|class|study|studying)\b/],
                ["TEACHER_PROGRAMMES", /\b(teacher|teachers|educator|educators)\b/],
                ["CITIZEN_ACTIVITIES", /\b(citizen|citizens|community|family|families|parent|parents)\b/],
                ["ADMISSION_PROCESS", /\b(admission|admissions|register|registration|join|enrol|enroll|apply|entrance|exam)\b/],
                ["FEES", /\b(fee|fees|cost|price|charges|paid|payment|amount|rupees|rs)\b/],
                ["PROGRAMME_SCHEDULE", /\b(schedule|duration|session|sessions|how often|timetable)\b/],
                ["OPENING_HOURS", /\b(hours|timings|open|opening)\b/],
                ["LOCATION", /\b(location|address|where is|located|situated|near)\b/],
                ["CONTACT_INFORMATION", /\b(contact|phone|email|call|reach)\b/],
                ["OPENING_HOURS", /\b(hours|opening|open|visit|visiting|when can i come)\b/],
                ["EVENTS_AND_ANNOUNCEMENTS", /\b(event|events|webinar|competition|announcement|announcements|notice|notices)\b/],
                ["LAB_ACTIVITIES", /\b(laboratory|lab|experiment|experiments|practical)\b/],
                ["BENEFITS_AND_PURPOSE", /\b(benefit|benefits|why|purpose|learn|learning|good for|useful)\b/],
                ["COMPLAINT_OR_PROBLEM", /\b(problem|issue|wrong|not working|difficult|frustrat|complaint)\b/]
            ];
            rules.forEach(function (rule) {
                if (rule[1].test(text)) intents.push(rule[0]);
            });
            if (!intents.length) intents.push("UNKNOWN");
            return intents.filter(function (intent, index) {
                return intents.indexOf(intent) === index;
            });
        },
        extractEntities: function (query) {
            const text = this.normalize(query);
            const gradeMatch = text.match(/\b(?:grade|class)\s*(5|6|7|8|9|10)\b|\b(5th|6th|7th|8th|9th|10th)\b/);
            const ageMatch = text.match(/\b(?:aged?|age)\s*(\d{1,2})\b/);
            const programme = programmeAliases.find(function (item) {
                return item.aliases.some(function (alias) {
                    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                    return new RegExp("\\b" + escaped + "\\b").test(text);
                });
            });
            return {
                grade: gradeMatch ? (gradeMatch[1] || gradeMatch[2].replace(/th$/, "")) : null,
                age: ageMatch ? ageMatch[1] : null,
                programme: programme
                    ? (programme.name === "RAISE Teacher Development Programme" ? "RAISE Teacher Development" : programme.name)
                    : null,
                subjects: ["physics", "chemistry", "biology", "mathematics", "astronomy", "electronics", "stem", "diy"]
                    .filter(function (subject) { return new RegExp("\\b" + subject + "\\b").test(text); }),
                role: /\b(teacher|educator)s?\b/.test(text) ? "teacher" :
                    /\b(citizen|parent|community)s?\b/.test(text) ? "citizen" :
                        /\b(student|son|daughter|kid|child|grade|class)\b/.test(text) ? "student" : null
            };
        },
        detectEmotions: function (query) {
            const text = this.normalize(query);
            const cues = [];
            if (/\b(urgent|urgently|today|deadline|asap|right now)\b/.test(text)) cues.push("urgency");
            if (/\b(frustrat|annoy|problem|issue|not working|difficult)\b/.test(text) ||
                /\b(tried|attempted)\s+to\s+contact\b.{0,30}\b(several times|repeatedly|many times)\b/.test(text)) {
                cues.push("frustration");
            }
            if (/\b(confused|don't understand|do not understand|which|help me)\b/.test(text)) cues.push("confusion");
            if (/\b(worried|concern|concerned|is it safe|suitable)\b/.test(text)) cues.push("concern");
            if (/\b(excited|love|great|wonderful|amazing)\b/.test(text) ||
                (/\b(interested|keen|enthusiastic)\b/.test(text) &&
                    !/\b(not|never|no longer)\b.{0,15}\b(interested|keen|enthusiastic)\b/.test(text))) {
                cues.push("excitement");
            }
            if (/\b(wonder|curious|interesting|how|why)\b/.test(text) && !cues.length) cues.push("curiosity");
            if (/^(what about|and what|how much|how often)\b/.test(text)) cues.push("uncertainty");
            return cues;
        },
        analyse: function (query) {
            return {
                normalized: this.normalize(query),
                intents: this.detectIntents(query),
                entities: this.extractEntities(query),
                emotionalCues: this.detectEmotions(query)
            };
        },
        resolveContext: function (query, context) {
            const analysis = this.analyse(query);
            const resolved = {
                grade: analysis.entities.grade || context.grade || null,
                programme: analysis.entities.programme || context.programme || null,
                role: analysis.entities.role || context.role || "student"
            };
            const isFollowUp = /^(what about|and|also|how about|what about the)\b/.test(analysis.normalized);
            if (isFollowUp && !resolved.programme) {
                resolved.needsClarification = true;
            }
            return { analysis: analysis, resolved: resolved };
        }
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = chatbotEngine;
        return;
    }

    if (window.PRSSEChatbotInitialized) {
        return;
    }
    window.PRSSEChatbotInitialized = true;

    const currentScript = document.currentScript;
    if (!currentScript || !currentScript.src) {
        return;
    }
    const diagnosticHook = window.__PRSSE_CHATBOT_TEST_MODE__ === true &&
        typeof window.__PRSSE_CHATBOT_DIAGNOSTIC_HOOK__ === "function"
        ? window.__PRSSE_CHATBOT_DIAGNOSTIC_HOOK__
        : null;

    const siteRoot = new URL("../../", currentScript.src);
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = new URL("../css/chatbot.css", currentScript.src).href;
    document.head.appendChild(stylesheet);

    const pages = [
        "index.html",
        "about.html",
        "programs.html",
        "exploratory.html",
        "indian-scientist.html",
        "top-iit.html",
        "great-minds.html",
        "news_and_media.html",
        "announcements.html",
        "notices.html",
        "events.html",
        "webinars.html",
        "success-stories.html",
        "testimonials.html",
        "contact.html",
        "experimental.html"
    ];

    const stopWords = new Set([
        "a", "an", "and", "are", "as", "at", "be", "can", "do", "for", "from",
        "how", "i", "in", "is", "it", "me", "of", "on", "or", "please", "tell",
        "the", "their", "there", "they", "to", "us", "was", "what", "when",
        "where", "which", "who", "with", "you", "your", "available", "featured",
        "latest", "upcoming", "offer", "offered", "offers", "teach", "teaches",
        "teaching"
    ]);
    const relatedTerms = {
        activities: ["activity", "experiment", "experiments", "hands", "sessions", "workshop", "workshops"],
        admission: ["admissions", "apply", "application", "enrol", "enroll", "enrollment", "enrolment", "entrance", "registration"],
        announcement: ["announcements", "competition", "competitions", "event", "events", "notice", "notices", "register", "registration", "registrations", "workshop", "workshops"],
        astronomy: ["astronomy", "stars", "sky", "space", "telescope"],
        child: ["children", "kid", "kids", "learner", "learners", "pupil", "pupils", "school", "student", "students"],
        children: ["child", "kid", "kids", "learner", "learners", "pupil", "pupils", "school", "student", "students"],
        citizen: ["citizens", "community", "communities", "family", "families", "parent", "parents"],
        contact: ["address", "call", "email", "location", "phone", "reach"],
        fee: ["cost", "fees", "price"],
        kids: ["child", "children", "learner", "learners", "pupil", "pupils", "school", "student", "students"],
        lab: ["laboratories", "laboratory", "labs", "practical", "science"],
        labs: ["laboratories", "laboratory", "lab", "practical", "science"],
        learn: ["education", "learning", "study", "studies", "teach", "teaching", "training"],
        middle: ["class", "classes", "grade", "grades", "school", "student", "students"],
        opportunity: ["activities", "options", "program", "programme", "programmes", "programs", "training"],
        program: ["course", "courses", "programme", "programmes", "programs"],
        scientist: ["scientists", "science", "scientific", "researcher", "researchers"],
        subject: [
            "subjects", "discipline", "disciplines", "field", "fields", "physics",
            "chemistry", "biology", "astronomy", "mathematics", "electronics",
            "design thinking", "diy"
        ],
        student: ["child", "children", "grade", "grades", "learner", "learners", "pupil", "pupils", "school", "students"],
        teacher: ["educator", "educators", "teachers", "teaching"],
        timing: ["hours", "opening", "schedule", "time", "timings"],
        timings: ["hours", "opening", "schedule", "time", "timing"],
        visit: ["excursion", "field", "school", "tour", "visiting", "visits"]
    };

    const knowledge = [];
    let indexedPages = 0;
    let failedPages = 0;

    function cleanText(value) {
        return value.replace(/\s+/g, " ").trim();
    }

    function pageLabel(documentNode, fallback) {
        const heading = documentNode.querySelector("main h1, main .page_title, h1");
        return cleanText(heading ? heading.textContent : fallback);
    }

    function indexDocument(documentNode, url, fallbackTitle) {
        const content = documentNode.querySelector("main, [role='main']") || documentNode.body;
        if (!content) {
            return false;
        }
        const title = pageLabel(documentNode, fallbackTitle);
        const records = chatbotEngine.extractContentRecords(content, title, url);
        Array.prototype.push.apply(knowledge, records);
        return records.length > 0;
    }

    function tokenize(text) {
        return cleanText(text.toLocaleLowerCase())
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .match(/[a-z0-9]+/g) || [];
    }

    function termsFor(text) {
        const understanding = chatbotEngine.understandQuery(text, conversationContext);
        const words = tokenize(normalizeQuestion(text)).filter(function (word) {
            return word.length > 1 && !stopWords.has(word);
        });
        const contextualTerms = understanding.expansionRequest
            ? [
                conversationContext.lastTopic && conversationContext.lastTopic.title,
                conversationContext.lastTopic && conversationContext.lastTopic.informationAttribute
            ].filter(Boolean).join(" ")
            : "";
        const enrichedTerms = words.concat(
            understanding.searchTerms,
            tokenize(understanding.entities.programme || ""),
            tokenize(contextualTerms)
        ).filter(function (word) {
            return word.length > 1 && !stopWords.has(word);
        });
        if (understanding.expansionRequest) {
            const previousAttribute = conversationContext.lastTopic && conversationContext.lastTopic.informationAttribute;
            (attributeSearchTerms[previousAttribute] || []).forEach(function (term) {
                enrichedTerms.push(term);
            });
        }
        const expanded = [];
        enrichedTerms.forEach(function (word) {
            expanded.push(word);
            (relatedTerms[word] || []).forEach(function (variant) {
                expanded.push(variant);
            });
        });
        return Array.from(new Set(expanded));
    }

    function normalizeQuestion(query) {
        const normalized = cleanText(query.toLowerCase())
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\b(amt|ammount|fee structure|charges?)\b/g, "fee")
            .replace(/\b(admission|admissions|admission process)\b/g, "register")
            .replace(/\b(wanna|want to|would like to)\b/g, "want")
            .replace(/\b(kid|son|daughter|child|children)\b/g, "student")
            .replace(/\b(registeration|registrtion|rejistration|enrolment|enrollment)\b/g, "registration")
            .replace(/\b(laboratary|laborotary|labrotary|labratory)\b/g, "laboratory")
            .replace(/\b(address|place|locat(ed|ion)?|situated)\b/g, "location")
            .replace(/\b(ph ?no|phone number|mobile|contact number)\b/g, "phone")
            .replace(/\b(sixth|6th)\b/g, "grade 6")
            .replace(/\b(seventh|7th)\b/g, "grade 7")
            .replace(/\b(eighth|8th)\b/g, "grade 8")
            .replace(/\b(ninth|9th)\b/g, "grade 9")
            .replace(/\b(tenth|10th)\b/g, "grade 10")
            .replace(/\b(math|maths)\b/g, "mathematics")
            .replace(/\b(class|std|standard)\b/g, "grade")
            .replace(/\b(progs?|programmes?|crss?|courses?)\b/g, function (match) {
                return match === "progs" ? "programs" : match;
            })
            .replace(/\b(lab|labs)\b/g, "laboratory")
            .replace(/\b(pics?|photos?|images?)\b/g, "gallery")
            .replace(/\b(hrs?|timing)\b/g, "hours")
            .replace(/\bgrade\s+grade\s+/g, "grade ")
            .replace(/\bgrade\s+(5|6|7|8|9|10)\s+grade\b/g, "grade $1")
            .replace(/[?!.,;:]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        return chatbotEngine.normalize(normalized);
    }

    function understandQuestion(query) {
        const normalized = normalizeQuestion(query);
        const intents = [];
        const addIntent = function (intent, matches) {
            if (matches) intents.push(intent);
        };

        addIntent("GENERAL_INFORMATION", /^what is prsse\b/.test(normalized));
        addIntent("PROGRAMME_DETAILS", /\b(programme|program|course|training|camp|activities|workshop)\b/.test(normalized));
        addIntent("STUDENT_ELIGIBILITY", /\b(student|eligible|eligibility|grade|class|study|studying)\b/.test(normalized));
        addIntent("TEACHER_PROGRAMMES", /\b(teacher|teachers|educator|educators)\b/.test(normalized));
        addIntent("CITIZEN_ACTIVITIES", /\b(citizen|citizens|community|family|families|parent|parents)\b/.test(normalized));
        addIntent("ADMISSION_PROCESS", /\b(admission|admissions|register|registration|join|enrol|enroll|apply|entrance|exam)\b/.test(normalized));
        addIntent("REGISTRATION", /\b(register|registration|form|signup|sign up)\b/.test(normalized));
        addIntent("FEES", /\b(fee|fees|cost|price|charges|paid|payment|amount|rupees|rs)\b/.test(normalized));
        addIntent("PROGRAMME_SCHEDULE", /\b(schedule|duration|session|sessions|frequently|how often|timetable)\b/.test(normalized));
        addIntent("OPENING_HOURS", /\b(hours|timings|open|opening|when can i (?:visit|come)|visiting hours)\b/.test(normalized));
        addIntent("LOCATION", /\b(location|address|where is|located|situated|near)\b/.test(normalized));
        addIntent("CONTACT_INFORMATION", /\b(contact|phone|email|call|reach)\b/.test(normalized));
        addIntent("EVENTS_AND_ANNOUNCEMENTS", /\b(event|events|webinar|competition|announcement|announcements|notice|notices)\b/.test(normalized));
        addIntent("LAB_ACTIVITIES", /\b(laboratory|lab|experiment|experiments|practical)\b/.test(normalized));
        addIntent("FACILITIES", /\b(facility|facilities|equipment|infrastructure|library|resources)\b/.test(normalized));
        addIntent("BENEFITS_AND_PURPOSE", /\b(benefit|benefits|why|purpose|learn|learning|good for|useful)\b/.test(normalized));
        addIntent("SUBJECTS", chatbotEngine.recognizeInformationAttribute(query) === "SUBJECTS");
        addIntent("COMPLAINT_OR_PROBLEM", /\b(problem|issue|wrong|not working|difficult|frustrat|complaint)\b/.test(normalized));
        addIntent("CLARIFICATION", /\b(clarify|means|meaning|which one|do you mean)\b/.test(normalized));
        addIntent("FOLLOW_UP", /\b(it|that|those|fees|cost|timing|schedule)\b/.test(normalized) &&
            /\b(what about|and|also|then|there)\b/.test(normalized));

        const queryUnderstanding = chatbotEngine.understandQuery(query, conversationContext);
        const attributeIntents = {
            SUBJECTS: "SUBJECTS",
            PROGRAMMES: "PROGRAMME_DETAILS",
            ELIGIBILITY: "STUDENT_ELIGIBILITY",
            FEES: "FEES",
            SCHEDULE: "PROGRAMME_SCHEDULE",
            ACTIVITIES: "LAB_ACTIVITIES",
            REGISTRATION: "REGISTRATION",
            FACILITIES: "FACILITIES",
            TEACHERS: "TEACHER_PROGRAMMES",
            CITIZENS: "CITIZEN_ACTIVITIES",
            EVENTS: "EVENTS_AND_ANNOUNCEMENTS",
            LOCATION: "LOCATION",
            CONTACT: "CONTACT_INFORMATION",
            ABOUT: "GENERAL_INFORMATION"
        };
        if (queryUnderstanding.informationAttribute) {
            addIntent(attributeIntents[queryUnderstanding.informationAttribute], true);
        }

        if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening)\b/.test(normalized) &&
            intents.length === 0) {
            intents.push("GENERAL_INFORMATION");
        }
        if (!intents.length) intents.push("UNKNOWN");

        const entities = queryUnderstanding.entities;

        const emotionalCues = chatbotEngine.detectEmotions(query);

        return {
            intent: intents[0],
            intents: intents,
            entities: entities,
            informationAttribute: queryUnderstanding.informationAttribute,
            topic: queryUnderstanding.topic,
            expansionRequest: queryUnderstanding.expansionRequest,
            emotionalCues: emotionalCues,
            askingHow: /\b(how|process|steps|way)\b/.test(normalized),
            askingWho: /\b(who|which student|which grade|eligible)\b/.test(normalized),
            askingWhat: /\b(what|which|tell|describe)\b/.test(normalized),
            askingWhere: /\b(where|location|address|find)\b/.test(normalized),
            askingWhy: /\b(why|benefit|benefits)\b/.test(normalized)
        };
    }

    function addCurrentPage() {
        const currentUrl = new URL(window.location.href);
        const title = document.title || currentUrl.pathname.split("/").pop();
        indexDocument(document, currentUrl.href, title);
    }

    addCurrentPage();

    const indexPromise = Promise.allSettled(pages.map(function (page) {
        const url = new URL(page, siteRoot);
        if (url.pathname === window.location.pathname) {
            return Promise.resolve(null);
        }

        return fetch(url.href, { credentials: "same-origin" }).then(function (response) {
            if (!response.ok) {
                throw new Error("Could not load " + page + " (" + response.status + ")");
            }
            return response.text();
        }).then(function (html) {
            const parsed = new DOMParser().parseFromString(html, "text/html");
            if (indexDocument(parsed, url.href, page)) {
                indexedPages += 1;
            } else {
                throw new Error("No readable page content in " + page);
            }
        });
    })).then(function (results) {
        failedPages = results.filter(function (result) {
            return result.status === "rejected";
        }).length;
    });

    function getCurrentPageContext() {
        const url = new URL(window.location.href);
        const pathname = url.pathname.toLowerCase();
        const pageTitle = pageLabel(document, pathname.split("/").pop());
        const heading = cleanText((document.querySelector("main h1, main .page_title, h1") || {}).textContent || pageTitle);
        const kind = chatbotEngine.pageKindForPathname(pathname, pages);
        return {
            kind: kind,
            title: pageTitle,
            heading: heading,
            url: url.href,
            evidence: []
        };
    }

    const widget = document.createElement("section");
    widget.className = "prsse-chat";
    widget.setAttribute("aria-label", "Ask PRSSE AI assistant");
    widget.innerHTML = [
        '<button class="prsse-chat__launcher" type="button" aria-label="Open Ask PRSSE" aria-expanded="false" aria-controls="prsse-chat-panel">',
        '  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"></path><path d="M19 3v4m-2-2h4M5 16v5m-2.5-2.5h5"></path></svg>',
        '</button>',
        '<div class="prsse-chat__panel" id="prsse-chat-panel" role="dialog" aria-modal="false" aria-labelledby="prsse-chat-title" aria-busy="false" hidden>',
        '  <header class="prsse-chat__header">',
        '<div class="prsse-chat__brand"><span class="prsse-chat__avatar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"></path><path d="M19 3v4m-2-2h4M5 16v5m-2.5-2.5h5"></path></svg></span><div><h2 id="prsse-chat-title">Ask PRSSE</h2><p>Your guide to PRSSE</p></div></div>',
        '    <div class="prsse-chat__header-actions">',
        '      <button class="prsse-chat__clear" type="button" aria-label="Clear chat" title="Clear chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"></path></svg></button>',
        '      <button class="prsse-chat__close" type="button" aria-label="Close chat">×</button>',
        '    </div>',
        '  </header>',
        '  <div class="prsse-chat__status" aria-live="polite">Getting your guide ready…</div>',
        '  <div class="prsse-chat__messages" role="log" aria-live="polite" aria-relevant="additions"></div>',
        '  <div class="prsse-chat__suggestions" aria-label="Suggested questions">',
        '    <p>Try asking</p>',
        '    <div class="prsse-chat__suggestions-list">',
        '      <button type="button">What programmes are available for students?</button>',
        '      <button type="button">What happens in the lab?</button>',
        '      <button type="button">How often are lab sessions?</button>',
        '      <button type="button">Who can join the lab programme?</button>',
        '      <button type="button">What programmes are there for teachers?</button>',
        '      <button type="button">Are there activities for citizens?</button>',
        '      <button type="button">What events are coming up?</button>',
        '      <button type="button">How do I register?</button>',
        '      <button type="button">What are PRSSE’s opening hours?</button>',
        '      <button type="button">Where is PRSSE located?</button>',
        '    </div>',
        '  </div>',
        '  <form class="prsse-chat__form">',
        '    <label class="prsse-chat__sr-only" for="prsse-chat-input">Ask PRSSE a question</label>',
        '    <input id="prsse-chat-input" name="question" type="text" maxlength="500" placeholder="Ask me anything about PRSSE…" autocomplete="off" required>',
        '    <button type="submit" aria-label="Send question"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 8-16 8 3-8zM7 12h13"></path></svg></button>',
        '  </form>',
        '</div>'
    ].join("");
    document.body.appendChild(widget);

    const launcher = widget.querySelector(".prsse-chat__launcher");
    const panel = widget.querySelector(".prsse-chat__panel");
    const closeButton = widget.querySelector(".prsse-chat__close");
    const clearButton = widget.querySelector(".prsse-chat__clear");
    const status = widget.querySelector(".prsse-chat__status");
    const messages = widget.querySelector(".prsse-chat__messages");
    const form = widget.querySelector(".prsse-chat__form");
    const input = widget.querySelector("#prsse-chat-input");
    const submitButton = form.querySelector('button[type="submit"]');
    let panelAnimation;
    let panelOpenFrame;
    let conversationVersion = 0;
    const welcomeMessage = "Hi! I’m Ask PRSSE, your guide to the Science Exploratory. Ask me about our programmes, learning activities, events, or people in science.";
    const conversationContext = {
        programme: null,
        grade: null,
        role: null,
        lastPrimaryIntent: null,
        lastPrimaryFact: null,
        activeTopic: null,
        previousIntents: [],
        unanswered: null,
        lastTopic: null,
        lastAnswer: null,
        lastQuestion: null,
        lastEvidence: [],
        answeredEvidenceTopic: null,
        answeredEvidenceIds: [],
        currentPage: getCurrentPageContext(),
        knownTopics: []
    };
    conversationContext.currentPage.evidence = knowledge.filter(function (entry) {
        return new URL(entry.url).pathname === window.location.pathname;
    }).slice(0, 8);

    function scrollMessages() {
        messages.scrollTop = messages.scrollHeight;
    }

    function setOpen(open) {
        launcher.classList.toggle("is-open", open);
        launcher.setAttribute("aria-expanded", String(open));
        launcher.setAttribute("aria-label", open ? "Close Ask PRSSE" : "Open Ask PRSSE");

        if (open) {
            if (panelAnimation) {
                panelAnimation.onfinish = null;
                panelAnimation.cancel();
                panelAnimation = null;
            }
            if (panelOpenFrame) {
                window.cancelAnimationFrame(panelOpenFrame);
            }
            if (!messages.childElementCount) {
                addMessage(welcomeMessage, "assistant");
            }
            panel.hidden = false;
            panel.inert = false;
            panel.setAttribute("aria-hidden", "false");
            panel.classList.add("is-open");
            panelOpenFrame = window.requestAnimationFrame(function () {
                panelOpenFrame = null;
                panelAnimation = animatePanel(true);
                scrollMessages();
            });
            input.focus();
            return;
        }

        if (panelOpenFrame) {
            window.cancelAnimationFrame(panelOpenFrame);
            panelOpenFrame = null;
        }
        conversationVersion += 1;
        input.value = "";
        input.disabled = false;
        submitButton.disabled = false;
        panel.setAttribute("aria-busy", "false");
        messages.querySelectorAll(".prsse-chat__typing").forEach(function (indicator) {
            indicator.remove();
        });
        updateStatus();
        if (panelAnimation) {
            panelAnimation.onfinish = null;
            panelAnimation.cancel();
            panelAnimation = null;
        }
        panel.classList.remove("is-open");
        panel.inert = true;
        panel.setAttribute("aria-hidden", "true");
        panelAnimation = animatePanel(false);
    }

    function animatePanel(open) {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const animation = panel.animate(
            open
                ? [
                    {
                        clipPath: "inset(88% 0 0 88% round 50%)",
                        opacity: 0,
                        transform: "translateY(var(--chat-genie-offset)) scale(0.08, 0.06) skewY(4deg)",
                        borderRadius: "8px 8px 28px 8px"
                    },
                    {
                        clipPath: "inset(0 round 20px)",
                        opacity: 1,
                        transform: "translateY(0) scale(1) skewY(0)",
                        borderRadius: "20px"
                    }
                ]
                : [
                    {
                        clipPath: "inset(0 round 20px)",
                        opacity: 1,
                        transform: "translateY(0) scale(1) skewY(0)",
                        borderRadius: "20px"
                    },
                    {
                        clipPath: "inset(88% 0 0 88% round 50%)",
                        opacity: 0,
                        transform: "translateY(var(--chat-genie-offset)) scale(0.08, 0.06) skewY(4deg)",
                        borderRadius: "8px 8px 28px 8px"
                    }
                ],
            {
                duration: reducedMotion ? 0 : 620,
                easing: "cubic-bezier(0.7, 0, 0.2, 1)",
                fill: "both"
            }
        );

        animation.onfinish = function () {
            animation.cancel();
            if (panelAnimation === animation) {
                panelAnimation = null;
            }
            if (!open && panel.getAttribute("aria-hidden") === "true") {
                panel.hidden = true;
                // Keep the conversation in memory when the panel is closed.
                // A full page refresh creates a fresh widget and welcome message.
            }
        };
        return animation;
    }

    function clearConversation() {
        conversationVersion += 1;
        conversationContext.programme = null;
        conversationContext.grade = null;
        conversationContext.role = null;
        conversationContext.lastPrimaryIntent = null;
        conversationContext.lastPrimaryFact = null;
        conversationContext.activeTopic = null;
        conversationContext.previousIntents = [];
        conversationContext.unanswered = null;
        conversationContext.lastTopic = null;
        conversationContext.lastAnswer = null;
        conversationContext.lastQuestion = null;
        conversationContext.lastEvidence = [];
        conversationContext.answeredEvidenceTopic = null;
        conversationContext.answeredEvidenceIds = [];
        messages.replaceChildren();
        input.value = "";
        input.disabled = false;
        submitButton.disabled = false;
        panel.setAttribute("aria-busy", "false");
        updateStatus();
        addMessage(welcomeMessage, "assistant");
        input.focus();
    }

    function appendAnswerText(content, text) {
        const parts = text.split(/([.!?])\s+(?=[A-Z0-9])/);
        const sentences = [];
        for (let index = 0; index < parts.length; index += 2) {
            sentences.push(parts[index] + (parts[index + 1] || ""));
        }
        const groups = [];
        let group = "";

        sentences.forEach(function (sentence) {
            const trimmed = sentence.trim();
            if (group && group.length + trimmed.length > 230) {
                groups.push(group);
                group = "";
            }
            group += (group ? " " : "") + trimmed;
        });

        if (group) {
            groups.push(group);
        }

        groups.forEach(function (paragraphText) {
            const paragraph = document.createElement("p");
            paragraph.textContent = paragraphText;
            content.appendChild(paragraph);
        });
    }

    function appendFormattedAnswer(content, text) {
        const blocks = text.trim().split(/\n\s*\n/).filter(Boolean);
        blocks.forEach(function (block) {
            const lines = block.split("\n").map(function (line) {
                return line.trim();
            }).filter(Boolean);
            let list = null;

            lines.forEach(function (line) {
                const itemMatch = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
                if (itemMatch) {
                    if (!list) {
                        list = document.createElement(/^\d+[.)]/.test(line) ? "ol" : "ul");
                        content.appendChild(list);
                    }
                    const item = document.createElement("li");
                    item.textContent = itemMatch[1];
                    list.appendChild(item);
                    return;
                }

                list = null;
                appendAnswerText(content, line);
            });
        });
    }

    function getFollowUpQuestions(question) {
        const normalized = question.toLowerCase();
        if (/\b(teacher|teachers|educator|educators)\b/.test(normalized)) {
            return ["What does the teacher programme include?", "How can teachers participate?"];
        }
        if (/\b(event|events|workshop|workshops|webinar|webinars|competition)\b/.test(normalized)) {
            return ["What events are coming up?", "Where can I find registration details?"];
        }
        if (/\b(lab|laboratory|experiment|experiments)\b/.test(normalized)) {
            return ["What do students do in the lab?", "How often are the sessions?"];
        }
        if (/\b(contact|phone|call|email|address|location|hours|open)\b/.test(normalized)) {
            return ["How can I contact PRSSE?", "What are the opening hours?"];
        }
        if (/\b(program|programme|course|training|student|students|grade|grades|join|register|registration)\b/.test(normalized)) {
            return ["Who can join the programmes?", "How do I register?"];
        }
        return ["What programmes are available for students?", "How do I contact PRSSE?"];
    }

    function addMessage(text, kind, sources, followUps, feedbackQuestion) {
        const message = document.createElement("article");
        message.className = "prsse-chat__message prsse-chat__message--" + kind;
        const content = document.createElement(kind === "assistant" ? "div" : "p");
        if (kind === "assistant") {
            content.className = "prsse-chat__answer";
            appendFormattedAnswer(content, text);
        } else {
            content.textContent = text;
        }
        message.appendChild(content);

        if (sources && sources.length) {
            const links = document.createElement("div");
            links.className = "prsse-chat__sources";
            const linksLabel = document.createElement("span");
            linksLabel.className = "prsse-chat__sources-label";
            linksLabel.textContent = "Explore these pages";
            links.appendChild(linksLabel);
            sources.forEach(function (source) {
                const link = document.createElement("a");
                link.href = source.url;
                link.textContent = "View " + source.title;
                if (source.external) {
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                }
                links.appendChild(link);
            });
            message.appendChild(links);
        }

        if (followUps && followUps.length) {
            const followUpList = document.createElement("div");
            followUpList.className = "prsse-chat__follow-ups";
            const followUpLabel = document.createElement("span");
            followUpLabel.className = "prsse-chat__follow-ups-label";
            followUpLabel.textContent = "You could also ask";
            followUpList.appendChild(followUpLabel);
            followUps.forEach(function (question) {
                const button = document.createElement("button");
                button.className = "prsse-chat__follow-up";
                button.type = "button";
                button.textContent = question;
                followUpList.appendChild(button);
            });
            message.appendChild(followUpList);
        }

        if (feedbackQuestion) {
            const feedback = document.createElement("a");
            feedback.className = "prsse-chat__feedback";
            feedback.href = "mailto:prsscienceexploratory@gmail.com?subject=" +
                encodeURIComponent("Feedback on Ask PRSSE answer") +
                "&body=" + encodeURIComponent(
                    "I found this Ask PRSSE answer unhelpful.\n\nMy question: " +
                    feedbackQuestion +
                    "\n\nWhat could be improved? "
                );
            feedback.textContent = "Was this answer unhelpful? Let us know";
            message.appendChild(feedback);
        }

        messages.appendChild(message);
        scrollMessages();
    }

    function updateStatus() {
        if (failedPages > 0) {
            status.textContent = "Online · Some PRSSE pages may be unavailable";
        } else {
            status.textContent = "Online · Ready to help";
        }
    }

    function showTypingIndicator() {
        const indicator = document.createElement("article");
        indicator.className = "prsse-chat__message prsse-chat__message--assistant prsse-chat__typing";
        indicator.setAttribute("aria-label", "Ask PRSSE is thinking");
        indicator.innerHTML = '<span class="prsse-chat__typing-label">Typing</span><span class="prsse-chat__typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
        messages.appendChild(indicator);
        scrollMessages();
        return indicator;
    }

    function wait(milliseconds) {
        return new Promise(function (resolve) {
            window.setTimeout(resolve, milliseconds);
        });
    }

    function isGreeting(query) {
        return /^(hi|hello|hey|good morning|good afternoon|good evening|namaste)[!. ]*$/i.test(query.trim());
    }

    function updateConversationContext(understanding) {
        const intents = chatbotEngine.resolveIntents(understanding.normalized, conversationContext);
        const nextIntent = intents.length ? intents[intents.length - 1].intent : null;
        if (nextIntent && conversationContext.activeTopic &&
            nextIntent !== conversationContext.activeTopic &&
            !["PHONE_NUMBER", "EMAIL_ADDRESS", "OPENING_HOURS", "LOCATION", "CONTACT_INFORMATION"].includes(nextIntent)) {
            conversationContext.lastPrimaryFact = null;
            conversationContext.lastPrimaryIntent = null;
        }
        const contextAttributes = ["SUBJECTS", "FEES", "ELIGIBILITY", "SCHEDULE", "REGISTRATION"];
        if (understanding.informationAttribute &&
            !contextAttributes.includes(understanding.informationAttribute) &&
            !understanding.entities.programme &&
            !understanding.expansionRequest) {
            conversationContext.programme = null;
            conversationContext.grade = null;
            conversationContext.answeredEvidenceTopic = null;
            conversationContext.answeredEvidenceIds = [];
        }
        if (understanding.entities.grade) {
            conversationContext.grade = understanding.entities.grade;
        }
        if (understanding.entities.programme) {
            conversationContext.programme = understanding.entities.programme;
        }
        if (understanding.entities.role) {
            conversationContext.role = understanding.entities.role;
        }
        if (nextIntent) {
            conversationContext.activeTopic = nextIntent;
            if (["LOCATION", "PHONE_NUMBER", "EMAIL_ADDRESS", "OPENING_HOURS", "CONTACT_INFORMATION"].includes(nextIntent)) {
                conversationContext.lastPrimaryFact = nextIntent;
                conversationContext.lastPrimaryIntent = nextIntent;
            }
        }
        conversationContext.previousIntents = understanding.intents.slice(0, 4);
    }

    function rememberAnswer(query, answer, entries) {
        const answerSources = (answer.sources || []).map(function (source) {
            return new URL(source.url, siteRoot).href;
        });
        const sourceEntries = entries && entries.length
            ? entries
            : knowledge.filter(function (entry) {
                return answerSources.includes(entry.url);
            });
        const queryTerms = termsFor(query);
        const understanding = understandQuestion(query);
        const evidence = entries && entries.length
            ? entries
            : sourceEntries.map(function (entry) {
                return scoreEntry(entry, queryTerms, normalizeQuestion(query), understanding);
            }).filter(function (result) {
                return result.matched > 0;
            }).sort(function (left, right) {
                return right.score - left.score || right.matched - left.matched;
            }).slice(0, 4).map(function (result) {
                return result.entry;
            });
        const classification = chatbotEngine.classifyQuestion(query, conversationContext);
        const previousTopic = conversationContext.lastTopic || {};
        const evidenceTopic = understanding.entities.programme ||
            (classification.expansionRequest
                ? previousTopic.programme || previousTopic.informationAttribute || previousTopic.title
                : classification.informationAttribute || classification.intent);
        const priorEvidenceIds = conversationContext.answeredEvidenceTopic === evidenceTopic
            ? conversationContext.answeredEvidenceIds || []
            : [];
        const currentEvidenceIds = evidence.map(function (entry) { return entry.id; }).filter(Boolean);
        conversationContext.lastQuestion = query;
        conversationContext.lastAnswer = answer.text;
        conversationContext.lastEvidence = evidence.map(function (entry) {
            return {
                id: entry.id || null,
                sectionId: entry.sectionId || null,
                title: entry.title,
                heading: entry.heading,
                kind: entry.kind || null,
                text: entry.text,
                url: entry.url
            };
        });
        conversationContext.lastTopic = {
            intent: classification.intent || conversationContext.activeTopic,
            informationAttribute: classification.informationAttribute ||
                chatbotEngine.recognizeInformationAttribute(query),
            programme: understanding.entities.programme ||
                (classification.expansionRequest ? previousTopic.programme : null) ||
                conversationContext.programme || null,
            title: (evidence[0] && (evidence[0].heading || evidence[0].title)) || query,
            sources: (answer.sources || []).map(function (source) {
                return { title: source.title, url: source.url };
            })
        };
        conversationContext.answeredEvidenceTopic = evidenceTopic;
        conversationContext.answeredEvidenceIds = Array.from(new Set(priorEvidenceIds.concat(currentEvidenceIds)));
        conversationContext.knownTopics = Array.from(new Set(knowledge.map(function (entry) {
            return entry.heading;
        })));
    }

    function getGradeSubjectAnswer(query) {
        const normalized = normalizeQuestion(query);
        if (/\b(register|registration|admission|join|apply|entrance|exam|fee|fees|cost|time|timing|schedule|contact|phone|email|address|location|located|where|near|directions|open|hours|visiting)\b/.test(normalized)) {
            return null;
        }
        const gradeMatch = normalized.match(/\bgrade\s*([5-9]|10)\b/);
        const grade = gradeMatch ? gradeMatch[1] : (conversationContext.grade || null);

        const subjectNames = [
            { key: "physics", label: "Physics" },
            { key: "chemistry", label: "Chemistry" },
            { key: "biology", label: "Biology" },
            { key: "mathematics", label: "Mathematics" },
            { key: "astronomy", label: "Astronomy" },
            { key: "electronics", label: "Electronics" },
            { key: "diy", label: "STEM and DIY" }
        ];
        const subjects = subjectNames.filter(function (subject) {
            return new RegExp("\\b" + subject.key + "\\b", "i").test(normalized);
        }).map(function (subject) {
            return subject.label;
        });

        if (!grade && !subjects.length) {
            return null;
        }

        let text;
        if (grade === "6") {
            text = subjects.length
                ? "For Grade 6, PRSSE’s Homi Bhabha Explorer track includes " + subjects.join(" and ") + " through theory, practical experiments, guided research, and scientific questioning. The subject focus is adapted to this age group and also connects with the Homi Bhabha competition pathway."
                : "A Grade 6 learner is most likely to fit the Homi Bhabha Explorer Programme, with hands-on learning in science concepts, experiments, scientific reasoning, and competition preparation.";
        } else if (grade === "7") {
            text = subjects.length
                ? "In Grade 7, the Ramanujan Explorer Programme combines " + subjects.join(" and ") + " with problem-solving and laboratory experience. Mathematics is a central weekly focus, while science activities show how concepts work in measurements and real experiments."
                : "For Grade 7, the Ramanujan Explorer Programme is a strong fit. It gives mathematically curious students challenging problems together with weekly integrated laboratory work.";
        } else if (grade === "8") {
            text = subjects.length
                ? "Grade 8 students can explore " + subjects.join(" and ") + " in the Bose Explorer Programme, with Physics, Chemistry, Biology, practical work, mini research, and reasoning beyond the textbook."
                : "The Bose Explorer Programme is designed for Grade 8 students. It builds Physics, Chemistry, and Biology understanding through experiments, multi-step reasoning, and preparation for Junior Science Olympiad pathways.";
        } else if (grade === "9") {
            text = subjects.length
                ? "The Raman Explorer Programme for Grade 9 includes advanced " + subjects.join(" and ") + " learning through practical work and guided mini-research. Students plan investigations, collect evidence, and present findings."
                : "Grade 9 students can join the Raman Explorer Programme. It offers advanced Physics, Chemistry, Biology, Electronics, and Mathematics, along with mini-research projects and Olympiad-oriented preparation.";
        } else if (grade === "10") {
            text = subjects.length
                ? "For Grade 10, PRSSE’s summer crash course can support revision and preparation in " + subjects.join(" and ") + ". It is best to contact the team for the exact batch and current subject schedule."
                : "For Grade 10, PRSSE offers a Summer Crash Course focused on important concepts and exam preparation. Please contact PRSSE for the current batch dates and subject coverage.";
        } else if (subjects.length) {
            text = "PRSSE connects " + subjects.join(", ") + " with hands-on learning. Core laboratory activities generally include Physics, Chemistry, and Biology, while Mathematics, Electronics, Astronomy, STEM, and DIY appear across specific programmes and grade levels.";
        } else {
            text = "PRSSE activities for Grades 5–10 include hands-on Physics, Chemistry, Biology, and STEM/DIY stations mapped to school concepts. Younger school visits are different from the year-long or Explorer programmes, so telling me your child’s grade will help me suggest the closest fit.";
        }

        return {
            text: text,
            sources: [{ title: "Student and Grade programmes", url: new URL("programs.html", siteRoot).href }]
        };
    }

    function getDirectAnswer(query) {
        const normalized = normalizeQuestion(query);
        const asksPrograms = /\bprogram(?:me)?s?\b|\bcourse\b|\btraining\b|\bcamp\b|\bopportunit(?:y|ies)\b|\bofferings?\b|\boptions?\b|\bactivities\b|\bjoin\b/.test(normalized);
        const asksAboutStudents = /\b(student|students|child|children|kid|kids|grade|grades|class|classes|school|teen|teens|middle school)\b/.test(normalized);

        if (isGreeting(query)) {
            return {
                text: "Hello and welcome! I’d be happy to help you explore PRSSE. Would you like to know about our programmes, a laboratory session, upcoming events, or how to get in touch?",
                sources: []
            };
        }

        const contactFactAnswer = chatbotEngine.composeContactAnswer(query, conversationContext);
        const contactIntents = new Set(["LOCATION", "CONTACT_INFORMATION", "OPENING_HOURS"]);
        const hasOtherIntent = understandQuestion(query).intents.some(function (intent) {
            return !contactIntents.has(intent);
        });
        if (contactFactAnswer && !hasOtherIntent) {
            return {
                text: adaptResponseTone(contactFactAnswer.text, understandQuestion(query).emotionalCues, query),
                sources: [{ title: contactFactAnswer.sourceTitle, url: new URL("contact.html", siteRoot).href }]
            };
        }

        if (chatbotEngine.recognizeInformationAttribute(query) === "SUBJECTS") {
            return null;
        }

        if (/\b(fee|fees|cost|price|charges?|paid|payment|amount|rupees|rs)\b/.test(normalized)) {
            const programmeContext = conversationContext.programme
                ? " for the " + conversationContext.programme
                : "";
            return {
                text: "Fee details" + programmeContext + " vary by batch and the current admission cycle, so I cannot confidently name an amount from the published website. The quickest way to get an accurate figure is to call or email the PRSSE team and mention the programme you are interested in.",
                sources: [
                    { title: "Announcements", url: new URL("announcements.html", siteRoot).href },
                    { title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }
                ]
            };
        }

        const gradeSubjectAnswer = getGradeSubjectAnswer(query);
        if (gradeSubjectAnswer) {
            return gradeSubjectAnswer;
        }

        if (/\b(lab|labs|laboratory|laboratories)\b/.test(normalized) && /\b(register|registration|admission|admissions|apply|enrol|enroll)\b/.test(normalized)) {
            return {
                text: "The Announcements page lists a registration form for SEELAB. For admission to the year-long Laboratory Training Programme, please confirm the current intake and application process with PRSSE, as dates and forms can change.",
                sources: [
                    { title: "SEELAB registration", url: "https://forms.gle/rRKuNcBMwsPsfGzp8", external: true },
                    { title: "Announcements", url: new URL("announcements.html", siteRoot).href },
                    { title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }
                ]
            };
        }

        if (/\b(lab|labs|laboratory|laboratories)\b/.test(normalized) && /\b(entrance|exam|examination|admission|notification|when|date)\b/.test(normalized)) {
            return {
                text: "The Programme page describes merit-based entry to the year-long Laboratory Training Programme, with the entrance exam typically held in April and notification in February. Please check the latest announcements or contact PRSSE to confirm dates for the current intake.",
                sources: [
                    { title: "Laboratory Training Programme", url: new URL("programs.html", siteRoot).href },
                    { title: "Announcements", url: new URL("announcements.html", siteRoot).href },
                    { title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }
                ]
            };
        }

        if (/\b(lab|labs|laboratory|laboratories)\b/.test(normalized) && /\b(timing|timings|time|hours|duration|long|often|frequently|sessions|schedule)\b/.test(normalized)) {
            return {
                text: "The year-long Laboratory Training Programme runs for 35–40 sessions a year, with a two-hour session each week. The monthly Laboratory Exposure Programme for Grades 6–8 has about 10 extended sessions a year, roughly six hours once a month. For current visit or batch schedules, please check with PRSSE.",
                sources: [{ title: "Laboratory programmes", url: new URL("programs.html", siteRoot).href }]
            };
        }

        if (/\b(lab|labs|laboratory|laboratories|experiment|experiments)\b/.test(normalized)) {
            return {
                text: "PRSSE’s lab programmes are designed for students to learn by doing. In the year-long Laboratory Training Programme, students entering Grades 6–8 can continue up to Grade 9, with 35–40 sessions a year (two hours weekly). They carry out experiments, record and analyse data, and discuss what they observe across Physics, Chemistry, Biology, Mathematics, Electronics, and DIY. The programme also builds experimental design, critical thinking, teamwork, creativity, and science communication.",
                sources: [{ title: "Laboratory Training Programme", url: new URL("programs.html", siteRoot).href }]
            };
        }

        if (/\b(announcement|announcements|register|registration|registrations|apply|application|online registration|upcoming|latest event|competition)\b/.test(normalized)) {
            const registrationAnswer = chatbotEngine.composeRegistrationAnswer();
            return {
                text: registrationAnswer.text,
                sources: registrationAnswer.sources.map(function (source) {
                    if (source.external) return source;
                    return { title: source.title, url: new URL(source.url, siteRoot).href };
                })
            };
        }

        if (/\b(deadline|last date|due date|closing date|submission date|when is the last)\b/.test(normalized)) {
            return null;
        }

        if (/\b(when|date|schedule|admission|admissions|enrol|enrolment|enroll|enrollment|registration|register|fee|fees|cost|price|seat|seats|capacity)\b/.test(normalized)) {
            return {
                text: "Dates, fees, deadlines, and seat availability can change, and some date-specific PRSSE notices may have passed. I can’t confirm a current schedule from those listings. Please check the latest Announcements and Notices or contact PRSSE at +91 72498 11866 or prsscienceexploratory@gmail.com.",
                sources: [
                    { title: "Announcements", url: new URL("announcements.html", siteRoot).href },
                    { title: "Notices", url: new URL("notices.html", siteRoot).href },
                    { title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }
                ]
            };
        }

        if (/\b(citizen|citizens|community|family|families|parent|parents)\b/.test(normalized)) {
            return {
                text: "PRSSE’s Citizen Science Programme offers interactive workshops and hands-on activities for families and communities, including environmental observations and community projects.",
                sources: [{ title: "Citizens’ programmes", url: new URL("programs.html", siteRoot).href }]
            };
        }

        if (asksAboutStudents && (asksPrograms || /\b(what|which|learn|study|suitable|good for|available|can|could)\b/.test(normalized))) {
            return {
                text: "Student options listed on the PRSSE Programme Overview include year-long Laboratory Training (Grades 6–9), Laboratory Exposure (Grades 6–8), advanced Explorer batches, summer camps, and a Grade 10 Summer Crash Course. The Explorer batches include Homi Bhabha, Ramanujan, Bose, and Raman programmes. Check the programme page or contact PRSSE for current admission dates and availability.",
                sources: [{ title: "Student programmes", url: new URL("programs.html", siteRoot).href }]
            };
        }

        if (asksPrograms && /\b(teacher|teachers|educator|educators)\b/.test(normalized)) {
            return {
                text: "PRSSE lists the NEP 2020-aligned RAISE Teacher Development Programme, teacher induction, and one-day teacher upskilling programmes. These focus on inquiry-based teaching, practical experiments, teaching aids, and classroom methods.",
                sources: [{ title: "Teacher programmes", url: new URL("programs.html", siteRoot).href }]
            };
        }

        if (asksPrograms) {
            return {
                text: "PRSSE’s programme page groups activities for students, teachers, and citizens. It includes year-long laboratory learning, advanced Explorer batches, summer courses and camps, teacher development, and citizen science workshops.",
                sources: [{ title: "Programme Overview", url: new URL("programs.html", siteRoot).href }]
            };
        }

        if (/\b(events?|happenings?)\b/.test(normalized)) {
            return {
                text: "The PRSSE Events and Announcements pages cover science activities, workshops, webinars, competitions, school and college visits, and programme updates. For dated listings and registration details, check the latest Announcements and Notices pages.",
                sources: [
                    { title: "Events", url: new URL("events.html", siteRoot).href },
                    { title: "Announcements", url: new URL("announcements.html", siteRoot).href },
                    { title: "Notices", url: new URL("notices.html", siteRoot).href }
                ]
            };
        }

        const overviewAnswer = chatbotEngine.composeOverviewAnswer(query);
        if (overviewAnswer) {
            return {
                text: overviewAnswer,
                sources: [{ title: "About PRSSE", url: new URL("about.html", siteRoot).href }]
            };
        }

        return null;
    }

    function scoreEntry(entry, queryTerms, normalizedQuery, understanding) {
        const searchable = (entry.title + " " + entry.heading + " " + entry.text).toLowerCase();
        const words = new Set(tokenize(searchable));
        let score = 0;
        let matched = 0;
        const requestedFacts = chatbotEngine.classifyPrimaryFacts(normalizedQuery, conversationContext);
        const factTypes = chatbotEngine.classifyEntryFactTypes(entry);

        factTypes.forEach(function (factType) {
            const relevance = chatbotEngine.scoreFactRelevance(
                factType,
                requestedFacts,
                Boolean(conversationContext.programme && searchable.includes(conversationContext.programme.toLowerCase()))
            );
            score += relevance.score;
        });

        queryTerms.forEach(function (term) {
            const variants = relatedTerms[term] || [];
            const candidates = [term].concat(variants);
            const matchedTerm = candidates.find(function (candidate) {
                return words.has(candidate);
            });
            const partial = !matchedTerm && term.length >= 5 && Array.from(words).some(function (word) {
                return word.startsWith(term) || term.startsWith(word);
            });
            if (matchedTerm || partial) {
                matched += 1;
                score += matchedTerm === term ? 1 : (matchedTerm ? 0.75 : 0.5);
                if ((entry.title + " " + entry.heading).toLowerCase().includes(term)) {
                    score += 1.5;
                } else if (matchedTerm && (entry.title + " " + entry.heading).toLowerCase().includes(matchedTerm)) {
                    score += 1.1;
                }
            }
        });

        if (normalizedQuery.length > 4 && searchable.includes(normalizedQuery)) {
            score += 3;
        }
        return { entry: entry, score: score, matched: matched, intent: understanding.intent };
    }

    function extractSubjectEvidence(entry) {
        const subjectTerms = [
            "physics", "chemistry", "biology", "astronomy", "mathematics",
            "electronics", "design thinking", "diy"
        ];
        const sentences = (entry.text.match(/[^.!?]+[.!?]?/g) || []).map(function (sentence) {
            const text = sentence.trim();
            const subjects = subjectTerms.filter(function (term) {
                return new RegExp("\\b" + term + "\\b", "i").test(text);
            });
            return { text: text, subjects: subjects };
        }).filter(function (sentence) {
            return sentence.subjects.length >= 2;
        }).sort(function (left, right) {
            return right.subjects.length - left.subjects.length;
        });
        return sentences[0] || null;
    }

    function conciseEvidenceText(entry, sentenceLimit) {
        const answer = chatbotEngine.composeEvidenceAnswer(entry);
        if (!answer) return "";
        const normalizedTime = answer.replace(/\b([ap])\.\s*m\./gi, "$1m");
        return (normalizedTime.match(/[^.!?]+[.!?]?/g) || [])
            .map(function (sentence) { return sentence.trim(); })
            .filter(Boolean)
            .slice(0, sentenceLimit || 2)
            .join(" ");
    }

    function formatNaturalList(items) {
        if (items.length < 2) return items[0] || "";
        return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
    }

    function datedEvidence(entry) {
        const monthPattern = "(?:January|February|March|April|May|June|July|August|September|October|November|December)";
        const text = (entry.dates || []).join(" ") + " " + (entry.text || "");
        return (text.match(new RegExp("\\b" + monthPattern + "\\s+\\d{1,2}(?:st|nd|rd|th)?[,]?\\s+\\d{4}\\b|\\b" + monthPattern + "\\s+\\d{4}\\b", "gi")) || [])
            .map(function (label) {
                const normalized = label.replace(/(\d)(st|nd|rd|th)\b/i, "$1").replace(/,\s*/, " ");
                return { label: label, timestamp: Date.parse(normalized) };
            }).filter(function (date) {
                return !Number.isNaN(date.timestamp);
            });
    }

    function composeRetrievedAnswer(query, attribute, entries, queryUnderstanding) {
        if (!entries.length) return null;
        if (attribute === "SUBJECTS") {
            return chatbotEngine.composeSubjectAnswer(query, entries);
        }
        if (attribute === "ABOUT") {
            return chatbotEngine.composeOverviewAnswer(query) || conciseEvidenceText(entries[0], 2);
        }
        if (attribute === "OBJECTIVES") {
            return "PRSSE aims to promote scientific literacy and critical thinking, build scientific knowledge and practical skills, encourage careers in science and technology, prepare students for competitions and Olympiads, and connect them with scientists and educators.";
        }
        if (attribute === "APPROACH") {
            return "PRSSE uses hands-on, exploratory learning. Students are encouraged to ask questions and take part in open-ended scientific investigations.";
        }
        if (attribute === "ELIGIBILITY" && queryUnderstanding.entities.programme) {
            const programme = queryUnderstanding.entities.programme;
            const source = entries.find(function (entry) {
                return /\b(for:\s*(?:grade|class)|eligible|entrance exam|merit-based|selection)\b/i.test(entry.text || "");
            }) || entries[0];
            const text = (source.text || "").replace(/\s+/g, " ").trim();
            const lowercaseInitial = function (value) {
                const phrase = value.trim().replace(/[.;]+$/, "");
                return phrase.charAt(0).toLowerCase() + phrase.slice(1);
            };
            const audience = text.match(/\bFor:\s*([\s\S]*?)(?=\s+Sessions:|\s+Entry:|\s+Intake:|[.!?]|$)/i);
            const entryMethod = text.match(/\bEntry:\s*([\s\S]*?)(?=\s+This flagship\b|\s+This programme\b|\s+The programme\b|\s+This batch\b|[.!?]|$)/i);
            if (audience) {
                return "The " + programme + " is for " + lowercaseInitial(audience[1]) +
                    (entryMethod ? ". Entry is " + lowercaseInitial(entryMethod[1]) + "." : ".");
            }
            const eligibilityDetail = (text.match(/[^.!?]+[.!?]?/g) || []).map(function (sentence) {
                return sentence.trim();
            }).find(function (sentence) {
                return /\b(eligible|eligibility|grade|class|entrance exam|merit-based|selection)\b/i.test(sentence);
            });
            return eligibilityDetail
                ? "The published details for the " + programme + " say: " + eligibilityDetail
                : "I can’t confirm the " + programme + " eligibility criteria from its published details. Please check the latest notice or contact PRSSE.";
        }
        if (attribute === "EVENTS" && /\b(upcoming|coming up|future|next|latest)\b/i.test(query)) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const dates = entries.reduce(function (all, entry) {
                return all.concat(datedEvidence(entry));
            }, []);
            const future = dates.filter(function (date) { return date.timestamp >= today.getTime(); });
            if (!future.length) {
                return dates.length
                    ? "The dates in the published event notices have passed, and I can’t confirm a new upcoming event date. Please check the Events or Announcements pages for updates."
                    : "I can’t confirm a future event date from the published listings. Please check the Events or Announcements pages for the latest updates.";
            }
        }
        if (attribute === "PROGRAMMES" && !queryUnderstanding.entities.programme) {
            const teacherFocus = /\bteacher|teachers|educator|educators\b/i.test(query);
            const campFocus = /\b(summer|camps?)\b/i.test(query);
            const names = entries.map(function (entry) {
                return (entry.heading || "").split(/\s+—\s+/).pop().trim();
            }).filter(function (name) {
                return name &&
                    !/^(?:overview|programmes?|courses?)$/i.test(name) &&
                    !/\b(report|at a glance|overview|visits?)\b/i.test(name);
            }).filter(function (name) {
                if (teacherFocus) return /\bteacher|raise\b/i.test(name);
                return !campFocus || /\b(camp|summer)\b/i.test(name);
            }).filter(function (name, index, all) {
                return all.findIndex(function (candidate) {
                    return candidate.toLowerCase() === name.toLowerCase();
                }) === index;
            }).slice(0, 6);
            if (names.length) {
                return campFocus
                    ? "PRSSE offers camp and summer learning opportunities including " + formatNaturalList(names) + "."
                    : "PRSSE offers learning opportunities including " + formatNaturalList(names) + ".";
            }
        }
        if (attribute === "ACTIVITIES") {
            if (/\b(practical|practicals|experiment|experiments|lab work)\b/i.test(query)) {
                const sentences = entries.reduce(function (all, entry) {
                    return all.concat((entry.text || "").match(/[^.!?]+[.!?]?/g) || []);
                }, []).map(function (sentence) {
                    return sentence.trim();
                });
                const practicalDetail = sentences.find(function (sentence) {
                    return /\b(experiment|practical|hands-on|observations?|analyse|analyze|data)\b/i.test(sentence);
                });
                if (practicalDetail) {
                    return /^students?\b/i.test(practicalDetail)
                        ? practicalDetail
                        : "Students take part in practical science activities. " + practicalDetail;
                }
            }
            const workshopsOnly = /\bworkshops?\b/i.test(query);
            const names = entries.map(function (entry) {
                return (entry.heading || "").split(/\s+—\s+/).pop().trim();
            }).filter(function (name) {
                return name && (!workshopsOnly || /\bworkshops?\b/i.test(name));
            }).filter(function (name, index, all) {
                return all.findIndex(function (candidate) {
                    return candidate.toLowerCase() === name.toLowerCase();
                }) === index;
            }).slice(0, 5);
            if (names.length) {
                return workshopsOnly
                    ? "PRSSE offers workshops such as " + formatNaturalList(names) + "."
                    : "PRSSE’s activities include " + formatNaturalList(names) + ".";
            }
        }
        if (attribute === "PROGRAMMES" && queryUnderstanding.entities.programme) {
            const entry = entries[0];
            const source = entry.text || "";
            const audience = source.match(/\bFor:\s*([\s\S]*?)(?=\s+Sessions:|\s+Entry:|$)/i);
            const sessions = source.match(/\bSessions:\s*([\s\S]*?)(?=\s+Entry:|\s+This flagship\b|$)/i);
            const admission = source.match(/\bEntry:\s*([\s\S]*?)(?=\s+This flagship\b|\s+This programme\b|\s+The programme\b|$)/i);
            const details = [];
            const lowercaseInitial = function (value) {
                const text = value.trim().replace(/[.;]+$/, "");
                return text.charAt(0).toLowerCase() + text.slice(1);
            };
            if (audience) details.push("is for " + lowercaseInitial(audience[1]));
            if (sessions) details.push("runs " + lowercaseInitial(sessions[1]));
            if (admission) details.push("entry is " + lowercaseInitial(admission[1]));
            if (details.length) {
                return "The " + queryUnderstanding.entities.programme + " " + details.join("; ") + ".";
            }
        }
        if (attribute === "FACILITIES") {
            const evidence = entries.map(function (entry) { return entry.text || ""; }).join(" ").toLowerCase();
            if (/\bhow many\b/.test(query) && /\b(laborator(?:y|ies)|labs?)\b/.test(query)) {
                return "PRSSE has three separate laboratories.";
            }
            if (/\bsky.?watching\b/.test(query)) {
                return "Yes. PRSSE has an open space for sky-watching and astronomy events.";
            }
            if (/\bastronomy\b/.test(query) && /\bequipment\b/.test(query) &&
                /\bmodern exhibits?\b/.test(evidence) && /\bequipment\b/.test(evidence)) {
                return "Yes. PRSSE’s laboratories have modern equipment for hands-on Astronomy experiments.";
            }
            if (/\blaborator(?:y|ies)\b/.test(evidence) && /\bclassroom\b/.test(evidence)) {
                const facilities = ["three laboratories and a classroom"];
                if (/\bmodern exhibits?\b/.test(evidence) && /\bequipment\b/.test(evidence)) {
                    facilities.push("modern science exhibits and laboratory equipment");
                }
                if (/\bict-enabled classroom\b/.test(evidence)) facilities.push("an ICT-enabled classroom");
                if (/\bcollection of books\b/.test(evidence)) facilities.push("a collection of science and mathematics books");
                if (/\bsky-watching\b|\bsky watching\b/.test(evidence)) {
                    facilities.push("open space for sky-watching and astronomy events");
                }
                return "PRSSE has " + formatNaturalList(facilities) + ".";
            }
            return conciseEvidenceText(entries[0], 2).replace(/^The exploratory\b/i, "PRSSE");
        }
        if (attribute === "VISITORS") {
            return conciseEvidenceText(entries[0], 2);
        }
        if (attribute === "TEACHERS") {
            if (queryUnderstanding.entities.programme) {
                const detail = conciseEvidenceText(entries[0], 2);
                if (queryUnderstanding.entities.programme === "RAISE Teacher Development") {
                    return "RAISE is " + detail.charAt(0).toLowerCase() + detail.slice(1);
                }
                return conciseEvidenceText(entries[0], 2);
            }
            const staff = entries.filter(function (entry) { return entry.kind === "staff"; });
            if (staff.length) {
                const scientistQuestion = /\bscientists?\b/i.test(query);
                const relevantStaff = scientistQuestion
                    ? staff.filter(function (entry) {
                        return /\b(laboratory instructor|academic head|science educator|educator)\b/i.test(
                            (entry.heading || "") + " " + (entry.text || "")
                        );
                    })
                    : staff;
                const names = staff.map(function (entry) {
                    const match = (entry.text || "").match(/\bName:\s*([\s\S]*?)(?=\.\s*(?:Qualifications?|Description):|\s+(?:Qualifications?|Description):|$)/i);
                    const role = (entry.text || "").match(/\bRole:\s*([^.]*)/i);
                    if (!match) return "";
                    return match[1].trim().replace(/\s+/g, " ").replace(/\b(Mrs|Mr|Ms|Dr|Prof)\./gi, "$1").replace(/[.]+$/, "") +
                        (role ? " (" + role[1].trim() + ")" : "");
                }).filter(Boolean).slice(0, 4);
                const displayedNames = scientistQuestion && relevantStaff.length
                    ? relevantStaff.map(function (entry) {
                        const name = (entry.text || "").match(/\bName:\s*([\s\S]*?)(?=\.\s*(?:Qualifications?|Description):|\s+(?:Qualifications?|Description):|$)/i);
                        const role = (entry.text || "").match(/\bRole:\s*([^.]*)/i);
                        return name
                            ? name[1].trim().replace(/\s+/g, " ").replace(/\b(Mrs|Mr|Ms|Dr|Prof)\./gi, "$1").replace(/[.]+$/, "") +
                                (role ? " (" + role[1].trim() + ")" : "")
                            : "";
                    }).filter(Boolean).slice(0, 4)
                    : names;
                if (displayedNames.length) {
                        return (scientistQuestion
                            ? "PRSSE’s published laboratory educators include "
                            : "PRSSE’s published team includes ") +
                        formatNaturalList(displayedNames) + ".";
                }
            }
        }
        return entries.map(function (entry) {
            return conciseEvidenceText(entry, 2);
        }).filter(Boolean).slice(0, 3).join(" ");
    }

    function getProgrammeStartAnswer(topic) {
        const topicTerms = tokenize(topic).filter(function (term) {
            return term.length > 2 && !["the", "prsse", "program", "programme", "programs", "programmes"].includes(term);
        });
        const datePattern = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:\d{1,2}(?:st|nd|rd|th)?[,]?\s+)?\d{4}\b/i;
        const matches = knowledge.map(function (entry) {
            const text = entry.heading + " " + entry.text;
            if (!/\b(start\w*|begin\w*|commenc\w*)\b/i.test(text)) return null;
            const searchable = text.toLowerCase();
            const topicMatches = topicTerms.filter(function (term) {
                return searchable.includes(term);
            }).length;
            const genericBatchNotice = /\b(all programs|all programmes|new batches|all grade levels)\b/i.test(text);
            if (topicMatches < Math.min(2, topicTerms.length) && !genericBatchNotice) return null;
            const date = text.match(datePattern);
            return date ? { entry: entry, date: date[0], timestamp: Date.parse(date[0]) } : null;
        }).filter(Boolean).sort(function (left, right) {
            return right.timestamp - left.timestamp;
        });
        const latest = matches[0];
        const source = latest ? latest.entry : null;
        if (!latest) {
            return {
                text: "I couldn’t find a confirmed start date for " + topic +
                    " in the related published information. Please check the latest Notices or contact PRSSE.",
                sources: [{ title: "Notices", url: new URL("notices.html", siteRoot).href }]
            };
        }
        const dateHasPassed = latest.timestamp < new Date().setHours(0, 0, 0, 0);
        return {
            text: "The published notice “" + source.heading + "” lists " + latest.date +
                " as the start date for related batches." +
                (dateHasPassed
                    ? " That date has passed, so I can’t confirm the current intake’s start date. Please check the latest Notices or contact PRSSE."
                    : " Please check the latest notice to confirm the current intake details."),
            sources: [{ title: source.heading || source.title, url: source.url }]
        };
    }

    function adaptResponseTone(text, emotionalCues, query) {
        return chatbotEngine.adaptTone(text, emotionalCues, query);
    }

    function findAnswer(query) {
        conversationContext.knownTopics = Array.from(new Set(knowledge.map(function (entry) {
            return entry.heading;
        })));
        const questionState = chatbotEngine.classifyQuestion(query, conversationContext);
        const trace = diagnosticHook
            ? chatbotEngine.createDiagnosticTrace(query, questionState, conversationContext)
            : null;
        function finish(answer, executionPath, compositionPath, extra) {
            if (trace) {
                trace.executionPath = executionPath;
                trace.compositionPath = compositionPath || null;
                Object.assign(trace, extra || {});
                diagnosticHook({
                    normalizedQuestion: trace.normalizedQuestion,
                    intent: trace.intent,
                    intentConfidence: trace.intentConfidence,
                    resolvedConversationTopic: trace.resolvedConversationTopic,
                    executionPath: trace.executionPath,
                    candidates: trace.candidates.slice(),
                    assessment: trace.assessment,
                    rejectionReason: trace.rejectionReason,
                    selectedEvidenceIds: trace.selectedEvidenceIds.slice(),
                    compositionPath: trace.compositionPath,
                    clarificationReason: trace.clarificationReason
                });
            }
            return answer;
        }
        function presentPolicyResult(result) {
            const presented = chatbotEngine.present(result.answer, query);
            return {
                text: presented.text,
                sources: presented.sources.map(function (source) {
                    if (source.external) return source;
                    return { title: source.title, url: new URL(source.url, siteRoot).href };
                })
            };
        }
        if (questionState.state === "AMBIGUOUS" ||
            questionState.state === "CONTEXT_RESOLVABLE" && !questionState.expansionRequest ||
            questionState.state === "UNKNOWN_INFORMATION") {
            const result = chatbotEngine.respond(query, conversationContext);
            Object.assign(conversationContext, result.context);
            const presented = chatbotEngine.present(result.answer, query);
            const answer = {
                text: presented.text,
                sources: presented.sources.map(function (source) {
                    if (source.external) return source;
                    return { title: source.title, url: new URL(source.url, siteRoot).href };
                })
            };
            if (questionState.state === "CONTEXT_RESOLVABLE" && answer.text) {
                rememberAnswer(query, answer, conversationContext.lastEvidence);
            }
            const responseState = result.questionState || questionState;
            const compositionPath = responseState.state === "AMBIGUOUS"
                ? "clarification"
                : responseState.state === "UNKNOWN_INFORMATION"
                    ? "unsupported-information"
                    : "contextual-answer";
            return finish(answer, "classified-" + questionState.state.toLowerCase(), compositionPath, {
                clarificationReason: responseState.reason || questionState.reason || null
            });
        }

        const queryUnderstanding = chatbotEngine.understandQuery(query, conversationContext);
        const retrievalFirstAttributes = new Set([
            "SUBJECTS", "PROGRAMMES", "ACTIVITIES", "FACILITIES",
            "TEACHERS", "CITIZENS", "VISITORS", "EVENTS", "ABOUT",
            "OBJECTIVES", "APPROACH"
        ]);
        const preferIndexedEvidence = queryUnderstanding.expansionRequest ||
            retrievalFirstAttributes.has(queryUnderstanding.informationAttribute) ||
            queryUnderstanding.informationAttribute === "ELIGIBILITY" && queryUnderstanding.explicitTopic;
        const gradeSubjectAnswer = preferIndexedEvidence ? null : getGradeSubjectAnswer(query);
        if (gradeSubjectAnswer && !queryUnderstanding.explicitTopic && !queryUnderstanding.informationAttribute) {
            const understanding = understandQuestion(query);
            const answer = {
                text: adaptResponseTone(gradeSubjectAnswer.text, understanding.emotionalCues, query),
                sources: gradeSubjectAnswer.sources
            };
            rememberAnswer(query, answer);
            return finish(answer, "grade-subject-shortcut", "grade-subject-answer");
        }

        const policyResult = chatbotEngine.respond(query, conversationContext);
        Object.assign(conversationContext, policyResult.context);
        const namedProgrammeSchedule = queryUnderstanding.informationAttribute === "SCHEDULE" &&
            queryUnderstanding.entities.programme;
        if (namedProgrammeSchedule && !policyResult.handled) {
            const programmeTerms = chatbotEngine.normalize(namedProgrammeSchedule)
                .split(/\s+/).filter(function (term) {
                    return term.length > 2 && !["the", "programme", "program", "teacher"].includes(term);
                });
            const matchesProgramme = function (entry) {
                const text = ((entry.heading || "") + " " + (entry.text || "")).toLowerCase();
                return programmeTerms.filter(function (term) { return text.includes(term); }).length >=
                    Math.min(2, programmeTerms.length);
            };
            const schedulePattern = /\b(\d+\s*(?:to|-|–)\s*\d+\s+sessions?|\d+\s*(?:hours?|hrs?)\s+(?:per|a|each)|weekly|monthly|tuesday|saturday|sunday|\d{1,2}:\d{2})\b/i;
            const schedulePublished = knowledge.some(function (entry) {
                return matchesProgramme(entry) && schedulePattern.test(entry.text || "");
            });
            if (!schedulePublished) {
                const programmeEvidence = knowledge.filter(matchesProgramme).filter(function (entry) {
                    return !/\b(conducted on|session report)\b/i.test(entry.text || "");
                }).sort(function (left, right) {
                    return Number(/\byear.long\b/i.test(right.text || "")) -
                        Number(/\byear.long\b/i.test(left.text || ""));
                })[0];
                const topicName = namedProgrammeSchedule === "RAISE Teacher Development"
                    ? "RAISE"
                    : namedProgrammeSchedule;
                const isYearLong = programmeEvidence && /\byear.long\b/i.test(programmeEvidence.text || "");
                const answer = {
                    text: isYearLong
                        ? "The published " + topicName + " information describes it as a year-long programme but does not specify session times or dates."
                        : "The published " + topicName + " information does not specify session times or dates.",
                    sources: programmeEvidence
                        ? [{ title: programmeEvidence.heading || programmeEvidence.title, url: programmeEvidence.url }]
                        : []
                };
                rememberAnswer(query, answer, programmeEvidence ? [programmeEvidence] : []);
                return finish(answer, "named-programme-schedule-check", "schedule-not-published", {
                    rejectionReason: "no-verified-schedule-evidence",
                    selectedEvidenceIds: programmeEvidence ? [programmeEvidence.id || null] : []
                });
            }
        }
        if (policyResult.handled && !preferIndexedEvidence) {
            const answer = presentPolicyResult(policyResult);
            rememberAnswer(query, answer);
            if (trace) {
                trace.resolvedConversationTopic = policyResult.context.activeTopic || trace.resolvedConversationTopic;
            }
            const policyState = policyResult.questionState || questionState;
            return finish(answer, "policy-response",
                policyState.state === "AMBIGUOUS" ? "clarification" : "policy-answer", {
                    clarificationReason: policyState.state === "AMBIGUOUS"
                        ? policyState.reason || "policy-clarification"
                        : null
                });
        }

        const startRequest = chatbotEngine.resolveIntents(query, conversationContext).find(function (request) {
            return request.intent === "PROGRAMME_START";
        });
        const startTopic = startRequest && (
            startRequest.programme ||
            (conversationContext.lastTopic && conversationContext.lastTopic.title)
        );
        if (startTopic && !/^(?:(?:programme|program)s?(?: overview)?|home|about prsse)$/i.test(startTopic.trim())) {
            const startAnswer = getProgrammeStartAnswer(startTopic);
            rememberAnswer(query, startAnswer);
            return finish(startAnswer, "programme-start-lookup", "programme-start-answer");
        }

        const understanding = understandQuestion(query);
        updateConversationContext(understanding);
        if (trace) {
            trace.resolvedConversationTopic = conversationContext.activeTopic ||
                (conversationContext.lastEvidence[0] && conversationContext.lastEvidence[0].id) ||
                trace.resolvedConversationTopic;
        }

        const informationAttribute = queryUnderstanding.informationAttribute ||
            (queryUnderstanding.expansionRequest &&
                conversationContext.lastTopic && conversationContext.lastTopic.informationAttribute) ||
            (queryUnderstanding.explicitTopic ? "PROGRAMMES" : null);
        const queryTerms = termsFor(query);
        if (!queryTerms.length) {
            if (policyResult.handled) {
                const answer = presentPolicyResult(policyResult);
                rememberAnswer(query, answer);
                return finish(answer, "policy-fallback", "policy-answer");
            }
            return finish(null, "retrieval-skipped", null, {
                rejectionReason: "no-retrieval-terms"
            });
        }

        const normalizedQuery = cleanText(normalizeQuestion(query));
        const previousEvidenceIds = new Set(
            (conversationContext.answeredEvidenceIds || []).concat(
                (conversationContext.lastEvidence || []).map(function (entry) { return entry.id; })
            ).filter(Boolean)
        );
        const rawQueryTerms = tokenize(normalizedQuery).filter(function (word) {
            return word.length > 1 && !stopWords.has(word);
        });
        const requiredMatches = rawQueryTerms.length <= 1
            ? 1
            : Math.max(1, Math.ceil(rawQueryTerms.length * 0.35));
        const ranked = knowledge.map(function (entry) {
            return scoreEntry(entry, queryTerms, normalizedQuery, understanding);
        }).filter(function (result) {
            const isAlreadyShared = queryUnderstanding.expansionRequest &&
                result.entry.id && previousEvidenceIds.has(result.entry.id);
            const minimumScore = informationAttribute === "SUBJECTS" ? 0.5 : requiredMatches;
            return !isAlreadyShared && result.matched >= requiredMatches && result.score >= minimumScore;
        }).sort(function (left, right) {
            return right.score - left.score ||
                right.matched - left.matched ||
                left.entry.title.localeCompare(right.entry.title) ||
                left.entry.text.localeCompare(right.entry.text);
        });
        if (trace) {
            trace.candidates = ranked.slice(0, 12).map(function (result) {
                return {
                    sourceId: result.entry.id || null,
                    score: result.score,
                    matchedTerms: result.matched,
                    intent: result.intent || null
                };
            });
        }

        const assessment = chatbotEngine.assessRetrievalConfidence(
            query,
            ranked,
            questionState,
            window.location.origin
        );
        if (trace) {
            trace.assessment = {
                accepted: assessment.accepted,
                intentConfidence: assessment.intentConfidence,
                contextReferenceConfidence: assessment.contextReferenceConfidence,
                factRelevance: assessment.factRelevance,
                margin: assessment.margin === undefined ? null : assessment.margin,
                titleMatches: assessment.titleMatches === undefined ? null : assessment.titleMatches,
                factVerification: assessment.factVerification,
                attributeEvidence: assessment.attributeEvidence === undefined ? null : assessment.attributeEvidence
            };
        }
        if (!assessment.accepted) {
            if (policyResult.handled) {
                const answer = presentPolicyResult(policyResult);
                rememberAnswer(query, answer);
                return finish(answer, "policy-fallback", "policy-answer", {
                    rejectionReason: assessment.rejectionReasons
                });
            }
            if (queryUnderstanding.expansionRequest) {
                const answer = {
                    text: chatbotEngine.composeContextualAnswer(query, conversationContext) ||
                        "I don’t have further verified details on that topic.",
                    sources: (conversationContext.lastTopic && conversationContext.lastTopic.sources) || []
                };
                rememberAnswer(query, answer, conversationContext.lastEvidence);
                return finish(answer, "context-expansion", "additional-evidence-unavailable", {
                    rejectionReason: assessment.rejectionReasons
                });
            }
            if (informationAttribute === "VISITORS") {
                return finish({
                    text: "I couldn’t verify the visitor arrangements from the published information. Please contact PRSSE before planning a visit.",
                    sources: []
                }, "visitor-information-unavailable", "verified-information-unavailable", {
                    rejectionReason: assessment.rejectionReasons,
                    clarificationReason: null
                });
            }
            if (informationAttribute === "FACILITIES" &&
                /\b(seating|parking|wifi|cafeteria)\b/i.test(query)) {
                const requestedFacility = chatbotEngine.normalize(query).match(/\b(seating|parking|wifi|cafeteria)\b/)[0];
                const label = requestedFacility === "wifi" ? "Wi-Fi" : requestedFacility;
                return finish({
                    text: "The published PRSSE information doesn’t specify " + label + " arrangements. Please contact PRSSE to confirm.",
                    sources: [{ title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }]
                }, "specific-facility-unavailable", "verified-information-unavailable", {
                    rejectionReason: assessment.rejectionReasons,
                    clarificationReason: null
                });
            }
            const directAnswer = getDirectAnswer(query);
            if (directAnswer) {
                const answer = {
                    text: adaptResponseTone(directAnswer.text, understanding.emotionalCues, query),
                    sources: directAnswer.sources
                };
                rememberAnswer(query, answer);
                return finish(answer, "direct-answer-fallback", "direct-fact-answer", {
                    rejectionReason: assessment.rejectionReasons
                });
            }
            return finish({
                text: "I couldn’t find verified PRSSE information that clearly answers that. Could you share the programme, event, or detail you mean?",
                sources: []
            }, "retrieval-rejected", "clarification", {
                rejectionReason: assessment.rejectionReasons,
                clarificationReason: assessment.rejectionReasons.join(",")
            });
        }

        let selected = [ranked[0].entry];
        if (informationAttribute === "SUBJECTS") {
            const subjectTerms = [
                "physics", "chemistry", "biology", "astronomy", "mathematics",
                "electronics", "design thinking", "diy"
            ];
            const pagesSeen = new Set();
            const subjectCandidates = ranked.slice().sort(function (left, right) {
                const priority = function (entry) {
                    const pathname = new URL(entry.url).pathname;
                    return pathname.endsWith("/about.html") ? 0 :
                        pathname.endsWith("/programs.html") ? 1 : 2;
                };
                return priority(left.entry) - priority(right.entry) || right.score - left.score;
            });
            selected = subjectCandidates.reduce(function (entries, result) {
                if (entries.length >= 4) return entries;
                const text = (result.entry.heading + " " + result.entry.text).toLowerCase();
                const subjectMatches = subjectTerms.filter(function (term) {
                    return new RegExp("\\b" + term + "\\b").test(text);
                }).length;
                if (subjectMatches < 2) return entries;
                const sourceUrl = new URL(result.entry.url);
                if (sourceUrl.origin !== window.location.origin || pagesSeen.has(sourceUrl.pathname)) {
                    return entries;
                }
                pagesSeen.add(sourceUrl.pathname);
                entries.push(result.entry);
                return entries;
            }, []);
            const canonicalSubjects = knowledge.filter(function (entry) {
                if (!/\/(?:about|programs)\.html(?:$|[?#])/i.test(entry.url)) return false;
                return Boolean(extractSubjectEvidence(entry));
            });
            const generalSubjects = canonicalSubjects.find(function (entry) {
                return /\/about\.html(?:$|[?#])/i.test(entry.url) &&
                    /\bhands-on learning experiences across\b/i.test(entry.text || "");
            });
            const programmeSubjects = canonicalSubjects.find(function (entry) {
                return /\/programs\.html(?:$|[?#])/i.test(entry.url) &&
                    /\b(core annual student programmes?|systematic laboratory training)\b/i.test(
                        (entry.heading || "") + " " + (entry.text || "")
                    );
            });
            const asksAboutLaboratory = /\b(lab|laboratory|ltp)\b/.test(normalizedQuery) ||
                queryUnderstanding.entities.programme === "Laboratory Training Programme";
            if (asksAboutLaboratory && programmeSubjects) {
                selected = [programmeSubjects];
            } else if (queryUnderstanding.entities.subjects.length && generalSubjects) {
                selected = [generalSubjects];
            } else if (generalSubjects && programmeSubjects) {
                selected = [generalSubjects, programmeSubjects];
            }
            if (!selected.length) selected = [ranked[0].entry];
            selected.sort(function (left, right) {
                const priority = function (entry) {
                    const pathname = new URL(entry.url).pathname;
                    return pathname.endsWith("/about.html") ? 0 :
                        pathname.endsWith("/programs.html") ? 1 : 2;
                };
                return priority(left) - priority(right);
            });
            const subjectEvidence = selected.map(function (entry) {
                return { entry: entry, fact: extractSubjectEvidence(entry) };
            }).filter(function (result) {
                return result.fact;
            }).filter(function (result, index, all) {
                const duplicate = all.slice(0, index).some(function (previous) {
                    const isInstitutionWide = function (entry) {
                        return /\/about\.html(?:$|[?#])/i.test(entry.url || "") ||
                            /\bhands-on learning experiences across\b/i.test(entry.text || "");
                    };
                    if (isInstitutionWide(result.entry) !== isInstitutionWide(previous.entry)) return false;
                    const common = result.fact.subjects.filter(function (subject) {
                        return previous.fact.subjects.includes(subject);
                    }).length;
                    return common / Math.min(result.fact.subjects.length, previous.fact.subjects.length) >= 0.75;
                });
                return !duplicate;
            }).slice(0, 3);
            if (subjectEvidence.length) {
                selected = subjectEvidence.map(function (result) { return result.entry; });
            }
        } else if ([
            "PROGRAMMES", "ELIGIBILITY", "ACTIVITIES", "FACILITIES", "TEACHERS",
            "CITIZENS", "VISITORS", "EVENTS", "ABOUT", "OBJECTIVES", "APPROACH"
        ].includes(informationAttribute)) {
            const patterns = {
                PROGRAMMES: /\b(programme|program|course|training|camp|explorer|workshop|exposure|initiative|citizen)\b/i,
                ELIGIBILITY: /\b(eligible|eligibility|for:\s*(?:grade|class)|entering grades?|classes? \d|entrance exam|merit-based|selection)\b/i,
                ACTIVITIES: /\b(activity|activities|experiment|workshop|camp|event|show|practical)\b/i,
                FACILITIES: /\b(laborator|labs?|equipment|infrastructure|classroom|library|exhibit|books|sky.?watching)\b/i,
                TEACHERS: /\b(teacher|educator|trainer|scientist|raise)\b/i,
                CITIZENS: /\b(citizen|community|family|families|parent|parents)\b/i,
                VISITORS: /\b(visit|visiting|visitor|parents?|school group)\b/i,
                EVENTS: /\b(event|webinar|competition|announcement|notice|quiz|camp)\b/i,
                ABOUT: /\b(prsse|science exploratory|science learning centre|established)\b/i,
                OBJECTIVES: /\b(scientific literacy|scientific knowledge|career in science|competitions|olympiads|scientists|educators)\b/i,
                APPROACH: /\b(hands-on|exploratory approach|open-ended|inquiry-based|experiential learning)\b/i
            };
            const limits = {
                PROGRAMMES: 20,
                ELIGIBILITY: 3,
                ACTIVITIES: 8,
                FACILITIES: 2,
                TEACHERS: 4,
                CITIZENS: 2,
                VISITORS: 2,
                EVENTS: 4,
                ABOUT: 2,
                OBJECTIVES: 5,
                APPROACH: 2
            };
            const staffQuestion = informationAttribute === "TEACHERS" &&
                /\b(who|name|names|scientist|scientists|staff|team)\b/i.test(query);
            const futureEventsQuestion = informationAttribute === "EVENTS" &&
                /\b(upcoming|coming up|future|next|latest)\b/i.test(query);
            const practicalQuestion = informationAttribute === "ACTIVITIES" &&
                /\b(practical|practicals|lab work)\b/i.test(query);
            const seen = new Set();
            const attributeCandidates = ranked.slice().sort(function (left, right) {
                const priority = function (entry) {
                    const pathname = new URL(entry.url).pathname;
                    if (informationAttribute === "FACILITIES" && pathname.endsWith("/about.html")) return 0;
                    if (informationAttribute === "PROGRAMMES" && pathname.endsWith("/programs.html")) return 0;
                    if (informationAttribute === "ELIGIBILITY" && pathname.endsWith("/programs.html")) return 0;
                    if (informationAttribute === "ACTIVITIES" && pathname.endsWith("/programs.html")) return 0;
                    if (["OBJECTIVES", "APPROACH"].includes(informationAttribute) &&
                        pathname.endsWith("/about.html")) return 0;
                    if (informationAttribute === "TEACHERS" && staffQuestion &&
                        /\b(laboratory instructor|academic head|science educator|educator)\b/i.test(
                            (entry.heading || "") + " " + (entry.text || "")
                        )) return 0;
                    if (informationAttribute === "VISITORS" && entry.kind === "accordion") return 0;
                    return 1;
                };
                const sourcePriority = priority(left.entry) - priority(right.entry);
                if (sourcePriority) return sourcePriority;
                if (informationAttribute === "PROGRAMMES" && !queryUnderstanding.entities.programme) {
                    const recordNumber = function (entry) {
                        const match = (entry.id || "").match(/-r(\d+)$/);
                        return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
                    };
                    return recordNumber(left.entry) - recordNumber(right.entry);
                }
                return right.score - left.score;
            });
            if (staffQuestion) {
                selected = knowledge.filter(function (entry) {
                    const content = [entry.section, entry.heading, entry.text].join(" ");
                    return entry.kind === "staff" &&
                        /\/about\.html(?:$|[?#])/i.test(entry.url) &&
                        /\b(laboratory trainers?|laboratory instructors?|academic head)\b/i.test(content);
                }).sort(function (left, right) {
                    const recordNumber = function (entry) {
                        const match = (entry.id || "").match(/-r(\d+)$/);
                        return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
                    };
                    return recordNumber(left) - recordNumber(right);
                }).slice(0, limits.TEACHERS);
            } else selected = attributeCandidates.reduce(function (entries, result) {
                const entry = result.entry;
                const searchable = (entry.heading + " " + entry.text).toLowerCase();
                if (!patterns[informationAttribute].test(searchable)) return entries;
                if (informationAttribute === "ABOUT" &&
                    !/\/about\.html(?:$|[?#])/i.test(entry.url) &&
                    ranked.some(function (candidate) { return /\/about\.html(?:$|[?#])/i.test(candidate.entry.url); })) {
                    return entries;
                }
                if (["OBJECTIVES", "APPROACH"].includes(informationAttribute) &&
                    !/\/about\.html(?:$|[?#])/i.test(entry.url) &&
                    ranked.some(function (candidate) { return /\/about\.html(?:$|[?#])/i.test(candidate.entry.url); })) {
                    return entries;
                }
                if (informationAttribute === "PROGRAMMES" &&
                    !/\/programs\.html(?:$|[?#])/i.test(entry.url) &&
                    ranked.some(function (candidate) { return /\/programs\.html(?:$|[?#])/i.test(candidate.entry.url); })) {
                    return entries;
                }
                if (informationAttribute === "PROGRAMMES" && !queryUnderstanding.entities.programme &&
                    /\bteacher|teachers|educator|educators\b/i.test(query) &&
                    !/\bteacher|raise\b/i.test(searchable)) return entries;
                if (informationAttribute === "PROGRAMMES" && !queryUnderstanding.entities.programme &&
                    /\b(summer|camps?)\b/i.test(query) &&
                    !/\b(camp|summer)\b/i.test(searchable)) return entries;
                if (staffQuestion && entry.kind !== "staff") return entries;
                if (informationAttribute === "ACTIVITIES" &&
                    !/\/programs\.html(?:$|[?#])/i.test(entry.url) &&
                    ranked.some(function (candidate) { return /\/programs\.html(?:$|[?#])/i.test(candidate.entry.url); })) {
                    return entries;
                }
                if (informationAttribute === "ACTIVITIES" && /\bworkshops?\b/i.test(query) &&
                    !/\bworkshops?\b/i.test(entry.heading)) return entries;
                if (informationAttribute === "ACTIVITIES" &&
                    ["event", "notice"].includes(entry.kind)) return entries;
                if (practicalQuestion &&
                    !/\b(laboratory training programme|laboratory exposure programme|core annual student programme)\b/i.test(
                        (entry.heading || "") + " " + (entry.text || "")
                    )) return entries;
                if (informationAttribute === "ELIGIBILITY" &&
                    !/\b(eligible|eligibility|for:\s*(?:grade|class)|entering grades?|classes? \d|entrance exam|merit-based|selection)\b/i.test(searchable)) {
                    return entries;
                }
                if (informationAttribute === "ELIGIBILITY" && queryUnderstanding.entities.programme) {
                    const programmeTerms = chatbotEngine.normalize(queryUnderstanding.entities.programme)
                        .split(/\s+/).filter(function (term) {
                            return term.length > 2 && !["the", "programme", "program", "teacher"].includes(term);
                        });
                    if (programmeTerms.filter(function (term) {
                        return searchable.includes(term);
                    }).length < Math.min(2, programmeTerms.length)) return entries;
                }
                if (informationAttribute === "FACILITIES") {
                    const facilityTerms = ["laborator", "lab", "equipment", "infrastructure", "classroom", "library", "exhibit", "books", "sky-watching", "sky watching"];
                    const facilityMatches = facilityTerms.filter(function (term) {
                        return searchable.includes(term);
                    }).length;
                    const requestedFacility = chatbotEngine.normalize(query).match(/\b(seating|parking|wifi|cafeteria|sky watching|sky-watching|laborator(?:y|ies)|labs?)\b/);
                    const requestedMatches = requestedFacility && /^(?:lab|labs|laboratory|laboratories)$/i.test(requestedFacility[0])
                        ? /\b(lab|labs|laborator(?:y|ies))\b/.test(searchable)
                        : requestedFacility && new RegExp(
                            "\\b" + requestedFacility[0].replace(/[-\s]+/g, "[-\\s]?") + "\\b"
                        ).test(searchable);
                    if (requestedFacility ? !requestedMatches : facilityMatches < 2) return entries;
                }
                if (futureEventsQuestion) {
                    const dateInfo = datedEvidence(entry);
                    if (!dateInfo.length && ranked.some(function (candidate) {
                        return datedEvidence(candidate.entry).length > 0;
                    })) return entries;
                }
                if (queryUnderstanding.entities.programme) {
                    const programmeTerms = chatbotEngine.normalize(queryUnderstanding.entities.programme)
                        .split(/\s+/).filter(function (term) {
                            return term.length > 2 && !["the", "programme", "program", "teacher"].includes(term);
                        });
                    const matchingTerms = programmeTerms.filter(function (term) {
                        return searchable.includes(term);
                    }).length;
                    if (matchingTerms < Math.min(2, programmeTerms.length)) return entries;
                }
                const key = entry.id || entry.sectionId || entry.heading;
                if (seen.has(key) || entries.length >= limits[informationAttribute]) return entries;
                seen.add(key);
                entries.push(entry);
                return entries;
            }, []);
            if (!selected.length && informationAttribute === "ACTIVITIES" &&
                /\bworkshops?\b/i.test(query)) {
                selected = knowledge.filter(function (entry) {
                    return /\/programs\.html(?:$|[?#])/i.test(entry.url) &&
                        /\bworkshops?\b/i.test(entry.heading) &&
                        !["event", "notice"].includes(entry.kind);
                }).slice(0, limits.ACTIVITIES);
            }
            if (!selected.length) selected = [ranked[0].entry];
        }
        const asksDeadline = /\b(deadline|last date|due date|closing date|submission date|when is the last)\b/i.test(query);
        const composed = asksDeadline
            ? chatbotEngine.composeDeadlineAnswer(selected[0])
            : composeRetrievedAnswer(query, informationAttribute, selected, queryUnderstanding);
        if (!composed || !assessment.factVerification) {
            return finish({
                text: "I couldn’t verify that detail from PRSSE’s published information. If you share a little more context, I can check the right page.",
                sources: []
            }, "evidence-composition-rejected", "clarification", {
                rejectionReason: !composed ? "empty-composition" : "source-not-verified",
                clarificationReason: "composition-verification-failed",
                selectedEvidenceIds: selected.map(function (entry) { return entry.id || null; })
            });
        }
        const answer = {
            text: adaptResponseTone(composed, understanding.emotionalCues, query),
            sources: selected.reduce(function (sources, entry) {
                const source = { title: entry.heading || entry.title, url: entry.url };
                return sources.some(function (existing) { return existing.url === source.url; })
                    ? sources
                    : sources.concat(source);
            }, [])
        };
        rememberAnswer(query, answer, selected);
        const compositionPath = asksDeadline
            ? "deadline-answer"
            : informationAttribute === "SUBJECTS"
                ? "subject-answer"
                : informationAttribute
                    ? "attribute-answer-" + informationAttribute.toLowerCase()
                    : "evidence-synthesis";
        return finish(answer, "verified-retrieval", compositionPath, {
            selectedEvidenceIds: selected.map(function (entry) { return entry.id || null; })
        });
    }

    addMessage(welcomeMessage, "assistant");

    launcher.addEventListener("click", function () {
        setOpen(launcher.getAttribute("aria-expanded") !== "true");
    });
    closeButton.addEventListener("click", function () {
        setOpen(false);
        launcher.focus();
    });
    clearButton.addEventListener("click", clearConversation);
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !panel.hidden) {
            setOpen(false);
            launcher.focus();
        }
    });

    widget.querySelectorAll(".prsse-chat__suggestions button").forEach(function (button) {
        button.addEventListener("click", function () {
            input.value = button.textContent;
            form.requestSubmit();
        });
    });

    messages.addEventListener("click", function (event) {
        const button = event.target.closest(".prsse-chat__follow-up");
        if (!button || submitButton.disabled) {
            return;
        }
        input.value = button.textContent;
        form.requestSubmit();
    });

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (submitButton.disabled) {
            return;
        }

        const question = cleanText(input.value);
        if (!question) {
            return;
        }

        addMessage(question, "user");
        input.value = "";
        input.disabled = true;
        submitButton.disabled = true;
        panel.setAttribute("aria-busy", "true");
        status.textContent = "Thinking through your question…";
        const typingIndicator = showTypingIndicator();
        const requestVersion = conversationVersion;

        try {
            const [answer] = await Promise.all([
                indexPromise.then(function () {
                    return findAnswer(question);
                }),
                wait(3000)
            ]);
            if (requestVersion !== conversationVersion) {
                return;
            }
            updateStatus();
            typingIndicator.remove();

            if (answer) {
                addMessage(answer.text, "assistant", answer.sources, getFollowUpQuestions(question), question);
            } else {
                addMessage("I’m not quite certain I understood that, but I’d really like to help. Could you rephrase it or add a little detail—perhaps the programme name, grade, or topic you have in mind?", "assistant", [
                    { title: "Explore PRSSE", url: new URL("about.html", siteRoot).href },
                    { title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }
                ]);
            }
        } catch (error) {
            if (requestVersion !== conversationVersion) {
                return;
            }
            console.error("Ask PRSSE could not complete the answer.", error);
            typingIndicator.remove();
            status.textContent = "Something interrupted that answer · Please try again";
            addMessage("Sorry, I couldn’t complete that answer. Please try asking again, or contact the PRSSE team directly.", "assistant", [
                { title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }
            ]);
        } finally {
            if (requestVersion === conversationVersion) {
                input.disabled = false;
                submitButton.disabled = false;
                panel.setAttribute("aria-busy", "false");
                if (!panel.hidden && panel.getAttribute("aria-hidden") !== "true") {
                    input.focus();
                }
            }
        }
    });

    indexPromise.then(updateStatus);
})();
