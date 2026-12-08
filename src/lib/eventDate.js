// Event forms and the agenda preserve the selected calendar day in UTC.
export function formatEventDate(value, options = {}) {
    return new Date(value).toLocaleDateString("pt-BR", {
        ...options,
        timeZone: "UTC",
    });
}
