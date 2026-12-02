/** Indicative fees for ongoing, human-led support. All scopes are quoted individually. */
export const impactDirectorTiers = [
  { id: "light", shortTitle: "Light-touch", title: "Light-touch Impact Director", price: "£149", detail: "A professional sounding board for an in-house team. Get a second opinion on a tricky claim, a reporting decision or what to measure next." },
  { id: "ongoing", shortTitle: "Ongoing", title: "Ongoing Impact Director", price: "£495", detail: "Work regularly with an impact professional. Review evidence together, agree practical actions with your team and check what changed." },
  { id: "embedded", shortTitle: "Embedded / bespoke", title: "Embedded / bespoke Impact Director", price: "£1,500", detail: "Bring an impact professional into your team’s work. Build a plan with staff and stakeholders and make sure the evidence informs decisions throughout the year." },
] as const;
