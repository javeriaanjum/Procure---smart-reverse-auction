$("login-form").addEventListener("submit", event => {
    event.preventDefault();
    run(async () => {
        await api("/auth/login", { email: $("email").value, password: $("password").value, portal: PORTAL });
        location.href = PORTAL + "-dashboard.html";
    });
});
