import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { GUIDES } from "@/content/guides";

export type Access = "open" | "sign-in" | "both";
export interface PreviewPage { href: string; route: string; name: string; tryThis: string; access: Access }
export interface PreviewArea { title: string; note?: string; pages: PreviewPage[] }

const DEMO = "00000000-0000-4000-8000-00000000000";

const page = (href: string, name: string, tryThis: string, access: Access = "open", route = href): PreviewPage => ({ href, route, name, tryThis, access });

/** Every page of the site, for the local preview list. A test checks that no page file is left out. */
export const PREVIEW_AREAS: PreviewArea[] = [
  {
    title: "The launch projects",
    note: "Real stored results, shown as final once you approve the grades. One that is not graded yet says so.",
    pages: LAUNCH_PROJECTS.map(({ id, label }) => page(`/p/${id}`, label, "Open “Where to start” and tap a question. Select any words, press Ask CRUX and write what you want to know. Paste a builder’s message under “Check what they told you”.", "open", "/p/[id]")),
  },
  {
    title: "Start here",
    pages: [
      page("/", "Landing page", "Type a project in the box, or press Grade a project."),
      page("/ask", "Chat", "Ask in any words. Change the effort in the box, press Stop, edit your question, open a source mark."),
      page("/ask/saved", "Saved projects", "Save a project from its grade first. Signed out, it explains itself.", "both", "/ask/[view]"),
      page("/ask/compare", "Compare", "Save two projects, then set them side by side.", "both", "/ask/[view]"),
      page("/ask/checklist", "My checklist", "Tick a question, add a note, reload the page.", "both", "/ask/[view]"),
      page(`/ask/chats/${DEMO}1`, "One saved chat", "Read the old answers with their dates, then ask something more.", "sign-in", "/ask/chats/[id]"),
      page("/ask/reports", "Reports", "Open an older result, then go back. Every one is invented.", "sign-in"),
      page(`/ask/reports/${DEMO}1`, "One older result", "Read the date and the older method note.", "sign-in", "/ask/reports/[id]"),
      page("/ask/settings", "Settings", "Change the language, open the privacy policy, sign out.", "sign-in"),
    ],
  },
  {
    title: "Accounts",
    note: "No real accounts here. Use an address ending in @example.com, any password and any six digits.",
    pages: [
      page("/signin", "Sign in", "Sign in as demo@example.com. A signed-in visitor is sent on."),
      page("/signin/google", "Back from Google", "Opened by itself, it leads to the sign-in page, as after a cancel at Google."),
      page("/signup", "Create an account", "Finish it and the five first questions open in the chat."),
      page("/forgot-password", "Reset a password", "Go through both steps."),
      page("/onboarding", "First questions", "It leads to the chat. After “New account” above, the five questions open there.", "sign-in"),
    ],
  },
  {
    title: "Dashboard",
    note: "Every property in here is invented and says TEST.",
    pages: [
      page("/dashboard", "Dashboard home", "Type a name in the box. “Ask CRUX” in the menu goes back to the chat.", "sign-in"),
      page("/dashboard/properties", "Properties", "Open one.", "sign-in"),
      page(`/dashboard/properties/${DEMO}1`, "One property", "Try each action on the right, including Share Card.", "sign-in", "/dashboard/properties/[id]"),
      page("/dashboard/reports", "Reports", "Open one.", "sign-in"),
      page(`/dashboard/reports/${DEMO}1`, "One report", "Go back to its property.", "sign-in", "/dashboard/reports/[propertyId]"),
      page("/dashboard/settings", "Settings", "Read the account details.", "sign-in"),
    ],
  },
  {
    title: "Rules and help",
    pages: [
      page("/guides", "Buyer guides", "Open one."),
      ...GUIDES.map(({ slug, short }) => page(`/guides/${slug}`, short, "Read the answer, then open the real project below the steps.", "open", "/guides/[slug]")),
      page("/projects", "Graded projects", "Open a project."),
      page("/methodology", "How CRUX grades", "Select a sentence and press Ask CRUX."),
      page("/disclaimer", "Clear Limits", "Read it."),
      page("/terms", "Terms of Use", "Read it."),
      page("/privacy", "Privacy Policy", "Read it."),
      page("/dispute", "Dispute a grade", "Follow the steps."),
      page("/contact", "Contact", "Check the addresses."),
    ],
  },
  {
    title: "Shared and special pages",
    pages: [
      page("/card/preview-card", "Share card", "What someone sees when a dashboard result is shared. Invented data.", "open", "/card/[shareToken]"),
      page("/projects/9001/facts", "Fact sheet", "Switched off on the live site. Invented data.", "open", "/projects/[entityId]/facts"),
      page("/preview-paused", "Paused page", "Shown if the site is paused."),
      page("/e", "QR code link", "Leads to the landing page."),
      page("/score", "Old score address", "Leads to the chat."),
      page("/score/old-link", "Old score link", "Leads to the landing page box.", "open", "/score/[propertyId]"),
      page("/this-page-does-not-exist", "Not found", "Signed out, it must not ask you to sign in."),
    ],
  },
];
