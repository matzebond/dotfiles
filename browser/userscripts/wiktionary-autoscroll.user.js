// ==UserScript==
// @name         Wiktionary: jump to English/Ukrainian/German + expand UK declension
// @namespace    local.wiktionary.autoscroll
// @version      1.4
// @downloadURL  https://raw.githubusercontent.com/matzebond/dotfiles/master/browser/userscripts/wiktionary-autoscroll.user.js
// @updateURL    https://raw.githubusercontent.com/matzebond/dotfiles/master/browser/userscripts/wiktionary-autoscroll.user.js
// @description  On en.wiktionary.org entries, scroll straight to the English, Ukrainian, or German section (in that priority), auto-expand the Ukrainian conjugation table and the English translation box with the most entries that has a Ukrainian or German translation.
// @match        https://en.wiktionary.org/wiki/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
    "use strict";

    const PRIORITY = ["English", "Ukrainian", "German"];
    const TRANSLATION_LANGS = ["uk", "de"];

    function findSection(id) {
        const heading = document.getElementById(id);
        if (!heading) return null;
        return heading.closest(".mw-heading") || heading;
    }

    function* sectionNodes(id) {
        const heading = document.getElementById(id);
        if (!heading) return;
        const root = heading.closest(".mw-heading") || heading;
        for (let node = root.nextElementSibling; node; node = node.nextElementSibling) {
            // Stop at the next language.
            if (node.matches("h2, .mw-heading2")) return;
            yield node;
        }
    }

    function expandUkrainianTables() {
        if (!document.getElementById("Ukrainian")) return false;
        let allExpanded = true;

        for (const node of sectionNodes("Ukrainian")) {
            // Verb conjugation boxes and noun/adjective declension wrappers,
            // never etymology trees.
            const selector =
                "table.inflection-uk.inflection-verb, .inflection-table-wrapper";
            const tables = node.matches(selector)
                ? [node]
                : node.querySelectorAll(selector);
            for (const table of tables) {
                const frame = table.closest(
                    ".inflection-table-wrapper, .NavFrame"
                );
                const toggle = frame?.querySelector(".NavToggle");

                // The site's gadget may not have initialized yet.
                if (!toggle) {
                    allExpanded = false;
                    continue;
                }

                const content = frame.querySelector(".NavContent");
                const collapsed =
                    frame.classList.contains("inflection-table-collapsed") ||
                    (content && getComputedStyle(content).display === "none");

                if (collapsed) {
                    toggle.click();
                    // Confirm on the next retry that the click worked.
                    allExpanded = false;
                }
            }
        }

        return allExpanded;
    }

    function expandBestEnglishTranslation() {
        if (!document.getElementById("English")) return true;

        let best = null;
        let bestCount = 0;
        for (const node of sectionNodes("English")) {
            const frames = node.matches(".NavFrame")
                ? [node]
                : node.querySelectorAll(".NavFrame");
            for (const frame of frames) {
                const content = frame.querySelector(".NavContent");
                if (!content) continue;
                const entries = content.querySelectorAll("table.translations li");
                const wanted = TRANSLATION_LANGS.some((lang) =>
                    content.querySelector(`table.translations li [lang="${lang}"]`)
                );
                if (wanted && entries.length > bestCount) {
                    best = frame;
                    bestCount = entries.length;
                }
            }
        }

        if (!best) return true;

        // The defaultVisibilityToggles gadget hides the content when it adds the
        // toggle, so visibility is only meaningful once the toggle exists.
        const toggle = best.querySelector(".NavToggle");
        if (!toggle) return false;

        const content = best.querySelector(".NavContent");
        if (getComputedStyle(content).display !== "none") return true;
        toggle.click();
        return false;
    }

    function scrollToPrioritySection() {
        for (const lang of PRIORITY) {
            const section = findSection(lang);
            if (section) {
                section.scrollIntoView({ behavior: "instant", block: "start" });
                return true;
            }
        }
        return false;
    }

    const tasks = {
        scroll: scrollToPrioritySection,
        ukrainian: expandUkrainianTables,
        translation: expandBestEnglishTranslation,
    };
    const done = Object.fromEntries(
        Object.entries(tasks).map(([name, run]) => [name, run()])
    );

    // The site's gadget wires up NavToggle slightly after document-idle, so the
    // first expand attempt can no-op; retry briefly. Each task stops on success
    // so we don't re-scroll over a manual scroll or re-click an open table.
    if (!Object.values(done).every(Boolean)) {
        let attempts = 0;
        const retry = setInterval(() => {
            attempts += 1;
            for (const [name, run] of Object.entries(tasks)) {
                if (!done[name]) done[name] = run();
            }
            if (Object.values(done).every(Boolean) || attempts >= 15) clearInterval(retry);
        }, 400);
    }
})();
