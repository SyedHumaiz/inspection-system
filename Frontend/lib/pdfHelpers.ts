export function splitTwo(text: string, max1: number, max2: number): [string, string] {
  const input = (text || "").trim();
  if (!input) return ["", ""];
  if (input.length <= max1) return [input, ""];

  const probe = input.slice(0, max1 + 1);
  const lastSpace = probe.lastIndexOf(" ");
  const splitIndex = lastSpace > 0 ? lastSpace : max1;

  const line1 = input.slice(0, splitIndex).trim();
  const line2 = input.slice(splitIndex).trim().slice(0, max2);
  return [line1, line2];
}

export function measureAndWrapText(text: string, containerWidthPx: number, maxLines: number): string[] {
  const normalized = (text || "").trim();
  if (!normalized) return Array.from({ length: maxLines }, () => "");

  // Create a hidden off-screen <span> for real pixel measurement
  const ruler = document.createElement("span");
  ruler.style.position = "fixed";
  ruler.style.visibility = "hidden";
  ruler.style.whiteSpace = "nowrap";
  ruler.style.fontFamily = "Barlow, sans-serif";
  ruler.style.fontSize = "13px";
  ruler.style.top = "-9999px";
  ruler.style.left = "-9999px";
  document.body.appendChild(ruler);

  const words = normalized.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  const widthOf = (value: string): number => {
    ruler.textContent = value;
    return ruler.getBoundingClientRect().width;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (widthOf(candidate) <= containerWidthPx) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines) break;
      
      // Handle single word longer than container
      if (widthOf(word) > containerWidthPx) {
        let chunk = "";
        for (const char of word) {
          if (widthOf(chunk + char) <= containerWidthPx) {
            chunk += char;
          } else {
            lines.push(chunk);
            if (lines.length === maxLines) break;
            chunk = char;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  document.body.removeChild(ruler);

  // Return exactly maxLines
  while (lines.length < maxLines) {
    lines.push("");
  }
  return lines.slice(0, maxLines);
}

export function formatDate(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
} 

export const formatPdfDate = formatDate;
export const wrapRemarks = measureAndWrapText;

