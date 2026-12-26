/* Só existe nesta demonstração: em vez de abrir o WhatsApp da loja, mostra o texto que iria para lá. */
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#mensagem="]');
  if (!link) return;
  e.preventDefault();
  let janela = document.getElementById("mensagemDemo");
  if (!janela) {
    janela = document.createElement("dialog");
    janela.id = "mensagemDemo";
    janela.className = "mensagem-demo";
    janela.setAttribute("aria-labelledby", "mensagemTitulo");
    janela.innerHTML = `<h2 id="mensagemTitulo">A mensagem sai pronta</h2>
      <p>No site da loja, o WhatsApp abre com este texto. Aqui nada é enviado.</p>
      <p class="balao"></p>
      <button type="button" class="btn btn-sun">Fechar</button>`;
    document.body.append(janela);
    janela.querySelector("button").onclick = () => janela.close();
    janela.addEventListener("click", (ev) => { if (ev.target === janela) janela.close(); });
  }
  const texto = decodeURIComponent(link.getAttribute("href").slice("#mensagem=".length));
  janela.querySelector(".balao").textContent = texto || "Olá! Vim pelo site.";
  janela.showModal();
}, true);
