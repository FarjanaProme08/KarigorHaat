/**
 * Converts an array of objects to a CSV string and triggers a download in the browser.
 * @param data Array of objects to export
 * @param filename Name of the file to download (without extension)
 */
export function downloadCSV(data: any[], filename: string) {
    if (!data || data.length === 0) {
        return;
    }

    const headers = Object.keys(data[0]);

    const csvContent = [
        headers.join(","), // header row
        ...data.map((row) =>
            headers.map((header) => {
                const value = row[header];
                if (value === null || value === undefined) {
                    return "";
                }
                // Handle complex objects like { amount: 100, currency: "BDT" }
                if (typeof value === "object" && value.amount !== undefined && value.currency) {
                    return `"${value.amount} ${value.currency}"`;
                }
                // Handle Date objects
                if (value instanceof Date) {
                    return `"${value.toISOString()}"`;
                }
                // Handle strings with commas or quotes
                if (typeof value === "string") {
                    return `"${value.replace(/"/g, '""')}"`;
                }
                // Fallback for other objects
                if (typeof value === "object") {
                    return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
                }
                return value;
            }).join(",")
        )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
