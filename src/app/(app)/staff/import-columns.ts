import type { T } from "@/lib/i18n";

/**
 * The Excel import's columns, in order: the popup's list and the template's heading row. `text` columns
 * are kept as typed in the template (leading zeros).
 */
export function importColumns(t: T) {
  return [
    { label: t("Personnel no."), required: true, text: true, width: 14 },
    { label: t("First name"), required: true, width: 16 },
    { label: t("Last name"), required: true, width: 18 },
    { label: t("Job title"), required: true, width: 20 },
    { label: t("Department"), required: true, note: t("except for the person with no supervisor"), width: 18 },
    { label: t("Supervisor's personnel no."), required: true, note: t("except for the person at the top and the board of directors"), text: true, width: 18 },
    { label: t("Start date (e.g. 2021-01-27)"), required: true, width: 22 },
    { label: t("Full-time (yes / no)"), width: 14 },
    { label: t("Father's name"), width: 16 },
    { label: t("National ID"), text: true, width: 14 },
    { label: t("ID card number"), text: true, width: 14 },
    { label: t("Date of birth"), width: 14 },
    { label: t("Married (yes / no)"), width: 14 },
    { label: t("Phone"), text: true, width: 14 },
    { label: t("Email"), required: true, width: 26 },
    { label: t("Home address"), width: 30 },
    { label: t("Education level"), width: 16 },
    { label: t("Field of study"), width: 18 },
    { label: t("Prior experience (years)"), width: 14 },
  ];
}
