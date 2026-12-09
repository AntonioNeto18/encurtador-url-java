const URL_API = "http://localhost:8080/shorten_url";
const EXPIRATION_MS = 60 * 60 * 1000; // a URL expira em uma hora

const form = document.getElementById("form");
const input = document.getElementById("url_input");
const submitButton = document.getElementById("submit_button");
const formError = document.getElementById("form_error");

const result = document.getElementById("result");
const resultLink = document.getElementById("result_link");
const resultOriginal = document.getElementById("result_original");
const copyButton = document.getElementById("copy_button");

const expiry = result.querySelector(".expiry");
const expiryFill = document.getElementById("expiry_fill");
const expiryText = document.getElementById("expiry_text");

let countdownTimer = null;

form.addEventListener("submit", async (event) => {
    event.preventDefault(); // evita que o form recarregue a página

    const longUrl = normalizeUrl(input.value);

    if (!longUrl) {
        showError("Cole uma URL válida, como https://exemplo.com/pagina.");
        input.focus();
        return;
    }

    clearError();
    setLoading(true);

    try {
        const response = await fetch(URL_API, {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ url: longUrl })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            showError(err.message || "Não foi possível encurtar a URL. Tente novamente.");
            return;
        }

        const data = await response.json();
        showResult(data.shortenUrl, data.longUrl || longUrl);

    } catch (error) {
        console.error("Erro na requisição:", error);
        showError("Não foi possível conectar à API. Verifique se o backend está rodando em localhost:8080.");
    } finally {
        setLoading(false);
    }
});

input.addEventListener("input", clearError);

copyButton.addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(resultLink.href);
    } catch {
        // fallback para navegadores sem acesso à área de transferência
        const range = document.createRange();
        range.selectNodeContents(resultLink);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        document.execCommand("copy");
        selection.removeAllRanges();
    }

    copyButton.textContent = "Copiado!";
    copyButton.classList.add("is-done");
    setTimeout(() => {
        copyButton.textContent = "Copiar";
        copyButton.classList.remove("is-done");
    }, 2000);
});

// Aceita "exemplo.com" e completa com https://
function normalizeUrl(value) {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

    try {
        const url = new URL(withProtocol);
        const validProtocol = url.protocol === "http:" || url.protocol === "https:";
        const validHost = url.hostname.includes(".") || url.hostname === "localhost";
        return validProtocol && validHost ? url.href : null;
    } catch {
        return null;
    }
}

function showResult(shortUrl, longUrl) {
    resultLink.href = shortUrl;
    resultLink.textContent = shortUrl.replace(/^https?:\/\//, "");
    resultOriginal.textContent = longUrl;
    resultOriginal.title = longUrl;

    result.hidden = false;
    // reinicia a animação de entrada a cada novo link
    result.style.animation = "none";
    void result.offsetWidth;
    result.style.animation = "";

    startCountdown(Date.now() + EXPIRATION_MS);
}

function startCountdown(expiresAt) {
    clearInterval(countdownTimer);
    result.classList.remove("is-expired");
    expiry.classList.remove("is-ending", "is-expired");

    const tick = () => {
        const remaining = expiresAt - Date.now();

        if (remaining <= 0) {
            clearInterval(countdownTimer);
            expiryFill.style.width = "0%";
            expiryText.textContent = "Este link expirou. Gere um novo.";
            expiry.classList.add("is-expired");
            result.classList.add("is-expired");
            return;
        }

        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        const time = `${minutes}:${String(seconds).padStart(2, "0")}`;

        expiryFill.style.width = `${(remaining / EXPIRATION_MS) * 100}%`;
        expiryText.textContent = `Expira em ${time} min`;
        expiry.classList.toggle("is-ending", remaining < 5 * 60000);
    };

    tick();
    countdownTimer = setInterval(tick, 1000);
}

function setLoading(isLoading) {
    submitButton.disabled = isLoading;
    submitButton.classList.toggle("is-loading", isLoading);
    submitButton.querySelector(".button_label").textContent = isLoading ? "Encurtando…" : "Encurtar";
}

function showError(message) {
    formError.textContent = message;
    formError.hidden = false;
    form.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
}

function clearError() {
    formError.hidden = true;
    form.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
}
