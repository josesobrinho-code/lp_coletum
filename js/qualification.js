(() => {
  const dialog = document.querySelector("#qualification-dialog");
  if (typeof dialog?.showModal !== "function") return;

  const completionKey = "coletum-qualification-complete";
  try {
    if (sessionStorage.getItem(completionKey) === "1") return;
  } catch {
    // O formulário também funciona quando o navegador bloqueia o armazenamento.
  }

  const form = dialog.querySelector("form");
  const error = form.querySelector(".qualification-error");
  const fields = form.querySelector("fieldset");
  const button = form.querySelector("button[type='submit']");
  let lastAttempt;

  dialog.addEventListener("cancel", (event) => event.preventDefault());
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;

    const data = Object.fromEntries(new FormData(form));
    data.name = data.name.trim();
    data.email = data.email.trim();
    const body = JSON.stringify(data);
    if (lastAttempt?.body !== body) {
      lastAttempt = { body, id: crypto.randomUUID() };
    }

    error.textContent = "";
    button.disabled = true;
    button.textContent = "Enviando…";
    fields.disabled = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": lastAttempt.id,
        },
        body,
        signal: controller.signal,
      });
      if (!response.ok || (await response.json()).ok !== true) {
        throw new Error("Envio não confirmado");
      }

      try {
        sessionStorage.setItem(completionKey, "1");
      } catch {
        // O acesso é liberado mesmo sem persistência até o próximo carregamento.
      }
      form.reset();
      lastAttempt = undefined;
      dialog.close();
      document.querySelector(".hero-logo")?.focus({ preventScroll: true });
    } catch {
      error.textContent = "Não conseguimos enviar seus dados. Tente novamente.";
    } finally {
      clearTimeout(timeout);
      fields.disabled = false;
      button.disabled = false;
      button.textContent = "Continuar";
      if (dialog.open) button.focus({ preventScroll: true });
    }
  });

  dialog.showModal();
})();
