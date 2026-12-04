// Cole em: Planilha Google > Extensões > Apps Script
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  // impede que o texto digitado vire fórmula na planilha
  const limpar = v => String(v || "").slice(0, 40).replace(/^[=+\-@]/, "'$&");
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]
    .appendRow([new Date(), limpar(d.nome), limpar(d.evento), limpar(d.detalhe)]);
  return ContentService.createTextOutput("ok");
}
