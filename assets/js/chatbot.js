(function () {
    "use strict";

    if (window.PRSSEChatbotInitialized) {
        return;
    }
    window.PRSSEChatbotInitialized = true;

    const currentScript = document.currentScript;
    if (!currentScript || !currentScript.src) {
        return;
    }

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
        "contact.html"
    ];

    const stopWords = new Set([
        "a", "an", "and", "are", "as", "at", "be", "can", "do", "for", "from",
        "how", "i", "in", "is", "it", "me", "of", "on", "or", "please", "tell",
        "the", "their", "there", "they", "to", "us", "was", "what", "when",
        "where", "which", "who", "with", "you", "your", "available", "featured",
        "latest", "upcoming"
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
        const main = content.cloneNode(true);

        main.querySelectorAll("script, style, noscript, svg, header, nav, footer, aside, .sidebarmobile, .menu-overlay").forEach(function (element) {
            element.remove();
        });

        const title = pageLabel(documentNode, fallbackTitle);
        const contentNodes = main.querySelectorAll("h1, h2, h3, h4, p, li, td, th, dt, dd, blockquote");
        let currentHeading = title;
        const seen = new Set();
        let added = 0;

        contentNodes.forEach(function (element) {
            const text = cleanText(element.textContent || "");
            if (!text || text.length < 3) {
                return;
            }

            if (/^H[1-4]$/.test(element.tagName)) {
                currentHeading = text;
                return;
            }

            const key = currentHeading + "|" + text;
            if (seen.has(key)) {
                return;
            }
            seen.add(key);
            knowledge.push({
                title: title,
                heading: currentHeading,
                text: text.slice(0, 1800),
                url: url
            });
            added += 1;
        });

        return added > 0;
    }

    function tokenize(text) {
        return cleanText(text.toLocaleLowerCase())
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .match(/[a-z0-9]+/g) || [];
    }

    function termsFor(text) {
        const words = tokenize(normalizeQuestion(text)).filter(function (word) {
            return word.length > 1 && !stopWords.has(word);
        });
        const expanded = [];
        words.forEach(function (word) {
            expanded.push(word);
            (relatedTerms[word] || []).forEach(function (variant) {
                expanded.push(variant);
            });
        });
        return Array.from(new Set(expanded));
    }

    function normalizeQuestion(query) {
        return cleanText(query.toLowerLocale ? query.toLocaleLowerCase() : query.toLowerCase())
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\b(amt|ammount|fee structure|charges?)\b/g, "fee")
            .replace(/\b(admission|admissions|admission process)\b/g, "register")
            .replace(/\b(progs?|programmes?|crss?|courses?)\b/g, function (match) {
                return match === "progs" ? "programs" : match;
            })
            .replace(/\b(lab|labs)\b/g, "laboratory")
            .replace(/\b(pics?|photos?|images?)\b/g, "gallery")
            .replace(/\b(hrs?|timing)\b/g, "hours")
            .replace(/\b(sixth|6th)\b/g, "grade 6")
            .replace(/\b(seventh|7th)\b/g, "grade 7")
            .replace(/\b(eighth|8th)\b/g, "grade 8")
            .replace(/\b(ninth|9th)\b/g, "grade 9")
            .replace(/\b(tenth|10th)\b/g, "grade 10")
            .replace(/\b(math|maths)\b/g, "mathematics")
            .replace(/[?!.,;:]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function understandQuestion(query) {
        const normalized = normalizeQuestion(query);
        let intent = "general";

        if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening)\b/.test(normalized)) {
            intent = "greeting";
        } else if (/\b(grade|grades|class|classes|std|standard|6th|7th|8th|9th|10th)\b/.test(normalized) ||
                   /\b(physics|chemistry|biology|mathematics|math|maths|astronomy|electronics|stem|diy)\b/.test(normalized)) {
            intent = "grade_subject";
        } else if (/\b(register|registration|join|enroll|admission|apply|entrance|exam)\b/.test(normalized)) {
            intent = "admission";
        } else if (/\b(fee|fees|cost|price|charges?|paid|payment)\b/.test(normalized)) {
            intent = "fee";
        } else if (/\b(contact|phone|email|address|location|where|reach|call)\b/.test(normalized)) {
            intent = "contact";
        } else if (/\b(hours|timings|time|open|opening|schedule|when|date|duration|how often)\b/.test(normalized)) {
            intent = "schedule";
        } else if (/\b(teacher|teachers|educator|educators)\b/.test(normalized)) {
            intent = "teacher";
        } else if (/\b(citizen|citizens|community|families|parents)\b/.test(normalized)) {
            intent = "citizen";
        } else if (/\b(laboratory|lab|experiment|experiments|practical)\b/.test(normalized)) {
            intent = "laboratory";
        } else if (/\b(program|programs|course|courses|training|camp|activities|workshop)\b/.test(normalized)) {
            intent = "program";
        } else if (/\b(event|events|webinar|competition|announcement|notice)\b/.test(normalized)) {
            intent = "event";
        }

        return {
            intent: intent,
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

    const widget = document.createElement("section");
    widget.className = "prsse-chat";
    widget.setAttribute("aria-label", "Ask PRSSE AI assistant");
    widget.innerHTML = [
        '<button class="prsse-chat__launcher" type="button" aria-label="Open Ask PRSSE" aria-expanded="false" aria-controls="prsse-chat-panel">',
        '  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"></path><path d="M19 3v4m-2-2h4M5 16v5m-2.5-2.5h5"></path></svg>',
        '</button>',
        '<div class="prsse-chat__panel" id="prsse-chat-panel" role="dialog" aria-modal="false" aria-labelledby="prsse-chat-title" aria-busy="false" hidden>',
        '  <header class="prsse-chat__header">',
        '    <div class="prsse-chat__brand"><span class="prsse-chat__avatar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"></path><path d="M19 3v4m-2-2h4M5 16v5m-2.5-2.5h5"></path></svg></span><div><h2 id="prsse-chat-title">Ask PRSSE</h2><p>Your AI guide to PRSSE</p></div></div>',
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
    const welcomeMessage = "Hi! I’m Ask PRSSE, your AI guide to the Science Exploratory. Ask me anything about our programmes, learning activities, events, or people in science.";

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

    function getGradeSubjectAnswer(query) {
        const normalized = normalizeQuestion(query);
        if (/\b(register|registration|admission|join|apply|entrance|exam|fee|fees|cost|time|timing|schedule|contact|phone|email|address)\b/.test(normalized)) {
            return null;
        }
        const gradeMatch = normalized.match(/\bgrade\s*([5-9]|10)\b/);
        const grade = gradeMatch ? gradeMatch[1] : null;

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

        if (/\b(fee|fees|cost|price|charges?|paid|payment|amount|rupees|rs)\b/.test(normalized)) {
            return {
                text: "Fee details vary by programme, batch, and the current admission cycle, so I cannot confidently name an amount from the website. The quickest way to get an accurate figure is to call or email the PRSSE team and mention the programme you are interested in.",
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

        if (/\b(timing|timings|time|hours|open|opening)\b/.test(normalized) && !/\b(lab|laboratory|session|sessions|programme|program)\b/.test(normalized)) {
            return {
                text: "PRSSE is open Tuesday to Sunday, 10:00 AM–6:00 PM. If you’re asking about a particular programme or event, tell me which one and I’ll help with its schedule.",
                sources: [{ title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }]
            };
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

        if (/\b(contact|phone|call|email|address|location|locate|located|reach|working hours|opening hours)\b|\bwhere is prsse\b/.test(normalized)) {
            const asksHours = /\b(hours|timing|open|opening)\b/.test(normalized);
            return {
                text: asksHours
                    ? "The Contact page lists working hours as Tuesday–Sunday, 10:00 AM–6:00 PM. You can also reach PRSSE at +91 72498 11866 or prsscienceexploratory@gmail.com."
                    : "You can call PRSSE at +91 72498 11866 or email prsscienceexploratory@gmail.com. The centre is on the 2nd floor of Tarkunde Dharampeth High School, near Shankar Nagar Metro Station, North Ambazari Road, Nagpur–440010.",
                sources: [{ title: "Contact PRSSE", url: new URL("contact.html", siteRoot).href }]
            };
        }

        if (/\b(announcement|announcements|register|registration|registrations|upcoming|latest event|competition)\b/.test(normalized)) {
            return {
                text: "The Announcements page lists registration forms for Homi Bhabha Balvaidnyanik Competition, SEELAB, Vigyan Jigyasa, and the Ganesha Idol-Making Competition. Dates and form availability can change, so please confirm the current status with PRSSE.",
                sources: [
                    { title: "Homi Bhabha Competition registration", url: "https://forms.gle/jWMKvWX3Xsfvo8jK7", external: true },
                    { title: "SEELAB registration", url: "https://forms.gle/rRKuNcBMwsPsfGzp8", external: true },
                    { title: "Vigyan Jigyasa registration", url: "https://forms.gle/1esbpf1uvDPYSbaS7", external: true },
                    { title: "Ganesha Idol-Making registration", url: "https://forms.gle/zCjYFB8mos4aRhjm9", external: true },
                    { title: "All announcements", url: new URL("announcements.html", siteRoot).href }
                ]
            };
        }

        if (/\b(when|date|deadline|schedule|admission|admissions|enrol|enrolment|enroll|enrollment|registration|register|fee|fees|cost|price|seat|seats|capacity)\b/.test(normalized)) {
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

        if (/\b(what is prsse|about prsse|about the centre|what do you do|your mission)\b/.test(normalized)) {
            return {
                text: "PRSSE (Professor Rajendra Singh Science Exploratory) is a Nagpur-based science learning centre established in 2015. It encourages curiosity and hands-on learning across subjects including Chemistry, Physics, Biology, Astronomy, Mathematics, and Design Thinking.",
                sources: [{ title: "About PRSSE", url: new URL("about.html", siteRoot).href }]
            };
        }

        return null;
    }

    function scoreEntry(entry, queryTerms, normalizedQuery) {
        const searchable = (entry.title + " " + entry.heading + " " + entry.text).toLowerCase();
        const words = new Set(tokenize(searchable));
        let score = 0;
        let matched = 0;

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
        return { entry: entry, score: score, matched: matched };
    }

    function truncateExcerpt(text) {
        if (text.length <= 420) {
            return text;
        }
        const boundary = text.lastIndexOf(" ", 417);
        return text.slice(0, boundary > 250 ? boundary : 417) + "…";
    }

    function composePageAnswer(query, entries) {
        const understanding = understandQuestion(query);
        let opener;
        switch (understanding.intent) {
            case "schedule":
                opener = "Here’s what is available on timing:";
                break;
            case "admission":
                opener = "Here’s the useful joining information:";
                break;
            case "fee":
                opener = "Regarding fees and costs:";
                break;
            case "contact":
                opener = "I’d be happy to help you reach PRSSE:";
                break;
            case "laboratory":
                opener = "At PRSSE, the hands-on learning experience is:";
                break;
            case "teacher":
                opener = "For teachers, PRSSE offers:";
                break;
            case "citizen":
                opener = "For families and citizens:";
                break;
            case "event":
                opener = "From the latest programme information:";
                break;
            case "grade_subject":
                opener = "Thinking of the student’s grade and subject, here’s the best way to look at it:";
                break;
            default:
                opener = understanding.askingWho
                    ? "The relevant information is:"
                    : "Based on the PRSSE information:";
        }

        const sections = entries.map(function (entry) {
            const heading = entry.heading && entry.heading !== entry.title
                ? entry.heading
                : entry.title;
            return heading;
        }).filter(function (heading, index, all) {
            return all.indexOf(heading) === index;
        });

        const summary = sections.length
            ? "This appears to relate to " + sections.join(" and ") + ". The linked page gives the current details, and the team can confirm dates or availability."
            : "You can find the details on the linked PRSSE page.";

        return opener + "\n\n" + summary;
    }

    function findAnswer(query) {
        const directAnswer = getDirectAnswer(query);
        if (directAnswer) {
            return directAnswer;
        }

        const queryTerms = termsFor(query);
        if (!queryTerms.length) {
            return null;
        }

        const normalizedQuery = cleanText(normalizeQuestion(query));
        const ranked = knowledge.map(function (entry) {
            return scoreEntry(entry, queryTerms, normalizedQuery);
        }).filter(function (result) {
            const requiredMatches = queryTerms.length === 1 ? 1 : Math.max(1, Math.ceil(queryTerms.length * 0.35));
            return result.matched >= requiredMatches && result.score >= requiredMatches;
        }).sort(function (left, right) {
            return right.score - left.score ||
                right.matched - left.matched ||
                left.entry.title.localeCompare(right.entry.title) ||
                left.entry.text.localeCompare(right.entry.text);
        });

        if (!ranked.length) {
            return null;
        }

        const selected = [];
        const pageIds = new Set();
        const minimumScore = Math.max(1.5, ranked[0].score * 0.55);
        for (const result of ranked) {
            if (result.score < minimumScore || pageIds.has(result.entry.url)) {
                continue;
            }
            pageIds.add(result.entry.url);
            selected.push(result.entry);
            if (selected.length === 2) {
                break;
            }
        }

        const composed = composePageAnswer(query, selected);
        return {
            text: composed || "I found information that may help, and it is available in the linked page so you can read the details in context.",
            sources: selected.map(function (entry) {
                return { title: entry.title, url: entry.url };
            })
        };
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
