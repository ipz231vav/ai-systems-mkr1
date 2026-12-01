
"use strict";

// ========================================
// WRITING COACH INTERFACE
// ========================================

const writingPanel = document.createElement("div");

writingPanel.innerHTML = `

    <div class="panel">

        <h2>Let's improve your writing</h2>

        <div class="writing-settings">

            <div class="field">

                <label for="writing-level">
                    English level
                </label>

                <select id="writing-level">
                    <option>A1</option>
                    <option>A2</option>
                    <option selected>B1</option>
                    <option>B2</option>
                    <option>C1</option>
                </select>

            </div>

            <div class="field">

                <label for="writing-style">
                    Writing style
                </label>

                <select id="writing-style">

                    <option value="Everyday">
                        Everyday English
                    </option>

                    <option value="Academic">
                        Academic writing
                    </option>

                    <option value="Professional">
                        Professional writing
                    </option>

                    <option value="Creative">
                        Creative writing
                    </option>

                </select>

            </div>

        </div>

        <div class="field">

            <label for="writing-text">
                Your English text
            </label>

            <textarea
                id="writing-text"
                maxlength="10000"
                placeholder="Start writing in English..."
            ></textarea>

            <div class="writing-counter">

                <span id="writing-words">
                    0 words
                </span>

                <span id="writing-characters">
                    0 / 10000 characters
                </span>

            </div>

        </div>

        <button class="primary-btn full-width"
                id="analyse-writing">

            Analyse my writing

        </button>

        <p id="writing-status" role="status"></p>

    </div>


    <div id="writing-results" hidden>

        <div class="coach-panel">

            <div class="eyebrow">
                YOUR WRITING FEEDBACK
            </div>

            <h2>Overall assessment</h2>

            <p id="writing-assessment"></p>

            <span id="writing-mistake-count"></span>

        </div>


        <div class="writing-comparison">

            <div class="panel">

                <h2>Original text</h2>

                <div class="writing-output"
                     id="writing-original">
                </div>

            </div>

            <div class="panel">

                <div class="session-header">

                    <h2>Corrected text</h2>

                    <button class="secondary-btn small-btn"
                            id="copy-corrected">

                        Copy

                    </button>

                </div>

                <div class="writing-output corrected-output"
                     id="writing-corrected">
                </div>

            </div>

        </div>


        <div class="panel">

            <div class="session-header">

                <h2>Improved version</h2>

                <button class="secondary-btn small-btn"
                        id="copy-improved">

                    Copy

                </button>

            </div>

            <p>
                A more natural version that preserves
                your original meaning.
            </p>

            <div class="writing-output improved-output"
                 id="writing-improved">
            </div>

        </div>


        <div class="panel">

            <h2>Understand your mistakes</h2>

            <div id="writing-mistakes"></div>

        </div>


        <div class="coach-panel">

            <div class="eyebrow">
                YOUR NEXT STEPS
            </div>

            <h2>How to improve</h2>

            <div id="writing-tips"></div>

        </div>

    </div>
`;

$("writing").append(writingPanel);


// ========================================
// WORD AND CHARACTER COUNTER
// ========================================

function updateWritingCounter() {

    const text = $("writing-text").value;

    const words = text.trim()
        ? text.trim().split(/\s+/).length
        : 0;

    $("writing-words").textContent =
        `${words} words`;

    $("writing-characters").textContent =
        `${text.length} / 10000 characters`;
}


$("writing-text").addEventListener(
    "input",
    updateWritingCounter
);


// ========================================
// ANALYSE WRITING
// ========================================

async function analyseWriting() {

    const text = $("writing-text").value.trim();

    const level = $("writing-level").value;

    const style = $("writing-style").value;

    const button = $("analyse-writing");

    const status = $("writing-status");

    if (!text) {

        status.textContent =
            "Please enter your English text.";

        return;
    }

    button.disabled = true;

    button.textContent = "Analysing...";

    status.textContent =
        "AI is checking your grammar, vocabulary and style.";

    try {

        const response = await fetch("/api/writing", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                text,
                level,
                style
            })
        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Writing analysis failed."
            );
        }

        renderWritingResults(
            text,
            data.analysis
        );

        status.textContent =
            `Analysis completed in ${data.time}s.`;

        $("writing-results").hidden = false;

        if (!$("writing").hidden) {

            $("writing-results").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    } catch (error) {

        status.textContent =
            `Error: ${error.message}`;

    } finally {

        button.disabled = false;

        button.textContent =
            "Analyse my writing";
    }
}


// ========================================
// RENDER ANALYSIS
// ========================================

function renderWritingResults(original, analysis) {

    $("writing-original").textContent =
        original;

    $("writing-corrected").textContent =
        analysis.corrected_text;

    $("writing-improved").textContent =
        analysis.improved_text;

    $("writing-assessment").textContent =
        analysis.assessment;

    $("writing-mistake-count").textContent =
        `${analysis.mistakes.length} issues identified by AI`;

    const mistakes = $("writing-mistakes");

    mistakes.replaceChildren();

    if (!analysis.mistakes.length) {

        mistakes.append(

            element(
                "p",
                "No clear mistakes detected. Well done!",
                "dashboard-empty"
            )
        );
    }

    analysis.mistakes.forEach(mistake => {

        const card = document.createElement("div");

        card.className = "writing-mistake";

        card.append(

            element(
                "span",
                mistake.category,
                "mistake-category"
            ),

            element(
                "p",
                `✕ ${mistake.original}`,
                "grammar-wrong"
            ),

            element(
                "p",
                `✓ ${mistake.correction}`,
                "grammar-correct"
            ),

            element(
                "p",
                mistake.explanation,
                "grammar-note"
            )
        );

        mistakes.append(card);
    });


    const tips = $("writing-tips");

    tips.replaceChildren();

    analysis.tips.forEach(tip => {

        const item = document.createElement("div");

        item.className = "coach-advice-item";

        item.append(

            element("span", "✓"),

            element("p", tip)
        );

        tips.append(item);
    });
}


// ========================================
// COPY TEXT
// ========================================

async function copyWritingText(sourceId, buttonId) {

    const button = $(buttonId);

    try {

        await navigator.clipboard.writeText(
            $(sourceId).textContent
        );

        button.textContent = "Copied ✓";

        setTimeout(() => {
            button.textContent = "Copy";
        }, 1500);

    } catch (error) {

        $("writing-status").textContent =
            "Unable to copy automatically. Select the text manually.";
    }
}


$("copy-corrected").addEventListener("click", () => {

    copyWritingText(
        "writing-corrected",
        "copy-corrected"
    );
});


$("copy-improved").addEventListener("click", () => {

    copyWritingText(
        "writing-improved",
        "copy-improved"
    );
});


$("analyse-writing").addEventListener(
    "click",
    analyseWriting
);


updateWritingCounter();
