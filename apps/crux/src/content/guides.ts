/** Short guides for home buyers. The law and the city's rules are named with their source; nothing here is legal advice. */
export interface GuideSection { heading: string; text?: readonly string[]; list?: readonly string[]; steps?: readonly string[] }
export interface Guide {
  slug: string;
  stage: "building" | "ready" | "both";
  /** The question as a buyer would ask it. */
  question: string;
  short: string;
  searchTitle: string;
  description: string;
  answer: string;
  sections: readonly GuideSection[];
  /** A point from a stored grade that shows the same thing on a real project. Shown only while the record still has it and it still speaks of `about`. */
  example?: { project: string; point: string; about: string };
  sources: readonly { label: string; href: string }[];
  checkedOn: string;
}

const ACT = { label: "Real Estate (Regulation and Development) Act, 2016 (Gazette of India)", href: "https://up-rera.in/pdf/reraact.pdf" };
const GUJRERA = { label: "GujRERA public records", href: "https://gujrera.gujarat.gov.in/" };
const RULES = { label: "Gujarat development control regulations, 2017: building use permission", href: "https://www.legitquest.com/act/comprehensive-development-control-regulations-2017/FC38" };
const AMC = { label: "Ahmedabad Municipal Corporation: town planning services", href: "https://ahmedabadcity.gov.in/StaticPage/town_planning" };
const INDEX2 = { label: "Gujarat’s registration system: Index-2 copies (Department of Land Resources)", href: "https://cdnbbsr.s3waas.gov.in/s3d69116f8b0140cdeb1f99a4d5096ffe4/uploads/2024/09/202409122129666335.pdf" };
const checkedOn = "2026-12-28";

export const GUIDES: readonly Guide[] = [
  {
    slug: "before-paying-token-for-flat-ahmedabad",
    stage: "both",
    question: "What should you check before paying the token for a flat in Ahmedabad?",
    short: "Before you pay the token",
    searchTitle: "Before you pay the token for a flat in Ahmedabad: 5 checks",
    description: "Five checks before you pay the token for a flat in Ahmedabad, and the RERA rule that limits what a builder can take before a registered agreement: 10%.",
    answer: "Check five things first: the RERA registration, the completion date, the approved plan for your own floor, the builder’s earlier projects, and what the receipt says about a refund. A builder cannot take more than 10% of the price before you both sign a registered agreement for sale.",
    sections: [
      { heading: "Five checks, in this order", steps: [
        "Ask for the RERA registration number and find the project on GujRERA. If there is no number, ask why. Some small or older projects do not need one.",
        "Read the completion date filed there. Compare it with the date you were told.",
        "Ask for the approved plan and find your own floor on it. Some floors can need one more permission.",
        "Look at the builder’s earlier projects. Were they finished, and how late?",
        "Read the token receipt before you pay. It should name your flat, the total price, and when the money comes back if you cancel.",
      ] },
      { heading: "The 10% rule", text: [
        "Section 13 of the RERA Act says a builder cannot accept more than 10% of the cost of a flat before entering into a written agreement for sale and registering it. If you are asked for more, ask for the registered agreement first.",
        "The rule is for builders. If you are buying from the present owner, the papers you both sign decide what happens to your money, so have a lawyer read them.",
      ] },
      { heading: "Get these in writing", list: ["Flat number, floor and carpet area", "Total price with every extra charge", "The possession date", "How much comes back if you cancel, and by when"] },
    ],
    example: { project: "19180", point: "note:n1", about: "approved plan" },
    sources: [ACT, GUJRERA], checkedOn,
  },
  {
    slug: "check-project-on-gujrera",
    stage: "building",
    question: "How do you check a project on GujRERA?",
    short: "Check a project on GujRERA",
    searchTitle: "How to check a RERA project in Gujarat on GujRERA",
    description: "Find a project on GujRERA by its name, builder or place, and read the five entries that matter to a buyer: validity, completion date, progress, bookings and plans.",
    answer: "Open the GujRERA website, search by the project’s name, the builder or the place, and open the project’s record. Then read five entries: the registration, the completion date, the latest quarterly progress, the units booked and the approved plans.",
    sections: [
      { heading: "Find the record", steps: [
        "Open gujrera.gujarat.gov.in.",
        "Use the project search. It takes the project’s name, the builder or the place. The website’s layout can change.",
        "Match the registration number with the one on your brochure or receipt. Names can repeat.",
        "Check that the builder’s firm on the record is the firm named on your receipt.",
      ] },
      { heading: "What to read first", list: [
        "Registration: is it still valid?",
        "Completion date: is it the date you were told?",
        "Quarterly progress: when was the last update, and how much is built?",
        "Units booked: how many of the total?",
        "Approved plans: is your floor on them?",
      ] },
      { heading: "What a RERA number does not tell you", text: [
        "Registration means the project is on record and the builder must file updates. It is not a promise about quality or about finishing on time.",
        "A small project may not need to register: the Act leaves out land of up to 500 square metres, or up to eight flats.",
      ] },
    ],
    example: { project: "17012", point: "two_end_dates", about: "completion date" },
    sources: [ACT, GUJRERA], checkedOn,
  },
  {
    slug: "will-under-construction-flat-finish-on-time",
    stage: "building",
    question: "Will an under-construction flat be ready on time?",
    short: "Will it be ready on time?",
    searchTitle: "Will an under-construction flat be ready on time? How to tell",
    description: "Compare the progress a builder files with the time left to the RERA date. How to do the sum, and what the RERA Act gives you if possession is late.",
    answer: "Nobody can promise it, but you can test it. See how much progress the builder reported over the last year, and ask if the same pace finishes the work before the RERA date. If it does not, ask the builder what will change.",
    sections: [
      { heading: "Do the sum", text: ["A made-up example: progress went from 40% to 60% in one year. That is 20 points a year. The other 40 points would take about two more years. If the RERA date is one year away, ask why."] },
      { heading: "Other signs to read", list: [
        "Money and work should move together. Ask why if one is far ahead.",
        "Progress that went down between two filings needs a reason.",
        "A completion date that was moved shows an earlier delay.",
        "Some floors can wait for one more permission, even when the rest of the building is ready.",
      ] },
      { heading: "If possession is late", text: ["Section 18 of the RERA Act gives you a choice when the builder misses the date in your agreement. You can leave and ask for your money back with interest, or stay and get interest for every month of delay. So the date written in your agreement matters."] },
    ],
    example: { project: "17012", point: "pace_fits", about: "progress" },
    sources: [ACT, GUJRERA], checkedOn,
  },
  {
    slug: "bu-permission-ahmedabad",
    stage: "ready",
    question: "What is BU permission, and why ask for it in Ahmedabad?",
    short: "Does it have BU permission?",
    searchTitle: "BU permission in Ahmedabad: what it is and how to check",
    description: "BU (building use) permission is the city’s yes to living in a building. What it proves, what it does not, and what to check before you pay for a ready flat.",
    answer: "BU (building use) permission is the city’s yes to using a finished building. In Ahmedabad it comes from the zone offices of AMC, the city corporation, or from AUDA, the urban development authority, in its own area. Ask for a copy before you pay for a flat that is sold as ready, and check that it covers your own block and floor.",
    sections: [
      { heading: "How to check it", steps: [
        "Ask the seller for the BU permission, not only the building plan.",
        "Match the address, the block and the floor with your flat. Permission can be given for part of a building.",
        "For a project registered with RERA, look for the BU papers in its GujRERA record too.",
        "If anything does not match, ask the office that gave it.",
      ] },
      { heading: "Why it matters", text: ["Gujarat’s building rules say this permission must come before anyone lives in or uses the building. Without it, use counts as unauthorised."] },
      { heading: "What it does not prove", text: ["BU permission says the building follows the approved plan. The rules say it does not confirm who owns the land, or that the structure is safe. Those need a lawyer and an engineer."] },
    ],
    example: { project: "17090", point: "note:n1", about: "(BU) permission" },
    sources: [RULES, AMC, GUJRERA], checkedOn,
  },
  {
    slug: "papers-for-ready-to-move-flat-ahmedabad",
    stage: "ready",
    question: "Which papers should you check for a ready-to-move flat in Ahmedabad?",
    short: "Papers for a ready flat",
    searchTitle: "Ready-to-move flat in Ahmedabad: papers to check first",
    description: "The papers to ask for before you buy a ready-to-move flat in Ahmedabad: BU permission, sale deed (dastavej), Index-2, society no-dues and loan closure.",
    answer: "Ask for six papers: the BU permission, the approved plan, the seller’s registered sale deed (dastavej), the Index-2 from the sub-registrar, the society’s no-dues letter, and the bank’s letter if there was a loan. Have a lawyer read them before you pay.",
    sections: [
      { heading: "What each paper tells you", list: [
        "BU permission: the city allows the building to be used.",
        "Approved plan: what was allowed. Compare it with the flat you see.",
        "Sale deed (dastavej): how the seller got the flat, and in whose name.",
        "Index-2: what the sub-registrar has on record for it.",
        "Society no-dues letter: the seller owes the society nothing on that date.",
        "Bank’s closure letter: that bank’s loan is paid. Ask your lawyer to check for any other.",
      ] },
      { heading: "If you buy it new from the builder", text: ["Section 14 of the RERA Act makes the builder put right structural and workmanship defects that are reported within five years of possession, without further charge. Keep your possession letter: it starts the clock."] },
    ],
    sources: [RULES, ACT, INDEX2], checkedOn,
  },
];
