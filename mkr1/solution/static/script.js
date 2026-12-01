
"use strict";

const $ = id => document.getElementById(id);


// ========================================
// VOCABULARY TOPICS
// ========================================

const topics = {

    A1: [
        ["Greetings & Introductions", "👋"],
        ["Family & Friends", "👨‍👩‍👧"],
        ["Numbers & Time", "⏰"],
        ["Food & Drinks", "🍎"],
        ["Daily Routine", "☀️"],
        ["Colours & Clothes", "👕"]
    ],

    A2: [
        ["Travel & Transport", "✈️"],
        ["Shopping", "🛍️"],
        ["Health & Body", "💊"],
        ["Weather & Seasons", "🌤️"],
        ["Hobbies & Interests", "🎨"],
        ["Home & City", "🏡"]
    ],

    B1: [
        ["Work & Career", "💼"],
        ["Education", "🎓"],
        ["Technology", "💻"],
        ["Emotions & Feelings", "💭"],
        ["Phrasal Verbs", "📖"],
        ["Relationships", "🤝"]
    ],

    B2: [
        ["Business English", "📊"],
        ["UI/UX Design", "🎨"],
        ["Psychology", "🧠"],
        ["Science & Innovation", "🔬"],
        ["English Idioms", "💬"],
        ["Environment", "🌱"]
    ],

    C1: [
        ["Academic English", "📚"],
        ["Negotiations", "🤝"],
        ["Critical Thinking", "🧩"],
        ["Advanced Idioms", "💡"],
        ["Formal Writing", "✍️"],
        ["Abstract Concepts", "🔮"]
    ]
};


// ========================================
// APPLICATION STATE
// ========================================

let currentLevel = "B1";

let flashcards = [];

let currentCardIndex = 0;

let answerRevealed = false;

let sessionLevel = "B1";

let sessionTopic = "";


// ========================================
// PERSONAL ACCOUNT PROGRESS
// ========================================

let storageWarning = "";

let progress = {

    words: Array.isArray(accountData.progress.words)
        ? accountData.progress.words
        : [],

    quizzes: Array.isArray(accountData.progress.quizzes)
        ? accountData.progress.quizzes
        : []
};


// ========================================
// SAVE LEARNING PROGRESS
// ========================================

function persist() {

    queueProgressSave(progress);

    updateDashboard();

    renderDictionary();
}


// ========================================
// WORD IDENTIFICATION
// ========================================

function wordKey(card) {

    return JSON.stringify([

        card.word.trim()
            .toLocaleLowerCase("en"),

        card.translation.trim()
            .toLocaleLowerCase("uk")

    ]);
}


function findWord(card) {

    return progress.words.find(

        word => wordKey(word) === wordKey(card)
    );
}


// ========================================
// DASHBOARD
// ========================================

function updateDashboard() {

    $("saved-count").textContent =
        progress.words.length;

    $("learned-count").textContent =
        progress.words.filter(
            word => word.learned
        ).length;

    const quizzes = progress.quizzes.filter(

        quiz => quiz &&
        Number.isFinite(quiz.correct) &&
        Number.isFinite(quiz.total) &&
        quiz.total > 0
    );

    $("quiz-count").textContent =
        quizzes.length;

    const total = quizzes.reduce(

        (sum, quiz) => sum + quiz.total,

        0
    );

    const correct = quizzes.reduce(

        (sum, quiz) => sum + quiz.correct,

        0
    );

    $("accuracy").textContent = total

        ? Math.round(correct / total * 100) + "%"

        : "—";
}


// ========================================
// NAVIGATION
// ========================================

function showPage(pageId) {

    const target = $(pageId);

    if (!target) return;

    document.querySelectorAll(".page")

        .forEach(page => {

            page.hidden = page !== target;

            page.classList.toggle(

                "active",

                page === target
            );
        });

    document.querySelectorAll(".nav-item")

        .forEach(item => {

            const active =
                item.dataset.page === pageId;

            item.classList.toggle(
                "active",
                active
            );

            if (active) {

                item.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                item.removeAttribute(
                    "aria-current"
                );
            }
        });

    if (pageId === "dashboard") {

        updateDashboard();
    }

    if (pageId === "dictionary") {

        renderDictionary();
    }

    window.scrollTo({

        top: 0,

        behavior: "instant"
    });
}


document.querySelectorAll("[data-page]")

    .forEach(button => {

        button.addEventListener("click", () => {

            showPage(button.dataset.page);
        });
    });


// ========================================
// TOPIC CARDS
// ========================================

function renderTopics() {

    const grid = $("topics-grid");

    grid.replaceChildren();

    topics[currentLevel].forEach(([name, emoji]) => {

        const button = document.createElement(
            "button"
        );

        button.className = "topic-card";

        button.type = "button";


        const icon = document.createElement(
            "span"
        );

        icon.className = "topic-icon";

        icon.textContent = emoji;


        const title = document.createElement(
            "h3"
        );

        title.textContent = name;


        const description = document.createElement(
            "p"
        );

        description.textContent =
            `${currentLevel} · Vocabulary`;


        button.append(

            icon,

            title,

            description
        );


        button.addEventListener("click", () => {

            $("vocab-topic").value = name;

            document.querySelectorAll(".topic-card")

                .forEach(card => {

                    card.classList.toggle(

                        "selected",

                        card === button
                    );
                });
        });

        grid.append(button);
    });
}


// ========================================
// LEVEL SELECTION
// ========================================

document.querySelectorAll("[data-level]")

    .forEach(button => {

        button.addEventListener("click", () => {

            currentLevel = button.dataset.level;

            $("vocab-topic").value = "";

            document.querySelectorAll("[data-level]")

                .forEach(item => {

                    item.classList.toggle(

                        "selected",

                        item.dataset.level === currentLevel
                    );
                });

            renderTopics();
        });
    });


$("vocab-topic").addEventListener("input", () => {

    document.querySelectorAll(".topic-card")

        .forEach(card => {

            card.classList.remove("selected");
        });
});


// ========================================
// GENERATE FLASHCARDS
// ========================================

async function generateFlashcards() {

    const topic = $("vocab-topic")
        .value.trim();

    const count = Number(
        $("vocab-count").value
    );

    const level = currentLevel;

    const status = $("vocab-status");

    const button = $("generate-cards");


    if (!topic) {

        status.textContent =
            "Please choose or enter a learning topic.";

        return;
    }


    button.disabled = true;

    button.textContent = "Generating...";

    status.textContent =
        "AI is preparing your personalised flashcards...";


    try {

        const response = await fetch(
            "/api/flashcards",
            {

                method: "POST",

                headers: {

                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    topic,

                    level,

                    count
                })
            }
        );


        const data = await response.json();


        if (!response.ok) {

            throw new Error(

                data.error || "Generation failed."
            );
        }


        if (

            !Array.isArray(data.cards) ||

            data.cards.length !== count

        ) {

            throw new Error(
                "Unexpected flashcard data."
            );
        }


        flashcards = data.cards;

        currentCardIndex = 0;

        answerRevealed = false;

        sessionLevel = level;

        sessionTopic = topic;


        $("session-title").textContent =

            `${level} · ${

                topic.length > 60

                    ? topic.slice(0, 60) + "…"

                    : topic
            }`;


        $("flashcard-session").hidden = false;


        status.textContent =

            `Successfully generated ${flashcards.length} ` +

            `flashcards in ${data.time}s.`;


        renderFlashcard();


        if (!$("vocabulary").hidden) {

            $("flashcard-session").scrollIntoView({

                behavior: matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches

                    ? "instant"

                    : "smooth",

                block: "start"
            });
        }

    } catch (error) {

        status.textContent =
            `Error: ${error.message}`;

    } finally {

        button.disabled = false;

        button.textContent =
            "Generate flashcards";
    }
}


// ========================================
// RENDER FLASHCARD
// ========================================

function renderFlashcard() {

    if (!flashcards.length) return;

    const card = flashcards[currentCardIndex];


    $("card-word").textContent =

        card.word;


    $("card-transcription").textContent =

        card.transcription;


    $("card-translation").textContent =

        card.translation;


    $("card-example").textContent =

        card.example;


    $("card-example-translation").textContent =

        card.example_translation;


    $("card-answer").hidden =

        !answerRevealed;


    $("card-progress").textContent =

        `${currentCardIndex + 1} / ${flashcards.length}`;


    $("card-progress-fill").style.width =

        `${(currentCardIndex + 1) /
            flashcards.length * 100}%`;


    $("reveal-card").textContent =

        answerRevealed

            ? "Hide answer"

            : "Reveal answer";


    $("prev-card").disabled =

        currentCardIndex === 0;


    $("next-card").disabled =

        currentCardIndex === flashcards.length - 1;


    const saved = findWord(card);


    $("save-word").textContent =

        saved

            ? "Saved ✓"

            : "Save word";


    $("save-word").disabled = !!saved;


    $("learn-word").textContent =

        saved?.learned

            ? "Mark as learning"

            : "Mark as learned";


    $("word-status").textContent =

        storageWarning ||

        (saved?.learned

            ? "Marked as learned."

            : saved

                ? "In your dictionary."

                : "");
}


// ========================================
// SAVE WORDS
// ========================================

function saveCurrent(markLearned = false) {

    const card = flashcards[currentCardIndex];

    if (!card) return;


    let saved = findWord(card);


    if (!saved) {

        saved = {

            ...card,

            level: sessionLevel,

            topic: sessionTopic,

            learned: false,

            savedAt: new Date().toISOString()
        };


        progress.words.push(saved);
    }


    if (markLearned) {

        saved.learned = !saved.learned;
    }


    persist();

    renderFlashcard();
}


// ========================================
// FLASHCARD CONTROLS
// ========================================

$("generate-cards").addEventListener(

    "click",

    generateFlashcards
);


$("reveal-card").addEventListener("click", () => {

    if (!flashcards.length) return;

    answerRevealed = !answerRevealed;

    renderFlashcard();
});


$("prev-card").addEventListener("click", () => {

    if (currentCardIndex > 0) {

        currentCardIndex--;

        answerRevealed = false;

        renderFlashcard();
    }
});


$("next-card").addEventListener("click", () => {

    if (currentCardIndex < flashcards.length - 1) {

        currentCardIndex++;

        answerRevealed = false;

        renderFlashcard();
    }
});


// ========================================
// DICTIONARY ACTION BUTTONS
// ========================================

const actions = document.createElement("div");

actions.className = "dictionary-actions";


actions.innerHTML = `

    <button type="button"
            class="secondary-btn"
            id="save-word">

        Save word

    </button>

    <button type="button"
            class="secondary-btn"
            id="learn-word">

        Mark as learned

    </button>
`;


const wordStatus = document.createElement("p");

wordStatus.id = "word-status";

wordStatus.setAttribute("role", "status");


$("flashcard-session").append(

    actions,

    wordStatus
);


$("save-word").addEventListener("click", () => {

    saveCurrent();
});


$("learn-word").addEventListener("click", () => {

    saveCurrent(true);
});


// ========================================
// DICTIONARY INTERFACE
// ========================================

const dictionaryPanel = document.createElement(
    "div"
);

dictionaryPanel.className = "panel";


dictionaryPanel.innerHTML = `

    <div class="dictionary-toolbar">

        <input
            id="dictionary-search"
            type="search"
            aria-label="Search vocabulary"
            placeholder="Search words or translations"
        >

        <select id="dictionary-filter"
                aria-label="Filter vocabulary">

            <option value="all">
                All words
            </option>

            <option value="learning">
                Still learning
            </option>

            <option value="learned">
                Learned
            </option>

        </select>

    </div>

    <p id="dictionary-summary"
       role="status"></p>

    <div id="dictionary-list"></div>
`;


$("dictionary").append(dictionaryPanel);


// ========================================
// HELPER FUNCTION
// ========================================

function element(tag, text, className = "") {

    const el = document.createElement(tag);

    el.textContent = text;

    if (className) {

        el.className = className;
    }

    return el;
}


// ========================================
// RENDER DICTIONARY
// ========================================

function renderDictionary() {

    const list = $("dictionary-list");

    if (!list) return;


    const query = $("dictionary-search")

        .value.trim().toLowerCase();


    const filter = $("dictionary-filter").value;


    const words = progress.words.filter(word => {

        const matchesSearch =

            !query ||

            `${word.word} ${word.translation}`

                .toLowerCase()

                .includes(query);


        const matchesFilter =

            filter === "all" ||

            (filter === "learned"

                ? word.learned

                : !word.learned);


        return matchesSearch && matchesFilter;
    });


    $("dictionary-summary").textContent =

        `${words.length} of ${progress.words.length} ` +

        `saved words. ${storageWarning}`;


    list.replaceChildren();


    if (!words.length) {

        list.append(

            element(

                "p",

                progress.words.length

                    ? "No matching words."

                    : "Your dictionary is empty. Save words from Vocabulary to get started.",

                "dictionary-empty"
            )
        );

        return;
    }


    words.forEach(word => {

        const row = document.createElement(
            "article"
        );

        row.className = "dictionary-row";


        const info = document.createElement(
            "div"
        );

        info.className = "dictionary-info";


        info.append(

            element(
                "h3",
                word.word
            ),

            element(
                "p",
                word.translation
            ),

            element(

                "small",

                `${word.level || ""} · ${

                    word.learned

                        ? "Learned"

                        : "Still learning"
                }`
            )
        );


        if (word.transcription) {

            info.append(

                element(

                    "p",

                    word.transcription,

                    "dictionary-example"
                )
            );
        }


        if (word.example) {

            info.append(

                element(

                    "p",

                    word.example,

                    "dictionary-example"
                )
            );
        }


        if (word.example_translation) {

            info.append(

                element(

                    "p",

                    word.example_translation,

                    "dictionary-example"
                )
            );
        }


        const buttons = document.createElement(
            "div"
        );

        buttons.className =
            "dictionary-row-actions";


        // MARK AS LEARNED

        const mark = element(

            "button",

            word.learned

                ? "Mark as learning"

                : "Mark as learned",

            "secondary-btn"
        );


        mark.addEventListener("click", () => {

            word.learned = !word.learned;

            persist();

            renderFlashcard();
        });


        // REMOVE WORD

        const remove = element(

            "button",

            "Remove",

            "secondary-btn"
        );


        remove.addEventListener("click", () => {

            if (!confirm(

                `Remove “${word.word}” from your dictionary?`

            )) return;


            progress.words = progress.words.filter(

                item => item !== word
            );


            persist();

            renderFlashcard();
        });


        buttons.append(

            mark,

            remove
        );


        row.append(

            info,

            buttons
        );


        list.append(row);
    });
}


// ========================================
// DICTIONARY SEARCH AND FILTERS
// ========================================

$("dictionary-search").addEventListener(

    "input",

    renderDictionary
);


$("dictionary-filter").addEventListener(

    "change",

    renderDictionary
);


// ========================================
// INITIALISATION
// ========================================

renderTopics();

renderDictionary();

showPage("dashboard");
