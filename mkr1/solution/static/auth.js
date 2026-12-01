
"use strict";

// ========================================
// PASSWORD VISIBILITY
// ========================================

document.querySelectorAll("[data-password]")
    .forEach(button => {

        button.setAttribute("aria-pressed", "false");

        button.addEventListener("click", () => {

            const input = document.getElementById(
                button.dataset.password
            );

            if (!input) return;

            const visible = input.type === "password";

            input.type = visible
                ? "text"
                : "password";

            button.textContent = visible
                ? "Hide"
                : "Show";

            button.setAttribute(
                "aria-pressed",
                String(visible)
            );
        });
    });


// ========================================
// PASSWORD CONFIRMATION
// ========================================

const passwordInput =
    document.getElementById("password");

const confirmInput =
    document.getElementById("confirm-password");


function validatePasswords() {

    if (!passwordInput || !confirmInput) return;

    confirmInput.setCustomValidity(

        confirmInput.value !== passwordInput.value
            ? "Passwords do not match."
            : ""
    );
}


if (confirmInput && passwordInput) {

    passwordInput.addEventListener(
        "input",
        validatePasswords
    );

    confirmInput.addEventListener(
        "input",
        validatePasswords
    );
}
