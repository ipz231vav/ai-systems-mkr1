
"use strict";

// ========================================
// GRAMMAR TOPICS
// ========================================

const grammarTopics = {

    A1: [
        "Verb to be",
        "Present Simple",
        "Personal Pronouns",
        "Articles: a, an, the",
        "There is / There are",
        "Plural Nouns"
    ],

    A2: [
        "Past Simple",
        "Present Continuous",
        "Future Simple",
        "Comparatives & Superlatives",
        "Modal Verbs",
        "Countable & Uncountable Nouns"
    ],

    B1: [
        "Present Perfect",
        "Present Perfect vs Past Simple",
        "Past Continuous",
        "First & Second Conditionals",
        "Passive Voice",
        "Gerunds & Infinitives"
    ],

    B2: [
        "Past Perfect",
        "Present Perfect Continuous",
        "Reported Speech",
        "Third Conditional",
        "Relative Clauses",
        "Modal Verbs of Deduction"
    ],

    C1: [
        "Mixed Conditionals",
        "Inversion",
        "Advanced Passive Structures",
        "Participle Clauses",
        "Cleft Sentences",
        "Advanced Modal Verbs"
    ]
};


// ========================================
// GRAMMAR INTERFACE
// ========================================

const grammarPanel = document.createElement("div");

grammarPanel.innerHTML = `

    <h2>Choose your level</h2>

    <div class="level-selector" id="grammar-level-selector">
        <button data-grammar-level="A1">A1</button>
        <button data-grammar-level="A2">A2</button>
        <button data-grammar-level="B1" class="selected">B1</button>
        <button data-grammar-level="B2">B2</button>
        <button data-grammar-level="C1">C1</button>
    </div>

    <h2>Grammar topics</h2>

    <div class="topics-grid" id="grammar-topics"></div>

    <div class="panel">

        <h2>Learn a grammar rule</h2>

        <p>Choose a topic or enter your own.</p>

        <textarea
            id="grammar-topic"
            aria-label="Grammar topic"
            placeholder="e.g. Present Perfect vs Past Simple"
        ></textarea>

        <button class="primary-btn full-width"
                id="generate-grammar">
            Generate lesson
        </button>

        <p id="grammar-status" role="status"></p>

    </div>

    <div id="grammar-lesson" hidden>

        <div class="panel">

            <div class="eyebrow">YOUR GRAMMAR LESSON</div>

            <h2 id="grammar-title"></h2>

            <p id="grammar-explanation"></p>

            <h3>Sentence structure</h3>

            <div id="grammar-formulas"></div>

        </div>

        <div class="panel">

            <h2>Examples</h2>

            <div id="grammar-examples"></div>

        </div>

        <div class="panel">

            <h2>Common mistakes</h2>

            <div id="grammar-mistakes"></div>

        </div>

        <div class="coach-panel">

            <div class="eyebrow">KEY TAKEAWAY</div>

            <h2>Remember this</h2>

            <p id="grammar-tip"></p>

            <button class="primary-btn"
                    id="practice-grammar">
                Practice this topic
            </button>

        </div>

    </div>
`;

$("grammar").append(grammarPanel);


// ========================================
// GRAMMAR STATE
// ========================================

let grammarLevel = "B1";
let activeGrammarTopic = "";
let activeGrammarLevel = "B1";


// ========================================
// RENDER GRAMMAR TOPICS
// ========================================

function renderGrammarTopics() {

    const grid = $("grammar-topics");

    grid.replaceChildren();

    grammarTopics[grammarLevel].forEach(topic => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "topic-card grammar-topic-card";

        button.append(

            element("span", "Aa", "grammar-topic-icon"),

            element("h3", topic),

            element("p", `${grammarLevel} · Grammar`)
        );

        button.addEventListener("click", () => {

            $("grammar-topic").value = topic;

            grid.querySelectorAll(".topic-card")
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

document.querySelectorAll("[data-grammar-level]")
    .forEach(button => {

        button.addEventListener("click", () => {

            grammarLevel = button.dataset.grammarLevel;

            $("grammar-topic").value = "";

            document.querySelectorAll("[data-grammar-level]")
                .forEach(item => {

                    item.classList.toggle(
                        "selected",
                        item === button
                    );
                });

            renderGrammarTopics();
        });
    });


$("grammar-topic").addEventListener("input", () => {

    $("grammar-topics")
        .querySelectorAll(".topic-card")
        .forEach(card => {
            card.classList.remove("selected");
        });
});


// ========================================
// GENERATE GRAMMAR LESSON
// ========================================

async function generateGrammarLesson() {

    const topic = $("grammar-topic").value.trim();
    const level = grammarLevel;

    const button = $("generate-grammar");
    const status = $("grammar-status");

    if (!topic) {

        status.textContent =
            "Please choose or enter a grammar topic.";

        return;
    }

    button.disabled = true;
    button.textContent = "Generating lesson...";

    status.textContent =
        "AI is preparing your personalised grammar lesson.";

    try {

        const response = await fetch("/api/grammar", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                topic,
                level
            })
        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Lesson generation failed."
            );
        }

        activeGrammarTopic = topic;
        activeGrammarLevel = level;

        renderGrammarLesson(data.lesson);

        status.textContent =
            `Lesson generated in ${data.time}s.`;

        $("grammar-lesson").hidden = false;

        if (!$("grammar").hidden) {

            $("grammar-lesson").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    } catch (error) {

        status.textContent =
            `Error: ${error.message}`;

    } finally {

        button.disabled = false;
        button.textContent = "Generate lesson";
    }
}


// ========================================
// RENDER GRAMMAR LESSON
// ========================================

function renderGrammarLesson(lesson) {

    $("grammar-title").textContent =
        lesson.title;

    $("grammar-explanation").textContent =
        lesson.explanation;

    $("grammar-tip").textContent =
        lesson.tip;


    // FORMULAS

    const formulas = $("grammar-formulas");

    formulas.replaceChildren();

    lesson.formulas.forEach(formula => {

        formulas.append(
            element(
                "div",
                formula,
                "grammar-formula"
            )
        );
    });


    // EXAMPLES

    const examples = $("grammar-examples");

    examples.replaceChildren();

    lesson.examples.forEach(example => {

        const row = document.createElement("div");

        row.className = "grammar-example";

        row.append(

            element("strong", example.sentence),

            element("p", example.translation),

            element(
                "small",
                example.note,
                "grammar-note"
            )
        );

        examples.append(row);
    });


    // COMMON MISTAKES

    const mistakes = $("grammar-mistakes");

    mistakes.replaceChildren();

    lesson.mistakes.forEach(mistake => {

        const row = document.createElement("div");

        row.className = "grammar-mistake";

        row.append(

            element(
                "p",
                `✕ ${mistake.wrong}`,
                "grammar-wrong"
            ),

            element(
                "p",
                `✓ ${mistake.correct}`,
                "grammar-correct"
            ),

            element(
                "p",
                mistake.explanation,
                "grammar-note"
            )
        );

        mistakes.append(row);
    });
}


// ========================================
// PRACTICE GRAMMAR
// ========================================

$("practice-grammar").addEventListener("click", () => {

    showPage("practice");

    $("practice-source").value = "topic";

    $("practice-source").dispatchEvent(
        new Event("change")
    );

    $("practice-level").value =
        activeGrammarLevel;

    $("practice-topic").value =
        `Grammar exercises: ${activeGrammarTopic}`;
});


$("generate-grammar").addEventListener(
    "click",
    generateGrammarLesson
);


// ========================================
// INITIALISATION
// ========================================

renderGrammarTopics();
