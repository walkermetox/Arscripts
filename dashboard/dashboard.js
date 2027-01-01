
const API_URL = "https://api.arscripts.space";

const dashboard = document.getElementById("dashboardContent");
const loadingScreen = document.getElementById("loadingScreen");

const accountStatus = document.getElementById("accountStatus");
const accountStatusCard = document.getElementById("accountStatusCard");
const discordUserId = document.getElementById("discordUserId");
const logoutButton = document.getElementById("logoutButton");

// Redirect unauthenticated users
function redirectToLogin() {
    window.location.replace("/login/");
}

// Verify the current session with the backend
async function checkSession() {
    try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        // Session does not exist or has expired
        if (response.status === 401) {
            redirectToLogin();
            return;
        }

        if (!response.ok) {
            throw new Error(
                `Session verification failed: ${response.status}`
            );
        }

        const data = await response.json();

        // Validate the response
        if (
            data.authenticated !== true ||
            !data.discordUserId
        ) {
            redirectToLogin();
            return;
        }

        // Display authenticated account information
        accountStatus.textContent = "Authenticated";
        accountStatusCard.textContent = "Active";
        discordUserId.textContent = data.discordUserId;

        // Reveal dashboard only after successful verification
        loadingScreen.hidden = true;
        dashboard.hidden = false;

    } catch (error) {

        console.error("Session verification failed:", error);

        // Keep dashboard hidden if verification fails
        loadingScreen.textContent =
            "Unable to verify your session. Please try again later.";
    }
}

// Logout functionality
logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";

    try {

        const response = await fetch(`${API_URL}/api/auth/logout`, {
            method: "POST",
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error("Logout failed.");
        }

        // Redirect after successful logout
        redirectToLogin();

    } catch (error) {

        console.error("Logout error:", error);

        logoutButton.disabled = false;
        logoutButton.textContent = "Log Out";

        alert("Unable to log out. Please try again.");
    }
});

// Start authentication verification
checkSession();
