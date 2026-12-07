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
            "syllabus", "timetable", "infrastructure", "exploratory",
            "scholarship", "scholarships", "certificate", "certificates", "transport",
            "curriculum", "competition", "competitions", "olympiad", "olympiads",
            "exhibition", "exhibitions", "supervision", "workshop", "workshops",
            "experiment", "experiments", "collaborate", "collaboration", "concession", "concessions",
            "scientific", "scientist", "scientists", "demonstration", "demonstrations",
            "practical", "practicals", "supervise", "supervised", "spardha", "bhabha",
            "ramanujan", "balvaidnyanik", "instagram", "whatsapp", "attendance",
            "performance", "transportation", "customised", "customized", "tailored",
            "interdisciplinary", "chemistry", "physics", "biology", "astronomy",
            "electronics", "partnership", "notifications", "methodology", "mentoring",
            "guidance", "individual", "outstation", "chemicals", "instruments", "aprons",
            "recommendation", "recommend", "interfere", "admission", "admissions",
            "schedule", "schedules", "pedagogy", "timings", "unanswered"
        ])
    ));
    const querySpellingTermSet = new Set(querySpellingTerms);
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
            if (left.length === right.length &&
                leftIndex + 1 < left.length &&
                left[leftIndex] === right[leftIndex + 1] &&
                left[leftIndex + 1] === right[leftIndex]) {
                leftIndex += 2;
                rightIndex += 2;
                continue;
            }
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
            if (querySpellingTermSet.has(word)) return word;
            const matches = querySpellingTerms.filter(function (candidate) {
                return candidate.length >= 6 && editDistanceAtMostOne(word, candidate);
            });
            return matches.length === 1 ? matches[0] : word;
        });
    }

    function normalizeCuratedText(value) {
        const cleaned = String(value || "")
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201c\u201d]/g, '"')
            .replace(/[\u2013\u2014]/g, "-")
            .replace(/\b(customized)\b/g, "customised")
            .replace(/\b(programs)\b/g, "programmes")
            .replace(/\b(program)\b/g, "programme")
            .replace(/\b(center)\b/g, "centre")
            .replace(/\b(organize)\b/g, "organise")
            .replace(/\b(std|standard)\b/g, "class")
            .replace(/\b(kids?)\b/g, "child")
            .replace(/\b(children)\b/g, "child")
            .replace(/\b(maths)\b/g, "mathematics")
            .replace(/\b(enrol|enroll|enrolment|enrollment)\b/g, "join")
            .replace(/\b(registeration|registrtion|rejistration)\b/g, "registration")
            .replace(/\b(laboratary|laborotary|labrotary|labratory)\b/g, "laboratory")
            .replace(/\b(waitlist|waitlists)\b/g, "waiting list")
            .replace(/\b(ltp)\b/g, "laboratory training programme")
            .replace(/\b(lep)\b/g, "laboratory exposure programme")
            .replace(/[?!.,;:()]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        return correctKnownKeywordTypos(cleaned);
    }

    const curatedStopWords = new Set([
        "a", "an", "and", "are", "as", "at", "be", "before", "but", "by", "can", "do",
        "does", "for", "from", "get", "have", "how", "i", "if", "in", "is", "it", "may",
        "me", "my", "need", "of", "on", "or", "our", "please", "tell", "than", "that",
        "the", "their", "them", "there", "they", "this", "to", "us", "we", "what", "when",
        "where", "whether", "which", "who", "will", "with", "would", "you", "your"
    ]);
    const curatedGenericTerms = new Set([
        "prsse", "programme", "programmes", "program", "programs", "school", "science",
        "student", "students", "admission", "admissions", "activity", "activities"
    ]);

    const curatedQA = [
        {
            id: "Q1",
            originalId: "Q1",
            topic: "PRSSE",
            informationAttribute: "ABOUT",
            question: "What is PRSSE?",
            answer: "Prof. Rajendra Singh Science Exploratory (PRSSE) is a science learning centre in Nagpur that encourages students to explore science through experiments, observation, investigation and hands-on activities.",
            patterns: [
                { re: /^(?:what is prsse|about prsse|tell me about prsse|overview of prsse|(?:what is )?prof\.? rajendra singh science exploratory|what does prsse do|explain prsse|prsse)$/, weight: 120 },
                { re: /^(?!.*\b(?:best way|unique|approach|established|founded)\b).*\bwhat (?:is|does) prsse\b/, weight: 95 }
            ],
            keywords: ["exploratory", "centre", "learning", "nagpur", "rajendra singh"]
        },
        {
            id: "Q2",
            originalId: "Q2",
            topic: "PRSSE and school education",
            question: "How is PRSSE different from my school?",
            answer: "School introduces you to scientific concepts. At PRSSE, you get opportunities to explore those concepts through practical experiments, laboratory activities, projects and discussions. The programmes complement school education rather than replace it.",
            patterns: [
                { re: /\b(?:different|difference)\b.*\bschool\b|\bschool\b.*\b(?:different|difference)\b/, weight: 120 },
                { re: /\b(?:replace|instead of|vs|versus)\b.*\bschool\b|\bschool\s+(?:vs|versus)\s+prsse\b|\bcompare\b.*\bschool\b/, weight: 105 }
            ],
            keywords: ["different", "difference", "replace", "complement"]
        },
        {
            id: "Q3",
            originalId: "Q3",
            topic: "Subjects at PRSSE",
            informationAttribute: "SUBJECTS",
            question: "Which subjects can I learn at PRSSE?",
            answer: "Students can explore Physics, Chemistry, Biology, Astronomy, Mathematics, Electronics, Technology and Design Thinking through various programmes and activities.",
            patterns: [
                { re: /^(?:courses?(?: offered| available)?|subjects?(?: offered| available| at prsse)?|science subjects?|what courses are available|which courses are available|which courses are offered|what subjects are offered|what subjects are taught|which subjects can i learn|what subjects can i learn)$/, weight: 125 },
                { re: /^(?!.*\b(?:grade|class|laboratory|lab|raman|bose|ramanujan|homi|raise|school)\b).*\b(?:which|what)\s+(?:subjects?|courses?)\b.*\b(?:learn|study|offer|offered|available|taught|teach|covered)\b/, weight: 110 },
                { re: /^(?!.*\b(?:grade|class|laboratory|lab|raman|bose|ramanujan|homi|raise|school|fair|exhibition|competition)\b).*\b(?:science\s+subjects?|(?:courses?|subjects?)\s+(?:offered|available|at\s+prsse|taught))\b/, weight: 108 }
            ],
            keywords: ["subjects", "courses", "learn", "physics", "chemistry", "biology", "astronomy", "mathematics", "electronics", "design thinking"]
        },
        {
            id: "Q4",
            originalId: "Q4",
            topic: "Academic requirements to join",
            question: "Do I need to be a topper or a very good science student to join?",
            answer: "Not necessarily. PRSSE welcomes students who are curious and interested in exploring science. Some specialised programmes have entrance examinations or specific selection criteria.",
            patterns: [
                { re: /\b(?:topper|toppers|very good|bright|intelligent|smart|high marks|good marks|high grades|good grades|percentage|merit)\b.*\b(?:science|join|student|prsse)\b|\b(?:need to be|only for)\s+(?:a\s+)?toppers?\b|^(?:topper|toppers)$/, weight: 120 },
                { re: /\b(?:average|weak|ordinary)\s+student\b.*\bjoin\b/, weight: 105 }
            ],
            keywords: ["topper", "toppers", "good", "curious", "marks", "join"]
        },
        {
            id: "Q5",
            originalId: "Q5",
            topic: "Hands-on experiments",
            informationAttribute: "ACTIVITIES",
            question: "Will I actually perform experiments, or will I only watch demonstrations?",
            answer: "Students get opportunities to perform experiments themselves, observe results, record data, discuss their findings and connect their observations with scientific concepts.",
            patterns: [
                { re: /\b(?:perform|do)\s+(?:practical\s+)?experiments?\b.*\b(?:watch|demonstrations?|demos?|ourselves|themselves|myself)\b/, weight: 125 },
                { re: /\bonly\s+watch\b.*\bdemonstrations?\b|\bwatch\s+demonstrations?\b/, weight: 115 },
                { re: /^(?!.*\b(?:syllabus|curriculum|school|safety|supervision|visit)\b).*\b(?:will i|do students|can students|are)\s+(?:actually\s+)?(?:perform\s+)?(?:experiments?|practicals?)(?:\s+hands[- ]on)?\b/, weight: 108 },
                { re: /^(?:experiments?|demonstrations?|practicals?|hands[- ]on experiments?)$/, weight: 100 }
            ],
            keywords: ["perform", "experiments", "watch", "demonstrations", "themselves", "practicals", "hands-on"]
        },
        {
            id: "Q6",
            originalId: "Q6",
            topic: "Joining without a science career plan",
            question: "Can I join PRSSE if I am not sure whether I want to become a scientist?",
            answer: "Yes. You can explore science, develop problem-solving skills and discover your interests. You do not need to have decided on a future career in science.",
            patterns: [
                { re: /\b(?:not sure|unsure)\b.*\b(?:become a scientist|science career|career in science)\b|\bbecome a scientist\b|\b(?:don't|do not) want to become a scientist\b|\bmust i become a scientist\b/, weight: 125 },
                { re: /\bnot decided\b.*\b(?:scientist|career|science)\b/, weight: 110 }
            ],
            keywords: ["not sure", "become", "scientist", "career", "decided", "unsure"]
        },
        {
            id: "Q7",
            originalId: "Q7",
            topic: "Grade eligibility",
            informationAttribute: "ELIGIBILITY",
            question: "Which classes can join PRSSE programmes?",
            answer: "PRSSE offers programmes for students from middle school to high school. The year-long Laboratory Training Programme is designed for Grades 6–9, while other programmes and camps cater to different grades. Eligibility depends on the programme. Please confirm current eligibility before publishing.",
            patterns: [
                { re: /\b(?:which|what)\s+(?:class|classes|grades?)\s+(?:can|are eligible to|may)\s+(?:join|apply|participate in)\s+(?:prsse|the)?\s*programmes?\b/, weight: 120 },
                { re: /^(?!.*\b(?:visit|school visit|one-day|ltp|lep|laboratory training|laboratory exposure|explorer|raise|teacher|raman|bose|ramanujan|homi|class\s*\d+|grade\s*\d+)\b).*\b(?:which|what)\s+(?:class|classes|grades?)(?:\s+can\s+join)?\b/, weight: 112 },
                { re: /^(?:(?:eligible|eligibility)\s+(?:classes|grades)|(?:grade|class)\s+(?:eligibility|criteria)|age or grade criteria)$/, weight: 105 }
            ],
            keywords: ["classes", "grades", "middle", "high", "eligibility", "join"]
        },
        {
            id: "Q8",
            originalId: "Q8",
            topic: "Laboratory Training Programme admission",
            programme: "Laboratory Training Programme",
            informationAttribute: "REGISTRATION",
            question: "How can I get admission to the Laboratory Training Programme?",
            answer: "Admission is through a merit-based entrance examination. Students should check the current admission notification for eligible grades, examination date, syllabus and registration procedure.",
            patterns: [
                { re: /^(?:admission|admissions|admission process|how do i get admission|how to get admission|admission procedure|entrance admission)$/, weight: 125 },
                { re: /\b(?:how|process|procedure|get|apply)\b.*\badmission\b.*\blaboratory training programme\b|\blaboratory training programme\s+(?:admission|admissions|application|process)\b|\badmission\s+(?:in|to|for)\s+laboratory training programme\b/, weight: 125 },
                { re: /^(?!.*\b(?:schedule|dates?|window|syllabus|pattern|fee|fees|middle|year|notice|notices|form|forms|select|selected|before|visit|open|opens|event|fair|webinar|exhibition|workshop)\b).*\b(?:admission process|how (?:can|do) i get admission|how to get admission)\b/, weight: 110 }
            ],
            keywords: ["admission", "laboratory training programme", "entrance", "merit", "process"]
        },
        {
            id: "Q9",
            originalId: "Q9",
            topic: "Mid-year admission",
            question: "Can I join PRSSE in the middle of the academic year?",
            answer: "Admission schedules vary by programme. Some programmes have a fixed entrance examination, while others may have different registration arrangements. Contact PRSSE to check whether seats are available.",
            patterns: [
                { re: /\b(?:middle|mid|mid-year|mid year|mid-session|mid session|during)\b.*\b(?:academic\s+)?year\b.*\bjoin\b|\bjoin\b.*\b(?:middle|mid|during)\b.*\b(?:academic\s+)?year\b/, weight: 125 },
                { re: /\b(?:middle\s+year|mid-year|mid year|mid-session|mid session|late)\s+admission\b/, weight: 118 }
            ],
            keywords: ["middle", "academic", "year", "mid-year", "late", "mid-session"]
        },
        {
            id: "Q10",
            originalId: "Q10",
            topic: "Time commitment and schedule",
            informationAttribute: "SCHEDULE",
            question: "How much time will I need to spend at PRSSE?",
            answer: "The year-long Laboratory Training Programme generally involves a two-hour session every week. Other programmes may have different schedules, including monthly laboratory sessions or more intensive weekly sessions.",
            patterns: [
                { re: /^(?:timings?|what (?:is|are) (?:the |your )?(?:prsse |class |session |programme )?timings?|tell me (?:about )?(?:the )?timings?|prsse timings?|(?:class|session|programme)\s+timings?|time commitment|weekly hours)$/, weight: 120 },
                { re: /^(?:(?:what (?:is|are) (?:the )?)?(?:class |session |programme )?schedules?|timetable)(?!.*\badmission\b)$/, weight: 112 },
                { re: /\bhow much time\b.*\b(?:spend|need|take|required)\b.*(?:\b(?:at\s+prsse|prsse|programme|programmes|lab|laboratory|session|sessions|here)\b)|\bhow much time\s+(?:will|do)\s+i\s+(?:need\s+to\s+)?spend\b/, weight: 125 },
                { re: /\b(?:weekly|monthly)\s+(?:time|hours|commitment|duration)\b/, weight: 105 },
                { re: /\bhow often\b.*\blab(?:oratory)?\s+sessions?\b/, weight: 105 }
            ],
            keywords: ["time", "spend", "hours", "week", "weekly", "session", "duration", "timings"]
        },
        {
            id: "Q11",
            originalId: "Q11",
            topic: "Science competitions preparation",
            question: "Will PRSSE help me prepare for science competitions?",
            answer: "Yes. Selected programmes provide conceptual enrichment, practical training and mentoring for competitions such as the Dr. Homi Bhabha Balvaidnyanik Spardha, Science Olympiads and other science and mathematics competitions.",
            patterns: [
                { re: /\b(?:prepare|preparation|help|mentor|mentoring|coaching|training)\b.*\b(?:competitions?|olympiads?|homi bhabha|spardha)\b/, weight: 120 },
                { re: /^(?!.*\b(?:register|registration|eligible|eligibility|form)\b).*\b(?:science competitions?|competitions?|olympiads?|balvaidnyanik spardha)\b/, weight: 105 }
            ],
            keywords: ["prepare", "competitions", "olympiads", "homi bhabha", "spardha", "mentoring"]
        },
        {
            id: "Q12",
            originalId: "Q12",
            topic: "Completion certificates",
            question: "Will I receive a certificate after completing a programme?",
            answer: "Certificate arrangements may differ between programmes. Please check the details of the specific programme before registering.",
            patterns: [
                { re: /\b(?:certificate|certificates|certification)\b/, weight: 120 }
            ],
            keywords: ["certificate", "certificates", "completing"]
        },
        {
            id: "Q13",
            originalId: "Q13",
            topic: "Visiting PRSSE before admission",
            informationAttribute: "VISITORS",
            question: "Can I visit PRSSE before taking admission?",
            answer: "Interested students and parents can contact PRSSE to enquire about a visit to the centre and its laboratory facilities. Please confirm the available visiting hours before coming.",
            patterns: [
                { re: /\b(?:visit|tour|see)\b.*\b(?:before|prior to)\b.*\b(?:admission|joining|enrolling|registering)\b|\bpre[- ]admission\s+visit\b/, weight: 125 },
                { re: /^(?!.*\b(?:school|hours|when|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b).*\b(?:can i|can we|can parents)\s+visit\s+(?:prsse|the centre|the lab|the laboratory)\b/, weight: 105 }
            ],
            keywords: ["visit", "before", "admission", "centre", "enquire"]
        },
        {
            id: "Q14",
            originalId: "Q14",
            topic: "Benefits for students",
            question: "How will PRSSE benefit my child?",
            answer: "PRSSE helps students develop scientific curiosity, conceptual understanding, critical thinking, observation skills, creativity and confidence through practical learning experiences.",
            patterns: [
                { re: /\b(?:how will|how does|what are the)\s+(?:it|prsse\s+)?(?:benefit|benefits|help)\b.*\b(?:child|student|students|my)\b|\b(?:how will|how does)\s+(?:it|prsse)\s+(?:benefit|help)\b/, weight: 125 },
                { re: /\bbenefits?\s+(?:of\s+(?:joining\s+)?prsse|for\s+(?:students|child))\b|\bstudent\s+benefits?\b|\bwhy join prsse\b/, weight: 115 },
                { re: /^(?:benefits?|advantages?)$/, weight: 100 }
            ],
            keywords: ["benefit", "benefits", "curiosity", "critical thinking", "confidence", "child"]
        },
        {
            id: "Q15",
            originalId: "Q15",
            topic: "Balancing PRSSE with school studies",
            question: "Will PRSSE interfere with my child's regular school studies?",
            answer: "PRSSE programmes are designed to complement school education. The weekly Laboratory Training Programme has a defined schedule, allowing students to plan their schoolwork alongside their laboratory sessions.",
            patterns: [
                { re: /\b(?:interfere|affect|hamper|disturb|clash|manage|balance)\b.*\b(?:school\s+studies|regular\s+school|schoolwork|academics)\b/, weight: 125 },
                { re: /\b(?:interfere|clash)\b.*\bschool\b/, weight: 115 }
            ],
            keywords: ["interfere", "regular", "schoolwork", "studies", "balance"]
        },
        {
            id: "Q16",
            originalId: "Q16",
            topic: "Non-science career interests",
            question: "Is PRSSE only for students who want to pursue science in the future?",
            answer: "No. Scientific thinking, problem-solving, observation and analytical skills are useful across many fields. Students from different academic interests can benefit from experiential learning.",
            patterns: [
                { re: /\bonly for\b.*\b(?:pursue science|science in the future|future in science|science career)\b/, weight: 125 },
                { re: /\b(?:non-science\s+students?|different academic interests|other\s+(?:academic\s+|career\s+)?(?:fields|interests)|not pursuing science|(?:do not|don't) want to pursue science)\b/, weight: 115 }
            ],
            keywords: ["only", "pursue", "future", "fields", "academic interests"]
        },
        {
            id: "Q17",
            originalId: "Q17",
            topic: "Laboratory Training vs Laboratory Exposure Programme",
            question: "What is the difference between the Laboratory Training Programme and the Laboratory Exposure Programme?",
            answer: "The Laboratory Training Programme offers regular weekly laboratory sessions throughout the academic year. The Laboratory Exposure Programme provides extended laboratory experiences once a month and is suitable for students who cannot attend weekly sessions.",
            patterns: [
                { re: /\b(?:difference|compare|comparison|vs|versus)\b.*\blaboratory training programme\b.*\blaboratory exposure programme\b|\b(?:difference|compare|vs|versus)\b.*\blaboratory exposure programme\b.*\blaboratory training programme\b/, weight: 130 },
                { re: /\blaboratory training programme\b.*\b(?:vs|versus|or|difference|compare|compared to|different from)\b.*\blaboratory exposure programme\b|\blaboratory exposure programme\b.*\b(?:vs|versus|or|difference|compare|compared to|different from)\b.*\blaboratory training programme\b/, weight: 130 },
                { re: /\bhow is\b.*\blaboratory training\b.*\bdifferent from\b.*\blaboratory exposure\b/, weight: 120 }
            ],
            keywords: ["difference", "laboratory training", "laboratory exposure", "weekly", "month"]
        },
        {
            id: "Q18",
            originalId: "Q18",
            topic: "Guidance during laboratory activities",
            question: "Are students guided during laboratory activities?",
            answer: "Yes. Students work under the guidance of experienced educators and trainers who help them understand the experiments, follow appropriate procedures, observe results and discuss their learning.",
            patterns: [
                { re: /^(?!.*\bsafety\b).*\b(?:guided|guidance|mentors?|mentoring|trainers?|educators?|help)\b.*\b(?:during|in)\b.*\b(?:lab|laboratory|experiments?|sessions?|activities)\b/, weight: 125 },
                { re: /\b(?:are\s+(?:students|child)\s+guided|guided\s+experiments?)\b/, weight: 120 },
                { re: /^(?:guidance|lab guidance|mentoring)$/, weight: 105 }
            ],
            keywords: ["guided", "guidance", "educators", "trainers", "during", "mentoring"]
        },
        {
            id: "Q19",
            originalId: "Q19",
            topic: "Individual attention",
            question: "Does PRSSE provide individual attention to students?",
            answer: "PRSSE programmes include guided activities and mentoring. The level of individual attention depends on the programme and batch size. Parents can enquire about these details before admission.",
            patterns: [
                { re: /\b(?:individual|personal|one-on-one|1-on-1|1 on 1)\s+attention\b|\bstudent[- ]teacher\s+ratio\b/, weight: 125 },
                { re: /\bbatch\s+size\b.*\battention\b/, weight: 110 }
            ],
            keywords: ["individual", "personal", "attention", "batch size", "mentoring"]
        },
        {
            id: "Q20",
            originalId: "Q20",
            topic: "Programme readiness",
            question: "How can I know whether my child is ready for a particular programme?",
            answer: "You can review the programme's grade eligibility and admission criteria or contact the PRSSE team for guidance. The team can help you understand which programme is appropriate for your child's current grade and interests.",
            patterns: [
                { re: /\b(?:child|student)\s+(?:is\s+)?ready\b|\bready\s+for\s+a\s+(?:particular\s+)?programme\b|\bprogramme\s+readiness\b|^(?:readiness|programme readiness)$/, weight: 125 },
                { re: /\b(?:how (?:can|do) i know|which programme is)\b.*\b(?:appropriate|right|suitable|ready|fits)\b.*\b(?:child|student)\b/, weight: 115 }
            ],
            keywords: ["ready", "particular", "appropriate", "child", "readiness"]
        },
        {
            id: "Q21",
            originalId: "Q21",
            topic: "Programme fees",
            informationAttribute: "FEES",
            question: "What are the programme fees?",
            answer: "Fees vary as per the program, kindly check details of each program.",
            patterns: [
                { re: /^(?:fees?|fee|cost|charges?|fee structure|programme fees?|program fees?|course fees?|tuition fees?|what are the fees|what is the cost|how much are the fees|what is the fee|how much does it cost|what about its fee)$/, weight: 125 },
                { re: /^(?!.*\b(?:payment|options?|entrance|exam|application|additional|extra|scholarship|concession|raise|laboratory training|laboratory exposure|homi bhabha|ramanujan|bose|raman|explorer|summer camp|crash course|seelab)\b).*\b(?:what are|what is|how much|tell me about)\b.*\b(?:programme\s+)?(?:fees?|cost)\b/, weight: 110 },
                { re: /^(?!.*\b(?:entrance|exam|raise|laboratory training|laboratory exposure|homi bhabha|ramanujan|bose|raman|explorer|summer camp|crash course|seelab)\b).*\bhow much does (?:it|the programme) cost\b/, weight: 110 }
            ],
            keywords: ["fees", "fee", "cost", "programme"]
        },
        {
            id: "Q22",
            originalId: "Q22",
            topic: "Additional costs",
            informationAttribute: "FEES",
            question: "Are there any additional costs apart from the programme fee?",
            answer: "No",
            patterns: [
                { re: /\b(?:additional|extra|hidden|other)\s+(?:cost|costs|charge|charges|fee|fees)\b/, weight: 125 },
                { re: /\bapart from the (?:programme )?fee\b/, weight: 120 }
            ],
            keywords: ["additional", "extra", "apart", "costs", "charges"]
        },
        {
            id: "Q23",
            originalId: "Q23",
            topic: "PRSSE location",
            informationAttribute: "LOCATION",
            question: "Where is PRSSE located?",
            answer: "2nd Floor, Tarkunde Dharampeth High School, near Shankar Nagar Metro Station, North Ambazari Road, Nagpur – 440010.",
            patterns: [
                { re: /^(?:where is prsse located|where are you located|where is prsse|location|address|directions|prsse location|prsse address|where is your centre|how (?:can i|to) reach prsse|directions to prsse)$/, weight: 125 },
                { re: /^(?!.*\b(?:contact|phone|call|email|visit|open|hours)\b).*\b(?:where\s+(?:is|are)\s+(?:prsse|you|the centre|it)\s*(?:located|situated)?|what is (?:the|prsse's|your) address|location of prsse)\b/, weight: 115 }
            ],
            keywords: ["located", "location", "address", "directions", "reach"]
        },
        {
            id: "Q24",
            originalId: "Q24",
            topic: "PRSSE contact information",
            informationAttribute: "CONTACT",
            question: "How can parents contact PRSSE?",
            answer: "Phone/WhatsApp: 7249811866\nEmail: [prsscienceexploratory@gmail.com](mailto:prsscienceexploratory@gmail.com)\nWebsite: [www.prsscienceexploratory.in](http://www.prsscienceexploratory.in)",
            patterns: [
                { re: /^(?:contact|contact details|contact information|contact info|how can parents contact prsse|how can i contact prsse|how to contact prsse|whatsapp|whatsapp number|phone|phone number|email|phone and email)$/, weight: 125 },
                { re: /^(?!.*\b(?:not answered|website|collaborate|visit|school|arrange|fees?|payment)\b).*\b(?:how (?:can|do) (?:parents|i|we) contact|contact details|contact info(?:rmation)?|whatsapp)\b/, weight: 115 }
            ],
            keywords: ["contact", "parents", "whatsapp", "phone", "email", "website"]
        },
        {
            id: "Q25",
            originalId: "Q25",
            topic: "School laboratory visits",
            question: "Can schools arrange a laboratory visit for their students?",
            answer: "Yes. PRSSE offers one-day school visits that give students practical laboratory experiences in Physics, Chemistry, Biology and STEM/DIY activities. Schools can contact PRSSE to discuss available dates and suitable themes.",
            patterns: [
                { re: /^(?!.*\b(?:which grades?|what grades?|grades?|classes?|how (?:can|do|to))\b).*\bcan\s+(?:our\s+|a\s+)?schools?\s+(?:arrange|book|organise|plan)\b.*\bvisit\b/, weight: 125 },
                { re: /^(?!.*\b(?:which grades?|what grades?|grades?|which classes?|classes?|how (?:can|do|to)|arrange|book|syllabus|curriculum|outside nagpur|before)\b).*\b(?:school\s+(?:lab(?:oratory)?\s+)?visits?|one-day\s+(?:school\s+|lab(?:oratory)?\s+)?visits?|school field trips?)\b/, weight: 110 }
            ],
            keywords: ["schools", "arrange", "laboratory", "visit", "one-day"]
        },
        {
            id: "Q26",
            originalId: "Q26",
            topic: "Grades for school laboratory visit",
            question: "Which grades can participate in a school laboratory visit?",
            answer: "The one-day laboratory experience is designed for students in Grades 5–10, with activities planned for different grade groups. Confirm the current offering before publishing.",
            patterns: [
                { re: /\b(?:which|what|eligible)?\s*(?:grades?|class|classes)\b.*\b(?:school\s+(?:laboratory\s+)?visits?|one-day\s+(?:school|laboratory)\s+visits?|school field trips?)\b/, weight: 135 },
                { re: /\b(?:school\s+(?:laboratory\s+)?visit|one-day\s+visit)\s+(?:grades?|classes?)\b/, weight: 125 }
            ],
            keywords: ["grades", "participate", "school", "visit", "one-day"]
        },
        {
            id: "Q27",
            originalId: "Q27",
            topic: "Arranging a school visit",
            question: "How can a school arrange a visit to PRSSE?",
            answer: "The school can contact PRSSE to discuss the number of students, preferred date and grade group. The centre can then help coordinate a suitable visit.",
            patterns: [
                { re: /\bhow\s+(?:can|does|do|to)\s+(?:(?:a\s+)?schools?\s+)?(?:arrange|book|plan|coordinate|schedule)\s+(?:a\s+)?(?:school\s+)?visit\b/, weight: 135 },
                { re: /\b(?:arrange|book|coordinate)\s+(?:a\s+)?school visit\b/, weight: 125 }
            ],
            keywords: ["how", "school", "arrange", "coordinate", "visit", "preferred date"]
        },
        {
            id: "Q28",
            originalId: "Q28",
            topic: "Curriculum-aligned school experiments",
            question: "Can teachers bring students for experiments related to their school syllabus?",
            answer: "Yes. PRSSE's activities are designed to complement school learning. Schools can discuss their curriculum requirements with the PRSSE team while planning a visit.",
            patterns: [
                { re: /\b(?:teachers?|schools?)\s+(?:bring\s+students|plan a visit)\b.*\b(?:syllabus|curriculum)\b/, weight: 135 },
                { re: /\bexperiments?\s+(?:related to|based on|for)\s+(?:their\s+|the\s+)?(?:school\s+)?(?:syllabus|curriculum)\b|\b(?:school\s+)?(?:syllabus|curriculum)\s+experiments?\b(?:\s+(?:for|during)\s+(?:school|visit|students|teachers?)\b)?/, weight: 135 }
            ],
            keywords: ["teachers", "bring", "experiments", "syllabus", "curriculum"]
        },
        {
            id: "Q29",
            originalId: "Q29",
            topic: "Teacher training programmes",
            informationAttribute: "TEACHERS",
            question: "Does PRSSE conduct teacher training programmes?",
            answer: "Yes. PRSSE conducts teacher development programmes that focus on experiential learning, inquiry-based teaching, hands-on activities, innovative teaching methods and effective classroom practices.",
            patterns: [
                { re: /\b(?:does prsse|do you)\s+(?:conduct|offer|have|run)\s+teacher\s+(?:training|development)\s+programmes?\b/, weight: 125 },
                { re: /^(?!.*\b(?:raise|non-science|do not teach science|customised|collaborate|deadline)\b).*(?:\bteacher\s+(?:training|development)(?:\s+(?:programmes?|workshops?))?\b|\bdevelopment\s+programmes?\s+for\s+teachers?\b|^(?:workshops?\s+for\s+teachers?|teacher\s+induction)$)/, weight: 115 }
            ],
            keywords: ["teacher", "training", "development", "conduct", "teaching methods"]
        },
        {
            id: "Q30",
            originalId: "Q30",
            topic: "Customised school workshops",
            question: "Can PRSSE conduct a customised workshop for our school?",
            answer: "Schools can contact PRSSE to discuss their requirements, such as the subject, grade group, teacher training needs or desired learning outcomes. The centre can then explore suitable workshop arrangements.",
            patterns: [
                { re: /\b(?:customised|custom|tailored|special)\s+(?:school\s+)?workshops?\b|\bworkshops?\s+for\s+(?:our|a)\s+school\b/, weight: 125 }
            ],
            keywords: ["customised", "tailored", "workshop", "school", "requirements", "arrangements"]
        },
        {
            id: "Q31",
            originalId: "Q31",
            topic: "RAISE programme",
            programme: "RAISE Teacher Development",
            informationAttribute: "TEACHERS",
            question: "What is the RAISE programme?",
            answer: "RAISE is a teacher development initiative that promotes innovative, hands-on and inquiry-driven approaches to teaching Science and Mathematics. It helps teachers design engaging learning experiences and apply experiential learning strategies in their classrooms.",
            patterns: [
                { re: /^(?:what is (?:the )?raise(?: programme)?|raise|raise programme|tell me about raise|explain raise)$/, weight: 125 },
                { re: /^(?!.*\b(?:timing|timings|schedule|hours|date|start|when|fee|fees|cost|charge|charges|payment|eligib\w*|attend|join|participat\w*|who can|classes|grades?|duration|how long|syllabus|subjects?)\b).*\braise\b/, weight: 105 }
            ],
            keywords: ["raise", "initiative", "teacher development"]
        },
        {
            id: "Q32",
            originalId: "Q32",
            topic: "Non-science teacher participation",
            informationAttribute: "TEACHERS",
            question: "Can teachers participate in PRSSE programmes even if they do not teach science?",
            answer: "Some programmes may be suitable for teachers from different disciplines, particularly those involving experiential learning, design thinking and interdisciplinary activities. Teachers should check the eligibility and focus of the specific programme.",
            patterns: [
                { re: /\bteachers?\b.*\b(?:do not teach science|don't teach science|not teach science|non-science|other subjects|different disciplines)\b/, weight: 130 },
                { re: /\b(?:non-science|other subject)\s+teachers?\b/, weight: 120 }
            ],
            keywords: ["teachers", "participate", "do not teach science", "disciplines", "interdisciplinary"]
        },
        {
            id: "Q33",
            originalId: "Q33",
            topic: "PRSSE learning approach",
            informationAttribute: "APPROACH",
            question: "What makes PRSSE's learning approach unique?",
            answer: "PRSSE encourages students to learn by doing. Instead of simply memorising scientific facts, students are encouraged to observe, ask questions, explore, experiment, analyse, discuss and apply what they learn.",
            patterns: [
                { re: /\b(?:what makes|why is)\b.*\b(?:prsse|learning\s+approach|teaching\s+(?:approach|method|methodology)|pedagogy)\b.*\bunique\b|\bunique\b.*\b(?:prsse|learning|approach)\b/, weight: 125 },
                { re: /\b(?:learning\s+approach|teaching\s+methodology|pedagogy)\b/, weight: 112 }
            ],
            keywords: ["unique", "learning approach", "methodology", "memorising", "learn by doing"]
        },
        {
            id: "Q34",
            originalId: "Q34",
            topic: "Facilities at PRSSE",
            informationAttribute: "FACILITIES",
            question: "What facilities are available at PRSSE?",
            answer: "PRSSE provides laboratory facilities and learning resources for hands-on exploration across multiple scientific disciplines. Students can participate in practical experiments, workshops, research projects and exploratory activities.",
            patterns: [
                { re: /^(?:facilities|infrastructure|what facilities are available(?: at prsse)?|what facilities do you have|lab(?:oratory)? facilities)$/, weight: 125 },
                { re: /^(?!.*\b(?:transport|sky.?watching|astronomy equipment|seating|parking|wifi|cafeteria|how many)\b).*\b(?:what\s+(?:(?:lab|laboratory)\s+)?(?:facilities|infrastructure)|which\s+(?:(?:lab|laboratory)\s+)?facilities|\binfrastructure\b)\b/, weight: 112 }
            ],
            keywords: ["facilities", "resources", "infrastructure", "available"]
        },
        {
            id: "Q35",
            originalId: "Q35",
            topic: "Interaction with scientists and experts",
            question: "Do students get opportunities to interact with scientists and experts?",
            answer: "Yes. PRSSE organises expert talks, webinars, workshops and other learning opportunities involving experienced educators, scientists and researchers.",
            patterns: [
                { re: /\b(?:interact|interaction|meet|talk|speak)\s+(?:with\s+)?(?:scientists?|experts?|researchers?)\b/, weight: 125 },
                { re: /\bexpert\s+talks?\b|\bopportunities to interact\b|^(?:experts?|scientists?)$/, weight: 110 }
            ],
            keywords: ["interact", "experts", "researchers", "expert talks", "scientists"]
        },
        {
            id: "Q36",
            originalId: "Q36",
            topic: "Activities outside regular laboratory sessions",
            question: "Does PRSSE organise activities outside regular laboratory sessions?",
            answer: "Yes. Activities include sky-watching sessions, science shows, workshops, science competitions, exhibitions and other enrichment events.",
            patterns: [
                { re: /\b(?:activities|events?)\s+(?:outside|apart from|beyond)\s+(?:regular\s+)?(?:lab|laboratory)\s+(?:sessions?|activities)\b|\b(?:outside|apart from|beyond)\s+(?:regular\s+)?(?:lab|laboratory)\s+(?:sessions?|activities)\b/, weight: 130 },
                { re: /\b(?:science shows?|enrichment events?|extracurricular activities)\b/, weight: 110 },
                { re: /^(?:exhibitions?|sky-?watching|science shows?)$/, weight: 100 }
            ],
            keywords: ["outside", "regular", "science shows", "exhibitions", "enrichment"]
        },
        {
            id: "Q37",
            originalId: "Q37",
            topic: "Parent and community participation",
            informationAttribute: "CITIZENS",
            question: "Can parents participate in any PRSSE activities?",
            answer: "Yes. PRSSE also conducts community-oriented activities, including Citizen Science programmes and workshops that encourage families to engage with science through observation, exploration and hands-on learning.",
            patterns: [
                { re: /\b(?:can|do)\s+(?:parents?|families?)\s+(?:participate|join|take part)\b|^(?:parents?\s+participate|parent\s+participation|citizen\s+science(?:\s+activities)?)$/, weight: 125 },
                { re: /\bactivities\s+for\s+(?:parents?|families?)\b|\b(?:parent|family)\s+activities\b|\bcitizen\s+science\s+(?:activities|programmes?)\b/, weight: 115 }
            ],
            keywords: ["parents", "participate", "families", "community", "citizen science"]
        },
        {
            id: "Q38",
            originalId: "Q38",
            topic: "Staying updated about programmes and events",
            question: "How can I stay updated about upcoming programmes and events?",
            answer: "Visitors can check the PRSSE website and instagram handle https://www.instagram.com/prs_science_exploratory/?hl=en for programme announcements, admission notifications and event updates. They can also contact the centre directly for information about upcoming activities.",
            patterns: [
                { re: /\b(?:stay\s+updated|keep\s+updated|get\s+updates|follow\s+updates|follow prsse|instagram|social\s+media)\b/, weight: 125 },
                { re: /\bhow\s+(?:can|do)\s+i\s+(?:know|hear|stay informed|follow)\s+about\s+upcoming\b|^(?:event\s+updates?|instagram|social\s+media)$/, weight: 115 }
            ],
            keywords: ["updated", "instagram", "upcoming", "notifications", "updates"]
        },
        {
            id: "Q39",
            originalId: "Q39",
            topic: "Getting started with PRSSE",
            question: "I am interested in PRSSE. What should I do first?",
            answer: "Explore the programmes section of the website to understand the available opportunities. If you are a student or parent, check the eligibility criteria and admission schedule. If you are a teacher or school representative, contact PRSSE to discuss your requirements.",
            patterns: [
                { re: /\binterested in prsse\b|\bwhat should i do first\b|\bwhere do i start\b|\bhow to (?:get started|start with prsse)\b|^(?:get started|getting started|new to prsse)$/, weight: 125 }
            ],
            keywords: ["interested", "first", "start", "begin"]
        },
        {
            id: "Q40",
            originalId: "Q40",
            topic: "Questions not answered on the website",
            question: "Can I contact PRSSE if I have a question that is not answered on the website?",
            answer: "Absolutely. You can contact the PRSSE team by phone or email for information about programmes, admission, school visits, teacher training and other activities.",
            patterns: [
                { re: /\bquestion\b.*\bnot\s+(?:answered|listed|available|covered|found|on)\b.*\b(?:website|site)\b|\b(?:unlisted|unanswered)\s+questions?\b/, weight: 130 },
                { re: /\bnot\s+answered\s+on\s+(?:the\s+)?(?:website|site)\b/, weight: 125 }
            ],
            keywords: ["question", "not answered", "website", "contact", "unanswered"]
        },
        {
            id: "Q41",
            originalId: "Q41",
            topic: "Recommending PRSSE",
            question: "Can I recommend PRSSE to my school or friends?",
            answer: "Yes. Students, parents and teachers are welcome to share information about PRSSE's programmes with others who may be interested in experiential science learning.",
            patterns: [
                { re: /\b(?:recommend|refer|share)\b.*\b(?:prsse|to\s+(?:my\s+)?school|to\s+friends)\b/, weight: 125 }
            ],
            keywords: ["recommend", "refer", "friends", "share"]
        },
        {
            id: "Q42",
            originalId: "Q42",
            topic: "Understanding what PRSSE does",
            question: "What is the best way to understand what PRSSE does?",
            answer: "Explore the programme details, photographs, event reports and student learning experiences on the website. You can also contact the centre to enquire about a visit and experience the learning environment firsthand.",
            patterns: [
                { re: /\bbest way to understand\b|\bunderstand what prsse does\b|\bexperience\b.*\bfirsthand\b/, weight: 125 }
            ],
            keywords: ["best way", "understand", "firsthand", "experience"]
        },
        {
            id: "Q43",
            originalId: "Q43",
            topic: "Current admission schedule",
            question: "What is the current admission schedule?",
            answer: "June 2026 - March 2027",
            patterns: [
                { re: /^(?:admission schedule|current admission schedule|what is the admission schedule|when is admission|when does admission (?:open|start|begin)|admission window)$/, weight: 125 },
                { re: /^(?!.*\b(?:event|summer camp|science fair|webinar)\b).*(?:\b(?:current\s+)?admission\s+(?:schedule|dates?|window)\b|\bwhen does admission (?:open|start|begin)\b)/, weight: 118 }
            ],
            keywords: ["current", "admission", "schedule", "dates"]
        },
        {
            id: "Q44",
            originalId: "Q44",
            topic: "Entrance examination syllabus and pattern",
            question: "What is the entrance examination syllabus and pattern?",
            answer: "Pattern may vary every year, syllabus is of middle school science Maharashtra State Board and CBSE",
            patterns: [
                { re: /^(?:syllabus|pattern|exam syllabus|entrance syllabus|entrance exam syllabus|exam pattern|entrance exam pattern|entrance pattern|syllabus and pattern)$/, weight: 125 },
                { re: /^(?!.*\b(?:school\s+(?:syllabus|visit)|curriculum\s+experiments?|experiments?\b.*\b(?:school|visit)|teachers?|raise|explorer|grade\s+\d+|class\s+\d+)\b).*\b(?:entrance\s+(?:exam(?:ination)?|test)\s+)?(?:syllabus|pattern)\b/, weight: 115 }
            ],
            keywords: ["syllabus", "pattern", "entrance", "examination", "cbse", "state board"]
        },
        {
            id: "Q45",
            originalId: "Q45",
            topic: "Current programme fees and payment options",
            informationAttribute: "FEES",
            question: "What are the current programme fees and payment options?",
            answer: "Contact PRSSE office",
            patterns: [
                { re: /\b(?:payment|payment\s+options?|payment\s+methods?|how\s+to\s+pay|mode\s+of\s+payment|pay\s+fees?)\b/, weight: 125 },
                { re: /\bcurrent\s+programme\s+fees?\b.*\bpayment\b/, weight: 130 }
            ],
            keywords: ["payment", "options", "pay", "current", "fees"]
        },
        {
            id: "Q47",
            originalId: "Q47",
            topic: "Missed session arrangements",
            question: "What happens if a student misses a session?",
            answer: "Few extra sessions are conducted throughout the year, students can attend those sessions to cover his/her missed part.",
            patterns: [
                { re: /\b(?:miss|misses|missed|absent|skip|skipped)\b.*\b(?:session|sessions|class|classes|lab|lecture)\b/, weight: 125 },
                { re: /\b(?:make up|makeup|cover)\b.*\b(?:missed|session|class)\b/, weight: 115 }
            ],
            keywords: ["miss", "misses", "missed", "absent", "session", "class", "cover"]
        },
        {
            id: "Q48",
            originalId: "Q48",
            topic: "Laboratory safety measures and supervision",
            question: "What safety measures and supervision are in place for laboratory activities?",
            answer: "All the sessions are conducted in the presence of the teacher only, no student can do anything with chemicals/instruments without the teacher's permission. All lab sessions are guided. Students wear aprons while working in the Chemistry Lab",
            patterns: [
                { re: /\b(?:safety|safe|supervision|supervised|apron|aprons|chemicals?|instruments?)\b.*\b(?:lab|laboratory|activities|sessions?|measures?|permission|children|students?)\b|\b(?:chemicals?\s+safety|safety\s+(?:measures?|rules?)|lab\s+safety|is the lab safe|safe for children)\b|^(?:safety|supervision)$/, weight: 125 }
            ],
            keywords: ["safety", "measures", "supervision", "aprons", "chemicals", "instruments"]
        },
        {
            id: "Q49",
            originalId: "Q49",
            topic: "Transport facilities",
            question: "Are transport facilities available, or must parents arrange transport?",
            answer: "Currently, no such facilities are available, parents must arrange transport.",
            patterns: [
                { re: /\b(?:transport|transportation|bus|buses|van|cab|pick\s*(?:up|and\s*drop)|conveyance)\b/, weight: 125 }
            ],
            keywords: ["transport", "transportation", "bus", "van", "arrange"]
        },
        {
            id: "Q50",
            originalId: "Q50",
            topic: "Continuing after completing a programme",
            question: "How can a student continue after completing one programme?",
            answer: "Student may continue after completing one program, his/her behaviour, attendance and performance is considered throughout the year for admission in the another program",
            patterns: [
                { re: /\b(?:continue|rejoin|re-join|next\s+programme|another\s+programme)\b.*\b(?:completing|after|finishing|course|programme)\b|\b(?:join|continue)\s+after\s+completing\b/, weight: 125 }
            ],
            keywords: ["continue", "completing", "after", "attendance", "performance", "another"]
        },
        {
            id: "Q51",
            originalId: "Q51",
            topic: "Programmes for students outside Nagpur",
            question: "Are programmes available for students who live outside Nagpur?",
            answer: "Yes, one day school visits and open workshops for all are available for outside students.",
            patterns: [
                { re: /\b(?:outside\s+nagpur|outstation|other\s+cit(?:y|ies)|not\s+from\s+nagpur|live\s+outside)\b/, weight: 125 }
            ],
            keywords: ["outside", "nagpur", "outstation", "live"]
        },
        {
            id: "Q52",
            originalId: "Q52",
            topic: "School and teacher collaboration",
            question: "How can schools and teachers collaborate with PRSSE?",
            answer: "Contact PRSSE office",
            patterns: [
                { re: /\b(?:collaborate|collaboration|partner|partnership|tie\s*up|tie-up)\b.*\b(?:prsse|schools?|teachers?)\b|\b(?:schools?|teachers?)\b.*\bcollaborat\w*\b|^(?:collaborat\w*|partnership)$/, weight: 125 }
            ],
            keywords: ["collaborate", "collaboration", "partner", "partnership", "schools", "teachers"]
        },
        {
            id: "Q53",
            originalId: "Q53",
            topic: "Scholarships and financial assistance",
            question: "Are there scholarships, concessions or financial assistance options?",
            answer: "Yes",
            patterns: [
                { re: /\b(?:scholarship|scholarships|concession|concessions|financial\s+assistance|financial\s+aid|fee\s+waiver|discount)\b/, weight: 125 }
            ],
            keywords: ["scholarship", "scholarships", "concession", "concessions", "financial", "assistance"]
        },
        {
            id: "Q54",
            originalId: "Q54",
            topic: "Student selection criteria",
            question: "How are students selected for each programme?",
            answer: "Entrance exam and personal interview",
            patterns: [
                { re: /\bhow\s+are\s+students?\s+selected\b|\bselection\s+(?:process|criteria|method)\b|\bpersonal\s+interview\b|^(?:selection|interview)$/, weight: 125 }
            ],
            keywords: ["selected", "selection", "interview", "entrance"]
        },
        {
            id: "Q56-A",
            originalId: "Q56-A",
            topic: "Programme waiting lists",
            question: "Are there waiting lists if a programme is full?",
            answer: "Yes",
            patterns: [
                { re: /\b(?:waiting\s+list|waiting\s+lists|seats?\s+(?:are\s+)?full|programme\s+is\s+full|batch\s+is\s+full|no\s+seats?)\b/, weight: 125 }
            ],
            keywords: ["waiting", "list", "full", "seats"]
        },
        {
            id: "Q56-B",
            originalId: "Q56-B",
            topic: "Admission notices, forms and programme updates",
            question: "Where can visitors find the latest admission notices, forms and programme updates?",
            answer: "On website’s announcement section",
            patterns: [
                { re: /\bwhere\b.*\b(?:find|check|get|see)\b.*\b(?:admission\s+notices?|notices?,?\s*forms?|admission\s+forms?|programme\s+updates?)\b/, weight: 125 },
                { re: /^(?:admission notices?|admission forms?|latest admission notices?|notices? and forms?|programme updates?)$|\blatest\s+admission\s+notices?\b/, weight: 120 }
            ],
            keywords: ["visitors", "latest", "admission notices", "forms", "updates"]
        }
    ];

    const curatedExactMap = new Map();
    const preparedCuratedQA = curatedQA.map(function (entry, index) {
        curatedExactMap.set(normalizeCuratedText(entry.question), entry);
        const singleKeywords = new Set();
        const phraseKeywords = [];
        (entry.keywords || []).forEach(function (rawKw) {
            const kw = normalizeCuratedText(rawKw);
            if (!kw) return;
            if (kw.indexOf(" ") >= 0) {
                phraseKeywords.push(kw);
            } else {
                singleKeywords.add(kw);
            }
        });
        return {
            index: index,
            entry: entry,
            singleKeywords: singleKeywords,
            phraseKeywords: phraseKeywords
        };
    });
    const curatedKeywordIndex = new Map();
    preparedCuratedQA.forEach(function (prepared) {
        prepared.singleKeywords.forEach(function (kw) {
            if (!curatedKeywordIndex.has(kw)) {
                curatedKeywordIndex.set(kw, []);
            }
            curatedKeywordIndex.get(kw).push(prepared.index);
        });
    });

    function isContextualFollowUpQuery(rawQuery, normCurated) {
        const raw = String(rawQuery || "").trim();
        const norm = normCurated !== undefined ? normCurated : normalizeCuratedText(raw);
        if (!norm) return false;
        if (curatedExactMap.has(norm)) return false;

        if (/^(?:and|also|what about|how about|more about|tell me more|explain(?:\s+(?:further|more|that|it|simply))?|what else|anything else|why)\b/.test(norm)) {
            return true;
        }
        if (/^(?:how does|what is|explain)\s+the\s+(?:annual\s+|student\s+|laboratory\s+|lab\s+)?(?:programme|program|course|activity|event)\b/.test(norm)) {
            return true;
        }
        if (/^(?:when|when is (?:it|this|that)|when does (?:it|this|that) start|where|where is (?:it|this|that)|duration|what is the duration|how long|how long is (?:it|this|that)|who can attend|who can join|who can apply|who can participate|how can i participate|how do i participate|how to participate|how can (?:they|we|a school) arrange(?:\s+(?:it|this|that))?|what happens next|what happens in (?:it|this|that)|is (?:it|this|that) useful|is (?:it|this|that) suitable|useful|suitable|last date|deadline|due date|closing date|submission date|when is the last date|what is the last date|can i call(?:\s+(?:before visiting|them))?|sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/.test(norm)) {
            return true;
        }

        const withoutSafeClauses = norm
            .replace(/\b(?:are|is|were|was)\s+there\b/g, " ")
            .replace(/\b(?:question|something)\s+that\s+(?:is|isn't)\s+not\b/g, " ");
        return /\b(?:it|its|this|that|they|them|here|these|those|same)\b/.test(withoutSafeClauses);
    }

    function shouldBypassCuratedMatch(rawQuery, normCurated, context) {
        if (!normCurated) return true;
        if (/^(?:hi|hello|hey|good morning|good afternoon|good evening|namaste)$/.test(normCurated)) return true;
        if (/^(?:tell me more|more about(?: it| that| this)?|explain further|what else|anything else|why|can you explain that again|can you explain it simply)$/.test(normCurated)) return true;
        if (/^(?:what is it all about|what exactly happens here|how does the programme work|what is the annual programme about|what about that)$/.test(normCurated)) return true;
        if (/\b(?:unpublished|not published|not listed)\b/.test(normCurated) ||
            (/\b(?:unlisted|not on (?:the )?website)\b/.test(normCurated) && !/\bquestion\b/.test(normCurated))) return true;

        // Standalone abbreviations or explicit single-programme queries belong to Priority 2 programme details
        if (/^(?:laboratory training programme|laboratory exposure programme|what is (?:the )?(?:laboratory training programme|laboratory exposure programme))$/.test(normCurated)) {
            return true;
        }
        // Named programmes, events, or staff belonging to Priority 2 website retrieval
        if (/\b(?:ramanujan|bose explorer|raman explorer|core annual student|summer camp|summer crash course|seelab|vigyan jigyasa|ganesha|science fair|webinar|quantum discovery|rani dubey|seema ubale|shikha vyas)\b/.test(normCurated)) {
            return true;
        }
        if (/\bhomi bhabha\b/.test(normCurated) && !/\b(?:prepare|preparation|competition|olympiad|spardha|mentor)\b/.test(normCurated)) {
            return true;
        }
        // Upcoming event / exhibition inquiries belong to Priority 2 website retrieval
        if (/\b(?:upcoming|next|latest)\b.*\b(?:exhibition|exhibitions|events?|shows?|programmes?|camps?)\b/.test(normCurated) &&
            !/\b(?:stay updated|keep updated|get updates|where can visitors find)\b/.test(normCurated)) {
            return true;
        }
        // Specific opening / operating / visitor hours queries belong to Priority 2 visitor hours (not "visit before admission")
        if (/\b(?:opening hours|operating hours|visiting hours|visitor timings?|centre timings?|center timings?|when can i visit|when is prsse open|open on (?:sunday|monday|tuesday|wednesday|thursday|friday|saturday))\b/.test(normCurated) &&
            !/\bbefore\s+(?:taking\s+)?admission\b/.test(normCurated)) {
            return true;
        }
        // Named programme schedule queries (e.g. "LTP timings?", "Bose Explorer timing?") belong to Priority 2
        const namedProgrammeInQuery = programmeAliases.some(function (item) {
            return item.aliases.some(function (alias) {
                const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                return new RegExp("\\b" + escaped + "\\b").test(normCurated) ||
                    new RegExp("\\b" + escaped + "\\b").test(String(rawQuery || "").toLowerCase());
            });
        });
        if (namedProgrammeInQuery && /\b(?:timings?|schedule|duration|how long|sessions?|when)\b/.test(normCurated)) {
            return true;
        }
        // Specific entrance exam / application fee (₹50) belongs to Priority 2
        if (/\b(?:entrance exam(?:ination)?|application|registration)\s+fees?\b|\bfee\s+for\s+(?:the\s+)?(?:entrance|application|registration)\b/.test(normCurated)) {
            return true;
        }
        // Specific facility queries not answered by Q34
        if (/\b(?:how many\s+laborator|sky.?watching|astronomy\s+equipment|seating|parking|wifi|cafeteria)\b/.test(normCurated)) {
            return true;
        }
        // Specific grade/subject or registration-window / deadline / start-date / staff list queries
        if (/\b(?:last date|deadline|due date|closing date|submission date|when does registration open|when does it start|who are the (?:lab|laboratory) (?:trainers?|instructors?|teachers?))\b/.test(normCurated)) {
            return true;
        }
        if (/\b(?:my\s+(?:son|daughter|child)\s+is\s+in\s+(?:class|grade)\s*\d+|subjects?\s+(?:covered|taught)\s+in\s+(?:grade|class|the laboratory)|does prsse offer astronomy|what are prsse'?s objectives|what programmes are available for students|available programmes|what events are coming up|how do i register|where do i apply|how do i sign up for workshops|how can i participate)\b/.test(normCurated)) {
            return true;
        }
        if (/\blep\b/.test(String(rawQuery || "").toLowerCase()) && !/\bltp\b/.test(String(rawQuery || "").toLowerCase()) && /\bwho can join\b/.test(normCurated)) {
            return true;
        }
        // Contextual Priority 3 announcement/event/programme follow-ups (strictly gated on incomplete/anaphoric follow-ups)
        const isContextualFollowUp = isContextualFollowUpQuery(rawQuery, normCurated);
        if (!isContextualFollowUp) {
            return false;
        }
        const lastTitle = normalizeCuratedText(context && context.lastTopic && context.lastTopic.title);
        const activeProgramme = normalizeCuratedText(context && context.programme);
        if (/\b(?:science fair|summer camp|webinar|notice|exhibition|vigyan jigyasa|seelab)\b/.test(lastTitle) &&
            /\b(?:useful|suitable|last date|deadline|participate|register|about|admission|when|timing|timings|date)\b/.test(normCurated)) {
            return true;
        }
        if (/\bentrance exam(?:ination)?\b/.test(lastTitle) && /\b(?:fees?|cost|what about its fee|what is its fee|how much)\b/.test(normCurated)) {
            return true;
        }
        if (activeProgramme && /\b(?:it|its|this)\b/.test(normCurated) && /\b(?:subjects?|courses?|available for|class \d+|grade \d+)\b/.test(normCurated)) {
            return true;
        }
        if (activeProgramme && !/\blaboratory training\b/.test(activeProgramme) &&
            /\b(?:who can attend|who can join|duration|how long)\b/.test(normCurated)) {
            return true;
        }
        const isContextualTimingFollowUp = /^(?:what (?:is|are) (?:its |that )?timings?|what about (?:its |the |that )?timings?|when|when is it|schedule|duration)$/.test(normCurated);
        const lastIntentOrAttr = context && (
            context.lastPrimaryIntent ||
            (context.lastTopic && (context.lastTopic.informationAttribute || context.lastTopic.intent))
        );
        const hasContextualEvent = Boolean(
            /\b(?:science fair|summer camp|webinar|notice|exhibition|vigyan jigyasa|seelab|crash course|balvaidyanik|ganesha|competition|event)\b/.test(lastTitle) ||
            (context && context.lastEvidence && context.lastEvidence[0] && ["event", "notice"].includes(context.lastEvidence[0].kind))
        );
        const hasContextualVisitor = ["LOCATION", "VISITORS", "CONTACT", "OPENING_HOURS"].includes(lastIntentOrAttr);
        const hasContextualLab = lastIntentOrAttr === "SCHEDULE" ||
            (lastIntentOrAttr === "ACTIVITIES" && /\b(?:lab|laboratory|core annual|explorer|training|exposure)\b/.test(lastTitle));
        if (isContextualTimingFollowUp && (activeProgramme || hasContextualEvent || hasContextualVisitor || hasContextualLab)) {
            return true;
        }
        return false;
    }

    function matchCuratedQA(query, context) {
        const raw = String(query || "").trim();
        if (!raw) return null;
        const norm = normalizeCuratedText(raw);
        if (!norm) return null;

        // Step 1: Exact normalized question match always wins (deterministic, 100% recall on all 55 questions)
        if (curatedExactMap.has(norm)) {
            return { entry: curatedExactMap.get(norm), score: 1000, matchType: "exact" };
        }

        const isContextual = isContextualFollowUpQuery(raw, norm);
        const session = isContextual
            ? (context || {})
            : { currentPage: context && context.currentPage };
        if (shouldBypassCuratedMatch(raw, norm, session)) {
            return null;
        }

        // Prevent single curated answer from hijacking multi-part queries that combine distinct topics
        const multiPartSignals = [
            /\b(?:where|location|address)\b/.test(norm) && /\b(?:contact|phone|call|email|visit|open|hours)\b/.test(norm),
            /\b(?:programme|laboratory)\b/.test(norm) && /\b(?:who can join|eligible)\b/.test(norm) && /\b(?:cost|fee|fees)\b/.test(norm),
            /\b(?:can (?:she|he) join|eligible)\b/.test(norm) && /\b(?:register|registration)\b/.test(norm) && /\b(?:sessions?|schedule)\b/.test(norm)
        ];
        if (multiPartSignals.some(Boolean)) {
            return null;
        }

        const tokens = norm.split(/\s+/).filter(function (token) {
            return token.length > 1 && !curatedStopWords.has(token) && !curatedGenericTerms.has(token);
        });
        const contextText = isContextual
            ? normalizeCuratedText([
                session.programme,
                session.lastTopic && session.lastTopic.title,
                session.lastQuestion
            ].filter(Boolean).join(" "))
            : "";

        // Short contextual follow-up resolution (only when genuinely contextual/incomplete)
        const isShortQuery = tokens.length <= 3;
        if (isContextual && isShortQuery) {
            if (/^(?:what about|and|how about)\s+(?:(?:the|its|which|what)\s+)?(?:grades?|class|classes)\b|\b(?:which|what)\s+(?:grades?|classes?)\s+(?:for|in)\s+(?:it|that|this)\b/.test(norm)) {
                if (/\braise\b/.test(contextText)) {
                    return null;
                }
                const schoolVisitContext = /\b(?:school\s+(?:laboratory\s+)?visits?|one-day)\b/.test(contextText);
                const targetId = schoolVisitContext ? "Q26" : "Q7";
                return {
                    entry: curatedQA.find(function (item) { return item.id === targetId; }),
                    score: 110,
                    matchType: "contextual-followup"
                };
            }
            if (/^(?:what about|and|how about)\s+(?:the\s+|its\s+)?(?:fees?|cost|charges?)\b/.test(norm)) {
                return {
                    entry: curatedQA.find(function (item) { return item.id === "Q21"; }),
                    score: 110,
                    matchType: "contextual-followup"
                };
            }
            if (/^(?:what about|and|how about)\s+(?:the\s+)?syllabus\b/.test(norm)) {
                return {
                    entry: curatedQA.find(function (item) { return item.id === "Q44"; }),
                    score: 110,
                    matchType: "contextual-followup"
                };
            }
            if (/^(?:what about|and|how about)\s+(?:the\s+)?transport\b/.test(norm)) {
                return {
                    entry: curatedQA.find(function (item) { return item.id === "Q49"; }),
                    score: 110,
                    matchType: "contextual-followup"
                };
            }
            if (/^(?:how\s+(?:can|do)\s+(?:they|we|a\s+school)\s+arrange(?:\s+(?:it|that|this))?|how\s+to\s+arrange(?:\s+(?:it|that|this))?)\b/.test(norm) &&
                /\b(?:school|visit)\b/.test(contextText)) {
                return {
                    entry: curatedQA.find(function (item) { return item.id === "Q27"; }),
                    score: 110,
                    matchType: "contextual-followup"
                };
            }
            if (/^(?:where is it(?: located)?|what is (?:its|the) location)\b/.test(norm) &&
                /\bprsse\b/.test(contextText)) {
                return {
                    entry: curatedQA.find(function (item) { return item.id === "Q23"; }),
                    score: 110,
                    matchType: "contextual-followup"
                };
            }
        }

        const tokenKeywordHits = new Map();
        tokens.forEach(function (token) {
            const indices = curatedKeywordIndex.get(token);
            if (!indices) return;
            indices.forEach(function (entryIndex) {
                tokenKeywordHits.set(entryIndex, (tokenKeywordHits.get(entryIndex) || 0) + 1);
            });
        });

        const scored = preparedCuratedQA.map(function (prepared) {
            const entry = prepared.entry;
            let patternScore = 0;
            (entry.patterns || []).forEach(function (pattern) {
                if (pattern.re.test(norm)) {
                    patternScore = Math.max(patternScore, pattern.weight);
                }
            });

            let matchedCount = tokenKeywordHits.get(prepared.index) || 0;
            prepared.phraseKeywords.forEach(function (kw) {
                if (norm.indexOf(kw) >= 0) matchedCount += 1;
            });
            const keywordScore = matchedCount >= 2
                ? matchedCount * 22
                : (matchedCount === 1 && tokens.length <= 2 ? 25 : 0);

            let contextBonus = 0;
            if (isContextual) {
                if (entry.programme && session.programme &&
                    normalizeCuratedText(entry.programme) === normalizeCuratedText(session.programme)) {
                    contextBonus += 12;
                }
                if (entry.id === "Q26" && /\bschool\b/.test(contextText) && /\b(?:grades?|classes?)\b/.test(norm)) {
                    contextBonus += 25;
                }
                if (entry.id === "Q32" && /\b(?:teacher|raise)\b/.test(contextText) && /\b(?:not teach science|non-science|other)\b/.test(norm)) {
                    contextBonus += 20;
                }
            }

            const total = patternScore + keywordScore + contextBonus;
            return { entry: entry, score: total, patternScore: patternScore };
        }).filter(function (candidate) {
            return candidate.score >= 85;
        }).sort(function (left, right) {
            return right.score - left.score;
        });

        if (!scored.length) return null;
        return {
            entry: scored[0].entry,
            score: scored[0].score,
            matchType: scored[0].patternScore > 0 ? "intent-pattern" : "keyword-overlap"
        };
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
            openingHours: "Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM",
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
            const unsupportedFacilityQuestion = /\b(seating|parking|wifi|cafeteria)\b/.test(text);
            add("OPENING_HOURS", registrationWindowQuestion || unsupportedFacilityQuestion
                ? null
                : firstMatch(/\b(hours|opening|open|operating hours|visiting hours|visitor timings?|centre timings?|center timings?|when can i (?:visit|come)|when is prsse open)\b/));
            add("REGISTRATION", firstMatch(/\b(register|registration|apply|application|admission|enrol|enroll|form|signup|sign up|sign-up)\b/));
            add("FEES", firstMatch(/\b(fee|fees|cost|price|charges|payment|amount|free|how much)\b/));
            const gradeEligibilityQuestion = /\b(?:what|which)\s+(?:grades?|classes?)\b/.test(text) &&
                /\b(apply|join|eligible|admission|entry|accept|enrol|enroll|attend|participate|available)\b/.test(text);
            const availableForGradeQuestion = /\b(?:available|open)\s+for\s+grade\s+\d+\b/.test(text);
            add("ELIGIBILITY", firstMatch(/\b(eligible|eligibility|who can (?:join|attend|participate|apply)|qualify|qualifies|selection|selected|entrance exam)\b|(?:can|could|may)\b.{0,30}\b(?:join|attend)\b/) ||
                (gradeEligibilityQuestion ? firstMatch(/\b(?:what|which)\s+(?:grades?|classes?)\b/) : null) ||
                (availableForGradeQuestion ? firstMatch(/\b(?:available|open)\s+for\s+grade\s+\d+\b/) : null));
            const asksProgrammeDetails = /\b(about|offer|offers|include|includes|available|learn|learning|activities|happen|details|tell|list|overview)\b/.test(text) ||
                (/\b(what|which)\b/.test(text) && !/\b(?:programme|program)\s+(?:fee|fees|cost|charges?|timing|timings|schedule|eligibility|admission|syllabus)\b/.test(text));
            add("PROGRAMME_DETAILS", asksProgrammeDetails && !asksAboutSubjects
                ? firstMatch(/\b(programmes?|programs?|courses?|training|camps?|activities|laboratories|labs?)\b/)
                : null);
            add("TEACHER_PROGRAMMES", firstMatch(/\b(teacher|teachers|educator|educators)\b/));
            add("CITIZEN_ACTIVITIES", firstMatch(/\b(citizen|citizens|community|family|families|parent|parents)\b/));
            add("EVENTS", firstMatch(/\b(event|webinar|competition|announcement|notice|exhibition|exhibitions)\b/));
            add("SESSION_SCHEDULE", firstMatch(/\b(session|sessions|schedule|timetable|timings?|duration|how long|how often|frequency|weekly|monthly)\b|\bwhen\b.{0,20}\bsessions?\b/));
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
            const visitorTimingContext = context && ["LOCATION", "VISITORS", "CONTACT", "OPENING_HOURS"].includes(
                context.lastPrimaryIntent ||
                (context.lastTopic && (context.lastTopic.informationAttribute || context.lastTopic.intent))
            );
            const explicitVisitorHoursQuery = /\b(opening hours|operating hours|visiting hours|visitor timings?|centre timings?|center timings?|when can i (?:visit|come)|when is prsse open)\b/.test(text);
            if ((visitorTimingContext && /^\s*(?:what\s+(?:are|is)\s+(?:the\s+)?)?timings?\s*$/.test(text)) || explicitVisitorHoursQuery) {
                for (let index = found.length - 1; index >= 0; index -= 1) {
                    if (found[index].intent === "SESSION_SCHEDULE") found.splice(index, 1);
                }
                if (!found.some(function (item) { return item.intent === "OPENING_HOURS"; })) {
                    found.push({ intent: "OPENING_HOURS", index: 0 });
                }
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
            if (!found.length && entities.programme) {
                found.push({ intent: "PROGRAMME_DETAILS", index: 0 });
            }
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
                        : /\b(exam|examination|entrance test|skill test)\b/.test(text) ||
                            /\b(exam|examination|entrance test|skill test)\b/i.test((context && context.lastTopic && context.lastTopic.title) || "")
                            ? "entranceExam"
                            : "programme";
                item.registrationWindow = item.intent === "REGISTRATION" && registrationWindowQuestion;
                return item;
            }, this);
        },
        recognizeInformationAttribute: function (query) {
            const text = this.normalize(query);
            const entity = this.extractEntities(query);
            const eligibilityQuestion = /\b(eligible|eligibility|who can (?:join|attend|participate|apply)|qualify|grade|grades|class|age|selection|selected|entrance exam|admission|entry)\b/.test(text);
            if (entity.programme && eligibilityQuestion) return "ELIGIBILITY";
            if (entity.programme && /\b(timing|timings|schedule|session|sessions|when)\b/.test(text)) return "SCHEDULE";
            const labSubjectQuestion = /\b(lab|laboratory)\b/.test(text) &&
                /\b(subject|subjects|syllabus|curriculum|teach|taught|learn|learning)\b/.test(text);
            if (labSubjectQuestion) return "SUBJECTS";
            const specificFacilityQuestion = /\b(facilit|laborator|labs?|equipment|infrastructure|classroom|library|sky.?watch|open space|seating)\b/.test(text);
            const scheduleOrActivityQuestion = /\b(timing|timings|schedule|session|sessions|workshop|workshops|experiment|experiments|practical|practicals|activity|activities|happen|happens)\b/.test(text) ||
                /\bwhat\b.*\bdo\b.*\b(?:lab|laboratory)\b/.test(text);
            if (!entity.programme && specificFacilityQuestion && !scheduleOrActivityQuestion) {
                return "FACILITIES";
            }
            const terms = {
                SUBJECTS: queryAttributeTerms.SUBJECTS.concat([
                    "physics", "chemistry", "biology", "astronomy", "mathematics",
                    "electronics", "design thinking", "diy", "stem"
                ]),
                PROGRAMMES: queryAttributeTerms.PROGRAMMES.concat(["offerings", "available"]),
                ELIGIBILITY: queryAttributeTerms.ELIGIBILITY.concat(["who can join", "who can attend", "who can participate", "age criteria", "class requirements"]),
                FEES: queryAttributeTerms.FEES.concat(["how much", "rupees"]),
                SCHEDULE: queryAttributeTerms.SCHEDULE.concat(["how often", "weekly", "monthly"]),
                ACTIVITIES: queryAttributeTerms.ACTIVITIES,
                REGISTRATION: queryAttributeTerms.REGISTRATION.concat(["enrol", "enroll", "sign up"]),
                OPENING_HOURS: ["opening hours", "operating hours", "visiting hours", "visitor timings", "visitor timing", "centre timings", "centre timing", "center timings", "center timing", "when is prsse open", "when can i visit"],
                FACILITIES: queryAttributeTerms.FACILITIES,
                TEACHERS: queryAttributeTerms.TEACHERS,
                CITIZENS: queryAttributeTerms.CITIZENS,
                VISITORS: queryAttributeTerms.VISITORS,
                EVENTS: queryAttributeTerms.EVENTS.concat(["exhibition", "exhibitions", "science fair", "summer camp"]),
                LOCATION: queryAttributeTerms.LOCATION,
                CONTACT: queryAttributeTerms.CONTACT,
                ABOUT: queryAttributeTerms.ABOUT.concat(["what is prsse", "what does prsse do", "tell me about prsse"]),
                OBJECTIVES: queryAttributeTerms.OBJECTIVES,
                APPROACH: queryAttributeTerms.APPROACH
            };
            const priority = [
                "APPROACH", "OBJECTIVES", "SUBJECTS", "ELIGIBILITY", "FEES", "OPENING_HOURS", "SCHEDULE",
                "REGISTRATION", "LOCATION", "CONTACT", "FACILITIES", "VISITORS", "EVENTS",
                "PROGRAMMES", "TEACHERS", "CITIZENS", "ACTIVITIES", "ABOUT"
            ];
            if (/\bhow\b/.test(text) && /\b(teach|teaching|learn|learning|science)\b/.test(text)) {
                return "APPROACH";
            }
            const explicitFacilityTerm = /\b(facilit|equipment|infrastructure|classroom|library|seating|parking|wifi|cafeteria)\b/.test(text);
            const matchedAttribute = priority.find(function (attribute) {
                if (attribute === "FACILITIES" && scheduleOrActivityQuestion && !explicitFacilityTerm) {
                    return false;
                }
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
            const hasEventEvidenceContext = Boolean(
                (session.lastTopic && (
                    session.lastTopic.intent === "EVENTS" ||
                    session.lastTopic.informationAttribute === "EVENTS" ||
                    /\b(event|exhibition|science fair|camp|webinar|competition|notice|workshop|vigyan jigyasa|seelab|crash course)\b/i.test(session.lastTopic.title || "")
                )) ||
                (/\b(summer camp|crash course|vigyan jigyasa|seelab|exhibition|science fair|event|webinar|competition)\b/i.test(session.lastQuestion || "") && !session.programme) ||
                (session.lastEvidence && session.lastEvidence[0] && ["event", "notice"].includes(session.lastEvidence[0].kind))
            );
            const hasVisitorTimingContext = ["LOCATION", "VISITORS", "CONTACT", "OPENING_HOURS"].includes(
                session.lastPrimaryIntent ||
                (session.lastTopic && (session.lastTopic.informationAttribute || session.lastTopic.intent))
            );
            const hasActiveContextTopic = Boolean(
                session.programme ||
                hasEventEvidenceContext ||
                hasVisitorTimingContext ||
                (session.lastTopic && (
                    session.lastTopic.programme ||
                    session.lastTopic.informationAttribute === "SCHEDULE" ||
                    this.extractEntities(session.lastTopic.title || "").programme
                ))
            );
            const genericTimingsQuestion = /\btimings?\b/.test(text) &&
                !/\b(opening|operating|visiting|visit|visitor|centre|center|laboratory|lab|programme|program|session|class|schedule|weekly|monthly)\b/.test(text) &&
                !this.extractEntities(query).programme &&
                !hasActiveContextTopic;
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

            const hasSessionTopic = Boolean(session.lastTopic || session.lastEvidence && session.lastEvidence.length);
            const isShortEventTimeFollowUp = hasEventEvidenceContext && !session.programme &&
                !(session.lastTopic && session.lastTopic.programme) &&
                /^(?:when|when is it|date|dates|timing|timings|what is (?:the |its )?timing|what are the timings|what about (?:its |the )?timings?|schedule|where|where is it)$/.test(text);
            if (isShortEventTimeFollowUp) {
                return {
                    state: "CONTEXT_RESOLVABLE",
                    reason: "conversation-evidence-reference",
                    intentConfidence: 0.85,
                    contextReferenceConfidence: 0.9,
                    retrievalRelevance: 0,
                    factVerification: Boolean(session.lastEvidence && session.lastEvidence.length)
                };
            }

            const hasContextReference = /\b(it|its|this|that|they|them|here)\b/.test(text) ||
                /\bthe\s+(?:(?:annual|student|laboratory|lab)\s+)?(?:programme|program|course|activity|event)\b/.test(text) ||
                /\bwhat happens next\b/.test(text) ||
                /\bhow can i participate\b/.test(text);
            const hasSpecificIntent = requests.some(function (request) {
                return request.intent !== "PROGRAMME_DETAILS";
            });
            if (hasContextReference && !hasSpecificIntent) {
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
            if (/^(?:where|where is it)$/.test(text) && evidence.length) {
                const eventEntry = evidence[0];
                const textContent = (eventEntry.text || "").replace(/\s+/g, " ").trim();
                const venueSentence = (textContent.match(/[^.!?]+[.!?]?/g) || []).find(function (sentence) {
                    return /\b(at\s+[A-Z]|venue|location|nagpur|ambazari|tarkunde|prsse\b)/i.test(sentence);
                });
                if (venueSentence) {
                    return venueSentence.trim();
                }
                return "The published " + (eventEntry.heading || eventEntry.title || "event notice") +
                    " does not specify a separate venue. PRSSE is located at " + chatbotEngine.facts.physicalAddress + ", " + chatbotEngine.facts.city + " – " + chatbotEngine.facts.postalCode + ".";
            }
            if (/^(?:when|when is it|date|dates|timing|timings|what is (?:the |its )?timing|what are the timings|what about (?:its |the )?timings?|schedule)$/.test(text) && evidence.length) {
                const wantsClockTime = /\b(?:timing|timings|schedule)\b/.test(text);
                const eventEntry = (wantsClockTime && evidence.find(function (entry) {
                    return /\b\d{1,2}:\d{2}\s*(?:am|pm)\b/i.test(entry.text || "");
                })) || evidence.find(function (entry) {
                    return (entry.dates && entry.dates.length) ||
                        /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}:\d{2}\s*(?:am|pm)|to\s+(?:january|february|march|april|may|june|july|august|september|october|november|december))\b/i.test(entry.text || "");
                }) || evidence[0];
                const rawDates = (eventEntry.dates || []).filter(Boolean);
                const textContent = (eventEntry.text || "").replace(/\s+/g, " ").trim();
                const datePattern = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*[-–to]+\s*(?:(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+)?\d{1,2}(?:st|nd|rd|th)?)?,?\s*\d{4}|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s*[-–to]+\s*(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s*)?\d{4})?|\b\d{1,2}:\d{2}\s*(?:AM|PM)(?:\s*[-–to]+\s*\d{1,2}:\d{2}\s*(?:AM|PM))?/gi;
                const textDates = textContent.match(datePattern) || [];
                const matchedDates = [];
                rawDates.concat(textDates).forEach(function (val) {
                    const cleanedVal = String(val || "").replace(/\s+/g, " ").trim();
                    if (cleanedVal && !matchedDates.some(function (existing) {
                        return existing.toLowerCase() === cleanedVal.toLowerCase() || existing.toLowerCase().includes(cleanedVal.toLowerCase());
                    })) {
                        matchedDates.push(cleanedVal);
                    }
                });
                if (matchedDates.length) {
                    return "For " + (eventEntry.heading || eventEntry.title || "this event") +
                        ", the published details list: " + matchedDates.join(", ") + ".";
                }
                return "The published " + (eventEntry.heading || eventEntry.title || "listing") +
                    " does not specify a confirmed date or timing. Please check the Events or Announcements pages or contact PRSSE.";
            }
            if (/\bwho can (?:attend|participate|join|apply)\b/.test(text) && (topic.programme === "RAISE Teacher Development" || evidence.length)) {
                if (topic.programme === "RAISE Teacher Development") {
                    return "RAISE is a teacher development initiative for Science and Mathematics teachers. Some programmes may also be suitable for teachers from different disciplines, so teachers should check the eligibility and focus of the specific programme.";
                }
                if (evidence.length) {
                    return chatbotEngine.linkifyEntryLinks(chatbotEngine.composeEvidenceAnswer(evidence[0]), evidence[0]);
                }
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
                    return chatbotEngine.linkifyEntryLinks(chatbotEngine.composeEvidenceAnswer(evidence[0]), evidence[0]) +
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
                return "In simple terms, " + chatbotEngine.linkifyEntryLinks(chatbotEngine.composeEvidenceAnswer(evidence[0]), evidence[0]);
            }
            if (evidence.length) {
                return chatbotEngine.linkifyEntryLinks(chatbotEngine.composeEvidenceAnswer(evidence[0]), evidence[0]);
            }
            if (session.lastAnswer) {
                return session.lastAnswer;
            }
            const page = session.currentPage || {};
            if (page.kind === "detail" && page.evidence && page.evidence.length) {
                return chatbotEngine.linkifyEntryLinks(chatbotEngine.composeEvidenceAnswer(page.evidence[0]), page.evidence[0]);
            }
            return null;
        },
        linkifyEntryLinks: function (text, entry) {
            if (!text || !entry || !Array.isArray(entry.links) || !entry.links.length) {
                return text;
            }
            let linked = String(text);
            entry.links.forEach(function (link) {
                if (!link || !link.url || !/^(?:https?:\/\/|mailto:)[^)\s]+$/i.test(link.url)) return;
                const safeUrl = link.url;
                const headingTitle = String(entry.heading || "").split(/\s+—\s+/).pop().trim().toLowerCase();
                const usableLinkLabel = link.label && link.label.trim().toLowerCase() !== headingTitle
                    ? link.label
                    : null;
                const candidates = [usableLinkLabel, "Click to Register", "Register Here", "Register Now", "Apply Here"].filter(Boolean);
                let replaced = false;
                for (let index = 0; index < candidates.length; index += 1) {
                    const label = String(candidates[index]).trim();
                    if (!label) continue;
                    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                    const re = new RegExp("(^|[\\s:–—-])(" + escaped + ")(?=$|[\\s.!?,;])", "i");
                    if (re.test(linked) && !linked.includes("](" + safeUrl + ")")) {
                        linked = linked.replace(re, function (_, prefix, matchedText) {
                            return prefix + "[" + matchedText + "](" + safeUrl + ")";
                        });
                        replaced = true;
                        break;
                    }
                }
                if (!replaced && /forms\.gle|docs\.google\.com\/forms/i.test(safeUrl) && !linked.includes("](" + safeUrl + ")")) {
                    const fallbackLabel = /register/i.test(link.label || "") ? link.label : "Click to Register";
                    linked = linked.replace(/[\s.]+$/, "") + " — [" + fallbackLabel + "](" + safeUrl + ")";
                }
            });
            return linked;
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
            if (/\bstem\b/.test(text)) {
                const hasStemOrDiy = (entries || []).some(function (entry) {
                    return /\b(stem|diy)\b/i.test((entry.heading || "") + " " + (entry.text || ""));
                });
                if (hasStemOrDiy) {
                    return "Yes. STEM and DIY activities are included in PRSSE’s hands-on learning programmes.";
                }
            }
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
            const singleSpecificTerm = distinctiveTerms.length === 1 &&
                !["prsse", "science", "programme", "program", "student", "students", "school", "more", "else", "detail", "details", "information", "topic"].includes(distinctiveTerms[0]);
            if (!ranked.length || (distinctiveTerms.length < 2 && !informationAttribute && !singleSpecificTerm && !questionState.expansionRequest)) {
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
            const relevance = distinctiveTerms.length ? matchedTerms.length / distinctiveTerms.length : 0;
            const alternative = ranked.find(function (result) {
                return result.entry.url !== best.entry.url || result.entry.heading !== best.entry.heading;
            });
            const margin = alternative ? best.score - alternative.score : best.score;
            const exactTopicEvidence = (titleMatches.length >= 2 && relevance >= 0.6) ||
                (singleSpecificTerm && ((titleMatches.length === 1 && relevance === 1) || (matchedTerms.length === 1 && best.score >= 1.5)));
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
                        /\b(events?|webinars?|competitions?|announcements?|notices?|exhibitions?)\b/.test(text);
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
                : exactTopicEvidence || distinctWinner || attributeEvidence || (Boolean(questionState.expansionRequest) && best.score >= 1);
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
                    let resolvedUrl = href;
                    try {
                        resolvedUrl = new URL(href, url || "https://prsse.invalid").href;
                    } catch (err) {
                        resolvedUrl = href;
                    }
                    const visibleLabel = textOf(child);
                    const label = visibleLabel || attribute(child, "title") || meaningfulImageAlt(child);
                    if (!label) return;
                    const existingIndex = links.findIndex(function (existing) { return existing.url === resolvedUrl; });
                    if (existingIndex === -1) {
                        links.push({ label: label, url: resolvedUrl });
                    } else if (visibleLabel) {
                        links[existingIndex] = { label: visibleLabel, url: resolvedUrl };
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
                    const fullEventText = heading && eventText && !eventText.toLowerCase().includes(heading.toLowerCase())
                        ? heading + " — " + eventText
                        : (eventText || heading);
                    addRecord(
                        section,
                        "event",
                        section.heading + " — " + heading,
                        "Event: " + fullEventText,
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
                openingHours: /\bTuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM\b/,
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
                    return /Tuesday to Saturday, 12:00 AM–8:00 PM, and Sunday, 8:00 AM–2:00 PM/.test(part.text) &&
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
                            : request.programme === "Laboratory Exposure Programme"
                                ? "The Laboratory Exposure Programme provides extended monthly laboratory experiences for students in Grades 6–8."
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
                        const gradeConfirmed = ["6", "7", "8", "9"].includes(grade);
                        part = {
                            intent: request.intent,
                            factTypes: ["publishedEligibility"],
                            text: (gradeConfirmed ? "Yes, Grade " + grade + " students can join. " : "") +
                                "The Laboratory Training Programme is open to students entering Grades 6, 7, or 8, who may continue through Grade 9. Admission is merit-based through an entrance exam."
                        };
                    } else if (request.programme === "Laboratory Exposure Programme") {
                        part = {
                            intent: request.intent,
                            factTypes: ["publishedEligibility"],
                            text: "The Laboratory Exposure Programme is for students in Grades 6–8."
                        };
                    } else if (request.programme === "RAISE Teacher Development") {
                        part = {
                            intent: request.intent,
                            factTypes: ["publishedEligibility", "teacherProgrammeDetails"],
                            text: "RAISE is a teacher development initiative for Science and Mathematics teachers. Some programmes may also be suitable for teachers from different disciplines, so teachers should check the eligibility and focus of the specific programme."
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
                    const explorerTrackGrades = {
                        "Homi Bhabha Explorer": "6",
                        "Ramanujan Explorer": "7",
                        "Bose Explorer": "8",
                        "Raman Explorer": "9"
                    };
                    const explorerGrade = explorerTrackGrades[request.programme] || request.grade;
                    let schedule = null;
                    if (request.programme === "Laboratory Training Programme") {
                        schedule = chatbotEngine.facts.laboratoryTrainingSchedule;
                    } else if (request.programme === "Laboratory Exposure Programme") {
                        schedule = chatbotEngine.facts.laboratoryExposureSchedule;
                    } else if (explorerGrade && chatbotEngine.facts.explorerSchedules[explorerGrade]) {
                        const explorer = chatbotEngine.facts.explorerSchedules[explorerGrade];
                        const lab = !explorerTrackGrades[request.programme] && ["6", "7", "8", "9"].includes(explorerGrade)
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
            const rawContext = context || {};
            const isContextual = isContextualFollowUpQuery(query);
            const nextContext = Object.assign({
                lastPrimaryIntent: null,
                lastPrimaryFact: null,
                activeTopic: null,
                grade: null,
                programme: null
            }, isContextual ? rawContext : {
                currentPage: rawContext.currentPage,
                knownTopics: rawContext.knownTopics
            });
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
                const entities = this.extractEntities(query);
                if (entities.grade) nextContext.grade = entities.grade;
                if (entities.programme) nextContext.programme = entities.programme;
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
            if (asksAboutLab && requests.length === 1 && !asksForProgrammeList && !requests[0].programme &&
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
        },
        curatedQA: curatedQA.map(function (entry) {
            return {
                id: entry.id,
                originalId: entry.originalId,
                topic: entry.topic,
                programme: entry.programme || null,
                informationAttribute: entry.informationAttribute || null,
                question: entry.question,
                answer: entry.answer
            };
        }),
        isContextualFollowUpQuery: function (query, normCurated) {
            return isContextualFollowUpQuery(query, normCurated);
        },
        matchCuratedQA: function (query, context) {
            return matchCuratedQA(query, context);
        },
        answerWithPriority: function (query, context) {
            const rawSession = Object.assign({}, context || {});
            const isContextual = this.isContextualFollowUpQuery(query);
            const session = isContextual
                ? rawSession
                : {
                    currentPage: rawSession.currentPage,
                    knownTopics: rawSession.knownTopics
                };
            const curatedMatch = this.matchCuratedQA(query, session);
            if (curatedMatch) {
                const entry = curatedMatch.entry;
                const entities = this.extractEntities(query);
                const nextContext = Object.assign({}, session, {
                    lastQuestion: query,
                    lastAnswer: entry.answer,
                    programme: entry.programme || entities.programme || session.programme || null,
                    grade: entities.grade || session.grade || null,
                    lastEvidence: [],
                    lastTopic: {
                        intent: entry.informationAttribute || "CURATED_QA",
                        informationAttribute: entry.informationAttribute || null,
                        programme: entry.programme || entities.programme || session.programme || null,
                        title: entry.topic || entry.question,
                        curatedId: entry.id,
                        sources: []
                    }
                });
                return {
                    source: "curated",
                    handled: true,
                    curatedId: entry.id,
                    matchType: curatedMatch.matchType,
                    answer: {
                        text: entry.answer,
                        sources: []
                    },
                    context: nextContext
                };
            }
            const policyResult = this.respond(query, session);
            if (policyResult.handled) {
                const presented = this.present(policyResult.answer, query);
                return {
                    source: "website",
                    handled: true,
                    curatedId: null,
                    answer: presented,
                    context: policyResult.context,
                    questionState: policyResult.questionState
                };
            }
            return {
                source: "fallback",
                handled: false,
                curatedId: null,
                answer: null,
                context: policyResult.context,
                questionState: policyResult.questionState
            };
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
        "a", "about", "an", "and", "are", "as", "at", "be", "can", "do", "for", "from",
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
        certificate: ["certificates", "certification"],
        child: ["children", "kid", "kids", "learner", "learners", "pupil", "pupils", "school", "student", "students"],
        children: ["child", "kid", "kids", "learner", "learners", "pupil", "pupils", "school", "student", "students"],
        citizen: ["citizens", "community", "communities", "family", "families", "parent", "parents"],
        contact: ["address", "call", "email", "location", "phone", "reach"],
        exhibition: ["exhibitions", "science", "fair", "show", "shows", "event", "events"],
        fee: ["cost", "fees", "price"],
        kids: ["child", "children", "learner", "learners", "pupil", "pupils", "school", "student", "students"],
        lab: ["laboratories", "laboratory", "labs", "practical", "science"],
        labs: ["laboratories", "laboratory", "lab", "practical", "science"],
        learn: ["education", "learning", "study", "studies", "teach", "teaching", "training"],
        middle: ["class", "classes", "grade", "grades", "school", "student", "students"],
        opportunity: ["activities", "options", "program", "programme", "programmes", "programs", "training"],
        pattern: ["syllabus", "entrance", "exam", "examination"],
        program: ["course", "courses", "programme", "programmes", "programs"],
        safety: ["safe", "supervision", "aprons", "chemicals", "instruments"],
        scholarship: ["scholarships", "concession", "concessions", "financial", "assistance"],
        scientist: ["scientists", "science", "scientific", "researcher", "researchers"],
        selection: ["selected", "entrance", "exam", "interview", "merit"],
        stem: ["diy", "electronics", "science", "technology", "engineering", "mathematics"],
        subject: [
            "subjects", "discipline", "disciplines", "field", "fields", "physics",
            "chemistry", "biology", "astronomy", "mathematics", "electronics",
            "design thinking", "diy"
        ],
        student: ["child", "children", "grade", "grades", "learner", "learners", "pupil", "pupils", "school", "students"],
        syllabus: ["curriculum", "subjects", "pattern", "topics"],
        teacher: ["educator", "educators", "teachers", "teaching"],
        timing: ["hours", "opening", "schedule", "time", "timings"],
        timings: ["hours", "opening", "schedule", "time", "timing"],
        transport: ["transportation", "bus", "van"],
        visit: ["excursion", "field", "school", "tour", "visiting", "visits"],
        waitlist: ["waiting", "list", "seats", "full"],
        webinar: ["webinars", "event", "events"],
        webinars: ["webinar", "event", "events"]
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
            .replace(/\b(hrs?)\b/g, "hours")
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

    function normalizeRoutePath(pathname) {
        const lower = String(pathname || "").toLowerCase().replace(/\/+$/, "");
        if (!lower || lower === "/index" || lower === "/index.html") {
            return "/";
        }
        return lower.replace(/\.html$/i, "");
    }

    function addCurrentPage() {
        const currentUrl = new URL(window.location.href);
        const title = document.title || currentUrl.pathname.split("/").pop();
        if (indexDocument(document, currentUrl.href, title)) {
            indexedPages += 1;
        }
    }

    addCurrentPage();

    const isFileProtocol = window.location && window.location.protocol === "file:";
    const currentRoutePath = normalizeRoutePath(window.location.pathname);

    function fetchPageHtml(page) {
        const primaryUrl = new URL(page, siteRoot).href;
        return fetch(primaryUrl, { credentials: "same-origin" }).then(function (response) {
            if (response.ok) {
                return response.text().then(function (html) {
                    return { html: html, url: primaryUrl };
                });
            }
            const cleanTarget = page === "index.html" ? "./" : page.replace(/\.html$/i, "");
            const fallbackUrl = new URL(cleanTarget, siteRoot).href;
            if (fallbackUrl === primaryUrl) {
                throw new Error("Could not load " + page + " (" + response.status + ")");
            }
            return fetch(fallbackUrl, { credentials: "same-origin" }).then(function (fallbackResponse) {
                if (!fallbackResponse.ok) {
                    throw new Error("Could not load " + page + " (" + fallbackResponse.status + ")");
                }
                return fallbackResponse.text().then(function (html) {
                    return { html: html, url: fallbackUrl };
                });
            });
        });
    }

    const indexPromise = isFileProtocol
        ? Promise.resolve()
        : Promise.allSettled(pages.map(function (page) {
            const url = new URL(page, siteRoot);
            if (normalizeRoutePath(url.pathname) === currentRoutePath) {
                return Promise.resolve(null);
            }

            return fetchPageHtml(page).then(function (result) {
                const parsed = new DOMParser().parseFromString(result.html, "text/html");
                if (indexDocument(parsed, result.url, page)) {
                    indexedPages += 1;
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

    function escapeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    const existingStarterQuestions = [
        "What programmes are available for students?",
        "What happens in the lab?",
        "How often are lab sessions?",
        "Who can join the lab programme?",
        "What programmes are there for teachers?",
        "Are there activities for citizens?",
        "What events are coming up?",
        "How do I register?",
        "What are PRSSE’s opening hours?",
        "Where is PRSSE located?"
    ];
    const seenSuggestionQuestions = new Set();
    const suggestedQuestions = chatbotEngine.curatedQA.map(function (entry) {
        return entry.question;
    }).concat(existingStarterQuestions).filter(function (question) {
        const key = String(question || "").trim().toLowerCase();
        if (!key || seenSuggestionQuestions.has(key)) return false;
        seenSuggestionQuestions.add(key);
        return true;
    });
    const suggestionButtonsMarkup = suggestedQuestions.map(function (question) {
        return '      <button type="button">' + escapeHtml(question) + '</button>';
    }).join("\n");

    const widget = document.createElement("section");
    widget.className = "prsse-chat";
    widget.setAttribute("aria-label", "Ask PRSSE AI assistant");
    widget.innerHTML = [
        '<button class="prsse-chat__launcher" type="button" aria-label="Open Ask PRSSE" aria-expanded="false" aria-controls="prsse-chat-panel">',
        '  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"></path><path d="M19 3v4m-2-2h4M5 16v5m-2.5-2.5h5"></path></svg>',
        '</button>',
        '<div class="prsse-chat__panel" id="prsse-chat-panel" role="dialog" aria-modal="false" aria-labelledby="prsse-chat-title" aria-busy="false" hidden>',
        '  <header class="prsse-chat__header">',
        '<div class="prsse-chat__brand"><span class="prsse-chat__avatar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"></path><path d="M19 3v4m-2-2h4M5 16v5m-2.5-2.5h5"></path></svg></span><div><h2 id="prsse-chat-title">Ask PRSSE</h2><p>Your PRSSE intelligence guide</p></div></div>',
        '    <div class="prsse-chat__header-actions">',
        '      <button class="prsse-chat__clear" type="button" aria-label="Clear chat" title="Clear chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"></path></svg></button>',
        '      <button class="prsse-chat__maximize" type="button" aria-label="Maximize chat" title="Maximize chat" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"></path></svg></button>',
        '      <button class="prsse-chat__close" type="button" aria-label="Close chat" title="Close chat">×</button>',
        '    </div>',
        '  </header>',
        '  <div class="prsse-chat__status" data-online="busy" aria-live="polite">Getting your guide ready…</div>',
        '  <div class="prsse-chat__messages" role="log" aria-live="polite" aria-relevant="additions"></div>',
        '  <div class="prsse-chat__suggestions" aria-label="Suggested questions">',
        '    <p>Try asking</p>',
        '    <div class="prsse-chat__suggestions-list">',
        suggestionButtonsMarkup,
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
    const maximizeButton = widget.querySelector(".prsse-chat__maximize");
    const closeButton = widget.querySelector(".prsse-chat__close");
    const clearButton = widget.querySelector(".prsse-chat__clear");
    const status = widget.querySelector(".prsse-chat__status");
    const messages = widget.querySelector(".prsse-chat__messages");
    const form = widget.querySelector(".prsse-chat__form");
    const input = widget.querySelector("#prsse-chat-input");
    const submitButton = form.querySelector('button[type="submit"]');
    let panelAnimation;
    let panelOpenFrame;
    let isMaximized = false;
    let conversationVersion = 0;
    const welcomeMessage = "Hey there! 👋 Welcome to Ask PRSSE.\nCurious about our programmes, admissions, fees, timings or events? Just ask me anything — even a quick keyword works.\nI'm happy to help!\n\n**Not sure where to begin? Try one of the suggested questions below.**";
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

    function syncWindowState() {
        widget.classList.toggle("is-maximized", isMaximized);
        panel.classList.toggle("is-maximized", isMaximized);
        if (!maximizeButton) return;
        const label = isMaximized ? "Restore chat size" : "Maximize chat";
        maximizeButton.setAttribute("aria-pressed", String(isMaximized));
        maximizeButton.setAttribute("aria-label", label);
        maximizeButton.setAttribute("title", label);
        const iconPath = maximizeButton.querySelector && maximizeButton.querySelector("path");
        if (iconPath && iconPath.setAttribute) {
            iconPath.setAttribute("d", isMaximized
                ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
                : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
        }
    }

    function setMaximized(maximized) {
        if (panel.hidden && maximized) return;
        isMaximized = Boolean(maximized);
        syncWindowState();
        scrollMessages();
    }

    function setOpen(open) {
        launcher.classList.toggle("is-open", open);
        launcher.setAttribute("aria-expanded", String(open));
        launcher.setAttribute("aria-label", open ? "Close Ask PRSSE" : "Open Ask PRSSE");

        if (open) {
            isMaximized = false;
            syncWindowState();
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
                isMaximized = false;
                syncWindowState();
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

    function isExternalUrl(rawUrl) {
        if (!/^https?:\/\//i.test(rawUrl)) return false;
        try {
            const parsed = new URL(rawUrl, window.location.href);
            if (window.location.protocol === "file:") return true;
            return parsed.origin !== window.location.origin;
        } catch (err) {
            return true;
        }
    }

    function appendInlineNodes(container, paragraphText) {
        const inlinePattern = /(\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)|\*\*([^*\n]+)\*\*|((?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+))/gi;
        let lastIndex = 0;
        let match = inlinePattern.exec(paragraphText);
        if (!match) {
            container.textContent = paragraphText;
            return;
        }
        while (match) {
            if (match.index > lastIndex) {
                container.appendChild(document.createTextNode(paragraphText.slice(lastIndex, match.index)));
            }
            if (match[2] && match[3]) {
                const link = document.createElement("a");
                link.href = match[3];
                link.textContent = match[2];
                if (isExternalUrl(match[3])) {
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                }
                container.appendChild(link);
            } else if (match[4]) {
                const strong = document.createElement("strong");
                strong.textContent = match[4];
                container.appendChild(strong);
            } else if (match[5]) {
                const rawToken = match[5];
                const cleanUrl = rawToken.replace(/[.,;:!?)]+$/, "");
                const trailing = rawToken.slice(cleanUrl.length);
                const href = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : "https://" + cleanUrl;
                const link = document.createElement("a");
                link.href = href;
                link.textContent = cleanUrl;
                if (isExternalUrl(href)) {
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                }
                container.appendChild(link);
                if (trailing) {
                    container.appendChild(document.createTextNode(trailing));
                }
            }
            lastIndex = match.index + match[0].length;
            match = inlinePattern.exec(paragraphText);
        }
        if (lastIndex < paragraphText.length) {
            container.appendChild(document.createTextNode(paragraphText.slice(lastIndex)));
        }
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
            appendInlineNodes(paragraph, paragraphText);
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
                    appendInlineNodes(item, itemMatch[1]);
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
                if (source.external || isExternalUrl(source.url)) {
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
        status.setAttribute("data-online", "true");
        const allRemoteFailed = !isFileProtocol && failedPages > 0 && failedPages >= pages.length - 1;
        if (allRemoteFailed) {
            status.textContent = "Online · Using current page & curated Q&A";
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
        const hasPronounReference = /\b(it|its|this|that|they|them|here)\b/.test(understanding.normalized);
        if (!understanding.entities.programme &&
            !understanding.expansionRequest &&
            ((understanding.informationAttribute && !contextAttributes.includes(understanding.informationAttribute)) ||
            (!understanding.informationAttribute && !hasPronounReference && !understanding.entities.grade))) {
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

        const directQueryWords = new Set(tokenize(normalizedQuery).filter(function (word) {
            return word.length > 1 && !stopWords.has(word);
        }));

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
                const isDirectQueryTerm = directQueryWords.has(term);
                matched += 1;
                score += (matchedTerm === term ? 1 : (matchedTerm ? 0.75 : 0.5)) + (isDirectQueryTerm ? 3 : 0);
                if ((entry.title + " " + entry.heading).toLowerCase().includes(term)) {
                    score += isDirectQueryTerm ? 3 : 1.5;
                } else if (matchedTerm && (entry.title + " " + entry.heading).toLowerCase().includes(matchedTerm)) {
                    score += isDirectQueryTerm ? 2.5 : 1.1;
                }
            }
        });

        if (normalizedQuery.length > 4 && searchable.includes(normalizedQuery)) {
            score += 3;
        }
        if (matched > 0 && entry.kind === "event" &&
            /\b(?:click to register|register here|registrations open)\b/i.test(entry.text || "")) {
            score += 1;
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
        const concise = (normalizedTime.match(/[^.!?]+[.!?]?/g) || [])
            .map(function (sentence) { return sentence.trim(); })
            .filter(Boolean)
            .slice(0, sentenceLimit || 2)
            .join(" ");
        return chatbotEngine.linkifyEntryLinks(concise, entry);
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
        const allEvents = entries.every(function (entry) {
            return entry.kind === "event" || entry.kind === "notice";
        });
        return entries.map(function (entry) {
            return conciseEvidenceText(entry, 2);
        }).filter(Boolean).slice(0, allEvents ? 4 : 3).join(allEvents ? "\n" : " ");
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

    function resetTransientConversationState() {
        conversationContext.lastQuestion = null;
        conversationContext.lastAnswer = null;
        conversationContext.lastTopic = null;
        conversationContext.lastEvidence = [];
        conversationContext.answeredEvidenceTopic = null;
        conversationContext.answeredEvidenceIds = [];
        conversationContext.grade = null;
        conversationContext.programme = null;
        conversationContext.activeTopic = null;
        conversationContext.previousIntents = [];
        conversationContext.lastPrimaryIntent = null;
        conversationContext.lastPrimaryFact = null;
    }

    function findAnswer(query) {
        conversationContext.knownTopics = Array.from(new Set(knowledge.map(function (entry) {
            return entry.heading;
        })));
        if (!chatbotEngine.isContextualFollowUpQuery(query)) {
            resetTransientConversationState();
        }
        const curatedMatch = chatbotEngine.matchCuratedQA(query, conversationContext);
        let questionState = null;
        let trace = null;
        function buildTrace(state) {
            return diagnosticHook
                ? chatbotEngine.createDiagnosticTrace(query, state, conversationContext)
                : null;
        }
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
        if (curatedMatch) {
            const curatedEntry = curatedMatch.entry;
            trace = buildTrace({
                state: "CLEAR_INTENT",
                intent: curatedEntry.informationAttribute || "CURATED_QA",
                intentConfidence: 1,
                contextReferenceConfidence: 1,
                retrievalRelevance: 1,
                factVerification: true
            });
            const understanding = understandQuestion(query);
            updateConversationContext(understanding);
            if (curatedEntry.programme) {
                conversationContext.programme = curatedEntry.programme;
            } else if (curatedMatch.matchType !== "contextual-followup" && !/\b(it|its|this|that|same)\b/i.test(query)) {
                conversationContext.programme = null;
                conversationContext.grade = null;
            }
            const curatedAnswer = {
                text: curatedEntry.answer,
                sources: []
            };
            conversationContext.lastQuestion = query;
            conversationContext.lastAnswer = curatedEntry.answer;
            conversationContext.lastEvidence = [];
            conversationContext.answeredEvidenceTopic = null;
            conversationContext.answeredEvidenceIds = [];
            conversationContext.lastTopic = {
                intent: curatedEntry.informationAttribute || conversationContext.activeTopic || "CURATED_QA",
                informationAttribute: curatedEntry.informationAttribute || null,
                programme: curatedEntry.programme || understanding.entities.programme || conversationContext.programme || null,
                title: curatedEntry.topic || curatedEntry.question,
                curatedId: curatedEntry.id,
                sources: []
            };
            return finish(curatedAnswer, "curated-qa-priority", "curated-exact-answer", {
                selectedEvidenceIds: [curatedEntry.id]
            });
        }
        questionState = chatbotEngine.classifyQuestion(query, conversationContext);
        trace = buildTrace(questionState);
        const isVagueStandalone = /\b(it|this|that|they|them|here|all|more|else)\b/i.test(query) ||
            !/[a-z0-9]{3,}/i.test(query);
        const allowKeywordKnowledgeSearch = questionState.state === "AMBIGUOUS" &&
            questionState.reason === "insufficient-intent-evidence" &&
            !isVagueStandalone &&
            termsFor(query).some(function (term) {
                return !["prsse", "what", "when", "where", "which", "who", "how", "why", "tell", "about"].includes(term) &&
                    knowledge.some(function (entry) {
                        return (entry.title + " " + entry.heading + " " + entry.text).toLowerCase().includes(term);
                    });
            });
        if (!allowKeywordKnowledgeSearch && (questionState.state === "AMBIGUOUS" ||
            questionState.state === "CONTEXT_RESOLVABLE" && !questionState.expansionRequest ||
            questionState.state === "UNKNOWN_INFORMATION")) {
            if (questionState.state === "CONTEXT_RESOLVABLE" &&
                /^(?:when|when is it|date|dates|timing|timings|what is (?:the |its )?timing|what are the timings|what about (?:its |the )?timings?|schedule)$/.test(chatbotEngine.normalize(query))) {
                const lastQuestionKeywords = tokenize(cleanText(conversationContext.lastQuestion || "").toLowerCase()).filter(function (word) {
                    return word.length > 2 && !stopWords.has(word) && !["prsse", "tell", "programme", "program", "upcoming", "date", "timing"].includes(word);
                });
                const lastTopicKeywords = tokenize(cleanText((conversationContext.lastTopic && conversationContext.lastTopic.title) || "").toLowerCase()).filter(function (word) {
                    return word.length > 2 && !stopWords.has(word) && !["prsse", "tell", "programme", "program", "upcoming", "date", "timing", "overview"].includes(word);
                });
                const existingDated = (conversationContext.lastEvidence || []).some(function (entry) {
                    return (entry.dates && entry.dates.length) || /\b\d{1,2}:\d{2}\s*(?:am|pm)\b/i.test(entry.text || "");
                });
                if (!existingDated && (lastQuestionKeywords.length || lastTopicKeywords.length)) {
                    const matchAll = function (entry, kws) {
                        const searchable = ((entry.heading || "") + " " + (entry.text || "")).toLowerCase();
                        return kws.length > 0 && kws.every(function (kw) { return searchable.includes(kw); });
                    };
                    const datedMatches = knowledge.filter(function (entry) {
                        const hasDate = (entry.dates && entry.dates.length) || /\b\d{1,2}:\d{2}\s*(?:am|pm)\b/i.test(entry.text || "");
                        return hasDate && (matchAll(entry, lastQuestionKeywords) || matchAll(entry, lastTopicKeywords));
                    });
                    if (datedMatches.length) {
                        conversationContext.lastEvidence = datedMatches.slice(0, 3).concat(conversationContext.lastEvidence || []);
                    }
                }
            }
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
            (queryUnderstanding.entities.programme || conversationContext.programme);
        if (namedProgrammeSchedule && !policyResult.handled) {
            const programmeTerms = chatbotEngine.normalize(namedProgrammeSchedule)
                .split(/\s+/).filter(function (term) {
                    return term.length > 2 && !["the", "programme", "program", "teacher", "development"].includes(term);
                });
            const matchesProgramme = function (entry) {
                const text = ((entry.heading || "") + " " + (entry.text || "")).toLowerCase();
                return programmeTerms.every(function (term) {
                    return new RegExp("\\b" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(text);
                });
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
        if (policyResult.handled && !preferIndexedEvidence && !allowKeywordKnowledgeSearch) {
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

        const assessmentState = allowKeywordKnowledgeSearch
            ? Object.assign({}, questionState, {
                state: "CLEAR_INTENT",
                intent: "CONTENT_LOOKUP",
                intentConfidence: 0.75
            })
            : questionState;
        const assessment = chatbotEngine.assessRetrievalConfidence(
            query,
            ranked,
            assessmentState,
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
            } else if (queryUnderstanding.entities.subjects.includes("stem") && programmeSubjects) {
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
                EVENTS: /\b(events?|webinars?|competitions?|announcements?|notices?|quiz|camps?)\b/i,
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
                if (informationAttribute === "PROGRAMMES" && queryUnderstanding.entities.programme) {
                    const targetTerms = chatbotEngine.normalize(queryUnderstanding.entities.programme)
                        .split(/\s+/).filter(function (term) {
                            return term.length > 2 && !["the", "programme", "program", "teacher"].includes(term);
                        });
                    const headingScore = function (entry) {
                        const heading = (entry.heading || "").toLowerCase();
                        return targetTerms.filter(function (term) { return heading.includes(term); }).length;
                    };
                    const diff = headingScore(right.entry) - headingScore(left.entry);
                    if (diff) return diff;
                }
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
                if (informationAttribute === "EVENTS" && /\bwebinars?\b/i.test(query) &&
                    ranked.some(function (candidate) { return /\bwebinars?\b/i.test((candidate.entry.heading || "") + " " + (candidate.entry.text || "")); }) &&
                    !/\bwebinars?\b/i.test(searchable)) {
                    return entries;
                }
                if (informationAttribute === "EVENTS" && /\bexhibitions?\b/i.test(query) &&
                    ranked.some(function (candidate) { return /\bexhibitions?\b/i.test((candidate.entry.heading || "") + " " + (candidate.entry.text || "")); }) &&
                    !/\bexhibitions?\b/i.test(searchable)) {
                    return entries;
                }
                if (informationAttribute === "EVENTS" && /\bsummer\s+camp\b/i.test(query) &&
                    ranked.some(function (candidate) { return /\bsummer\s+camp\b/i.test((candidate.entry.heading || "") + " " + (candidate.entry.text || "")); }) &&
                    !/\bsummer\s+camp\b/i.test(searchable)) {
                    return entries;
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
    if (maximizeButton) {
        maximizeButton.addEventListener("click", function () {
            setMaximized(!isMaximized);
            maximizeButton.focus();
        });
    }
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
        status.setAttribute("data-online", "busy");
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
            status.setAttribute("data-online", "error");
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
