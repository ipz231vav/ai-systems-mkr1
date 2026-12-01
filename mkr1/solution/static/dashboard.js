
"use strict";

// ========================================
// DASHBOARD INTERFACE
// ========================================

const dashboard = $("dashboard");

dashboard.querySelector(".feature-grid").remove();

const oldHeading = Array.from(
    dashboard.children
).find(el =>
    el.tagName === "H2" &&
    el.textContent.trim() === "Start learning"
);

if (oldHeading) oldHeading.remove();

const dashboardContent = document.createElement("div");

dashboardContent.innerHTML = `

    <div class="dashboard-grid">

        <div class="panel activity-panel">

            <div class="dashboard-heading">
                <div>
                    <h2>Learning activity</h2>
                    <p>Your progress over the last 7 days</p>
                </div>
            </div>

            <div id="weekly-total"></div>

            <div id="activity-chart"></div>

            <div class="chart-legend">
                <span></span>
                Saved words and completed quizzes
            </div>

        </div>

        <div class="panel progress-panel">

            <h2>Vocabulary progress</h2>

            <p>Track your personal vocabulary growth.</p>

            <div class="progress-ring"
                 id="vocabulary-ring">

                <div class="progress-ring-inner">

                    <strong id="vocabulary-percent">
                        0%
                    </strong>

                    <span>Learned</span>

                </div>

            </div>

            <div id="vocabulary-summary"></div>

        </div>

    </div>


    <div class="coach-panel">

        <div class="eyebrow">
            ✦ YOUR PERSONAL AI COACH
        </div>

        <h2 id="coach-title">
            Let's plan your next step
        </h2>

        <p id="coach-description">
            Get personalised recommendations based on
            your vocabulary and practice results.
        </p>

        <div id="coach-advice"></div>

        <div class="coach-actions">

            <button class="primary-btn"
                    id="get-recommendation">
                ✦ Get AI recommendation
            </button>

        </div>

        <p id="coach-status" role="status"></p>

    </div>


    <div class="dashboard-grid lower-grid">

        <div class="panel">

            <div class="dashboard-heading">

                <h2>Words to revise</h2>

                <span id="revision-count"></span>

            </div>

            <div id="revision-list"></div>

            <button class="secondary-btn full-width"
                    id="start-revision">
                Practice these words
            </button>

        </div>

        <div class="panel">

            <div class="dashboard-heading">
                <h2>Recent activity</h2>
            </div>

            <div id="recent-activity"></div>

        </div>

    </div>
`;

dashboard.append(dashboardContent);


// ========================================
// DATE HELPERS
// ========================================

function localDay(value = new Date()) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function formatActivityDate(value) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short"
    });
}


// ========================================
// LEARNING ACTIVITY CHART
// ========================================

function renderActivityChart() {

    const days = [];

    for (let i = 6; i >= 0; i--) {

        const date = new Date();

        date.setDate(date.getDate() - i);

        const key = localDay(date);

        const saved = progress.words.filter(
            word => localDay(word.savedAt) === key
        ).length;

        const quizzes = progress.quizzes.filter(
            quiz => quiz &&
            localDay(quiz.date) === key
        ).length;

        days.push({
            label: date.toLocaleDateString(
                "en-GB",
                { weekday: "short" }
            ),
            saved,
            quizzes,
            total: saved + quizzes
        });
    }

    const max = Math.max(
        1,
        ...days.map(day => day.total)
    );

    const total = days.reduce(
        (sum, day) => sum + day.total,
        0
    );

    $("weekly-total").textContent =
        `${total} learning actions this week`;

    const chart = $("activity-chart");

    chart.replaceChildren();

    days.forEach(day => {

        const column = document.createElement("div");

        column.className = "chart-column";

        const value = element(
            "span",
            String(day.total),
            "chart-value"
        );

        const track = document.createElement("div");

        track.className = "chart-track";

        const bar = document.createElement("div");

        bar.className = "chart-bar";

        bar.style.height =
            `${day.total / max * 100}%`;

        bar.title =
            `${day.saved} saved words, ` +
            `${day.quizzes} quizzes`;

        track.append(bar);

        const label = element(
            "span",
            day.label,
            "chart-label"
        );

        column.append(value, track, label);

        chart.append(column);
    });
}


// ========================================
// VOCABULARY PROGRESS
// ========================================

function renderVocabularyProgress() {

    const total = progress.words.length;

    const learned = progress.words.filter(
        word => word.learned
    ).length;

    const percent = total
        ? Math.round(learned / total * 100)
        : 0;

    $("vocabulary-percent").textContent =
        `${percent}%`;

    $("vocabulary-ring").style.setProperty(
        "--progress",
        `${percent}%`
    );

    $("vocabulary-summary").textContent =
        `${learned} of ${total} saved words learned`;
}


// ========================================
// WORDS TO REVISE
// ========================================

function renderRevisionWords() {

    const words = progress.words.filter(
        word => !word.learned
    );

    $("revision-count").textContent =
        `${words.length} words`;

    $("start-revision").disabled =
        words.length === 0;

    const list = $("revision-list");

    list.replaceChildren();

    if (!words.length) {

        list.append(
            element(
                "p",
                progress.words.length
                    ? "Great job! All saved words are marked as learned."
                    : "Save your first words to start building your vocabulary.",
                "dashboard-empty"
            )
        );

        return;
    }

    words.slice(0, 5).forEach(word => {

        const row = document.createElement("div");

        row.className = "revision-row";

        const info = document.createElement("div");

        info.append(
            element("strong", word.word),
            element("p", word.translation)
        );

        const level = element(
            "span",
            word.level || "English",
            "level-tag"
        );

        row.append(info, level);

        list.append(row);
    });
}


$("start-revision").addEventListener("click", () => {

    showPage("practice");

    $("practice-source").value = "review";

    $("practice-source").dispatchEvent(
        new Event("change")
    );
});


// ========================================
// RECENT ACTIVITY
// ========================================

function renderRecentActivity() {

    const wordActivity = progress.words.map(
        word => ({
            type: "Vocabulary",
            title: word.word,
            details: word.learned
                ? "Learned"
                : "Saved word",
            date: word.savedAt,
            icon: "Aa"
        })
    );

    const quizActivity = progress.quizzes
        .filter(quiz => quiz && quiz.total > 0)
        .map(quiz => ({
            type: "Practice",
            title: quiz.topic || "English practice",
            details: `${quiz.correct}/${quiz.total} correct`,
            date: quiz.date,
            icon: "✓"
        }));

    const activities = [
        ...wordActivity,
        ...quizActivity
    ]
        .filter(item => localDay(item.date))
        .sort(
            (a, b) => new Date(b.date) - new Date(a.date)
        )
        .slice(0, 5);

    const list = $("recent-activity");

    list.replaceChildren();

    if (!activities.length) {

        list.append(
            element(
                "p",
                "Your learning activity will appear here.",
                "dashboard-empty"
            )
        );

        return;
    }

    activities.forEach(activity => {

        const row = document.createElement("div");

        row.className = "recent-row";

        const icon = element(
            "span",
            activity.icon,
            "recent-icon"
        );

        const info = document.createElement("div");

        info.className = "recent-info";

        info.append(
            element("strong", activity.title),
            element(
                "p",
                `${activity.type} · ${activity.details}`
            )
        );

        const date = element(
            "span",
            formatActivityDate(activity.date),
            "recent-date"
        );

        row.append(icon, info, date);

        list.append(row);
    });
}


// ========================================
// AI LEARNING RECOMMENDATIONS
// ========================================

let lastCoachSnapshot = null;

function getCoachData() {

    const quizzes = progress.quizzes
        .filter(quiz => quiz && quiz.total > 0)
        .slice(-10)
        .map(quiz => ({
            topic: String(quiz.topic || "").slice(0, 150),
            level: quiz.level,
            correct: quiz.correct,
            total: quiz.total
        }));

    return {
        saved_words: progress.words.length,

        learned_words: progress.words.filter(
            word => word.learned
        ).length,

        words_to_review: progress.words
            .filter(word => !word.learned)
            .slice(0, 20)
            .map(word => ({
                word: word.word,
                level: word.level
            })),

        recent_quizzes: quizzes
    };
}


async function getRecommendation() {

    const button = $("get-recommendation");
    const status = $("coach-status");

    const data = getCoachData();

    if (!data.saved_words &&
        !data.recent_quizzes.length) {

        status.textContent =
            "Save some words or complete a quiz first. " +
            "Your AI coach needs learning data.";

        return;
    }

    const snapshot = JSON.stringify(data);

    button.disabled = true;
    button.textContent = "Analysing your progress...";

    status.textContent =
        "AI is reviewing your learning results.";

    try {

        const response = await fetch(
            "/api/recommendation",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: snapshot
            }
        );

        const result = await response.json();

        if (!response.ok) {

            throw new Error(
                result.error || "Recommendation failed."
            );
        }

        if (snapshot !== JSON.stringify(getCoachData())) {

            status.textContent =
                "Your progress has changed. " +
                "Generate an updated recommendation.";

            return;
        }

        $("coach-title").textContent =
            result.recommendation.title;

        $("coach-description").textContent =
            result.recommendation.summary;

        const advice = $("coach-advice");

        advice.replaceChildren();

        result.recommendation.actions.forEach(action => {

            const item = document.createElement("div");

            item.className = "coach-advice-item";

            item.append(
                element("span", "✓"),
                element("p", action)
            );

            advice.append(item);
        });

        lastCoachSnapshot = snapshot;

        status.textContent =
            `Personalised by Gemini in ${result.time}s.`;

    } catch (error) {

        status.textContent =
            `Error: ${error.message}`;

    } finally {

        button.disabled = false;
        button.textContent = "✦ Refresh recommendation";
    }
}


$("get-recommendation").addEventListener(
    "click",
    getRecommendation
);


// ========================================
// UPDATE DASHBOARD
// ========================================

const originalUpdateDashboard = updateDashboard;

updateDashboard = function () {

    originalUpdateDashboard();

    renderActivityChart();

    renderVocabularyProgress();

    renderRevisionWords();

    renderRecentActivity();

    if (
        lastCoachSnapshot &&
        lastCoachSnapshot !== JSON.stringify(getCoachData())
    ) {

        $("coach-status").textContent =
            "Your progress has changed. " +
            "Refresh your recommendation.";

        lastCoachSnapshot = null;
    }
};


updateDashboard();
