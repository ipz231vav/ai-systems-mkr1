
"use strict";

// ========================================
// CUSTOM WORDS INTERFACE
// ========================================

const customWordPanel = document.createElement("div");

customWordPanel.className = "panel custom-word-panel";

customWordPanel.innerHTML = `

    <div class="session-header">

        <div>
            <h2>Add your own word</h2>

            <p>
                Save useful words and phrases
                from your everyday life.
            </p>
        </div>

        <button class="secondary-btn"
                id="toggle-custom-word">

            + Add word

        </button>

    </div>

    <div id="custom-word-form" hidden>

        <div class="field">

            <label for="custom-word">
                English word or phrase *
            </label>

            <input
                id="custom-word"
                type="text"
                maxlength="150"
                placeholder="e.g. To figure out"
            >

        </div>

        <button class="secondary-btn full-width"
                id="autofill-word">

            ✦ Fill with AI

        </button>

        <div class="custom-word-fields">

            <div class="field">

                <label for="custom-translation">
                    Ukrainian translation *
                </label>

                <input
                    id="custom-translation"
                    type="text"
                    maxlength="500"
                    placeholder="Enter translation"
                >

            </div>

            <div class="field">

                <label for="custom-transcription">
                    Transcription
                </label>

                <input
                    id="custom-transcription"
                    type="text"
                    maxlength="250"
                    placeholder="/.../"
                >

            </div>

            <div class="field">

                <label for="custom-example">
                    Example sentence
                </label>

                <textarea
                    id="custom-example"
                    maxlength="1000"
                    placeholder="Enter an English example"
                ></textarea>

            </div>

            <div class="field">

                <label for="custom-example-translation">
                    Example translation
                </label>

                <textarea
                    id="custom-example-translation"
                    maxlength="1000"
                    placeholder="Enter Ukrainian translation"
                ></textarea>

            </div>

        </div>

        <div class="custom-word-buttons">

            <button class="secondary-btn"
                    id="clear-custom-word">

                Clear

            </button>

            <button class="primary-btn"
                    id="save-custom-word">

                Add to my dictionary

            </button>

        </div>

        <p id="custom-word-status" role="status"></p>

    </div>
`;

$("level-selector").after(customWordPanel);


// ========================================
// TOGGLE FORM
// ========================================

$("toggle-custom-word").addEventListener("click", () => {

    const form = $("custom-word-form");

    form.hidden = !form.hidden;

    $("toggle-custom-word").textContent =
        form.hidden ? "+ Add word" : "Close";

    if (!form.hidden) {
        $("custom-word").focus();
    }
});


// ========================================
// AI AUTOFILL
// ========================================

async function autofillCustomWord() {

    const word = $("custom-word").value.trim();

    const status = $("custom-word-status");

    const button = $("autofill-word");

    if (!word) {

        status.textContent =
            "Please enter an English word or phrase.";

        return;
    }

    button.disabled = true;

    $("save-custom-word").disabled = true;
    $("clear-custom-word").disabled = true;

    button.textContent = "Generating...";

    status.textContent =
        "AI is preparing your vocabulary card.";

    try {

        const response = await fetch("/api/custom-word", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                word,
                level: currentLevel
            })
        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Unable to generate word."
            );
        }

        if ($("custom-word").value.trim() !== word) {

            status.textContent =
                "The word has changed. Please try again.";

            return;
        }

        const card = data.card;

        $("custom-translation").value =
            card.translation;

        $("custom-transcription").value =
            card.transcription;

        $("custom-example").value =
            card.example;

        $("custom-example-translation").value =
            card.example_translation;

        status.textContent =
            `Generated in ${data.time}s. ` +
            "Review the information before saving.";

    } catch (error) {

        status.textContent =
            `Error: ${error.message}`;

    } finally {

        button.disabled = false;

        $("save-custom-word").disabled = false;
        $("clear-custom-word").disabled = false;

        button.textContent = "✦ Fill with AI";
    }
}


// ========================================
// SAVE CUSTOM WORD
// ========================================

function saveCustomWord() {

    const status = $("custom-word-status");

    const card = {

        word: $("custom-word").value.trim(),

        translation:
            $("custom-translation").value.trim(),

        transcription:
            $("custom-transcription").value.trim(),

        example:
            $("custom-example").value.trim(),

        example_translation:
            $("custom-example-translation").value.trim(),

        level: currentLevel,

        topic: "My own words",

        learned: false,

        savedAt: new Date().toISOString()
    };

    if (!card.word || !card.translation) {

        status.textContent =
            "English word and translation are required.";

        return;
    }

    if (findWord(card)) {

        status.textContent =
            "This word is already in your dictionary.";

        return;
    }

    progress.words.push(card);

    persist();

    renderFlashcard();

    clearCustomWordForm();

    status.textContent =
        storageWarning ||
        `“${card.word}” added to your dictionary!`;
}


// ========================================
// CLEAR FORM
// ========================================

function clearCustomWordForm() {

    [
        "custom-word",
        "custom-translation",
        "custom-transcription",
        "custom-example",
        "custom-example-translation"
    ].forEach(id => {
        $(id).value = "";
    });

    $("custom-word-status").textContent = "";
}


// ========================================
// EVENT LISTENERS
// ========================================

$("autofill-word").addEventListener(
    "click",
    autofillCustomWord
);

$("save-custom-word").addEventListener(
    "click",
    saveCustomWord
);

$("clear-custom-word").addEventListener(
    "click",
    clearCustomWordForm
);
