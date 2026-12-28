import { ANSWER_WORDS } from "./answer-words";
import { WISH_WORDS } from "./wish-words";

/**
 * EVERY word the chat and its project card say, in English.
 *
 * A second language is one more file: `export const gu: Words = { ... }`. The type makes it fail to compile while
 * anything is missing. How to write one:
 *  - A sentence with a figure or a name in it is a function with named values. Put them wherever the language needs them.
 *  - Figures, dates and money arrive already written out (0-9, ₹, commas). Never change them, and never add one.
 *  - Text that comes from a record or from the answering service is not here. It is passed in and shown as it is.
 *  - "CRUX", "GujRERA" and "RERA" keep their Latin letters.
 */

/** "in 5 minutes": how long until a question can be asked again. Null when the service did not say. */
export type Wait = { unit: "minute" | "hour"; count: number } | null;

const wait = (time: Wait): string => {
  if (!time) return "Try again shortly.";
  if (time.unit === "hour") return `Try again in about ${time.count} ${time.count === 1 ? "hour" : "hours"}.`;
  return time.count === 1 ? "Try again in a minute." : `Try again in ${time.count} minutes.`;
};
const and = (names: string[]) => names.join(" and ");

export const en = {
  /** The language itself, and the tag browsers and screen readers use for it. */
  language: {
    tag: "en", name: "English",
    choose: "Language",
    failed: "Could not change the language. Check your connection and try again.",
    /** After a link to a page that is in English only. Empty here. */
    onlyEnglish: "",
  },

  // ---------------------------------------------------------------- Written the same way everywhere
  /** How the register writes a few fixed values, for a reader in this language. Any other value is shown as filed. */
  register: {} as Record<string, string>,
  common: {
    askCrux: "Ask CRUX",
    /** What a screen reader hears for that button. `subject` is what it is about. */
    askCruxAbout: ({ subject }: { subject: string }) => `Ask CRUX about ${subject}`,
    tryAgain: "Try again",
    signIn: "Sign in",
    createAccount: "Create an account",
    dismiss: "Dismiss",
    undo: "Undo",
    remove: "Remove",
    notAvailable: "Not available",
    opensNewTab: "(opens in a new tab)",
    source: "Source",
    sources: "Sources",
    method: "How CRUX grades",
    preview: "From CRUX. Not a valuation.",
    noAdvice: "CRUX doesn’t tell you whether to buy. That decision is yours.",
    /** `items` in one line, as in "price, builder, area". */
    list: (items: string[]) => items.join(", "),
    /** A label and what it introduces, as in "Delivery: on its filed pace". */
    labelled: ({ label, text }: { label: string; text: string }) => `${label}: ${text}`,
  },

  // ---------------------------------------------------------------- Dates, figures and results
  format: {
    /** Short month names, January first. */
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"],
    date: ({ day, month, year }: { day: number; month: string; year: number }) => `${day} ${month} ${year}`,
    /** A carpet area. `to` is null when every home is the same size. */
    carpet: ({ from, to }: { from: string; to: string | null }) => `${to === null ? from : `${from}–${to}`} sq ft`,
    ofHundred: ({ score }: { score: number }) => `${score} of 100`,
  },
  result: {
    grade: ({ letter }: { letter: string }) => `Grade ${letter}`,
    gradeTrial: ({ letter }: { letter: string }) => `Grade ${letter}, test data`,
    /** The same in a narrow column: only the letter. */
    shortTrial: ({ letter }: { letter: string }) => `${letter}, test data`,
    letterGrade: "Letter grade",
    scorecard: "Scorecard",
    notGraded: "Not graded yet",
    notCovered: "Not in our records yet",
    hidden: "Temporarily unavailable",
    notLoaded: "Not loaded",
    gradedOn: ({ date }: { date: string }) => `Graded on ${date}`,
    recordsRead: ({ date }: { date: string }) => `Records read ${date}`,
  },
  trial: {
    note: "Test data, not a final grade.",
    canChange: "Test data, not a final grade. It can change.",
    /** Put before the headline of a check. */
    headline: ({ headline }: { headline: string }) => `Test figure, not final: ${headline}`,
    title: "Test data.",
    body: "This result, including any letter and any Land score, is a trial and not final. It can change.",
  },

  // ---------------------------------------------------------------- Browser tab titles
  page: {
    chatTitle: "Check a project",
    chatDescription: "Type a RERA-registered project, builder or area in Ahmedabad and read what its public records say, with the sources. Free, no sign-in.",
    keptTitle: "Your projects",
  },

  // ---------------------------------------------------------------- First screen of the chat
  home: {
    /** One of these greets each visit. Write ten: a place in this list is what is chosen. */
    lines: [
      "Which property are you checking?",
      "Which home is on your mind?",
      "Found a flat you like?",
      "Check it before you book it.",
      "Which project caught your eye?",
      "What does the record say?",
      "Planning a site visit?",
      "Got a project name?",
      "Who is building your home?",
      "Let’s read the records first.",
    ],
    boxLabel: "Type a project, builder or area",
    chips: {
      topGrade: "A top-graded tower",
      behindSchedule: "Past the RERA completion date",
      goodPrice: "A great price for the area",
      nearMetro: "Near a metro station",
    },
    noMatch: "No match in the Ahmedabad catalog so far. Keep typing, or send it as it is.",
    /** Read out by a screen reader while someone types. */
    matches: ({ count }: { count: number }) => `${count} matching projects.`,
    claimTitle: "Check what they told you.",
    claimBody: "Paste the builder’s or broker’s message.",
    startsTitle: "Or start with something CRUX noticed",
    free: "Free, no sign-in. CRUX reads stored GujRERA records for Ahmedabad.",
    down: "The project service is unavailable right now. Try again shortly; no grade has been guessed.",
    fixture: "Development fixture data.",
  },

  // ---------------------------------------------------------------- The question box
  box: {
    message: "Ask a question or type another project",
    messageShort: "Ask a question",
    /** The same two while typed questions are switched off. */
    search: "Type another project, builder or area",
    searchShort: "Type another project",
    aboutQuote: "Ask about this",
    askingAbout: "Asking about",
    quoteShortened: ({ count }: { count: number }) => `Shortened to the first ${count} characters.`,
    removeQuote: "Remove what you selected",
    editing: "Changing your last question. Its answer will be replaced.",
    stopEditing: "Stop changing it",
    send: "Send",
    stop: "Stop",
    limits: "CRUX is AI and can make mistakes. Not a valuation.",
    /** For words selected on a page. */
    selected: "the selected words",
    selectedHint: "Press Tab to ask CRUX about the selected words.",
  },
  effort: {
    title: "Effort",
    current: ({ level }: { level: string }) => `Effort: ${level}`,
    instant: { label: "Instant", about: "A short answer in a few lines" },
    medium: { label: "Medium", about: "The answer, the reasons and what to do next" },
    high: { label: "High", about: "A full investigation, with the questions and papers to ask for. Takes about two minutes" },
    /** Under a level that staff have switched off, in the place of what it does. */
    resting: "Resting for now",
    /** On the button while every level is switched off, and why under the list. */
    recordsOnly: "Records only",
    allResting: "All levels are resting for now. CRUX answers from the records only.",
    /** Under an answer that came with another level than the one asked for. Both are names of levels. */
    answeredWith: ({ used, off }: { used: string; off: string }) => `Answered with ${used}. ${off} is resting.`,
    /** Under the box while the whole chat is switched off. */
    chatResting: "The chat is resting for now. You can still type a project’s name and read its result.",
  },
  focus: {
    choose: "Choose a project",
    askingAbout: ({ project }: { project: string }) => `Asking about ${project}`,
    title: "Project in this chat",
    empty: "Type another project’s name to open it here.",
    switchTo: "Switch to",
    askAbout: "Ask about",
    compareWith: ({ project }: { project: string }) => `Compare ${project} with`,
    /** Sent as the reader's own question. */
    compareQuestion: ({ project, other }: { project: string; other: string }) => `Compare ${project} with ${other}`,
  },

  // ---------------------------------------------------------------- Around the conversation
  chat: {
    title: "CRUX chat",
    conversation: "Conversation",
    you: "You:",
    crux: "CRUX:",
    /** Heard before the words a question is about. */
    about: "About:",
    whatYouWereTold: "What you were told",
    jump: "Jump to latest",
    suggested: "Suggested questions",
    questionsAbout: ({ project }: { project: string }) => `Questions about ${project}`,
    whereToStart: "Where to start",
    compareWith: ({ project }: { project: string }) => `Compare with ${project}`,
    nudge: ({ count }: { count: number }) => `You’ve checked ${count} projects.`,
    nudgeSignIn: "Sign in to compare them",
    openProject: ({ project }: { project: string }) => `Open ${project}`,
    /** Stands in for a name that is not known yet. */
    projectNumber: ({ id }: { id: string }) => `Project ${id}`,
  },
  /** One line a screen reader hears when a reply arrives. */
  announce: {
    finding: ({ project }: { project: string }) => `Finding the stored checks for ${project}.`,
    reading: ({ project }: { project: string }) => `Reading the stored checks for ${project}.`,
    result: ({ project, result }: { project: string; result: string }) => `${project}: ${result}.`,
    searching: "Searching.",
    choose: ({ count }: { count: number }) => `${count} projects found. Choose one.`,
    noMatch: ({ query }: { query: string }) => `${query} is not in the catalog yet.`,
    unreachable: "The project service is unavailable right now.",
    stopped: "Stopped.",
    pointer: "Typed questions can’t be answered yet.",
    finished: "Answer finished.",
    points: ({ lead, count }: { lead: string; count: number }) => `${lead} ${count} points follow.`,
  },

  // ---------------------------------------------------------------- An answer
  answer: {
    asking: "Asking CRUX",
    takingLonger: ({ step }: { step: string }) => `${step}. This is taking longer than usual`,
    /** On the deepest level, where a wait is no fault. */
    fullAnswer: ({ step }: { step: string }) => `${step}. High takes about two minutes`,
    /** The same after two minutes. */
    longerStill: ({ step }: { step: string }) => `${step}. This one needs a little longer than two minutes`,
    stillWriting: "Still writing",
    lookedAt: ({ count }: { count: number }) => `Looked at ${count} ${count === 1 ? "record" : "records"}`,
    whatItDid: "What CRUX did",
    recordsUsed: "Records used in this answer",
    ...ANSWER_WORDS.en,
    webSeen: ({ date }: { date: string }) => `Seen on ${date}.`,
    stopped: "Stopped here.",
    stoppedEarly: "Stopped before an answer arrived.",
    unavailable: "CRUX could not give a checked answer to this just now.",
    nothing: "CRUX has nothing on record that answers this.",
    partMissing: "Part of this answer could not be shown. Try again to get all of it.",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Could not copy. Select the text instead",
    edit: "Edit question",
    askNext: "Ask next",
    /** Followed by limit.returns. */
    noneLeft: "No free questions left today.",
    freeLeft: ({ count }: { count: number }) => `${count} free ${count === 1 ? "question" : "questions"} left today.`,
    /** Under a suggested question. */
    uses: ({ count }: { count: number }) => `Uses ${count} free ${count === 1 ? "question" : "questions"}`,
    meanwhile: "Meanwhile, from the stored record",
    readyNow: "These answers are ready now:",
    lookUp: ({ query }: { query: string }) => `Look up “${query}” as a project`,
    outdated: "This answer is from before the grade was updated. Ask again for the present one.",
  },
  /** The text of an answer when it is copied. */
  copied: {
    general: ({ text }: { text: string }) => `${text} (general information)`,
    view: ({ text }: { text: string }) => `${text} (CRUX’s reading, not a record)`,
    told: ({ said }: { said: string }) => `You were told: ${said}`,
    filed: ({ filed, source }: { filed: string | null; source: string | null }) => `The filing says: ${filed ?? "not in our records"}${source ? ` (${source})` : ""}`,
    sources: ({ sources }: { sources: string }) => `Sources: ${sources}`,
  },
  /** Said when an answer could not be given or finished. `wait` is when to try again. */
  failure: {
    off: "Typed questions are not available right now.",
    limited: (time: Wait) => `That was a lot of questions in a short time. ${wait(time)}`,
    daily: "You have used today’s free questions.",
    busy: (time: Wait) => `CRUX is answering as many people as it can right now. ${wait(time)}`,
    offline: "You are offline. Your question is still here; try again when you are connected.",
    network: "CRUX could not be reached. Check your connection and try again.",
    dropped: "The connection was cut before an answer arrived.",
    droppedPart: "The answer was cut off here. What had arrived is kept above.",
    slow: "This took too long, so CRUX stopped waiting.",
    slowPart: "The rest took too long, so CRUX stopped waiting. What had arrived is kept above.",
    refused: "CRUX could not read that question. Try shorter or simpler words.",
  },
  /** The page that shows how many questions are left. Every number in it comes from the service. The number stands before `today` and `month`. */
  usage: {
    title: "Your questions",
    today: ({ count }: { count: number }) => `${count === 1 ? "question" : "questions"} left today`,
    perDay: ({ count }: { count: number }) => `Out of ${count} a day.`,
    month: ({ count }: { count: number }) => `High ${count === 1 ? "question" : "questions"} left this month`,
    perMonth: ({ count }: { count: number }) => `Out of ${count} a month.`,
    monthReturns: ({ date }: { date: string }) => `They come back on ${date}.`,
    /** `high` is how many questions one High answer takes. */
    rule: ({ high }: { high: number }) => `Only an answer the AI writes counts as a question${high > 1 ? `, and with High it counts as ${high}` : ""}. Answers straight from the records are always free.`,
    forAccount: "High is counted for your account, on every device.",
    reading: "Reading your count",
    away: "CRUX could not read your count just now. You can still ask.",
    monthAway: "Your High questions for this month could not be read just now. You can still use High.",
    highSignIn: "High is for people who are signed in.",
    highResting: "High is resting for now.",
    /** In the list of levels. */
    noneThisMonth: ({ date }: { date: string }) => `None left this month. Back on ${date}`,
    signInToUse: "Sign in to use it",
    leftThisMonth: ({ count }: { count: number }) => `${count} left this month`,
    /** Under the box, to someone who had chosen High. `level` is the name of the level used instead. */
    moved: ({ level, date }: { level: string; date: string }) => `No High questions left until ${date}. ${level} is chosen.`,
    movedSignIn: ({ level }: { level: string }) => `High is for people who are signed in. ${level} is chosen for now.`,
  },
  limit: {
    label: "Free questions for today",
    /** Only when the person used up their own, and the service gave no words for it. */
    title: "You have used today’s free questions.",
    /** The same when it was not their doing. */
    titleOthers: "AI answers are paused for now.",
    perDay: ({ count }: { count: number }) => `You get ${count} free AI questions a day.`,
    stillFree: "Every grade, all seven checks and the places to start are still free, with no limit and no sign-in.",
    ready: "Ready answers, also free",
    readyFor: ({ project }: { project: string }) => `Ready answers for ${project}, also free`,
    /** `clock` is null at midnight. */
    returns: ({ clock, date }: { clock: string | null; date: string }) => (clock ? `Free questions return at ${clock} on ${date}, India time.` : "Free questions return at midnight, India time."),
    pack: ({ questions, price }: { questions: string; price: string }) => `If you need more before then: ${questions} questions for ${price}. One payment. It never renews by itself.`,
    buy: ({ questions }: { questions: string }) => `Buy ${questions} questions`,
    sample: "Sample price, invented.",
  },

  // ---------------------------------------------------------------- Finding a project
  find: {
    listLabel: "Matching projects",
    /** Tells apart two projects with one name. */
    recordNumber: ({ id }: { id: string }) => `record ${id}`,
    looking: ({ query }: { query: string }) => `Looking for ${query}…`,
    finding: ({ project }: { project: string }) => `Finding the stored checks for ${project}…`,
    notExact: ({ query }: { query: string }) => `Nothing matches “${query}” exactly. Did you mean one of these?`,
    tooMany: ({ count, query }: { count: number; query: string }) => `More than ${count} projects match “${query}”. These are the closest. Add the builder or area to narrow it down.`,
    which: ({ count, query }: { count: number; query: string }) => `${count} projects match “${query}”. Which one?`,
    noMatch: ({ query }: { query: string }) => `“${query}” is not in the Ahmedabad catalog yet, so there is no grade to show. Check the spelling, or try the builder or area.`,
    noMatchNotify: "Leave your email if you want to hear when more projects are added. This does not start a new grading request.",
    unreachable: ({ query }: { query: string }) => `The project service is unavailable right now, so CRUX can’t look up “${query}”. No grade has been guessed.`,
    stopped: "Stopped. Nothing was graded.",
    pointerWithProject: "Typed questions can’t be answered yet. Tap one of the questions below, or type another project name.",
    pointer: "Typed questions can’t be answered yet. Type a project, builder or area to see what its records say.",
    uncoveredTitle: "Not in our records yet",
    uncovered: "This project is not in our records yet. Leave your email if you want a notification when this project is available.",
    hiddenTitle: "Temporarily unavailable",
    hidden: "This project is temporarily unavailable while we review its records. You can type another project below.",
    failedTitle: ({ project }: { project: string }) => `We couldn’t open ${project}`,
    failed: "The project service is unavailable right now. Nothing has been graded or guessed.",
    updated: "This grade was updated.",
    reload: "Reload",
    offlineCopy: "Offline mode: showing the bundled booth copy.",
  },

  // ---------------------------------------------------------------- Where to start on a project
  starts: {
    title: "Where to start",
    lead: "What stands out in this record, and what to ask about it.",
    needLabel: "What is this home for?",
    needs: { living: "Living there", renting: "Renting it out", investing: "Investing", booking_soon: "About to book" },
    /** Stands before the name of the check or project it is about, after a comma. */
    tones: { look_closer: "Worth a closer look", reassuring: "Reassuring" },
    forBuilder: "Question for the builder",
  },

  // ---------------------------------------------------------------- Check what they told you
  claims: {
    title: "Check what they told you",
    lead: "Paste a message from the builder or broker. CRUX puts each claim beside what the official filing says.",
    whichProject: "Which project is it about?",
    textLabel: "What you were told",
    example: "e.g. “Possession by December 2026, all permissions in place, 80% booked.”",
    submit: "Check against the filing",
    privacy: "CRUX does not store this text. Leave out names and phone numbers.",
    full: ({ count }: { count: number }) => `This box holds ${count} characters; check the rest separately.`,
    /** What each comparison found. Never a word about whether someone was honest. */
    results: {
      matches: "Same as the filing",
      differs: "Different from the filing",
      partly_checked: "Only partly checked",
      not_on_record: "Not in our records",
      cannot_check: "Cannot be checked",
    },
    told: "You were told",
    filed: "The filing says",
    opinion: "This is an opinion or a promise, not something a filing holds.",
    noRecord: "We hold no record of this.",
    asOf: ({ date }: { date: string }) => `as of ${date}`,
    visitLabel: "Questions for the site visit",
    visitTitle: "Take these to the site visit",
    copyQuestions: "Copy these questions",
    caution: "A filing can be out of date or wrong as well, so its date is shown. A difference is a reason to ask, nothing more.",
  },

  // ---------------------------------------------------------------- The four ready questions and their answers
  questions: {
    why: "Why this grade?",
    on_time: "Is it on time?",
    missing: "What is missing?",
    ask_builder: "What should I ask the builder?",
  },
  ready: {
    records: "GujRERA public records",
    recordsRead: ({ date }: { date: string }) => `records read ${date}`,
    storedGrade: "CRUX stored grade",
    gradedOn: ({ date }: { date: string }) => `graded on ${date}`,
    asOf: ({ date }: { date: string }) => `as of ${date}`,
    priceAsOf: ({ date }: { date: string }) => `price as of ${date}`,
    noDate: "date not given",
    checkScore: ({ check, score }: { check: string; score: number }) => `${check}, ${score} of 100`,
    checkPartly: ({ check }: { check: string }) => `${check}, partly checked`,
    notScored: "Not scored",
    notScoredBecause: ({ reason }: { reason: string }) => `Not scored. ${reason}`,
    checkComing: "This check is not available yet.",
    checkTooLittle: "The available records were not enough to assess it.",
    hasGrade: ({ project, letter }: { project: string; letter: string }) => `${project} has a stored grade of ${letter}.`,
    hasScorecard: ({ project, scored }: { project: string; scored: number }) => `${project} has a Scorecard, not a letter: ${scored} of 7 checks are scored.`,
    /** `reason` is a full sentence. */
    hasNoGrade: ({ project, reason }: { project: string; reason: string }) => `${project} has no grade yet. ${reason}`,
    noReason: "The stored record gives no reason.",
    completionUnknown: ({ project }: { project: string }) => `The RERA completion date for ${project} isn’t in the records CRUX reads, so CRUX can’t say.`,
    completionMonthsAway: ({ project, date, graded, months }: { project: string; date: string; graded: string; months: number }) => `The RERA completion date on record for ${project} is ${date}. When CRUX graded it on ${graded}, that date was ${months} ${months === 1 ? "month" : "months"} away.`,
    completionMonthsPast: ({ project, date, graded, months }: { project: string; date: string; graded: string; months: number }) => `The RERA completion date on record for ${project} is ${date}. When CRUX graded it on ${graded}, that date was ${months} ${months === 1 ? "month" : "months"} past.`,
    completionNow: ({ project, date, graded }: { project: string; date: string; graded: string }) => `The RERA completion date on record for ${project} is ${date}. When CRUX graded it on ${graded}, that date was about due.`,
    completionPassed: ({ project, date, graded }: { project: string; date: string; graded: string }) => `The RERA completion date on record for ${project} is ${date}. When CRUX graded it on ${graded}, that date had already passed.`,
    completionAhead: ({ project, date, graded }: { project: string; date: string; graded: string }) => `The RERA completion date on record for ${project} is ${date}. When CRUX graded it on ${graded}, that date had not passed yet.`,
    status: "GujRERA status",
    statusUnknown: "This isn’t in the records CRUX reads.",
    notOnRecord: "Not on the stored record",
    /** Details a buyer would expect that the record does not hold, as they stand inside a list. */
    absent: {
      registration: "GujRERA registration number",
      builder: "builder name",
      completion: "RERA completion date",
      units: "total units",
      booked: "booked units",
      carpet: "carpet-area range",
      price: "recent price",
    },
    gaps: ({ project }: { project: string }) => `These are the gaps in the stored record for ${project}. A gap means CRUX has not seen it, not that something is wrong.`,
    noGaps: ({ project }: { project: string }) => `No evidence gaps were listed in the stored record for ${project}.`,
    possession: "Possession date",
    possessionAsk: ({ date }: { date: string }) => `GujRERA shows ${date}. Ask what date the agreement will carry, and the reason for any difference.`,
    /** `finding` is a full sentence from the record. */
    warningAsk: ({ finding }: { finding: string }) => `The record says: ${finding} Ask the builder to explain this and show the paper behind it.`,
    price: "Price",
    priceAsk: ({ price }: { price: string }) => `The filings work out to about ${price} per sq ft of carpet area. Ask for the full cost sheet and what explains any difference.`,
    /** For each check that could not be scored: the paper that would help. */
    couldNotScore: {
      L: "CRUX could not score this. Ask for the title report and a written list of any pending cases.",
      D: "CRUX could not score this. Ask for the current construction stage and possession date in writing.",
      B: "CRUX could not score this. Ask for a list of the builder’s finished projects with their RERA numbers and completion dates.",
      C: "CRUX could not score this. Ask for the latest quarterly filing and the approval papers.",
      P: "CRUX could not score this. Ask for the full cost sheet, with every charge listed.",
      Z: "CRUX could not score this. Ask for the approved plan and the zoning certificate.",
    },
    builderLead: ({ project }: { project: string }) => `These questions come from what the stored record for ${project} shows and what it leaves out.`,
    builderNothing: ({ project }: { project: string }) => `The stored record for ${project} raises no specific question.`,
  },

  // ---------------------------------------------------------------- Sidebar and header
  menu: {
    sidebar: "Sidebar",
    menu: "Menu",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    openSidebar: "Open sidebar",
    closeSidebar: "Close sidebar",
    yourChecks: "Your checks",
    newCheck: "New check",
    thisVisit: "This visit",
    visitEmpty: "Projects you check appear here until you close this tab.",
    saved: "Saved",
    compare: "Compare",
    checklist: "My checklist",
    signOut: "Sign out",
    signingOut: "Signing out…",
    signOutFailed: "Could not sign out. Try again",
    signInWhy: "Sign in to save projects, compare them, keep a checklist and find your chats again. Grades stay free without it, but chats are not saved.",
    about: "About CRUX",
    links: {
      home: "CRUX home page",
      limits: "Clear Limits",
      dispute: "Dispute a grade",
      terms: "Terms of Use",
      privacy: "Privacy Policy",
      contact: "Contact",
    },
  },

  // ---------------------------------------------------------------- Save, compare, checklist
  tools: {
    group: ({ project }: { project: string }) => `Keep ${project}`,
    save: "Save",
    saved: "Saved",
    compare: "Compare",
    checklist: "Checklist",
    /** `progress` is one of `progress` below, such as "2 of 6 done". */
    checklistWith: ({ progress }: { progress: string }) => `Checklist, ${progress}`,
    keepChecklist: "Keep as a checklist",
  },
  progress: {
    done: ({ done, total }: { done: number; total: number }) => `${done} of ${total} done`,
    asked: ({ done, total }: { done: number; total: number }) => `${done} of ${total} asked`,
    received: ({ done, total }: { done: number; total: number }) => `${done} of ${total} received`,
  },
  signIn: {
    toSave: ({ projects }: { projects: string[] }) => `Sign in to save ${and(projects)}`,
    toChecklist: ({ projects }: { projects: string[] }) => `Sign in to keep a checklist for ${and(projects)}`,
    toCompare: ({ projects }: { projects: string[] }) => (projects.length > 1 ? `Sign in to compare ${and(projects)}` : `Sign in to compare ${and(projects)} with other projects`),
    comeBack: "You’ll come straight back here with it done.",
    device: "It is kept in your account, so you can see it on any phone or computer where you sign in. Grades, risks and sources stay free without signing in.",
    notNow: "Not now",
    google: "Continue with Google",
  },
  notice: {
    saved: ({ project }: { project: string }) => `Saved ${project} on this device. It will be sent to your account.`,
    savedAccount: ({ project }: { project: string }) => `Saved ${project} to your account.`,
    seeSaved: "See saved",
    removed: ({ project }: { project: string }) => `Removed ${project}.`,
    checklistDeleted: ({ project }: { project: string }) => `Deleted the checklist for ${project}.`,
    removedGone: "Removed.",
    checklistRestored: ({ project }: { project: string }) => `The checklist for ${project} was changed on another device, so it was not deleted.`,
    notKept: "This could not be kept. This browser may be blocking storage, or its space is full.",
  },
  kept: {
    inAccount: "Saved to your account. You can see it on any phone or computer where you sign in.",
    sending: "On this device. Being sent to your account now.",
    waiting: "On this device for now. It will be sent to your account when the connection works again.",
    stale: "Your account could not be reached just now. This is the copy on this device.",
    reading: "Reading your account…",
    tabOnly: "This browser blocks storage, so your last changes are only in this tab until they reach your account.",
    refused: ({ count }: { count: number }) => (count === 1 ? "One thing could not be saved to your account and is on this device only." : `${count} things could not be saved to your account and are on this device only.`),
    goneNow: "This project is not available now.",
    leaveTitle: "Not everything is in your account yet",
    leaveBody: ({ count }: { count: number }) => `Signing out removes your list from this device. ${count === 1 ? "One change has" : `${count} changes have`} not reached your account and would be lost.`,
    leaveStay: "Stay signed in",
    leaveAnyway: "Sign out and lose it",
    checking: "Checking whether you’re signed in…",
    signedOut: "It is kept in your account, so you can see it on any phone or computer where you sign in. Checking a project, its risks and its sources never needs an account.",
    checkProject: "Check a project",
    absent: "Not in our records at the moment.",
    absentForNow: "Temporarily unavailable while we review its records.",
    loadFailed: ({ project }: { project: string }) => `${project} could not be loaded. Nothing has been guessed.`,

    savedTitle: "Saved projects",
    savedSignIn: "Sign in to keep a shortlist of the projects you are considering.",
    savedEmpty: "Nothing saved yet. Check a project, then tap Save under its grade.",
    removeProject: ({ project }: { project: string }) => `Remove ${project}`,
    /** What a screen reader hears for the checklist button. `button` is the text on it. */
    checklistFor: ({ button, project }: { button: string; project: string }) => `${button} for ${project}`,
    compareProjects: "Compare projects",

    compareTitle: "Compare",
    compareSignIn: "Sign in to put up to 3 projects side by side across the seven checks.",
    compareLead: "“Not scored” means CRUX has not seen enough to judge, not that something is wrong. CRUX doesn’t pick a winner.",
    compareEmpty: "Nothing to compare yet. Check a project, then tap Compare under its grade.",
    compareChoose: "Projects to compare",
    compareFull: ({ count }: { count: number }) => `${count} chosen. Tap one to take it out.`,
    compareOneMore: "Save one more project to see them side by side.",
    compareChosen: ({ count, max }: { count: number; max: number }) => `${count} of ${max} chosen.`,
    compareCaption: ({ projects }: { projects: string }) => `The seven checks for ${projects}`,
    compareCheck: "Check",
    compareSource: "Source: GujRERA public records and the other sources named in each grade. Open a project to read them. Not a valuation.",
    /** One cell of the table, put beside a question. */
    compareCell: ({ row, project, value }: { row: string; project: string; value: string }) => `${row} for ${project}: ${value}`,
    rows: {
      result: "Result",
      count: "Checks scored",
      countValue: ({ scored }: { scored: number }) => `${scored} of 7`,
      completion: "RERA completion date",
      completionMissing: "Not in the record",
      graded: "Graded on",
      checked: "Records read",
    },

    checklistTitle: "My checklist",
    checklistSignIn: "Sign in to tick off the questions and papers for each project, with your own notes.",
    checklistEmpty: "No checklist yet. Check a project, then tap Checklist under its grade.",
    checklistChoose: "Choose a checklist",
    checklistAsk: "Ask the builder",
    checklistPapers: "Papers and details to get",
    checklistReading: ({ project }: { project: string }) => `Reading the stored record for ${project}…`,
    checklistNothing: "The stored record raises no specific question for the builder.",
    checklistStale: "The latest record could not be loaded.",
    checklistAsOf: ({ date }: { date: string }) => `This is the list as it was on ${date}.`,
    checklistFoot: "Built from what the stored record shows and leaves out. The sources are in the grade. What a builder tells you here does not change the grade.",
    openGrade: "Open the grade",
    deleteChecklist: "Delete this checklist",
    addNote: "Add a note",
    addNoteFor: ({ item }: { item: string }) => `Add a note for ${item}`,
    noteFor: ({ item }: { item: string }) => `Note for ${item}`,
    notePlaceholder: "What did they say?",
    question: "Question",
    /** `finding` is a full sentence from the record. */
    paperAsk: ({ finding }: { finding: string }) => `The record says: ${finding} Ask for the paper that shows it.`,
    detailAsk: "This isn’t in the records CRUX reads. Ask the builder for it in writing.",
  },

  // ---------------------------------------------------------------- The project card
  checks: {
    L: "Legal record", D: "Construction and delivery", B: "Builder track record", C: "Paperwork and filings",
    X: "Neighbourhood", P: "Price", Z: "Land potential",
  },
  card: {
    chip: "CRUX grade",
    notValuation: "Not a valuation",
    noIdentity: "Project identity in the public record",
    scorecard: ({ scored }: { scored: number }) => `Scorecard, ${scored} of 7 checks`,
    gradeUnavailable: "Grade unavailable",
    /** How complete the result is. */
    level: { full: "full result", provisional: "provisional result", partial: "partial result" },
    askGrade: ({ letter, project }: { letter: string; project: string }) => `CRUX Grade ${letter} for ${project}`,
    askScorecard: ({ scored, project }: { scored: number; project: string }) => `Scorecard, ${scored} of 7 checks, for ${project}`,
    safety: "Safety",
    worth: "Worth",
    notAssessed: "Not assessed",
    askPillar: ({ pillar, score }: { pillar: string; score: number }) => `${pillar}, ${score} of 100`,
    askPillarNone: ({ pillar }: { pillar: string }) => `${pillar}, not assessed`,
    checksScored: ({ count }: { count: number }) => `${count} ${count === 1 ? "check" : "checks"} scored`,
    confidence: {
      none: "Confidence not available",
      low: "Lower evidence confidence",
      medium: "Medium evidence confidence",
      high: "Higher evidence confidence",
      about: "Confidence describes how much supporting evidence was available. It is not a probability that this result is correct.",
    },

    factsTitle: "Property facts",
    factsSource: "Source: GujRERA public records",
    projectName: "Project name",
    builder: "Builder",
    area: "Area and district",
    location: "Location",
    registration: "GujRERA registration",
    openRecord: "Open GujRERA record",
    projectType: "Project type",
    status: "GujRERA status",
    completion: "RERA completion date",
    monthsLeft: ({ months, graded }: { months: number; graded: string }) => `${months} months left on ${graded}`,
    /** The registration number can end in another date than GujRERA’s date field. */
    otherDate: ({ date }: { date: string }) => `The registration number carries ${date}. Ask which date binds the builder.`,
    shopsCounted: "Shops and flats counted together",
    carpetByType: "Average of each unit type, shops included",
    monthsPast: ({ months }: { months: number }) => `${months} months past the RERA completion date`,
    dueNow: "Around the RERA completion date",
    units: "Units and booked share",
    /** `booked` and `total` are figures, or "Not available". `percent` is null when it is not known. */
    unitsBooked: ({ booked, total, percent }: { booked: string; total: string; percent: number | null }) => `${booked} booked of ${total} units${percent === null ? "" : ` (${percent}% booked)`}`,
    carpet: "Average carpet area per unit",
    price: "Recorded price",
    pricePerSqft: ({ price }: { price: string }) => `${price}/sq ft carpet`,
    /** `homes` is true when the price leaves the shops of a mixed project out. */
    priceUnbooked: ({ date, homes }: { date: string; homes: boolean }) => `Average for unsold ${homes ? "homes" : "units"}, worked out from the filing of ${date}`,
    priceBooked: ({ date, homes }: { date: string; homes: boolean }) => `Average for booked ${homes ? "homes" : "units"}, worked out from the filing of ${date}`,
    /** Said after the line above when a project has both homes and shops and the price leaves one kind out. */
    priceHomesOnly: "Homes only, shops left out",
    priceShopsOnly: "Shops and offices only, homes left out",

    nearbyTitle: "Nearby essentials",
    shops: "Shops",
    schools: "Schools",
    hospitals: "Hospitals",
    metro: "Nearest metro",
    minutes: ({ minutes }: { minutes: number }) => `${minutes} min`,
    mapDate: ({ date }: { date: string }) => `Map data as of ${date}`,

    checksTitle: "The seven checks",
    checksLead: "Tap a check to read its reason, evidence confidence and sources.",
    state: { scored: "Scored", coming_soon: "Coming soon", not_assessed: "Not assessed" },
    checkLabel: ({ code, check, state }: { code: string; check: string; state: string }) => `${code} ${check}: ${state}`,
    why: "Why this result",
    dataAsOf: ({ date }: { date: string }) => `Data as of ${date}`,
    noSources: "No source links were included for this check.",

    gapsTitle: "What we couldn’t check yet and why",
    noGaps: "No additional evidence gaps were listed in this record.",
    partly: ({ check }: { check: string }) => `${check}, scored but not fully checked:`,
    searched: ({ check }: { check: string }) => `${check}, where we searched:`,
    readDisclaimer: "Read the disclaimer",
    methodVersion: ({ version, hash }: { version: string; hash: string }) => `Method ${version}, ${hash}`,

    notesTitle: "Printed on the approved plans",
    papersTitle: "Papers that could improve this grade",
    papersLead: "CRUX does not have these yet. Ask the builder for a copy.",
    couldHelp: ({ checks }: { checks: string }) => `Could help: ${checks}`,

    notGradedLabel: "Project not graded yet",
    notGradedTitle: "Not graded yet",
    notGradedReason: "We don’t have enough verified records to publish a useful grade for this project yet.",
    /** The checks a letter still waits for are listed under this line. */
    waitsFor: ({ scored, waiting }: { scored: number; waiting: number }) => `${scored} of 7 checks are scored. A letter waits for ${waiting === 1 ? "this one" : "these"}:`,
    identityUnavailable: "Project identity unavailable",
    scoredSoFar: "Checks scored so far",
    scoredSoFarLead: "Single checks, not a grade. Tap one to read its reason, evidence confidence and sources.",
    keepTitle: "Keep this project on your list",
    keepLead: "Save a notify request and we’ll keep your email private.",
  },
  /** The checks being read out one by one, each time a project is opened. */
  steps: {
    scored: ({ scored, total }: { scored: number; total: number }) => `${scored} of ${total} checks scored`,
    hide: "Hide checks",
    review: "Review checks",
    status: { ok: "OK", warn: "Warning", missing: "Missing" },
  },
  share: {
    label: "Share this result",
    /** Sent with the link. */
    text: "From stored public records. Not a valuation.",
    textFor: ({ project }: { project: string }) => `See what CRUX found for ${project}`,
    thisProject: "this project",
    title: "CRUX",
    whatsapp: "WhatsApp",
    share: "Share",
    copy: "Copy link",
    copied: "Link copied.",
    copyFailed: ({ url }: { url: string }) => `Couldn’t copy automatically. Copy this link: ${url}`,
    shared: "Shared.",
    cancelled: "Share cancelled.",
  },
  notify: {
    email: "Email address",
    consent: "I consent to CRUX storing my email privately for this notify request. It won’t be shared or exported.",
    submit: "Save notify request",
    submitting: "Saving request…",
    saved: "Thanks — your notify request is saved.",
    badEmail: "Enter a valid email address.",
    needConsent: "Please consent to private email storage so we can save your request.",
    failed: "We couldn’t save your request. Please try again.",
  },
  feedback: {
    open: "Feedback",
    private: "Private feedback",
    title: "How was CRUX?",
    thanks: "Thank you",
    close: "Close feedback",
    saved: "Your feedback is saved. It helps us improve CRUX.",
    done: "Done",
    choose: "Choose one reaction",
    useful: "Useful",
    confusing: "Confusing",
    wrong: "Looks wrong",
    detail: "Add detail (optional)",
    detailPlaceholder: "What should we look at?",
    email: "Email (optional)",
    consent: "I consent to CRUX storing this email privately with my feedback. It won’t be shared or exported.",
    submit: "Send feedback",
    submitting: "Sending feedback…",
    chooseFirst: "Choose a reaction first.",
    badEmail: "Enter a valid email address or leave the email field empty.",
    needConsent: "Please consent to private email storage, or remove your email.",
    failed: "We couldn’t send your feedback. Please try again.",
  },

  // ---------------------------------------------------------------- What someone comes back to: the signed-in home, reports, settings
  mine: {
    continueWith: ({ project }: { project: string }) => `Continue with ${project}`,
    nextStep: "Next step",
    askBuilder: ({ question }: { question: string }) => `Ask the builder: ${question}`,
    forget: "Forget this",
    forgotten: "Your last visits are removed from this device.",
    since: ({ date }: { date: string }) => `Since your visit on ${date}`,
    /** `date` is the day of the earlier visit, `read` the day CRUX last read the records. */
    noChange: ({ date, read }: { date: string; read: string }) => `Nothing has changed since your visit on ${date}. Records read ${read}.`,
    /** One line of what changed. `from` and `to` are finished words, such as "70%" and "73%". */
    change: ({ label, from, to }: { label: string; from: string; to: string }) => `${label}: ${from}, now ${to}`,
    grade: "Grade",
    gradeGone: "There is no letter grade for it at the moment.",
    workDone: "Built, as the builder filed",
    unsoldPrice: "Price, unsold units",
    unsoldHomesPrice: "Price, unsold homes",
    percent: ({ value }: { value: number }) => `${value}%`,
    notInRecord: "Not in the record",
    changed: "What changed",
    shortlist: "Your shortlist",
    seeAll: ({ count }: { count: number }) => `See all ${count} saved`,
    seeSaved: "See saved projects",
    toAsk: "Still to ask",
    openQuestions: ({ count }: { count: number }) => (count === 0 ? "Nothing left" : `${count} ${count === 1 ? "question" : "questions"}`),
    moreQuestions: ({ count, project }: { count: number; project: string }) => `${count} more for ${project}`,
    openList: ({ project }: { project: string }) => `Open the checklist for ${project}`,

    reports: "Reports",
    reportsSignIn: "Sign in to see your reports.",
    reportsLead: "A project’s full report is its grade page: the seven checks, each with its reason and source. Open a saved project to read it.",
    older: "Older results",
    olderLead: "Results you got before CRUX changed how it grades. They stay here with their dates. Do not compare them with a grade from today.",
    olderMethod: "older method",
    olderNone: "You have no older results.",
    olderInvite: "Check a project to see what its records show today.",
    olderLatest: ({ count }: { count: number }) => `Your latest ${count} results are listed.`,
    olderLoading: "Reading your older results…",
    olderFailed: "Your older results could not be loaded. They have not been deleted.",
    olderNoGrade: "No grade was given",
    olderGrade: ({ letter }: { letter: string }) => `Grade ${letter}`,
    olderScore: ({ score }: { score: number }) => `${score} of 100`,
    olderOn: ({ date }: { date: string }) => `Result from ${date}`,
    olderMissing: "This result is not in your account, or it is no longer listed.",
    olderNote: "This was made with an older method and other checks. The grade CRUX gives today can be different.",
    olderSearch: "Look for this project now",
    backToReports: "All reports",
    unnamed: "Address not recorded",

    settings: "Settings",
    settingsSignIn: "Sign in to see your account.",
    account: "Account",
    name: "Name",
    email: "Email",
    accountLoading: "Reading your account…",
    accountFailed: "Your account details could not be loaded.",
    manage: "Change password or sign-in details",
    forgetVisits: "Forget my last visits",
    keeps: "What CRUX keeps",
    keepsBody: "What CRUX keeps about you, why, and for how long, is in the privacy policy.",
    eraseBody: "The address for having your personal data erased is on the contact page.",
  },

  /** Chats kept in the account. */
  chats: {
    title: "Your chats",
    signIn: "Sign in to open your chats.",
    days: { today: "Today", yesterday: "Yesterday", earlier: "Earlier" },
    empty: "Your chats will be listed here. Chats from before you signed in are not added.",
    off: "New chats are not being saved. You can change this in Settings.",
    unnamed: "Chat without a name",
    older: "Show older chats",
    olderFailed: "Older chats could not be loaded. Please try again.",
    options: ({ title }: { title: string }) => `Rename or delete: ${title}`,
    optionsShort: "Rename or delete",
    name: "Name",
    saveName: "Save name",
    remove: "Delete chat",
    removeTitle: "Delete this chat?",
    removeBody: "It is deleted from your account, on every device, with anything CRUX noted from it. It cannot be brought back.",
    /** A deletion can stop half way, so nothing is said about what is left. */
    removeFailed: "That did not work. Please try again.",
    removeYes: "Delete",
    keep: "Keep it",
    removed: "The chat is deleted.",
    failed: "That did not work, and nothing has changed. Please try again.",
    opening: "Opening your chat…",
    opened: "Your chat is open.",
    openFailed: "This chat could not be loaded. It has not been deleted.",
    gone: "This chat is not in your account, or it has been deleted.",
    on: ({ date }: { date: string }) => `Answered on ${date}`,
    since: ({ project }: { project: string }) => `${project} has been graded again since. This is the answer as it was then.`,
    /** For what the page writes itself: always from the record as it is now. */
    again: ({ date }: { date: string }) => `You first saw this on ${date}. It is shown from the record as it is now.`,
    againChanged: ({ date }: { date: string }) => `You first saw this on ${date}. The record has changed since, and this shows it as it is now.`,
    hidden: "This answer is not shown, because its project is not published right now.",
    changed: "The record as it is now does not have this answer.",
    unread: "The record could not be read just now. Open the chat again to see this answer.",
    notSaved: "This answer could not be saved in your chats.",
    full: "This answer is not in your chats, because there is no room for another chat. Delete one you no longer need.",
    long: "This answer is not in your chats, because this chat is full.",
    /** Beside the box for a message from a builder or broker. */
    pasted: "Saved in your chats. CRUX may learn from messages like this, with names and numbers removed.",
    pastedUnknown: "Leave out names and phone numbers.",
    setting: "Save my chats",
    settingBody: "Your questions, the messages you paste and the answers are kept in your account, so you can open them on any device.",
    settingOff: "Chats you saved before stay until you delete them.",
    removeAll: "Delete all my chats",
    removeAllTitle: "Delete all your chats?",
    removeAllBody: "They are deleted from your account, on every device, with everything CRUX noted from them. They cannot be brought back.",
    removedAll: "All your chats are deleted.",
  },

  // ---------------------------------------------------------------- What someone tells CRUX about themselves
  about: {
    title: "What CRUX knows about you",
    place: ({ at, of }: { at: number; of: number }) => `Question ${at} of ${of}`,
    skipAll: "Skip all",
    skipRest: "Skip the rest",
    skip: "Skip",
    back: "Back",
    next: "Next",
    done: "Done",
    close: "Close",
    lead: "Five taps, about a minute. CRUX then starts with what matters to you.",
    upTo: ({ count }: { count: number }) => `Choose up to ${count}.`,
    use: "CRUX uses this, and short notes from your saved chats, to fit its answers to you. It never changes a grade or hides a finding. See, change or delete it in Settings.",
    share: "Also use my answers and home wishes, without my name, to make CRUX better.",
    shareHow: "Only counted together with other people’s, in groups of 10 or more.",
    failed: "That could not be saved. Please try again.",
    saved: "Saved. CRUX will start with what matters to you.",
    see: "See or change",
    /** The questions. The keys are fixed with the server. */
    questions: {
      who_for: {
        ask: "Who is this home for?", short: "The home is for",
        choices: { couple: "Me and my partner", family: "Family with children", parents: "With my parents", rent_out: "To rent out", invest: "An investment" },
      },
      late_hurts: {
        ask: "If the home came a year late, what would hurt most?", short: "If it came late",
        choices: { rent_emi: "Paying rent and EMI together", school: "Children’s school", family_plan: "A family plan", not_much: "Not much", need_ready: "I need a ready home" },
      },
      walk_away: {
        ask: "What would make you walk away from a home you love?", short: "I would walk away for",
        choices: { papers: "Unclear papers", late_builder: "A builder’s late projects", hidden_costs: "Hidden costs", quality: "Poor building quality", area: "The area" },
      },
      stage: {
        ask: "Where are you today?", short: "Where I am today",
        choices: { looking: "Just looking", visited: "Visited some", chosen: "Chosen one", token: "Token paid", agreement: "Agreement soon" },
      },
      budget: {
        ask: "What do you want to stay under?", short: "I want to stay under",
        choices: { "40l": "40 lakh", "70l": "70 lakh", "1cr": "1 crore", "2cr": "2 crore", more: "More than that", not_sure: "Not sure yet" },
      },
    },
    invite: "Five taps help CRUX start with what matters to you.",
    inviteOpen: "Answer them",
    memory: "Use this in my answers",
    memoryBody: "CRUX uses your answers below, and short notes from your chats, to answer in a way that fits you. It may note what you want in a home, such as a pooja room or a hospital nearby. It never notes your religion, caste, community, health or politics.",
    memoryOff: "It is off: nothing here is used and nothing new is noted. What is listed stays until you delete it.",
    yourAnswers: "Your answers",
    notAnswered: "Not answered",
    answer: "Answer",
    change: "Change",
    changeOne: ({ what }: { what: string }) => `Change: ${what}`,
    removeOne: ({ what }: { what: string }) => `Delete: ${what}`,
    notes: "Notes from your chats",
    noNotes: "None yet.",
    /** Before the project and the date of a note. */
    kinds: {
      who_lives: "Who will live there", need: "What the home is for", budget_band: "Budget", loan: "Loan", timing: "Timing", stage: "Where you are", worry: "A worry",
      must_have: "Must have", dealbreaker: "Would stop you", project_interest: "A project you looked at", told_by_builder: "Told to you by a builder or broker, not checked", home_wish: "A wish for the home",
    },
    wishes: WISH_WORDS.en,
    removeAll: "Delete all of this",
    removeAllTitle: "Delete all your answers and notes?",
    removeAllBody: "They are deleted from your account, on every device. They cannot be brought back. Your chats stay.",
  },
  /** The first-time guide (components/ask/tour). Short words and one idea a step. */
  tour: {
    name: "How to use CRUX",
    replay: "How to use CRUX",
    /** Under the title, once, for someone whose language is not known yet. */
    otherTitle: "ઘર ખરીદવું છે? પહેલાં અહીં તપાસો.",
    show: "Show me",
    skip: "Skip",
    back: "Back",
    next: "Next",
    start: "Start",
    count: ({ step, of }: { step: number; of: number }) => `Step ${step} of ${of}`,
    welcome: { title: "Buying a home? Check it here first.", body: "Let’s check one real project together. It takes about a minute. It is free, and you don’t need to sign in." },
    pick: { title: "Tap this project", body: "You don’t need to type anything yet." },
    grade: { title: "This letter is the grade", body: "CRUX reads the project’s public records and gives one grade. A+ is the best. D is the weakest." },
    why: { title: "Want to know why? Tap here", body: "This one is free. It does not use up your daily questions." },
    source: { title: "Every answer shows its source", body: "You can see where each fact came from, and check it yourself." },
    yours: { title: "Now it’s your turn", body: "Type a project’s name, or ask anything about buying a home. It is like sending a message. No question is wrong." },
    record: "Source: GujRERA public records",
    question: "What should I check before booking?",
    questionCost: "Uses one of today’s free questions.",
  },
};

/** What a language file must hold: the same entries, with sentences of its own. */
export type Words = typeof en;
