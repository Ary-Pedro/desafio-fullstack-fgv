// O Swagger UI cria o campo do corpo da requisição sem rótulo; o leitor de tela precisa de um nome.
new MutationObserver(() => {
  for (const campo of document.querySelectorAll("textarea:not([aria-label])"))
    campo.setAttribute("aria-label", "Corpo da requisição");
}).observe(document.documentElement, { childList: true, subtree: true });
