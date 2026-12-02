const services = {
  consulta: { name: "Consulta nutricional", price: 180, description: "Um encontro para conhecer sua rotina, entender suas necessidades e construir orientações alimentares individualizadas, respeitando suas preferências e seu momento." },
  mensal: { name: "Acompanhamento mensal", price: 320, description: "Um ciclo de acompanhamento com encontros para observar sua evolução, esclarecer dúvidas e ajustar as estratégias de acordo com sua rotina." },
  trimestral: { name: "Plano trimestral", price: 780, description: "Três meses de acompanhamento para desenvolver hábitos alimentares possíveis, acompanhar mudanças e fortalecer sua autonomia nas escolhas." }
};

const $ = (selector) => document.querySelector(selector);
const money = (value) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
let selectedService = "";
let selectedTime = "";
let selectedDate = "";
let lastBooking = null;

const serviceSelect = $("#booking-service");
const dateInput = $("#booking-date");
const timeSlots = $("#time-slots");
const today = new Date();
const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];
dateInput.min = localToday;

function updateSummary() {
  const service = services[selectedService];
  $("#summary-service").textContent = service ? service.name : "Não selecionado";
  $("#summary-total").textContent = service ? money(service.price) : money(0);
}

function getAvailableTimes(dateString) {
  const day = new Date(`${dateString}T12:00:00`).getDay();
  if (day === 0 || day === 6) return [];
  const allTimes = ["09:00", "10:00", "11:00", "13:30", "14:30", "15:30", "16:30"];
  // Horários ocupados simulados para demonstrar o bloqueio na agenda.
  const busyByDay = { 1: ["10:00"], 2: ["14:30"], 3: ["09:00", "15:30"], 4: ["11:00"], 5: ["13:30"] };
  return allTimes.map(time => ({ time, busy: (busyByDay[day] || []).includes(time) }));
}

function renderTimes() {
  selectedTime = "";
  const date = dateInput.value;
  selectedDate = date;
  timeSlots.innerHTML = "";
  if (!date) {
    timeSlots.innerHTML = '<p class="empty-state">Selecione uma data para visualizar os horários.</p>';
    return;
  }
  const options = getAvailableTimes(date);
  if (!options.length) {
    timeSlots.innerHTML = '<p class="empty-state">Não há atendimento aos finais de semana. Escolha um dia útil.</p>';
    return;
  }
  options.forEach(({ time, busy }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "time-slot";
    button.textContent = time;
    button.disabled = busy;
    if (busy) button.title = "Horário já ocupado";
    button.addEventListener("click", () => {
      document.querySelectorAll(".time-slot").forEach(slot => slot.classList.remove("selected"));
      button.classList.add("selected");
      selectedTime = time;
      button.setAttribute("aria-pressed", "true");
    });
    timeSlots.appendChild(button);
  });
}

function openModal(id) {
  const modal = document.getElementById(id);
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeModal(id) {
  const modal = document.getElementById(id);
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeModal(button.dataset.close));
});
document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) closeModal(backdrop.id);
  });
});

document.querySelectorAll(".add-service").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.service;
    const service = services[key];
    $("#modal-title").textContent = service.name;
    $("#modal-description").textContent = service.description;
    $("#modal-price").textContent = money(service.price);
    $("#modal-add").dataset.service = key;
    openModal("service-modal");
  });
});

$("#modal-add").addEventListener("click", event => {
  selectedService = event.currentTarget.dataset.service;
  serviceSelect.value = selectedService;
  updateSummary();
  closeModal("service-modal");
  $("#agenda").scrollIntoView({ behavior: "smooth" });
});

serviceSelect.addEventListener("change", () => {
  selectedService = serviceSelect.value;
  updateSummary();
});

dateInput.addEventListener("change", renderTimes);

$("#continue-booking").addEventListener("click", () => {
  if (!selectedService) return alert("Selecione um serviço antes de continuar.");
  if (!selectedDate) return alert("Escolha uma data para a consulta.");
  if (!selectedTime) return alert("Selecione um horário disponível.");
  const service = services[selectedService];
  $("#checkout-service").textContent = service.name;
  $("#checkout-date").textContent = `Data: ${new Date(`${selectedDate}T12:00:00`).toLocaleDateString("pt-BR")}`;
  $("#checkout-time").textContent = `Horário: ${selectedTime}`;
  $("#checkout-total").textContent = money(service.price);
  $("#payment-total").textContent = money(service.price);
  showCheckoutStep("details");
  openModal("checkout-modal");
});

function showCheckoutStep(step) {
  const details = step === "details";
  $("#patient-form").classList.toggle("hidden", !details);
  $("#payment-step").classList.toggle("hidden", details);
  $("#processing-panel").classList.add("hidden");
  $("#progress-details").classList.toggle("active", details);
  $("#progress-payment").classList.toggle("active", !details);
  $("#checkout-title").innerHTML = details ? 'Seus dados e <em>atendimento.</em>' : 'Escolha como <em>pagar.</em>';
}

const cpfInput = $("#patient-cpf");
cpfInput.addEventListener("input", () => {
  let value = cpfInput.value.replace(/\D/g, "").slice(0, 11);
  value = value.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  cpfInput.value = value;
});

$("#patient-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!event.currentTarget.reportValidity()) return;
  showCheckoutStep("payment");
  updateInstallment();
});

let selectedPayment = "PIX";
document.querySelectorAll(".payment-method").forEach(button => {
  button.addEventListener("click", () => {
    selectedPayment = button.dataset.method;
    document.querySelectorAll(".payment-method").forEach(item => item.classList.toggle("selected", item === button));
    $("#pix-panel").classList.toggle("hidden", selectedPayment !== "PIX");
    $("#credit-panel").classList.toggle("hidden", selectedPayment !== "Crédito");
    $("#debit-panel").classList.toggle("hidden", selectedPayment !== "Débito");
    updateInstallment();
  });
});

$("#back-to-details").addEventListener("click", () => showCheckoutStep("details"));
$("#installments").addEventListener("change", updateInstallment);
function updateInstallment() {
  const service = services[selectedService];
  if (!service) return;
  const count = Number($("#installments").value);
  $("#installment-value").textContent = `${count}x de ${money(service.price / count)} (simulação sem juros)`;
}

$("#credit-number").addEventListener("input", event => {
  const digits = event.target.value.replace(/\D/g, "").slice(0, 16);
  event.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  $("#card-preview-number").textContent = digits ? (digits + "••••••••••••••••").slice(0, 16).replace(/(.{4})/g, "$1 ").trim() : "•••• •••• •••• ••••";
});
$("#credit-name").addEventListener("input", event => { $("#card-preview-name").textContent = event.target.value.toUpperCase() || "NOME NO CARTÃO"; });
$("#credit-expiry").addEventListener("input", event => {
  let value = event.target.value.replace(/\D/g, "").slice(0, 4);
  if (value.length > 2) value = value.slice(0, 2) + "/" + value.slice(2);
  event.target.value = value;
  $("#card-preview-expiry").textContent = value || "MM/AA";
});
$("#credit-cvv").addEventListener("input", event => { event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4); });
$("#debit-last4").addEventListener("input", event => { event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4); });

$("#copy-pix").addEventListener("click", async () => {
  const field = $("#pix-code");
  try { await navigator.clipboard.writeText(field.value); $("#copy-pix").textContent = "Copiado!"; }
  catch { field.select(); document.execCommand("copy"); $("#copy-pix").textContent = "Copiado!"; }
});

$("#simulate-payment").addEventListener("click", () => {
  if (selectedPayment === "Crédito") {
    const number = $("#credit-number").value.replace(/\D/g, "");
    const name = $("#credit-name").value.trim();
    const expiry = $("#credit-expiry").value;
    const cvv = $("#credit-cvv").value;
    if (number.length < 12 || !name || !/^([0-1]\d)\/\d{2}$/.test(expiry) || cvv.length < 3) return alert("Preencha os campos demonstrativos do cartão. Use somente dados inventados.");
    const month = Number(expiry.slice(0, 2));
    if (month < 1 || month > 12) return alert("Informe uma validade demonstrativa válida.");
  }
  if (selectedPayment === "Débito" && (!$("#debit-name").value.trim() || $("#debit-last4").value.length !== 4)) return alert("Preencha o nome e os quatro dígitos fictícios do cartão.");

  $("#payment-step").classList.add("hidden");
  $("#processing-panel").classList.remove("hidden");
  window.setTimeout(() => finishBooking(), 1100);
});

function finishBooking() {
  const service = services[selectedService];
  const data = new FormData($("#patient-form"));
  const installments = selectedPayment === "Crédito" ? Number($("#installments").value) : 1;
  lastBooking = {
    name: data.get("name"), cpf: data.get("cpf"), contact: data.get("contact"), goal: data.get("goal"),
    service: service.name,
    date: new Date(`${selectedDate}T12:00:00`).toLocaleDateString("pt-BR"),
    time: selectedTime,
    payment: selectedPayment + (selectedPayment === "Crédito" ? ` (${installments}x)` : ""),
    total: money(service.price),
    installment: selectedPayment === "Crédito" ? `${installments}x de ${money(service.price / installments)}` : "À vista",
    status: "Aprovado — simulação acadêmica"
  };
  const receipt = $("#receipt");
  receipt.innerHTML = "";
  const rows = [
    ["Paciente", lastBooking.name], ["CPF", lastBooking.cpf], ["Contato", lastBooking.contact],
    ["Atendimento", lastBooking.service], ["Profissional", "Dra. Helena Martins"],
    ["Data", lastBooking.date], ["Horário", lastBooking.time], ["Pagamento", lastBooking.payment],
    ["Condição", lastBooking.installment], ["Valor", lastBooking.total], ["Situação", lastBooking.status]
  ];
  rows.forEach(([label, value]) => {
    const row = document.createElement("div"); row.className = "receipt-row";
    const left = document.createElement("span"); const right = document.createElement("strong");
    left.textContent = label; right.textContent = value; row.append(left, right); receipt.appendChild(row);
  });
  closeModal("checkout-modal");
  openModal("success-modal");
  $("#patient-form").reset();
  selectedPayment = "PIX";
  document.querySelectorAll(".payment-method").forEach(item => item.classList.toggle("selected", item.dataset.method === "PIX"));
  $("#pix-panel").classList.remove("hidden"); $("#credit-panel").classList.add("hidden"); $("#debit-panel").classList.add("hidden");
}

$("#print-receipt").addEventListener("click", () => window.print());

const menuToggle = $("#menu-toggle");
const nav = $("#main-nav");
menuToggle.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.textContent = isOpen ? "×" : "☰";
});
nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  nav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.textContent = "☰";
}));

updateSummary();
