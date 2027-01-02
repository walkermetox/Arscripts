
const API_URL = "https://api.arscripts.space";

const dashboard = document.getElementById("dashboardContent");
const loadingScreen = document.getElementById("loadingScreen");

const accountStatus = document.getElementById("accountStatus");
const accountStatusCard = document.getElementById("accountStatusCard");
const logoutButton = document.getElementById("logoutButton");

// Redirect unauthenticated users
function redirectToLogin() {
    window.location.replace("https://arscripts.space/login/");
}

// Verify the user's session
async function checkSession() {
    try {

        const response = await fetch(`${API_URL}/api/auth/me`, {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        // Session missing or expired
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

        // Validate authentication response
        if (
            data.authenticated !== true ||
            !data.discordUserId
        ) {
            redirectToLogin();
            return;
        }

        // Update visible account status
        accountStatus.textContent = "Authenticated";
        accountStatusCard.textContent = "Active";

        // Reveal dashboard after successful verification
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

        redirectToLogin();

    } catch (error) {

        console.error("Logout error:", error);

        logoutButton.disabled = false;
        logoutButton.textContent = "Log Out";

        alert("Unable to log out. Please try again.");
    }
});

// Start session verification
checkSession();
