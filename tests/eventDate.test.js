import assert from "node:assert/strict";
import { test } from "node:test";
import { formatEventDate } from "../src/lib/eventDate.js";

test("preserves the selected event day for date-only and UTC timestamp inputs", () => {
    assert.equal(formatEventDate("2026-11-19"), "19/11/2026");
    assert.equal(formatEventDate("2026-11-19T00:00:00.000Z"), "19/11/2026");
});

test("formats the weekday and long event date without shifting the calendar day", () => {
    assert.equal(
        formatEventDate("2026-11-19T00:00:00.000Z", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
        }),
        "quinta-feira, 19 de novembro de 2026",
    );
});

test("preserves month and year boundaries and leap days across time zones", () => {
    assert.equal(formatEventDate("2027-01-01T00:00:00.000Z"), "01/01/2027");
    assert.equal(formatEventDate("2026-12-31T23:30:00.000Z"), "31/12/2026");
    assert.equal(formatEventDate("2028-02-29T00:00:00.000Z"), "29/02/2028");
});
