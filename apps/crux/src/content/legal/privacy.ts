/**
 * `/privacy` — Privacy Policy.
 *
 * Drafted against the Digital Personal Data Protection Act, 2023 and the Digital
 * Personal Data Protection Rules, 2025. The notice structure — purpose, basis,
 * retention, rights, named Grievance Officer — is what those rules require, so it
 * is built now rather than retrofitted when the obligations bite.
 */

import type { LegalDoc } from "./types";
import { bullets, callout, link, para, rich, strong, table } from "./types";
import {
  GRIEVANCE_EMAIL,
  GRIEVANCE_OFFICER_NAME,
  REGISTERED_ADDRESS_TEXT,
} from "./facts";

export const privacyDoc: LegalDoc = {
  title: "Privacy Policy",
  lastUpdated: "26 December 2026", // Set to the day this text goes live.
  summary:
    "What personal data CRUX collects, why, who it is shared with, how long it is kept, and the rights you can exercise under the Digital Personal Data Protection Act, 2023.",
  intro: [
    para(
      'ComfHutt Technologies Private Limited ("ComfHutt", "we") is the ',
      strong("Data Fiduciary"),
      " for personal data processed through CRUX. This notice tells you, in plain language, what we collect, why, what we do with it, and what you can require of us.",
    ),
  ],
  sections: [
    {
      id: "what-we-collect",
      heading: "1. What we collect, and why",
      blocks: [
        table(
          "Personal data processed through CRUX, the purpose of each processing activity, and our basis for it.",
          ["What", "Why we process it", "Our basis"],
          [
            [
              rich("Name, email address, phone number (if given)"),
              rich(
                "To create and operate your account, authenticate you, and contact you about the service",
              ),
              rich("Your consent, given when you create an account"),
            ],
            [
              rich("Projects you grade, search, save or watch"),
              rich(
                "To deliver the grade you asked for, show your history, and operate saved lists",
              ),
              rich("Your consent"),
            ],
            [
              rich("Your chats with CRUX: what you type and the answers you see"),
              rich(
                "To answer you. If you are signed in, also to keep your chats in your account so you can open them on any device, and to diagnose and improve the assistant. You can switch saving off in Settings",
              ),
              rich("Your consent"),
            ],
            [
              rich("Messages from a builder or broker that you paste to be checked"),
              rich(
                "To compare the claims with public records. If you are signed in, the message is kept in your chat. We may also learn from such messages what buyers are told. Before that, we remove phone numbers, email addresses, links and the names we can find, and a person checks the rest",
              ),
              rich("Your consent"),
            ],
            [
              rich("About you: your answers to our short questions, such as who the home is for, your budget range and what worries you"),
              rich(
                "To fit the order, depth and examples of CRUX's answers to you. Every question can be skipped. Your answers never change a grade and never hide a finding",
              ),
              rich("Your consent, given by answering"),
            ],
            [
              rich("How you use the site: pages opened, clicks, scrolling and recordings with all text hidden"),
              rich(
                "To find what is confusing or slow and make CRUX easier. It never changes a grade or an answer",
              ),
              rich("To improve CRUX. You can switch it off at any time"),
            ],
            [
              rich("Short notes CRUX makes from your chats, such as a date you have in mind or something you must have"),
              rich(
                "So that you do not have to repeat yourself. Only if you are signed in and memory is on. CRUX can also look in your own earlier chats to answer you. These notes can include what you ask for in a home, such as vastu, a temple or other place of worship nearby, a vegetarian society or a hospital nearby. Some of these can hint at your religion or health. We do not write down or guess your religion, caste, illness or politics, and we remove phone numbers, email addresses and the names we can find",
              ),
              rich("Your consent. You can see, delete or switch this off in Settings"),
            ],
            [
              rich("The same answers and notes, without your name, to improve CRUX"),
              rich(
                "To understand what home buyers need. Only if you tick the separate box, which is empty at first. We report on groups of 10 or more people, never on one person",
              ),
              rich("Your separate consent, which you can withdraw in Settings"),
            ],
            [
              rich("Checklists, ticks and notes you write"),
              rich(
                "To keep them in your account on all your devices. We do not use your notes for anything else",
              ),
              rich("Your consent"),
            ],
            [
              rich("A quoted price you enter for a project"),
              rich("To compare it against comparable declared rates in that report"),
              rich("Your consent"),
            ],
            [
              rich("The address or project name you type to add a property"),
              rich(
                "To find its location on a map (geocoding) so the grade can assess the area around it",
              ),
              rich("Your consent / performance of the service you asked for"),
            ],
            [
              rich("Payment details"),
              rich(
                "Processed ",
                strong("by our payment gateway"),
                ", not by us. We store only a transaction reference, the amount, and the plan purchased",
              ),
              rich("Performance of your purchase"),
            ],
            [
              rich("Device, browser, IP address, pages viewed"),
              rich(
                "Security, fraud and abuse prevention, and aggregate usage measurement",
              ),
              rich(
                "Our legitimate use in operating a secure service, as permitted under the Act",
              ),
            ],
            [
              rich("City waitlist, project or full-report notification email"),
              rich(
                "To record your vote and provide only the launch or availability notification you asked for. We do not display, export, sell or add this address to a marketing list",
              ),
              rich("Your explicit consent, given by ticking the box under the email field"),
            ],
            [
              rich("Feedback, and an optional email"),
              rich(
                "To understand and review your feedback, including a report that a grade looks wrong. If you leave an email, we may use it only to respond about that feedback",
              ),
              rich("Your consent for the optional email; feedback without an email is anonymous"),
            ],
            [
              rich("Free Preview usage events"),
              rich(
                "To count searches, grade views, shares and feature use. These events contain a random tab identifier, page or project and time, but no IP address, account id, email or search text",
              ),
              rich("Our legitimate use in measuring and operating the public service"),
            ],
            [
              rich("Numbers about each question to the assistant: the time, how long the answer took, what it cost, the language, the project and a subject from a fixed list"),
              rich(
                "To keep the assistant fast, correct and affordable. These numbers do not hold your words, your account or anything else that says who asked",
              ),
              rich("Our legitimate use in operating the service"),
            ],
            [
              rich("What our staff can see about your account"),
              rich(
                "To help you when you ask us, or to look into a fault. A few authorised staff can see whether you have an account, since when, on which plan, how many projects, checklists and chats it holds and when the last chat was. They cannot read your chats, answers or notes there. Each look is recorded with its reason",
              ),
              rich("Our legitimate use in operating a secure service, as permitted under the Act"),
            ],
            [
              rich("Documents and statements you send us in a dispute"),
              rich("To review and decide the dispute"),
              rich("Your consent"),
            ],
          ],
        ),
        callout(
          strong(
            "We do not sell your personal data. We do not share it with developers, builders, brokers or listing platforms. No third party pays us for access to it.",
          ),
        ),
      ],
    },
    {
      id: "what-we-do-not-collect",
      heading: "2. What we do not collect",
      blocks: [
        para(
          "We do not ask for and do not want your Aadhaar number, PAN, bank account details, income details, or copies of your identity documents. Do not send them to us. If you send them in a dispute submission, we will delete them and tell you we have.",
        ),
      ],
    },
    {
      id: "cookies-and-analytics",
      heading: "3. Cookies and analytics",
      blocks: [
        para(
          "We use cookies that are necessary for the site to work and to keep you signed in. Vercel Analytics counts pageviews. Our own Free Preview events are append-only and contain no IP address, user id, email or search text; a random identifier lasts only for the browser tab and is not kept on your device across days. We do not use advertising cookies or cross-site advertising trackers. You can control cookies through your browser; blocking necessary cookies will break sign-in.",
        ),
        para(
          "We use PostHog (EU cloud) to see how the site is used: pages opened, clicks, scrolling, and recordings of the page in which all text is hidden and the chat is an empty box. We never send it your words, chats, account or email. It sets no cookie. A random number is kept in your browser so that we can count returning visits. It never runs on sign-in, Settings, saved projects or saved chats. You can switch it off at any time with “Turn off usage tracking” at the foot of the home page. Then nothing more is collected and the number is removed. If your browser asks sites not to track you, it stays off.",
        ),
        para(
          "Some things are kept in your browser: your language choice, the projects you looked at last and what they showed, and a pass that lasts a day, or until the month ends once you ask with High, and counts your free AI questions. The pass is sent to us with each question. It holds a random number and a count, not your name. If you ask with High, we also count your High answers for the calendar month: we keep a scrambled code, made from your account or, if you are not signed in, from a random number in your browser, together with how many you have used. Without a secret key the code cannot be turned back, it changes every month, we use it for nothing else, and we delete it when the month ends in India, also if you delete your account before that. If you are not signed in, we do not store your chats on our servers. If you are signed in, your browser also holds a copy of your saved projects, checklists and notes. When you sign out, we remove that copy and what you looked at from the browser. Changes that have not reached your account yet stay there until they do.",
        ),
      ],
    },
    {
      id: "who-we-share-data-with",
      heading: "4. Who we share data with",
      blocks: [
        para(
          "Only with service providers who process data on our instructions, under contract, and only as needed to run CRUX:",
        ),
        bullets(
          rich("cloud hosting and database providers;"),
          rich("our authentication provider;"),
          rich("our payment gateway;"),
          rich("our email provider;"),
          rich("our error-monitoring provider, which receives technical details of a fault;"),
          rich(
            "PostHog (EU cloud), to show us how the site is used. Section 3 says what it receives;",
          ),
          rich(
            "AI model providers (today Microsoft Azure), to write the answer you requested. They receive your question, the chat so far and, if you are signed in and memory is on, your answers about you, CRUX's notes and parts of your earlier chats. They may process this outside India;",
          ),
          rich(
            "Microsoft's web search, when an answer uses the internet. It receives a search text about the project, area or topic, not your message, name, budget or contact details;",
          ),
          rich(
            "mapping and public-data providers used to compute grades, including Google Maps. Public free-grade visits do not send these providers your name, email, account details or a per-visitor request.",
          ),
        ),
        para(
          "We may disclose data where required by law, a court, or a regulator, or to establish or defend legal claims.",
        ),
      ],
    },
    {
      id: "storage-and-retention",
      heading: "5. Where data is stored, and for how long",
      blocks: [
        para(
          "Your CRUX account, saved projects, chats and notes are stored on Microsoft Azure servers in India. A copy from before December 2026 stays with our earlier provider, Supabase, in Singapore, for up to 30 days and is then deleted. We store personal data on servers located in India wherever the service supports it, and otherwise with reputable providers subject to contractual protections. Some processing may occur outside India; we will not transfer personal data to any territory restricted by the Central Government.",
        ),
        para(
          "Public map and neighbourhood data is processed when a grade is computed, and only the resulting counts and measurements appear on a grade. Visitor searches run against our cached public project index; they are not sent as per-keystroke requests to a mapping provider.",
        ),
        para("We keep personal data only as long as the purpose requires:"),
        bullets(
          rich(
            "Account data: while your account is open, and for up to 12 months after you close it, to handle disputes and meet legal obligations.",
          ),
          rich(
            "Grading history and reports: while your account is open. Purchased reports are retained for 3 years so you can retrieve what you paid for.",
          ),
          rich(
            "Saved projects, checklists, notes and chats: until you delete them or close your account. When you delete your account, we delete them from our live service at once. Backup copies, which nobody uses for the service, are overwritten or deleted within 35 days. Deleting a chat also deletes any message you pasted into it.",
          ),
          rich(
            "Your answers about you and CRUX's notes: until you delete them or your account. The same 35 days apply to backup copies. Switching memory off stops CRUX using them and adding to them; it does not delete them. If you withdraw the separate consent to improve CRUX, we stop using them for that; group reports already made stay as they are.",
          ),
          rich(
            "Numbers about questions: they cannot be traced to a person, so they are kept as service statistics.",
          ),
          rich("The record of staff looking up an account: kept as a security record."),
          rich(
            "How the site is used, seen through PostHog: recordings for up to 30 days, page views and clicks for up to 12 months.",
          ),
          rich("Dispute records: 3 years from the decision."),
          rich("Security and access logs: at least 1 year, as required under the DPDP Rules."),
          rich(
            "Waitlist and notification emails: until the requested notification is complete, you withdraw consent, or you ask us to erase the record, whichever comes first. Feedback email: only while we review and respond to that feedback.",
          ),
          rich(
            "Free Preview usage events: retained as aggregate product measurements without IP address, user id, email or search text. The random tab identifier is not a login and cannot identify you by itself.",
          ),
        ),
        para(
          "We will notify you at least 48 hours before we erase data under a retention rule.",
        ),
      ],
    },
    {
      id: "your-rights",
      heading: "6. Your rights",
      blocks: [
        para("Under the Digital Personal Data Protection Act, 2023 you may:"),
        bullets(
          rich(
            strong("Access"),
            " — obtain a summary of the personal data we hold about you and how we process it;",
          ),
          rich(
            strong("Correct"),
            " — have inaccurate or incomplete data corrected, completed or updated;",
          ),
          rich(
            strong("Erase"),
            " — have your personal data erased where the purpose no longer requires it and no law requires us to keep it;",
          ),
          rich(
            strong("Nominate"),
            " — nominate another person to exercise your rights in the event of your death or incapacity;",
          ),
          rich(
            strong("Grieve"),
            " — have a complaint heard by us, and escalate it to the Data Protection Board of India if you are not satisfied;",
          ),
          rich(
            strong("Withdraw consent"),
            " — at any time, as easily as you gave it. Withdrawal does not affect processing already carried out.",
          ),
        ),
        para(
          "To exercise any of these, write to ",
          link(GRIEVANCE_EMAIL, `mailto:${GRIEVANCE_EMAIL}`),
          " from the email address on your account. We will respond within 90 days, and usually far sooner.",
        ),
      ],
    },
    {
      id: "your-duties",
      heading: "7. Your duties",
      blocks: [
        para(
          "The Act also places duties on you. Do not impersonate anyone, do not submit false particulars, and do not file a frivolous or false complaint. Provide only authentic information when exercising a right to correction.",
        ),
      ],
    },
    {
      id: "security",
      heading: "8. Security",
      blocks: [
        para(
          "We use access controls, encryption in transit, restricted administrative access, logging and regular review. No system is perfectly secure, but we take these obligations seriously and design for the least data necessary.",
        ),
      ],
    },
    {
      id: "breach",
      heading: "9. If there is a breach",
      blocks: [
        para(
          "If a personal data breach affects you, we will notify you without delay and in any case within 72 hours of the reporting trigger, in plain language: what happened, what data was involved, what we are doing, and what you can do. We will also notify the Data Protection Board of India as required.",
        ),
      ],
    },
    {
      id: "children",
      heading: "10. Children",
      blocks: [
        para(
          "CRUX is not for anyone under 18. We do not knowingly process a child's personal data, and we do not undertake behavioural tracking or targeted advertising directed at children. If you believe a child has given us personal data, tell our Grievance Officer and we will delete it.",
        ),
      ],
    },
    {
      id: "information-about-third-parties",
      heading: "11. Information about third parties",
      blocks: [
        para(
          "CRUX publishes analysis of businesses and projects based on public records, including records that name individuals in their business or professional capacity. That processing is of publicly available information and is separate from the personal data you give us as a user. If you believe information published about you is inaccurate or wrongly attributed, use our ",
          link("dispute and correction process", "/dispute"),
          ".",
        ),
      ],
    },
    {
      id: "grievance-officer",
      heading: "12. Grievance Officer",
      blocks: [
        para(
          strong(GRIEVANCE_OFFICER_NAME),
          " · ",
          link(GRIEVANCE_EMAIL, `mailto:${GRIEVANCE_EMAIL}`),
          " · ComfHutt Technologies Private Limited, ",
          REGISTERED_ADDRESS_TEXT,
        ),
        para(
          "If we do not resolve your complaint to your satisfaction, you may complain to the ",
          strong("Data Protection Board of India"),
          ".",
        ),
      ],
    },
    {
      id: "changes",
      heading: "13. Changes",
      blocks: [
        para(
          "We will post any updated policy here with a new date, and give notice where changes are material.",
        ),
      ],
    },
  ],
};
