const API_URL = "https://api.arscripts.space";

const accountStatus = document.getElementById("accountStatus");
const accountStatusCard = document.getElementById("accountStatusCard");
const discordUserId = document.getElementById("discordUserId");
const logoutButton = document.getElementById("logoutButton");

async function checkSession() {
    try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
            method: "GET",
            credentials: "include"
        });

        if (response.status === 401) {
            window.location.replace("/login/");
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to verify session.");
        }

        const data = await response.json();

        accountStatus.textContent = "Authenticated";
        accountStatusCard.textContent = "Active";
        discordUserId.textContent = data.discordUserId;

    } catch (error) {
        console.error("Session verification failed:", error);

        accountStatus.textContent = "Connection error";
        accountStatusCard.textContent = "Unavailable";
        discordUserId.textContent = "Unavailable";
    }
}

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

        window.location.replace("/login/");

    } catch (error) {
        console.error("Logout error:", error);
        logoutButton.disabled = false;
        logoutButton.textContent = "Log Out";
        alert("Unable to log out. Please try again.");
    }
});

checkSession();
