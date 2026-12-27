$("role").value = new URLSearchParams(location.search).get("role") === "seller" ? "seller" : "customer";
$("register-form").addEventListener("submit", async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    $("error").hidden = true;
    try {
        await api("/auth/register", data);
        location.href = data.role + "-login.html";
    } catch (error) {
        $("error").textContent = error.message;
        $("error").hidden = false;
    }
});
