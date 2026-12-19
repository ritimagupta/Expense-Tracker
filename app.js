"use strict";
const categories = ["Food", "Travel", "Shopping", "Bills", "Other"];
const colors = ["#6257df", "#16a68c", "#f19a42", "#db648c", "#8391ad"];
const storageKey = "spendly.expenses.v1";
const $ = id => document.getElementById(id);
const money = new Intl.NumberFormat("en-IN", {style:"currency", currency:"INR", maximumFractionDigits:2});
const formatMoney = paise => money.format(paise / 100);
const localDate = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
};
const validDate = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10) === value;
};
function validExpense(e) {
  return e && typeof e.id === "string" && typeof e.title === "string" &&
    e.title.trim().length > 0 && e.title.length <= 100 && Number.isSafeInteger(e.paise) &&
    e.paise >= 0 && e.paise <= 99999999900 && categories.includes(e.category) && validDate(e.date);
}
let expenses = [];
let storageProblem = false;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (!Array.isArray(saved)) throw new Error("Invalid saved data");
  expenses = saved.filter(validExpense);
  if (expenses.length !== saved.length) storageProblem = true;
} catch { storageProblem = true; }
let editingId = null;
let noticeTimer;
function notify(message) {
  $("notice").textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => $("notice").textContent = "", 3500);
}
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(expenses)); storageProblem = false; }
  catch { storageProblem = true; }
  if (storageProblem) notify("Browser storage is unavailable. Changes may not survive a reload.");
  return !storageProblem;
}
for (const category of categories) {
  $("category").add(new Option(category, category));
  $("categoryFilter").add(new Option(category, category));
}
function filteredExpenses() {
  const query = $("search").value.trim().toLocaleLowerCase();
  const month = $("monthFilter").value;
  const category = $("categoryFilter").value;
  return expenses.filter(e => e.title.toLocaleLowerCase().includes(query) &&
    (!month || e.date.startsWith(month)) && (!category || e.category === category))
    .sort((a,b) => b.date.localeCompare(a.date));
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function renderChart() {
  const sums = categories.map(c => expenses.filter(e => e.category === c).reduce((s,e) => s+e.paise,0));
  const total = sums.reduce((a,b) => a+b,0);
  let offset = 0;
  const segments = [];
  sums.forEach((sum,i) => {
    if (!sum || !total) return;
    const end = offset + sum / total * 100;
    segments.push(colors[i] + " " + offset + "% " + end + "%");
    offset = end;
  });
  $("donut").style.background = total ? "conic-gradient(" + segments.join(",") + ")" : "#e8eaf2";
  $("donut").setAttribute("aria-label", categories.map((c,i) => c + " " + formatMoney(sums[i])).join(", "));
  $("categoryCount").textContent = String(new Set(expenses.map(e => e.category)).size);
  $("legend").replaceChildren();
  categories.forEach((c,i) => {
    const row = element("div", undefined, "legend-row");
    const dot = element("span", undefined, "dot");
    dot.style.background = colors[i];
    row.append(dot, element("span",c), element("strong",formatMoney(sums[i])));
    $("legend").append(row);
  });
}
function renderList() {
  const list = $("expenseList");
  const rows = filteredExpenses();
  list.replaceChildren();
  if (!rows.length) {
    const box = element("div",undefined,"empty");
    box.append(element("div","＋","empty-symbol"),
      element("h3", expenses.length ? "No matching expenses" : "No expenses yet"),
      element("p", expenses.length ? "Try changing your search or filters." : "Add your first expense to start tracking your spending."));
    list.append(box);
    return;
  }
  const wrap = element("div",undefined,"table-wrap");
  const table = element("table");
  const head = element("thead");
  const header = element("tr");
  for (const label of ["Title","Category","Date","Amount","Actions"]) {
    const th = element("th",label); th.scope = "col"; header.append(th);
  }
  head.append(header);
  const body = element("tbody");
  for (const e of rows) {
    const row = element("tr");
    const category = element("td"); category.append(element("span",e.category,"badge"));
    const actions = element("td");
    const group = element("div",undefined,"actions");
    const edit = element("button","Edit","action");
    edit.setAttribute("aria-label","Edit " + e.title);
    edit.addEventListener("click",() => openForm(e));
    const remove = element("button","Delete","action delete");
    remove.setAttribute("aria-label","Delete " + e.title);
    remove.addEventListener("click",() => {
      if (!confirm("Delete this expense?")) return;
      expenses = expenses.filter(item => item.id !== e.id);
      const saved = persist(); render();
      if (saved) notify("Expense deleted.");
    });
    group.append(edit,remove); actions.append(group);
    row.append(element("td",e.title), category, element("td",e.date), element("td",formatMoney(e.paise)), actions);
    body.append(row);
  }
  table.append(head,body); wrap.append(table); list.append(wrap);
}
function render() {
  $("total").textContent = formatMoney(expenses.reduce((s,e) => s+e.paise,0));
  $("monthTotal").textContent = formatMoney(expenses.filter(e => e.date.startsWith(localDate().slice(0,7))).reduce((s,e) => s+e.paise,0));
  $("count").textContent = String(expenses.length);
  renderChart(); renderList();
}
function openForm(expense = null) {
  editingId = expense ? expense.id : null;
  $("expenseForm").reset();
  $("dialogTitle").textContent = expense ? "Edit expense" : "Add expense";
  $("saveButton").textContent = expense ? "Save changes" : "Save expense";
  $("title").value = expense ? expense.title : "";
  $("amount").value = expense ? (expense.paise / 100).toFixed(2) : "";
  $("category").value = expense ? expense.category : categories[0];
  $("date").value = expense ? expense.date : localDate();
  $("formError").textContent = "";
  $("expenseDialog").showModal();
  $("title").focus();
}
$("addButton").addEventListener("click", () => openForm());
$("closeDialog").addEventListener("click", () => $("expenseDialog").close());
$("cancelButton").addEventListener("click", () => $("expenseDialog").close());
$("expenseForm").addEventListener("submit", event => {
  event.preventDefault();
  const title = $("title").value.trim();
  const amountText = $("amount").value;
  const paise = Math.round(Number(amountText) * 100);
  const expense = {
    id: editingId || (globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)),
    title, paise, category: $("category").value, date: $("date").value
  };
  if (!amountText || !/^\d+(\.\d{1,2})?$/.test(amountText) || !validExpense(expense)) {
    $("formError").textContent = "Enter a title, a non-negative amount with up to two decimal places, a category and a valid date.";
    return;
  }
  const wasEditing = editingId !== null;
  if (wasEditing) expenses = expenses.map(e => e.id === editingId ? expense : e);
  else expenses.push(expense);
  const saved = persist();
  $("expenseDialog").close();
  render();
  if (saved) notify(wasEditing ? "Expense updated." : "Expense added.");
});
$("search").addEventListener("input",renderList);
$("monthFilter").addEventListener("change",renderList);
$("categoryFilter").addEventListener("change",renderList);
$("clearFilters").addEventListener("click",() => {
  $("search").value = ""; $("monthFilter").value = ""; $("categoryFilter").value = ""; renderList();
});
function csvCell(value) {
  let text = String(value);
  // Keep titles from being interpreted as spreadsheet formulas.
  if (/^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g,'""') + '"';
}
$("exportButton").addEventListener("click",() => {
  if (!expenses.length) { notify("Add an expense before exporting."); return; }
  const rows = [["Title","Amount (INR)","Category","Date"],
    ...[...expenses].sort((a,b) => b.date.localeCompare(a.date)).map(e => [e.title,(e.paise/100).toFixed(2),e.category,e.date])];
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url; link.download = "expenses-" + localDate() + ".csv";
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
});
render();
if (storageProblem) notify("Saved data could not be fully loaded. Browser storage may be unavailable.");

