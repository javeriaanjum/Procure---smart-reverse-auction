$("role").value = new URLSearchParams(location.search).get("role") === "seller" ? "seller" : "customer";
$("register-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    run(async () => {
        await api("/auth/register", data);
        location.href = data.role + "-login.html";
    });
});
