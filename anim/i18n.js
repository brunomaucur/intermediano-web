// Traducción de los textos de las animaciones. El idioma sale de la portada (<html lang>) y la portada llama a setLang() al cambiarlo.
(function(){
  // inglés: [español, portugués, francés]
  var D = {
    "Employment contract":["Contrato de trabajo","Contrato de trabalho","Contrat de travail"],
    "Local contract · Colombia":["Contrato local · Colombia","Contrato local · Colômbia","Contrat local · Colombie"],
    "Employer":["Empleador","Empregador","Employeur"],
    "Employee":["Empleado","Empregado","Salarié"],
    "Signed":["Firmado","Assinado","Signé"],
    "Contract signed":["Contrato firmado","Contrato assinado","Contrat signé"],
    "New hire in Colombia":["Nueva contratación en Colombia","Nova contratação na Colômbia","Nouvelle embauche en Colombie"],
    "Today":["Hoy","Hoje","Aujourd’hui"],
    "Social security registration":["Alta en la seguridad social","Registro na previdência social","Affiliation à la sécurité sociale"],
    "Completed":["Completado","Concluído","Terminé"],
    "First payroll":["Primera nómina","Primeira folha de pagamento","Première paie"],
    "Scheduled":["Programada","Agendada","Programmée"],
    "Nov 30":["30 nov","30 nov","30 nov"],
    "Payslip · November":["Recibo de sueldo · Noviembre","Holerite · Novembro","Bulletin de paie · Novembre"],
    "Base salary":["Sueldo base","Salário base","Salaire de base"],
    "Overtime":["Horas extra","Horas extras","Heures sup."],
    "Year-end bonus":["Aguinaldo","Décimo terceiro","Prime de fin d’année"],
    "Contributions & taxes":["Aportes e impuestos","Contribuições e impostos","Cotisations et impôts"],
    "Net pay · MXN":["Sueldo neto · MXN","Salário líquido · MXN","Salaire net · MXN"],
    "✓ Paid":["✓ Pagado","✓ Pago","✓ Payé"],
    "Payments sent":["Pagos enviados","Pagamentos enviados","Paiements envoyés"],
    "Sales Manager":["Gerente de ventas","Gerente de vendas","Responsable commercial"],
    "Hiring process":["Proceso de selección","Processo seletivo","Recrutement en cours"],
    "Shortlisted":["Preseleccionado","Pré-selecionado","Présélectionné"],
    "Candidates":["Candidatos","Candidatos","Candidats"],
    "Interviews":["Entrevistas","Entrevistas","Entretiens"],
    "Shortlist":["Preselección","Pré-seleção","Présélection"],
    "Market entry plan":["Plan de entrada al mercado","Plano de entrada no mercado","Plan d’entrée sur le marché"],
    "New market · Hong Kong":["Nuevo mercado · Hong Kong","Novo mercado · Hong Kong","Nouveau marché · Hong Kong"],
    "Market analysis":["Análisis de mercado","Análise de mercado","Étude de marché"],
    "Legal & tax advisory":["Asesoría legal y fiscal","Assessoria jurídica e tributária","Conseil juridique et fiscal"],
    "Local entity":["Entidad local","Entidade local","Entité locale"],
    "Pending":["Pendiente","Pendente","En attente"],
    "Done":["Listo","Concluído","Fait"],
    "Your company":["Tu empresa","Sua empresa","Votre entreprise"],
    "Local partners":["Socios locales","Parceiros locais","Partenaires locaux"],
    "Passport · Visas":["Pasaporte · Visas","Passaporte · Vistos","Passeport · Visas"],
    "Visa":["Visa","Visto","Visa"],
    "approved":["aprobada","aprovado","approuvé"],
    "Entry · CA":["Entrada · CA","Entrada · CA","Entrée · CA"],
    "Brazil":["Brasil","Brasil","Brésil"],
    "Canada":["Canadá","Canadá","Canada"],
    "Work visa approved":["Visa de trabajo aprobada","Visto de trabalho aprovado","Visa de travail approuvé"],
    "Relocation from Brazil to Canada":["Traslado de Brasil a Canadá","Mudança do Brasil para o Canadá","Relocalisation du Brésil au Canada"]
  };
  var IDX = { es:0, pt:1, fr:2 }, lang = "en";
  try { lang = parent.document.documentElement.lang || "en"; } catch(e) {}
  window.T = function(s){ var i = IDX[lang]; return (i == null || !D[s]) ? s : D[s][i]; };
  var nodes = [], w = document.createTreeWalker(document.getElementById("stage"), NodeFilter.SHOW_TEXT), n;
  while ((n = w.nextNode())) { var k = n.nodeValue.trim(); if (D[k]) nodes.push([n, k]); }
  function apply(){ nodes.forEach(function(p){ p[0].nodeValue = T(p[1]); }); document.documentElement.lang = lang; }
  window.setLang = function(l){ lang = l; apply(); var e; for (var i = 1; i <= 3; i++) if ((e = document.getElementById("e" + i)) && e.dataset.k) e.textContent = T(e.dataset.k); };
  apply();
})();
