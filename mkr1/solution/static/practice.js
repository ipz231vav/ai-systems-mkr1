
"use strict";

// ========================================
// PRACTICE INTERFACE
// ========================================

const practicePanel = document.createElement("div");

practicePanel.innerHTML = `
    <div class="panel">
        <h2>Create a practice session</h2>

        <div class="practice-settings">

            <div class="field">
                <label for="practice-source">Learning material</label>

                <select id="practice-source">
                    <option value="topic">By topic</option>
                    <option value="dictionary">My Dictionary</option>
                    <option value="review">Words to review</option>
                </select>
            </div>

            <div class="field">
                <label for="practice-level">English level</label>

                <select id="practice-level">
                    <option>A1</option>
                    <option>A2</option>
                    <option selected>B1</option>
                    <option>B2</option>
                    <option>C1</option>
                </select>
            </div>

            <div class="field">
                <label for="practice-count">Questions</label>

                <select id="practice-count">
                    <option value="5">5 questions</option>
                    <option value="10">10 questions</option>
                    <option value="15">15 questions</option>
                </select>
            </div>

        </div>

        <div class="field" id="practice-topic-field">
            <label for="practice-topic">Learning topic</label>

            <textarea id="practice-topic"
                placeholder="e.g. Everyday English">Everyday English</textarea>
        </div>

        <button class="primary-btn full-width"
                id="start-practice">
            Generate practice
        </button>

        <p id="practice-status" role="status"></p>
    </div>

    <div id="quiz-session" hidden>

        <div class="session-header">
            <h2>Practice session</h2>
            <span id="quiz-progress"></span>
        </div>

        <div class="progress-track">
            <div id="quiz-progress-fill"></div>
        </div>

        <div class="panel quiz-panel">

            <div class="eyebrow">SELECT THE CORRECT ANSWER</div>

            <h2 id="quiz-question"></h2>

            <div id="quiz-options"></div>

            <div id="quiz-feedback"
                 role="status"
                 hidden></div>

            <div class="quiz-footer">

                <span id="quiz-score">Score: 0</span>

                <button class="primary-btn"
                        id="next-question"
                        disabled>
                    Next question
                </button>

            </div>

        </div>
    </div>

    <div id="quiz-result" class="panel result-panel" hidden>

        <div class="result-icon">✓</div>

        <h2>Practice completed!</h2>

        <div id="final-score"></div>

        <p id="result-description"></p>

        <div class="result-actions">

            <button class="secondary-btn"
                    id="review-mistakes">
                Review mistakes
            </button>

            <button class="primary-btn"
                    id="new-practice">
                New practice
            </button>

        </div>
    </div>
`;

$("practice").append(practicePanel);


// ========================================
// QUIZ STATE
// ========================================

let practiceQuestions = [];
let questionIndex = 0;
let practiceScore = 0;
let practiceMistakes = [];
let questionAnswered = false;
let practiceFinished = false;

let activePracticeTopic = "";
let activePracticeLevel = "B1";


// ========================================
// LEARNING MATERIAL
// ========================================

$("practice-source").addEventListener("change", () => {

    $("practice-topic-field").hidden =
        $("practice-source").value !== "topic";
});


function getPracticeTopic() {

    const source = $("practice-source").value;

    if (source === "topic") {

        const topic = $("practice-topic").value.trim();

        if (!topic) {
            throw new Error("Please enter a learning topic.");
        }

        return topic;
    }

    const words = source === "review"
        ? progress.words.filter(word => !word.learned)
        : progress.words;

    if (!words.length) {
        throw new Error(
            "No matching words in your dictionary. Save some words first."
        );
    }

    const vocabulary = words.slice(0, 50).map(
        word => `${word.word}: ${word.translation}`
    ).join("; ");

    return (
        "Vocabulary practice using the following words. " +
        "Test their meanings and usage in context. " +
        vocabulary
    );
}


// ========================================
// GENERATE QUIZ
// ========================================

async function startPractice() {

    const button = $("start-practice");
    const status = $("practice-status");

    let topic;

    try {
        topic = getPracticeTopic();
    } catch (error) {
        status.textContent = error.message;
        return;
    }

    const level = $("practice-level").value;
    const count = Number($("practice-count").value);

    const source = $("practice-source").value;

    button.disabled = true;
    button.textContent = "Generating...";

    status.textContent =
        "AI is preparing your practice session...";

    try {

        const response = await fetch("/api/quiz", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                topic,
                level,
                count
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Generation failed.");
        }

        if (!Array.isArray(data.questions) ||
            data.questions.length !== count) {

            throw new Error("Unexpected quiz data.");
        }

        activePracticeTopic = source === "topic"
            ? topic
            : source === "dictionary"
                ? "My Dictionary"
                : "Words to review";

        activePracticeLevel = level;

        status.textContent =
            `Generated ${data.questions.length} ` +
            `questions in ${data.time}s.`;

        beginQuiz(data.questions);

    } catch (error) {

        status.textContent =
            `Error: ${error.message}`;

    } finally {

        button.disabled = false;
        button.textContent = "Generate practice";
    }
}


// ========================================
// START SESSION
// ========================================

function beginQuiz(questions) {

    practiceQuestions = questions;
    questionIndex = 0;
    practiceScore = 0;
    practiceMistakes = [];
    questionAnswered = false;
    practiceFinished = false;

    $("quiz-result").hidden = true;
    $("quiz-session").hidden = false;

    renderQuestion();

    if (!$("practice").hidden) {
        $("quiz-session").scrollIntoView({
            behavior: matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches ? "instant" : "smooth",
            block: "start"
        });
    }
}


// ========================================
// RENDER QUESTION
// ========================================

function renderQuestion() {

    const question = practiceQuestions[questionIndex];

    questionAnswered = false;

    $("quiz-question").textContent =
        question.question;

    $("quiz-progress").textContent =
        `${questionIndex + 1} / ${practiceQuestions.length}`;

    $("quiz-progress-fill").style.width =
        `${(questionIndex + 1) /
            practiceQuestions.length * 100}%`;

    $("quiz-score").textContent =
        `Score: ${practiceScore}`;

    $("quiz-feedback").hidden = true;
    $("quiz-feedback").textContent = "";
    $("quiz-feedback").className = "";

    $("next-question").disabled = true;

    $("next-question").textContent =
        questionIndex === practiceQuestions.length - 1
            ? "Finish practice"
            : "Next question";

    const options = $("quiz-options");

    options.replaceChildren();

    question.options.forEach((option, index) => {

        const button = document.createElement("button");

        button.className = "answer-option";
        button.type = "button";

        const letter = document.createElement("span");

        letter.className = "answer-letter";
        letter.textContent =
            String.fromCharCode(65 + index);

        const text = document.createElement("span");

        text.textContent = option;

        button.append(letter, text);

        button.addEventListener("click", () => {
            selectAnswer(option, button);
        });

        options.append(button);
    });
}


// ========================================
// CHECK ANSWER
// ========================================

function selectAnswer(selected, selectedButton) {

    if (questionAnswered || practiceFinished) return;

    questionAnswered = true;

    const question = practiceQuestions[questionIndex];

    const correct =
        selected === question.correct_answer;

    if (correct) {
        practiceScore++;
    } else {
        practiceMistakes.push(question);
    }

    const buttons = $("quiz-options")
        .querySelectorAll(".answer-option");

    buttons.forEach((button, index) => {

        button.disabled = true;

        if (question.options[index] ===
            question.correct_answer) {

            button.classList.add("correct");
        }
    });

    if (!correct) {
        selectedButton.classList.add("incorrect");
    }

    const feedback = $("quiz-feedback");

    feedback.hidden = false;

    feedback.className = correct
        ? "feedback-correct"
        : "feedback-incorrect";

    feedback.replaceChildren();

    feedback.append(
        element(
            "strong",
            correct
                ? "Correct! Well done."
                : `Correct answer: ${question.correct_answer}`
        ),

        element("p", question.explanation)
    );

    $("quiz-score").textContent =
        `Score: ${practiceScore}`;

    $("next-question").disabled = false;
}


// ========================================
// NEXT QUESTION
// ========================================

function nextQuestion() {

    if (!questionAnswered || practiceFinished) return;

    if (questionIndex < practiceQuestions.length - 1) {

        questionIndex++;
        renderQuestion();

    } else {

        finishPractice();
    }
}


// ========================================
// FINISH AND SAVE RESULT
// ========================================

function finishPractice() {

    if (practiceFinished) return;

    practiceFinished = true;

    const total = practiceQuestions.length;

    const percentage = Math.round(
        practiceScore / total * 100
    );

    progress.quizzes.push({
        topic: activePracticeTopic,
        level: activePracticeLevel,
        correct: practiceScore,
        total: total,
        date: new Date().toISOString()
    });

    persist();

    $("quiz-session").hidden = true;
    $("quiz-result").hidden = false;

    $("final-score").textContent =
        `${percentage}%`;

    $("result-description").textContent =
        `You answered ${practiceScore} out of ${total} ` +
        `questions correctly.` +
        (storageWarning ? ` ${storageWarning}` : "");

    $("review-mistakes").disabled =
        practiceMistakes.length === 0;

    $("review-mistakes").textContent =
        `Review mistakes (${practiceMistakes.length})`;
}


// ========================================
// REVIEW INCORRECT ANSWERS
// ========================================

$("review-mistakes").addEventListener("click", () => {

    if (!practiceMistakes.length) return;

    const mistakes = [...practiceMistakes];

    activePracticeTopic += " — Review";

    beginQuiz(mistakes);
});


// ========================================
// EVENT LISTENERS
// ========================================

$("start-practice").addEventListener(
    "click",
    startPractice
);

$("next-question").addEventListener(
    "click",
    nextQuestion
);

$("new-practice").addEventListener("click", () => {

    $("quiz-result").hidden = true;
    $("quiz-session").hidden = true;

    $("practice-status").textContent = "";

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });
});
