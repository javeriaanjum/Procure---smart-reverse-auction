function fail(message) {
    $("error").textContent = message;
    $("error").hidden = false;
}
$("toggle")?.addEventListener("click", () => {
    const show = $("password").type === "password";
    $("password").type = show ? "text" : "password";
    $("toggle").replaceChildren(icon(show ? "eye-off" : "eye"));
    $("toggle").setAttribute("aria-label", show ? "Hide password" : "Show password");
});
$("toggle")?.append(icon("eye"));
$("login-form").addEventListener("submit", async event => {
    event.preventDefault();
    const submit = event.target.querySelector("[type=submit]");
    $("error").hidden = true;
    submit.disabled = true;
    try {
        await api("/auth/login", { email: $("email").value, password: $("password").value, portal: PORTAL });
        location.href = PORTAL + "-dashboard.html";
    } catch (error) {
        fail(error.message);
        submit.disabled = false;
    }
});
