
"use strict";

// ========================================
// INITIAL USER DATA
// ========================================

const accountData = JSON.parse(
    document.getElementById("account-data").textContent
);

let pendingProgress = null;
let progressSaveTask = null;


// ========================================
// SAVE STATUS
// ========================================

function showProgressStatus(message, failed = false) {

    const status = document.getElementById(
        "progress-save-status"
    );

    status.textContent = message;

    status.classList.toggle(
        "save-error",
        failed
    );

    document.getElementById(
        "retry-progress-save"
    ).hidden = !failed;
}


// ========================================
// SAVE PROGRESS TO SQLITE
// ========================================

function queueProgressSave(data) {

    pendingProgress = JSON.stringify({

        user_id: accountData.user_id,

        words: data.words,

        quizzes: data.quizzes
    });

    return flushProgress();
}


function flushProgress() {

    if (progressSaveTask) {
        return progressSaveTask;
    }

    if (!pendingProgress) {
        return Promise.resolve(true);
    }

    progressSaveTask = savePendingProgress()
        .finally(() => {
            progressSaveTask = null;
        });

    return progressSaveTask;
}


async function savePendingProgress() {

    showProgressStatus("Saving progress...");

    while (pendingProgress) {

        const snapshot = pendingProgress;

        try {

            const response = await fetch(
                "/api/progress",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",

                        "X-CSRF-Token":
                            accountData.csrf_token
                    },

                    body: snapshot
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.error || "Saving failed."
                );
            }

            if (pendingProgress === snapshot) {

                pendingProgress = null;
            }

        } catch (error) {

            showProgressStatus(
                "Progress not saved. Please retry.",
                true
            );

            return false;
        }
    }

    showProgressStatus("✓ Progress saved");

    return true;
}


// ========================================
// RETRY SAVING
// ========================================

document.getElementById("retry-progress-save")
    .addEventListener("click", () => {

        flushProgress();
    });


// ========================================
// SAFE SIGN OUT
// ========================================

const logoutForm = document.querySelector(
    ".account-panel form"
);

let logoutInProgress = false;

logoutForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (logoutInProgress) return;

    logoutInProgress = true;

    const button = logoutForm.querySelector(
        "button[type='submit']"
    );

    button.disabled = true;

    try {

        const saved = await flushProgress();

        if (!saved) {

            alert(
                "Your latest progress has not been saved. " +
                "Please retry before signing out."
            );

            return;
        }

        logoutForm.submit();

    } finally {

        logoutInProgress = false;
        button.disabled = false;
    }
});


// ========================================
// PREVENT UNSAVED DATA LOSS
// ========================================

window.addEventListener("beforeunload", event => {

    if (pendingProgress) {

        event.preventDefault();

        event.returnValue = "";
    }
});
