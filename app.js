const $ = id => document.getElementById(id);

/* ---------- Acessibilidade ---------- */
let tamanho = 112.5;
const ajustar = d => { tamanho = Math.min(175, Math.max(100, tamanho + d)); document.documentElement.style.fontSize = tamanho + "%"; };
$("maior").onclick = () => ajustar(12.5);
$("menor").onclick = () => ajustar(-12.5);
$("contraste").onclick = e => e.target.setAttribute("aria-pressed", document.body.classList.toggle("alto"));
$("ouvir").onclick = () => {
  if (!("speechSynthesis" in window)) return alert("Seu navegador não tem leitura em voz alta.");
  speechSynthesis.cancel();
  // Lê bloco a bloco: alguns navegadores cortam textos longos.
  document.querySelectorAll("main :is(h2,p,li,blockquote,label,button)").forEach(el => {
    if (!el.offsetParent || !el.innerText.trim()) return;
    const fala = new SpeechSynthesisUtterance(el.innerText);
    fala.lang = "pt-BR";
    speechSynthesis.speak(fala);
  });
};
$("parar").onclick = () => window.speechSynthesis && speechSynthesis.cancel();

/* ---------- Abas ---------- */
/* ---------- Opinião (Google Forms dentro do site) ---------- */
if (CONFIG.urlFormulario) {
  $("aba-opiniao").hidden = false;
  $("link-opiniao").href = CONFIG.urlFormulario;
  // Só links completos do Google Forms (terminados em /viewform) podem ser exibidos dentro da página.
  if (/^https:\/\/docs\.google\.com\/forms\/.+\/viewform/.test(CONFIG.urlFormulario)) {
    const quadro = document.createElement("iframe");
    quadro.title = "Formulário de opinião";
    quadro.loading = "lazy";
    quadro.src = CONFIG.urlFormulario + (CONFIG.urlFormulario.includes("?") ? "&" : "?") + "embedded=true";
    $("quadro-opiniao").append(quadro);
  }
}

/* ---------- Avaliações de quem respondeu o formulário (vindas do Apps Script) ---------- */
async function carregarAvaliacoes() {
  if (!CONFIG.urlRegistro) return;
  $("depoimentos").hidden = false;
  try {
    const r = await fetch(CONFIG.urlRegistro + "?acao=avaliacoes");
    const d = await r.json();
    const lista = $("lista-depoimentos");
    lista.replaceChildren();
    // Tudo entra com textContent: o que as pessoas escrevem nunca vira código da página.
    d.avaliacoes.forEach(a => {
      const li = document.createElement("li");
      const nome = document.createElement("strong");
      nome.textContent = a.nome;
      const estrelas = document.createElement("span");
      estrelas.setAttribute("aria-hidden", "true");
      estrelas.className = "estrelas";
      estrelas.textContent = "★".repeat(a.nota) + "☆".repeat(5 - a.nota);
      const texto = document.createElement("small");
      texto.textContent = "Sente-se preparado(a) para reconhecer um golpe: " + a.nota + " de 5";
      li.append(nome, estrelas, texto);
      lista.append(li);
    });
    $("resumo-depoimentos").textContent = d.total
      ? `${d.total} ${d.total === 1 ? "pessoa avaliou" : "pessoas avaliaram"}. Em média, sentem-se preparadas com nota ${String(d.media).replace(".", ",")} de 5.`
      : "Ainda não há avaliações. Seja a primeira pessoa a opinar!";
  } catch {
    $("depoimentos").hidden = true; // se falhar, o resto do site segue normal
  }
}
carregarAvaliacoes();

const abas = [...document.querySelectorAll('[role="tab"]')].filter(a => !a.hidden);
function abrirAba(aba) {
  abas.forEach(a => {
    const ativa = a === aba;
    a.setAttribute("aria-selected", ativa);
    a.tabIndex = ativa ? 0 : -1;
    $(a.getAttribute("aria-controls")).hidden = !ativa;
  });
  if (window.speechSynthesis) speechSynthesis.cancel();
}
abas.forEach((aba, i) => {
  aba.onclick = () => abrirAba(aba);
  // Setas, Home e End trocam de aba pelo teclado.
  aba.onkeydown = e => {
    const destino = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: abas.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    const nova = abas[(destino + abas.length) % abas.length];
    abrirAba(nova);
    nova.focus();
  };
});
abrirAba(abas[0]);

/* ---------- Registro e opinião ---------- */
let participante = "";
function registrar(evento, detalhe = "") {
  if (!CONFIG.urlRegistro || !participante) return Promise.resolve();
  return fetch(CONFIG.urlRegistro, { method: "POST", mode: "no-cors", body: JSON.stringify({ nome: participante, evento, detalhe }) });
}
if (CONFIG.urlRegistro) $("registro").hidden = false;
$("form-reg").onsubmit = async e => {
  e.preventDefault();
  participante = $("nome").value.trim();
  if (!participante) return;
  try {
    await registrar("acesso");
    $("status-reg").textContent = "Que bom ter você aqui, " + participante + "! Seu registro foi enviado.";
    $("form-reg").hidden = true;
  } catch {
    participante = "";
    $("status-reg").textContent = "Não conseguimos enviar. Confira sua internet e tente de novo.";
  }
};

/* ---------- Treino (mensagens fictícias) ---------- */
const perguntas = [
  { m: "“Oi, mãe, troquei de número. Pode fazer um Pix de R$ 900 pra mim? Preciso pagar hoje, depois eu te explico.”", r: "golpe", e: "Número novo, pressa e pedido de dinheiro são sinais de alerta. Ligue para o número antigo." },
  { m: "“Aqui é da central do seu banco. Para cancelar uma compra, informe o código que acabamos de enviar por SMS.”", r: "golpe", e: "Não informe códigos a ninguém. Desligue e fale com o banco por um canal oficial." },
  { m: "“Pai, cheguei bem. Te ligo mais tarde.” (do número que você já tem salvo)", r: "ok", e: "A mensagem não pede dinheiro, dados nem cliques. Mesmo assim, se algo parecer estranho, ligue." },
  { m: "“PARABÉNS! Você ganhou um prêmio de R$ 5.000. Pague a taxa de R$ 49 por Pix para liberar.”", r: "golpe", e: "Prêmio que exige pagamento antecipado é golpe." },
  { m: "“Sua conta será BLOQUEADA hoje. Clique no link para atualizar seus dados: banco-seguro-atualiza.example”", r: "golpe", e: "Ameaça, urgência e link estranho. Abra o aplicativo do banco você mesmo." },
  { m: "“Lembrete: sua consulta é amanhã às 14h. Em caso de dúvida, procure a recepção.” (clínica onde você marcou consulta)", r: "ok", e: "Você já esperava esse aviso, e ele não pede dinheiro nem dados." },
  { m: "“Fiz um Pix para você por engano. Pode devolver para esta outra chave?”", r: "golpe", e: "Confira seu extrato. Se o dinheiro entrou, use a opção “devolver” do próprio Pix recebido, nunca um novo Pix para outra chave." },
  { m: "“Vaga para trabalhar de casa: ganhe R$ 300 por dia curtindo vídeos. Deposite R$ 100 para começar.”", r: "golpe", e: "Ganho fácil e depósito para começar são sinais de golpe." }
];
let atual = 0, acertos = 0;
const botoes = [...$("opcoes").children];
function mostrar() {
  $("progresso").textContent = `Pergunta ${atual + 1} de ${perguntas.length}`;
  $("mensagem").textContent = perguntas[atual].m;
  $("retorno").textContent = "";
  $("proxima").hidden = true;
  $("opcoes").hidden = false;
  botoes.forEach(b => b.disabled = false);
}
botoes.forEach(b => b.onclick = () => {
  const p = perguntas[atual], certo = b.dataset.r === p.r;
  if (certo) acertos++;
  botoes.forEach(x => x.disabled = true);
  $("retorno").innerHTML = `<p><strong>${certo ? "✔ Muito bem, você acertou!" : "✖ Quase! Veja por quê:"}</strong> ${p.e}</p>`;
  $("proxima").textContent = atual === perguntas.length - 1 ? "Ver meu resultado" : "Próxima mensagem";
  $("proxima").hidden = false;
});
$("proxima").onclick = () => {
  if (atual === -1) { atual = 0; acertos = 0; return mostrar(); }
  if (++atual < perguntas.length) { mostrar(); return $("mensagem").focus(); }
  const placar = `${acertos} de ${perguntas.length}`;
  $("progresso").textContent = "Você chegou ao fim! 🎉";
  $("mensagem").textContent = `Você acertou ${placar}. O mais importante é lembrar: na dúvida, pare, respire e confirme por outro caminho.`;
  $("retorno").textContent = "";
  $("opcoes").hidden = true;
  if (CONFIG.urlFormulario) {
    $("retorno").innerHTML = '<p>Gostou? Conte o que achou do site.</p><button type="button" id="ir-opiniao">Dar minha opinião</button>';
    $("ir-opiniao").onclick = () => { abrirAba($("aba-opiniao")); $("aba-opiniao").focus(); };
  }
  $("proxima").textContent = "Praticar de novo";
  atual = -1;
  registrar("treino concluído", placar).catch(() => {});
};
mostrar();

/* ---------- Verificador por regras ---------- */
const sinais = [
  [/urgente|agora|hoje|imediat|rapido|ultima chance|bloquead|expira/, "Pressa ou ameaça"],
  [/\bpix\b|transfer|deposit|\bboleto\b|\btaxa\b|r\$|empresta/, "Pedido ou promessa que envolve dinheiro"],
  [/codigo|senha|\bcpf\b|\btoken\b|dados do cartao|\bcvv\b/, "Menção a códigos, senhas ou documentos"],
  [/https?:|www\.|clique|acesse o link|bit\.ly|\.com\b|\.example\b/, "Link ou pedido para clicar"],
  [/premio|ganhou|sorteio|gratis|renda extra|ganhe|parabens/, "Prêmio ou ganho fácil"],
  [/(novo|troquei de|mudei de) (numero|chip)|numero novo/, "Alguém dizendo que mudou de número"],
  [/nao (conte|fale|avise)|segredo/, "Pedido de segredo"]
];
$("analisar").onclick = () => {
  const t = $("texto").value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  if (!t) { $("analise").textContent = "Primeiro, cole ou digite a mensagem no campo acima."; return; }
  const achados = sinais.filter(([regra]) => regra.test(t)).map(s => s[1]);
  $("analise").innerHTML = achados.length
    ? `<p><strong>⚠ Atenção! Encontrei ${achados.length} ${achados.length === 1 ? "sinal" : "sinais"} de alerta:</strong></p><ul>${achados.map(a => `<li>${a}</li>`).join("")}</ul><p>Antes de clicar ou pagar, confirme por outro caminho ou peça ajuda a alguém de confiança.</p>`
    : "<p><strong>Não encontrei sinais conhecidos.</strong> Mas isso <strong>não garante</strong> que a mensagem seja segura. Na dúvida, confirme antes de agir.</p>";
};
