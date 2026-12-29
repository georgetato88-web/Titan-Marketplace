export const PROVINCES = ["North West", "Gauteng", "Free State", "Limpopo", "Mpumalanga", "Northern Cape", "KwaZulu-Natal", "Eastern Cape", "Western Cape"];
export const ROLES = { seller: "Sell used oil", buyer: "Buy or collect used oil", customer: "Buy fresh oil", supplier: "Supply fresh oil" };
export const rand = (n) => "R " + Number(n).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const litres = (n) => Number(n).toLocaleString("en-ZA") + " L";
export const day = (d) => (d ? new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" }) : "Next available");
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export function downloadCsv(name, rows) {
  // a leading quote stops spreadsheet programs from running text as a formula
  const cell = (v) => '"' + String(v ?? "").replace(/^[=+\-@]/, "'$&").replaceAll('"', '""') + '"';
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}
