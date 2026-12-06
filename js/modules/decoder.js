// CA JS Doubt Decoder Module — Searches Study Material, Uploaded Notes, PYQ, RTP, MTP & Suggested Answers (No API Key Required)
import Fuse from '../vendor/fuse.mjs';
import { State } from '../state.js';
import { SYLLABUS_DATA, MOCK_QUESTIONS, MOCK_PAPERS } from '../seedData.js';
import { PyqMtpModule } from './pyq_mtp.js';

const VALID_ICAI_SA = new Set([
  200, 210, 220, 230, 240, 250, 260, 265, 299,
  300, 315, 320, 330, 402, 450,
  500, 501, 505, 510, 520, 530, 540, 550, 560, 570, 580,
  600, 610, 620,
  700, 701, 705, 706, 710, 720,
  800, 805, 810
]);

const VALID_ICAI_AS = new Set([
  1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14, 15, 16,
  17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29
]);
const WITHDRAWN_ICAI_AS = new Map([
  [6, 'AS 6 (Depreciation Accounting) was omitted and merged into **AS 10 (Property, Plant and Equipment)**.'],
  [8, 'AS 8 (Accounting for Research & Development) was withdrawn and superseded by **AS 26 (Intangible Assets)**.'],
  [30, 'AS 30 (Financial Instruments: Recognition and Measurement) was withdrawn by ICAI.'],
  [31, 'AS 31 (Financial Instruments: Presentation) was withdrawn by ICAI.'],
  [32, 'AS 32 (Financial Instruments: Disclosures) was withdrawn by ICAI.']
]);

const VALID_ICAI_IND_AS = new Set([
  1, 2, 7, 8, 10, 12, 16, 19, 20, 21, 23, 24, 27, 28, 29,
  32, 33, 34, 36, 37, 38, 40, 41,
  101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117
]);

const VALID_OTHER_ENGAGEMENT_STDS = {
  SQC: new Set([1]),
  SRE: new Set([2400, 2410]),
  SAE: new Set([3400, 3402, 3420]),
  SRS: new Set([4400, 4410])
};

const STOP_WORDS = new Set([
  'what', 'is', 'are', 'was', 'were', 'how', 'does', 'do', 'did', 'why', 'when', 'where',
  'explain', 'define', 'describe', 'tell', 'me', 'about', 'the', 'a', 'an', 'of', 'in',
  'on', 'for', 'to', 'with', 'by', 'under', 'and', 'or', 'can', 'you', 'please', 'give',
  'difference', 'between', 'meaning', 'example', 'examples', 'types', 'type', 'features',
  'objectives', 'importance', 'write', 'short', 'note', 'notes', 'question', 'questions',
  'answer', 'answers', 'suggested', 'pyq', 'rtp', 'mtp', 'study', 'material', 'syllabus'
]);

const GENERIC_TOKENS = new Set([
  'accounting', 'standard', 'standards', 'act', 'law', 'laws', 'tax', 'taxation',
  'audit', 'financial', 'management', 'chapter', 'unit', 'paper', 'system', 'rules',
  'method', 'methods', 'section', 'provision', 'provisions', 'statement', 'statements',
  'company', 'companies', 'business', 'value', 'valuation', 'cost', 'costing', 'account', 'accounts'
]);

const CA_KNOWLEDGE_CARDS = [
  {
    title: 'Overview of AS 2: Valuation of Inventories',
    level: 'Intermediate',
    subject: 'Paper-1: Advanced Accounting',
    keywords: 'as 2 as-2 valuation of inventories inventory nrv net realizable value fifo weighted average wac lifo conversion cost normal capacity raw material replacement cost disclosure',
    overview: 'Accounting Standard (AS) 2: Valuation of Inventories, issued by the Institute of Chartered Accountants of India (ICAI), prescribes the accounting treatment for inventories. The primary issue in accounting for inventories is the determination of the cost to be identified as an asset and carried forward until the related revenues are recognized.',
    sections: [
      {
        heading: 'Key Definitions & Scope',
        subgroups: [
          {
            label: 'Definition of Inventory: Inventories are assets held:',
            bullets: [
              'For sale in the ordinary course of business (**Finished Goods**).',
              'In the process of production for such sale (**Work-in-Progress / WIP**).',
              'In the form of materials or supplies to be consumed in the production process or in the rendering of services (**Raw Materials & Consumables**).'
            ]
          },
          {
            label: 'Exclusions from AS 2 Scope:',
            bullets: [
              'Work-in-progress arising under construction contracts (governed by **AS 7**).',
              'Work-in-progress arising in the ordinary course of business of service providers.',
              'Financial instruments like Shares, Debentures, Stock-in-trade held as inventory (governed by **AS 13**).',
              'Producers\' inventories of livestock, agricultural and forest products, and mineral oils, ores, and gases, to the extent that they are measured at net realizable value in accordance with established practices in those industries.'
            ]
          }
        ]
      },
      {
        heading: 'Fundamental Valuation Principle',
        intro: 'As per AS 2, inventories should be valued at the **Lower of Cost and Net Realizable Value (NRV)**, applied item-by-item (or by groups of similar items where appropriate).',
        formula: 'Inventory Value = Minimum of (Cost, NRV)',
        note: '**Net Realizable Value (NRV):** Estimated selling price in the ordinary course of business, less the estimated costs of completion and the estimated costs necessary to make the sale.'
      },
      {
        heading: 'Determination of Cost of Inventories',
        intro: 'The cost of inventories comprises all costs of purchase, costs of conversion, and other costs incurred in bringing the inventories to their present location and condition.',
        subgroups: [
          {
            label: 'Costs of Purchase:',
            bullets: [
              'Includes purchase price, duties, taxes (other than those subsequently recoverable from taxing authorities, e.g., **GST ITC**), freight inwards, and other expenditures directly attributable to the acquisition.',
              '**Deductions:** Trade discounts, rebates, duty drawbacks, and other similar items are deducted in determining the costs of purchase.'
            ]
          },
          {
            label: 'Costs of Conversion:',
            bullets: [
              'Direct costs such as **Direct Labour** and **Direct Material**.',
              '**Fixed Production Overhead Allocation:** Based on **normal capacity** of production facilities. If actual production is lower than normal capacity, allocate fixed overheads on normal capacity and charge unabsorbed overheads to P&L; if actual production is abnormally high, use actual production so inventory is not overvalued.',
              '**Variable Production Overhead Allocation:** Assigned to each unit of production based on the actual use of production facilities.'
            ]
          },
          {
            label: 'Other Costs:',
            bullets: [
              'Included only to the extent incurred in bringing the inventories to their present location and condition (e.g., cost of designing products for specific customers).'
            ]
          }
        ]
      },
      {
        heading: 'Exclusions from the Cost of Inventories',
        intro: 'The following costs are excluded from inventory cost and recognized as expenses in the period in which they are incurred:',
        bullets: [
          '**Abnormal amounts** of wasted materials, labour, or other production costs.',
          '**Storage costs**, unless those costs are necessary in the production process prior to a further production stage.',
          '**Administrative overheads** that do not contribute to bringing inventories to their present location and condition.',
          '**Selling and distribution costs**.',
          '**Interest and borrowing costs** (unless inventory takes a substantial period of time to get ready for sale, as per **AS 16**).'
        ]
      },
      {
        heading: 'Valuation Formulas (Cost Formulas)',
        intro: 'For items that are not ordinarily interchangeable or goods produced for specific projects, cost is assigned using the **Specific Identification Method**. For general interchangeable items, cost is determined using:',
        bullets: [
          '**First-In, First-Out (FIFO)**',
          '**Weighted Average Cost (WAC)**',
          '*(Note: The **LIFO** method is strictly prohibited under AS 2.)*'
        ]
      },
      {
        heading: 'Special Provision: Valuation of Raw Materials',
        bullets: [
          'Raw materials held for use in production are **not written down below cost** if the finished products in which they will be incorporated are expected to be sold at or above cost.',
          'When there is a decline in material prices and the estimated cost of finished goods exceeds NRV, raw materials are written down to NRV — in such cases, **Replacement Cost** is the best available measure of NRV.'
        ]
      },
      {
        heading: 'Disclosure Requirements in Financial Statements',
        bullets: [
          'The accounting policies adopted in measuring inventories, including the cost formula used.',
          'The total carrying amount of inventories and its classification appropriate to the enterprise (e.g., Raw Materials, Work-in-Progress, Finished Goods, Stock-in-Trade, Stores and Spares).'
        ]
      }
    ],
    tip: 'ICAI Practical Problem Insight: In Advanced Accounting problems involving allocation of Fixed Production Overheads, always compare Actual Production with Normal Capacity. If Actual < Normal, divide fixed overheads by Normal Capacity (unallocated portion goes to P&L). If Actual > Normal, divide by Actual Production to avoid valuing inventory above actual cost incurred. Always present a step-by-step working note!'
  },
  {
    title: 'Overview of Income Tax Act: Basic Concepts & Scope',
    level: 'Intermediate',
    subject: 'Paper-3A: Income-tax Law',
    keywords: 'income tax previous year assessment year direct tax sec 4 115bac default tax regime heads of income slab rates residential status 2025',
    overview: 'Income Tax is a direct tax levied by the Central Government on the total income of every person earned during the Previous Year (PY) and assessed in the Assessment Year (AY), governed by the Income-tax Act, 1961 (and the Income-tax Act, 2025 applicable from May 2027 onwards).',
    sections: [
      {
        heading: 'Charging Section & Core Definitions',
        bullets: [
          '**Charging Section (Sec. 4):** Income-tax is charged for any Assessment Year at the rate(s) prescribed by the Annual Finance Act on the total income of the Previous Year of every person.',
          '**Previous Year vs. Assessment Year (Sec. 3 & 2(9)):** Income earned in the financial year (`Previous Year`, e.g., 1st April to 31st March) is taxed in the immediately succeeding 12-month period (`Assessment Year`). Exceptions where PY and AY coincide include shipping business of non-residents, persons leaving India permanently, and discontinued business.',
          '**Definition of Person (Sec. 2(31)):** Includes Individual, HUF, Company, Firm (including LLP), AOP/BOI, Local Authority, and Artificial Juridical Person.'
        ]
      },
      {
        heading: 'Five Heads of Income & Computation Flow',
        formula: 'Total Income = Sum of 5 Heads − Losses Set-Off − Chapter VI-A Deductions',
        bullets: [
          '**1. Income from Salaries (Sec. 15–17):** Employer-employee relationship, basic salary, allowances, perquisites, less standard deduction.',
          '**2. Income from House Property (Sec. 22–27):** Annual value of building/land appurtenant thereto, less municipal taxes, 30% statutory deduction (`Sec. 24(a)`), and interest on borrowed capital (`Sec. 24(b)`).',
          '**3. Profits and Gains of Business or Profession (Sec. 28–44DB):** Net business profits adjusted for allowable/disallowable expenses (`Sec. 30–43B`) and depreciation u/s 32.',
          '**4. Capital Gains (Sec. 45–55A):** Transfer of capital asset (`STCG` vs. `LTCG`), full value of consideration minus indexed/cost of acquisition and improvement.',
          '**5. Income from Other Sources (Sec. 56–59):** Dividends, interest, winnings, gifts (`Sec. 56(2)(x)`), and residual taxable incomes.'
        ]
      },
      {
        heading: 'Tax Regimes & May 2027 Update',
        bullets: [
          '**Default Tax Regime (Sec. 115BAC):** Lower slab rates apply automatically to individuals/HUF/AOP/BOI unless they specifically opt out into the optional old regime (most Chapter VI-A deductions and exemptions like LTA/HRA are restricted under default regime).',
          '**May 2027 Syllabus Note:** From May 2027 attempts onwards, ICAI Paper 3A follows the **Income-tax Act, 2025** — verify section references with the latest applicable ICAI Study Material.'
        ]
      }
    ],
    tip: 'In total income problems, always state clearly at the top whether computation is under the Default Tax Regime (Sec. 115BAC) or Old Regime, check Residential Status (ROR / RNOR / NR) first, and show separate working notes for capital gains, clubbing, and set-off.'
  },
  {
    title: 'GST: Input Tax Credit (ITC) — Sections 16 to 18 & Rule 88A',
    level: 'Intermediate',
    subject: 'Paper-3B: Goods and Services Tax',
    keywords: 'gst input tax credit itc sec 16 sec 17 blocked credit 17(5) cgst sgst igst 180 days gstr 2b 3b rule 88a sec 49',
    overview: 'Input Tax Credit (ITC) is the core mechanism of GST that eliminates cascading of taxes ("tax on tax") by allowing a registered supplier to offset GST paid on eligible inward supplies of goods or services against output GST liability.',
    sections: [
      {
        heading: 'Eligibility & Conditions (Section 16)',
        bullets: [
          '**Business Purpose (Sec. 16(1)):** Inward supply must be used or intended to be used in the course or furtherance of business.',
          '**Four Mandatory Conditions (Sec. 16(2)):** (a) Possession of valid tax invoice/debit note, (b) Details furnished by supplier in GSTR-1 and communicated to recipient in **GSTR-2B**, (c) Actual receipt of goods or services, and (d) Tax actually paid to Government & recipient has filed **GSTR-3B**.',
          '**180-Day Payment Rule:** Recipient must pay invoice value + GST within **180 days** from invoice date; otherwise ITC must be reversed with interest (re-creditable without time limit once payment is made).',
          '**Depreciation Exclusion (Sec. 16(3)):** ITC is not allowed if depreciation is claimed on the tax component of capital goods under the Income-tax Act.'
        ]
      },
      {
        heading: 'Blocked Credits (Section 17(5))',
        bullets: [
          '**Motor Vehicles:** Vehicles for transportation of persons with seating capacity <= 13 (including driver), except when used for further supply, passenger transport, or driving training.',
          '**Personal / Employee Consumption:** Food & beverages, outdoor catering, beauty treatment, health services, club membership, health & fitness centre, travel benefits to employees on vacation (unless statutorily obligatory for employer).',
          '**Construction & Works Contract:** Works contract services and goods/services used for construction of **immovable property** on own account (except plant & machinery).'
        ]
      },
      {
        heading: 'Order of Utilisation of ITC (Sec. 49(5) & Rule 88A)',
        formula: 'IGST Credit → First IGST → Then CGST / SGST in any order',
        bullets: [
          '**Step 1:** Exhaust **IGST Credit** completely — first against IGST liability, and remaining IGST credit against CGST and/or SGST in any order/proportion.',
          '**Step 2:** Use **CGST Credit** against CGST, then IGST (cannot be used for SGST).',
          '**Step 3:** Use **SGST/UTGST Credit** against SGST/UTGST, then IGST (cannot be used for CGST).'
        ]
      }
    ],
    tip: 'Always draw a multi-column ITC Computation Table (Particulars | IGST | CGST | SGST | Reason/Section), apply Rule 88A to minimise cash outflow by matching IGST credit cleanly, and explicitly state Section 17(5) reasons for blocked items.'
  },
  {
    title: 'Rights of an Unpaid Seller (Sale of Goods Act, 1930)',
    level: 'Foundation',
    subject: 'Paper-2: Business Laws',
    keywords: 'unpaid seller sale of goods act 1930 sec 45 sec 46 lien stoppage in transit resale buyer personally remedies',
    overview: 'Under Section 45 of the Sale of Goods Act, 1930, a seller of goods is deemed to be an "unpaid seller" when the whole of the price has not been paid or tendered, or when a bill of exchange or other negotiable instrument received as conditional payment has been dishonoured.',
    sections: [
      {
        heading: 'Rights Against the Goods (Sections 46–54)',
        bullets: [
          '**1. Right of Lien (Sec. 47–49):** Right to retain possession of goods until payment/tender of price when goods were sold without credit, credit period expired, or buyer becomes insolvent. Lost when possession is delivered to carrier without reserving disposal right, or buyer/agent lawfully obtains possession, or seller waives lien.',
          '**2. Right of Stoppage in Transit (Sec. 50–52):** When seller has parted with possession to a carrier and the **buyer becomes insolvent**, seller may resume possession while goods are still in transit.',
          '**3. Right of Resale (Sec. 54):** Unpaid seller exercising lien or stoppage in transit can resell the goods if they are **perishable**, or after giving **reasonable notice** to the buyer (seller keeps profit if notice given, or recovers loss from buyer).'
        ]
      },
      {
        heading: 'Rights Against the Buyer Personally (Sections 55–61)',
        bullets: [
          '**Suit for Price (Sec. 55):** Where property has passed to buyer (or price is payable on a day certain) and buyer wrongfully neglects/refuses to pay.',
          '**Suit for Damages for Non-Acceptance (Sec. 56):** Where buyer wrongfully neglects or refuses to accept and pay for goods.',
          '**Repudiation Before Due Date (Sec. 60):** Seller may treat contract as subsisting until due date or treat it as rescinded and sue immediately for anticipatory breach.',
          '**Suit for Interest (Sec. 61):** Recover interest at agreed/reasonable rate from tender or due date.'
        ]
      }
    ],
    tip: 'Exam Distinction Question Alert: Always contrast Lien vs. Stoppage in Transit — Lien starts when possession is with seller and ends on delivery to carrier (buyer need not be insolvent); Stoppage begins where Lien ends (goods in transit with carrier) and strictly requires buyer insolvency.'
  },
  {
    title: 'Depreciation under Companies Act, 2013 (Schedule II) & AS 10',
    level: 'Foundation',
    subject: 'Paper-1: Accounting',
    keywords: 'depreciation companies act 2013 schedule ii useful life residual value 5% slm wdv component accounting as 10 block of assets',
    overview: 'Under Schedule II of the Companies Act, 2013 read with AS 10 (Property, Plant and Equipment), depreciation is the systematic allocation of the depreciable amount of an asset over its useful life.',
    sections: [
      {
        heading: 'Schedule II Core Requirements',
        formula: 'Depreciable Amount = Cost (or Revalued Amount) − Residual Value (<= 5% of Original Cost)',
        bullets: [
          '**Useful Life Concept:** Depreciation is based on the prescribed useful life of each asset in Part C of Schedule II rather than fixed statutory percentages.',
          '**Residual Value Cap:** Residual value of an asset shall not ordinarily be more than **5%** of its original cost (deviation requires technical justification disclosed in financial statements).',
          '**Component Accounting:** Where cost of a significant part of PPE is significant relative to total cost of the asset, useful life and depreciation of that significant part must be determined separately.'
        ]
      },
      {
        heading: 'Methods, Additions & Changes in Estimates',
        bullets: [
          '**Permitted Methods:** Straight Line Method (**SLM**), Written Down Value (**WDV**), or Units of Production method, reflecting expected pattern of consumption of future economic benefits.',
          '**Pro-Rata Rule:** Additions during the year are depreciated from the date the asset is **available/ready for use** (not necessarily first actual use); disposals are depreciated up to the date of derecognition.',
          '**Change in Method / Useful Life / Residual Value:** Treated prospectively as a **change in accounting estimate** (AS 10 / AS 5) — allocate remaining carrying amount over revised remaining useful life.'
        ]
      }
    ],
    tip: 'Never confuse Schedule II Company Law depreciation with Income-tax Act Sec. 32 depreciation: Schedule II uses individual assets / components on useful life (SLM or WDV), whereas Income Tax uses Block of Assets strictly on WDV with 50% rate if used < 180 days.'
  },
  {
    title: 'Indian Contract Act, 1872 — Essentials of a Valid Contract',
    level: 'Foundation',
    subject: 'Paper-2: Business Laws',
    keywords: 'indian contract act 1872 sec 2(h) sec 10 offer acceptance consideration free consent coercion undue influence fraud misrepresentation void voidable',
    overview: 'Under Section 2(h) of the Indian Contract Act, 1872, "An agreement enforceable by law is a contract." Every valid contract requires an Agreement (Offer + Acceptance) plus Legal Enforceability under Section 10.',
    sections: [
      {
        heading: 'Essential Elements of a Valid Contract (Section 10)',
        bullets: [
          '**Offer & Acceptance (`Sec. 2(a) & 2(b)`):** Lawful offer by one party and unconditional, communicated acceptance by the other leading to `consensus ad idem` (meeting of minds).',
          '**Intention to Create Legal Relations:** Social/domestic agreements (e.g., *Balfour v. Balfour*) are presumed not enforceable.',
          '**Lawful Consideration (`Sec. 2(d) & 25`):** *Quid pro quo* (something in return); "No consideration, no contract" except natural love & affection (registered), past voluntary service, or time-barred debt in writing.',
          '**Competent Parties (`Sec. 11–12`):** Major (18+), sound mind, and not disqualified by law (contracts with a minor are *void ab initio* — *Mohori Bibee v. Dharmodas Ghose*).',
          '**Free Consent (`Sec. 13–22`):** Consent not caused by Coercion (Sec. 15), Undue Influence (Sec. 16), Fraud (Sec. 17), Misrepresentation (Sec. 18), or Mistake (Sec. 20–22).',
          '**Lawful Object & Not Expressly Declared Void (`Sec. 23–30`):** Not illegal, immoral, opposed to public policy, or in restraint of trade/marriage/legal proceedings.'
        ]
      },
      {
        heading: 'Void vs. Voidable Contracts',
        bullets: [
          '**Void Agreement (`Sec. 2(g)`):** Lacks legal enforceability from the beginning (no rights or obligations created).',
          '**Voidable Contract (`Sec. 2(i)`):** Valid until rescinded at the option of the aggrieved party (e.g., consent obtained via coercion, fraud, undue influence, or misrepresentation).'
        ]
      }
    ],
    tip: 'Always cite exact Section numbers alongside landmark case laws (*Mohori Bibee*, *Carlill v. Carbolic Smoke Ball*, *Balfour v. Balfour*, *Chinnaya v. Ramayya*) and present answers in: Legal Provision -> Facts -> Analysis -> Conclusion.'
  },
  {
    title: 'Bank Reconciliation Statement (BRS)',
    level: 'Foundation',
    subject: 'Paper-1: Accounting',
    keywords: 'bank reconciliation statement brs cash book pass book bank statement overdraft adjusted cash book cheques issued unpresented',
    overview: 'A Bank Reconciliation Statement (BRS) is a statement prepared periodically to reconcile the balance shown by the bank column of the Cash Book with the balance shown by the Bank Pass Book (Bank Statement) on a given date.',
    sections: [
      {
        heading: 'Causes of Difference Between Cash Book & Pass Book',
        bullets: [
          '**Timing Differences:** Cheques issued to suppliers but not yet presented at bank; cheques deposited into bank but not yet cleared/credited.',
          '**Bank-Initiated Transactions:** Bank charges/commission debited, interest allowed/charged by bank, direct deposits by customers, standing instructions (rent/insurance paid by bank), dishonour of cheques/bills.',
          '**Errors & Omissions:** Casting/balancing mistakes or wrong entries in Cash Book or Pass Book.'
        ]
      },
      {
        heading: 'Reconciliation Rules & Adjusted Cash Book',
        bullets: [
          '**Favourable Start (Dr Cash Book / Cr Pass Book):** Add cheques issued not presented, direct customer deposits, and bank interest credited; Subtract cheques deposited not cleared and bank charges debited.',
          '**Overdraft Start (Cr Cash Book / Dr Pass Book):** Rules reverse — treat overdraft as negative or swap Add/Less carefully.',
          '**Adjusted Cash Book (Year-End):** Post all Cash Book errors, bank charges, direct credits, and dishonoured cheques into the Adjusted Cash Book first; carry only **timing differences** and bank errors to BRS.'
        ]
      }
    ],
    tip: 'Before adjusting any item, write down the starting balance polarity (`Dr` = Asset / Favourable; `Cr` in Cash Book = Overdraft) and test the effect of each transaction on Cash Book vs Pass Book before adding or subtracting.'
  },
  {
    title: 'Ind AS 110 & Ind AS 103 — Consolidation & Business Combinations',
    level: 'Final',
    subject: 'Paper-1: Financial Reporting',
    keywords: 'ind as 110 ind as 103 consolidated financial statements business combinations goodwill capital reserve nci non controlling interest control',
    overview: 'Ind AS 103 governs acquisition-date accounting for business combinations using the Acquisition Method, while Ind AS 110 prescribes principles for presenting Consolidated Financial Statements (CFS) when an investor controls one or more investees.',
    sections: [
      {
        heading: 'Control Model (Ind AS 110) & Acquisition Method (Ind AS 103)',
        formula: 'Goodwill = Consideration Transferred + NCI + Previously Held Equity − Net Identifiable Assets (FV)',
        bullets: [
          '**Three Elements of Control:** (1) Power over the investee, (2) Exposure/rights to variable returns, and (3) Ability to use power to affect the amount of returns.',
          '**NCI Measurement Choice:** At acquisition date, Non-Controlling Interest may be measured either at **Fair Value** (Full Goodwill method) or at **proportionate share** of identifiable net assets (Partial Goodwill method).',
          '**Bargain Purchase:** If Net Identifiable Assets exceed the sum of consideration + NCI, recognize **Capital Reserve** in OCI (or Equity after reassessment).'
        ]
      },
      {
        heading: 'Consolidation Adjustments & Intra-Group Eliminations',
        bullets: [
          'Eliminate 100% of intra-group receivables/payables, loans, sales, and dividends.',
          'Eliminate **unrealised profit (URP)** on closing inventory/PPE transferred between group companies (if downstream: charge 100% to parent RE; if upstream: split between parent RE & NCI).',
          'Recognize fair value uplift depreciation and deferred tax on acquisition-date revaluations.'
        ]
      }
    ],
    tip: 'Structure Financial Reporting CFS solutions cleanly into 5 Working Notes: (WN1) Group Structure & Date of Acquisition, (WN2) Analysis of Net Assets & Pre/Post Reserves, (WN3) Goodwill/Capital Reserve, (WN4) Non-Controlling Interest, and (WN5) Consolidated Other Equity.'
  },
  {
    title: 'Standard Costing & Marginal Costing — Core Concepts & Formulas',
    level: 'Intermediate',
    subject: 'Paper-4: Cost and Management Accounting',
    keywords: 'standard costing variance material labour overhead marginal costing contribution pv ratio break even bep margin of safety',
    overview: 'Marginal Costing focuses on cost behaviour (Variable vs. Fixed) for short-term profit planning and CVP decisions, whereas Standard Costing measures operational efficiency by comparing actual costs with predetermined standards.',
    sections: [
      {
        heading: 'Marginal Costing & CVP Equations',
        formula: 'Sales − Variable Cost = Contribution = Fixed Cost + Profit',
        bullets: [
          '**P/V Ratio:** `(Contribution / Sales) × 100` or `(Change in Profit / Change in Sales) × 100`.',
          '**Break-Even Point (BEP):** `BEP (Units) = Fixed Cost / Contribution per unit`; `BEP (₹) = Fixed Cost / P/V Ratio`.',
          '**Margin of Safety (MOS):** `Actual Sales − BEP Sales` or `Profit / P/V Ratio`.',
          '**Key Factor Decisions:** Rank products by **Contribution per unit of limiting factor** (e.g., machine hours, raw material kg).'
        ]
      },
      {
        heading: 'Standard Costing Variance Tree',
        bullets: [
          '**Material Cost Variance (`SQ×SP − AQ×AP`):** Splits into Price Variance (`AQ×(SP−AP)`) + Usage Variance (`SP×(SQ−AQ)`), further into Mix & Yield Variances.',
          '**Labour Cost Variance (`SH×SR − AH×AR`):** Splits into Rate Variance + Efficiency Variance (+ Idle Time Variance where applicable).',
          '**Variable & Fixed Overhead Variances:** Check Expenditure, Efficiency, Capacity, and Calendar variances for fixed overheads.'
        ]
      }
    ],
    tip: 'Always prepare a Material/Labour Cost Standard vs. Actual summary table first (`SQ, SP, AQ, AP`), label every variance `(F)` Favourable or `(A)` Adverse, and reconcile sub-variances to the total variance.'
  },
  {
    title: 'Audit Risk (SA 315) & Audit Evidence (SA 500)',
    level: 'Intermediate',
    subject: 'Paper-5: Auditing and Ethics',
    keywords: 'audit risk sa 315 sa 330 sa 500 sa 200 inherent risk control risk detection risk audit evidence sufficiency appropriateness',
    overview: 'Under SA 200 and SA 315, an auditor obtains reasonable assurance by identifying and assessing risks of material misstatement and designing audit procedures under SA 330 & SA 500 to gather sufficient appropriate audit evidence.',
    sections: [
      {
        heading: 'Audit Risk Model (SA 200 & SA 315)',
        formula: 'Audit Risk = Inherent Risk × Control Risk × Detection Risk',
        bullets: [
          '**Inherent Risk:** Susceptibility of an assertion to material misstatement before considering related controls.',
          '**Control Risk:** Risk that internal control will fail to prevent, detect, and correct a misstatement on a timely basis.',
          '**Detection Risk:** Risk that auditor\'s substantive procedures fail to detect a material misstatement (inversely related to Risk of Material Misstatement).'
        ]
      },
      {
        heading: 'Audit Evidence Principles (SA 500)',
        bullets: [
          '**Sufficiency (Quantity):** Affected by risk of misstatement and quality of evidence.',
          '**Appropriateness (Quality):** Measure of **relevance** (logical connection to assertion) and **reliability** (external > internal, written > oral, original > photocopy, auditor-obtained directly > indirect).',
          '**Procedures:** Inspection, Observation, External Confirmation (**SA 505**), Recalculation, Reperformance, Analytical Procedures (**SA 520**), and Inquiry.'
        ]
      }
    ],
    tip: 'Cite Standard numbers (`SA 200`, `SA 315`, `SA 330`, `SA 500`, `SA 505`) explicitly in bold headings and conclude every case study by stating the exact audit procedure and assertion tested (Existence, Completeness, Valuation, Rights & Obligations).'
  },
  {
    title: 'Overview of Cash Flow Statement (AS 3 & Schedule III)',
    level: 'Intermediate',
    subject: 'Paper-1: Advanced Accounting',
    keywords: 'cash flow statement cfs as 3 as-3 operating investing financing activities direct indirect method cash equivalents',
    overview: 'A Cash Flow Statement (governed by Accounting Standard AS 3 & Ind AS 7) reports the historical changes in cash and cash equivalents of an enterprise during an accounting period, classified into Operating, Investing, and Financing activities.',
    sections: [
      {
        heading: 'Key Definitions (AS 3)',
        bullets: [
          '**Cash:** Comprises cash on hand and demand deposits with banks.',
          '**Cash Equivalents:** Short-term, highly liquid investments that are readily convertible into known amounts of cash and are subject to an **insignificant risk of changes in value** (ordinarily maturing within **3 months or less** from acquisition date, e.g., treasury bills, commercial paper).',
          '**Cash Flows:** Inflows and outflows of cash and cash equivalents (movements between cash and cash equivalents are excluded as part of cash management).'
        ]
      },
      {
        heading: 'Three-Way Classification of Cash Flows',
        bullets: [
          '**1. Operating Activities:** Principal revenue-producing activities of the enterprise (e.g., cash receipts from sale of goods/services, cash payments to suppliers & employees, income tax paid unless specifically identified with investing/financing).',
          '**2. Investing Activities:** Acquisition and disposal of long-term assets (PPE, intangibles) and other investments not included in cash equivalents (e.g., purchase/sale of machinery, shares/debentures held as investments, interest & dividends received by non-financial enterprises).',
          '**3. Financing Activities:** Activities that result in changes in the size and composition of the **owners\' capital and borrowings** (e.g., issue/redemption of shares or debentures, long-term loans taken/repaid, dividends & interest paid by non-financial enterprises).'
        ]
      },
      {
        heading: 'Methods of Reporting Operating Cash Flows',
        formula: 'Net Increase/Decrease in Cash = Operating + Investing + Financing Cash Flows',
        bullets: [
          '**Direct Method:** Discloses major classes of gross cash receipts and gross cash payments (e.g., cash received from customers minus cash paid to suppliers and employees).',
          '**Indirect Method:** Starts with **Net Profit/Loss before Tax & Extraordinary Items**, adjusts for non-cash items (Depreciation, Amortisation, Provisions), non-operating items (Interest/Dividend income, Profit/Loss on sale of PPE), and changes in **Working Capital** (Current Assets & Current Liabilities), then deducts Income Taxes paid.'
        ]
      },
      {
        heading: 'Special Items & Non-Cash Disclosures',
        bullets: [
          '**Extraordinary Items:** Disclosed separately under Operating, Investing, or Financing as appropriate.',
          '**Non-Cash Transactions (Excluded):** Conversion of debt into equity, or acquisition of assets by issuing shares/lease liability are excluded from Cash Flow Statement and disclosed separately in Notes to Accounts.',
          '**Foreign Currency Cash Flows:** Translated at exchange rate on date of cash flow (or weighted average rate); unrealised exchange gains/losses are reconciled separately from Operating/Investing/Financing.'
        ]
      }
    ],
    tip: 'ICAI Exam Working Note Rule: Under AS 3 (for non-financial enterprises), always classify **Interest & Dividend Paid** under Financing Activities and **Interest & Dividend Received** under Investing Activities, and prepare separate Ledger Accounts for Fixed Assets (Cost & Accumulated Depreciation) and Provision for Tax to trace hidden cash outflows/inflows!'
  },
  {
    title: 'Partnership & LLP Accounts — Fundamentals, Admission & Retirement',
    level: 'Foundation',
    subject: 'Paper-1: Accounting',
    keywords: 'partnership llp accounts goodwill sacrificing gaining ratio revaluation partner capital fixed fluctuating dissolution garner murray',
    overview: 'Partnership accounting records mutual rights, profit-sharing, capital contributions, goodwill adjustments, and asset/liability revaluations among partners governed by the Indian Partnership Act, 1932 and Limited Liability Partnership Act, 2008.',
    sections: [
      {
        heading: 'Core Accounting Principles',
        bullets: [
          '**Absence of Partnership Deed:** Profits and losses shared **equally**, **no interest** on capital or drawings, **no salary/commission** to partners, and **6% p.a. interest** on partner\'s loan.',
          '**Fixed vs. Fluctuating Capital:** Under Fixed Capital, maintain Capital A/c (fixed) + Current A/c (drawings, profit, interest); under Fluctuating Capital, record all adjustments in one Capital A/c.'
        ]
      },
      {
        heading: 'Reconstitution (Admission, Retirement & Death)',
        formula: 'Sacrificing Ratio = Old Ratio − New Ratio  |  Gaining Ratio = New Ratio − Old Ratio',
        bullets: [
          '**Revaluation Account:** Record increase/decrease in assets & liabilities; transfer net gain/loss to old partners in their **Old PSR**.',
          '**Goodwill Treatment (AS 26):** Adjust goodwill through partners\' Capital/Current accounts (**Gaining Partners Dr. to Sacrificing Partners Cr.**) without raising permanent goodwill unless purchased.'
        ]
      }
    ],
    tip: 'Always prepare **Working Notes for New Profit Sharing Ratio & Sacrificing/Gaining Ratio** cleanly at the top, and distribute all accumulated reserves/P&L balances in Old Ratio before admitting or retiring a partner.'
  },
  {
    title: 'Buy-Back of Securities (Sections 68–70, Companies Act, 2013)',
    level: 'Intermediate',
    subject: 'Paper-1: Advanced Accounting',
    keywords: 'buy back buy-back of securities sec 68 69 70 capital redemption reserve crr debt equity ratio 25% 2:1 free reserves',
    overview: 'Buy-back of securities is the corporate action by which a company repurchases its own equity shares or other specified securities under Sections 68, 69, and 70 of the Companies Act, 2013 to optimise capital structure or distribute surplus cash.',
    sections: [
      {
        heading: 'Sources & Statutory Conditions (Section 68)',
        bullets: [
          '**Permitted Sources (`Sec. 68(1)`):** (a) Free Reserves, (b) Securities Premium Account, or (c) Proceeds of an earlier issue of any shares or other specified securities (not of the same kind of shares being bought back).',
          '**Authorisation & Limits (`Sec. 68(2)`):** Must be authorised by **Articles of Association (AOA)**; Board Resolution up to **10%** of paid-up equity + free reserves; **Special Resolution** up to **25%** of aggregate paid-up capital + free reserves (and equity buy-back <= 25% of total paid-up equity capital in a financial year).',
          '**Post Buy-Back Debt-Equity Ratio:** Aggregate secured + unsecured debts after buy-back must not exceed **twice (2:1)** the paid-up capital and free reserves.'
        ]
      },
      {
        heading: 'Capital Redemption Reserve (CRR) & Accounting Entries',
        formula: 'CRR Transfer = Nominal Value of Shares Bought Back − Nominal Value of Fresh Issue',
        bullets: [
          '**Section 69 CRR Mandate:** Where shares are bought back out of free reserves or securities premium, transfer a sum equal to the **nominal value** of shares bought back to **Capital Redemption Reserve (CRR)** (usable only for issuing fully paid **bonus shares**).',
          '**Journal Sequence:** (1) Record due on buy-back (`Equity Share Capital Dr.`, `Premium on Buy-back Dr.` to `Equity Shareholders A/c`), (2) Write off premium on buy-back against Securities Premium / Free Reserves, (3) Transfer to CRR (`Free Reserves / Securities Premium Dr. to CRR A/c`), (4) Pay shareholders (`Equity Shareholders A/c Dr. to Bank`).'
        ]
      },
      {
        heading: 'Prohibitions (Section 70) & Extinguishment',
        bullets: [
          'Cannot buy back through any subsidiary, investment company, or if default exists in repayment of deposits, debentures, preference shares, dividend, or term loan (unless 3 years have lapsed after remedying default).',
          'Shares bought back must be extinguished and physically destroyed within **7 days** of completion; no further issue of same kind of shares within **6 months** (except bonus/ESOP/conversion).'
        ]
      }
    ],
    tip: 'Always run all **Three Ceiling Tests** (`Shares Outstanding Test 25%`, `Resource Test 25%`, and `Debt-Equity Ratio Test 2:1`) in a working table — the **lowest** of the three gives the maximum permissible number of shares to be bought back!'
  },
  {
    title: 'Internal Reconstruction & Capital Reduction (Section 66)',
    level: 'Intermediate',
    subject: 'Paper-1: Advanced Accounting',
    keywords: 'internal reconstruction capital reduction scheme sec 66 reorganization accumulated losses goodwill fictitious assets sacrifice',
    overview: 'Internal Reconstruction is an arrangement under Section 66 of the Companies Act, 2013 where a financially distressed company reorganises its share capital and liabilities without going into liquidation, writing off accumulated losses and overvalued assets through a **Capital Reduction (Reconstruction) Account**.',
    sections: [
      {
        heading: 'Methods of Altering Capital & Liabilities',
        bullets: [
          '**Sub-division / Consolidation (`Sec. 61`):** Changing nominal denomination of shares without reducing total paid-up capital.',
          '**Reduction of Share Capital (`Sec. 66`):** Reducing paid-up value per share (with or without reducing face value), cancelling uncalled liability, or cancelling paid-up capital lost/unrepresented by available assets.',
          '**Sacrifice by Stakeholders:** Preference shareholders waiving arrears of dividend, debenture holders or creditors accepting part settlement, equity shares, or reduced rate.'
        ]
      },
      {
        heading: 'Capital Reduction Account Rules',
        formula: 'Capital Reduction Surplus = Sacrifices + Asset Revaluations Upward − Losses Written Off',
        bullets: [
          '**Credit Side:** Amount sacrificed by equity/preference shareholders, debenture holders, creditors, reserve utilisation, and upward revaluation of assets.',
          '**Debit Side:** Write off Debit balance of P&L, Preliminary Expenses, Discount on Issue, Goodwill/Intangibles, and downward revaluation of fixed assets/inventories.',
          '**Closing Balance:** Any credit balance remaining in Capital Reduction A/c after writing off all losses/fictitious assets **must be transferred to Capital Reserve** (never to General Reserve or P&L).'
        ]
      }
    ],
    tip: 'In Internal Reconstruction problems, check **Contingent Liabilities** and **Arrears of Cumulative Preference Dividend** carefully — waiver of unrecorded arrears requires **no entry**, whereas settlement/payment of waived arrears is debited to Capital Reduction A/c!'
  },
  {
    title: 'SA 700, SA 701, SA 705 & SA 706 — Audit Reporting Suite',
    level: 'Intermediate',
    subject: 'Paper-5: Auditing and Ethics',
    keywords: 'sa 700 sa 701 sa 705 sa 706 audit report key audit matters kam modified opinion qualified adverse disclaimer emphasis of matter other matter',
    overview: 'The SA 700 series prescribes the auditor\'s responsibility for forming an opinion on financial statements (`SA 700`), communicating Key Audit Matters (`SA 701`), issuing modified opinions (`SA 705`), and including Emphasis of Matter / Other Matter paragraphs (`SA 706`).',
    sections: [
      {
        heading: 'Types of Audit Opinions (SA 700 & SA 705)',
        bullets: [
          '**Unmodified (Clean) Opinion (`SA 700`):** Financial statements are prepared, in all material respects, in accordance with the applicable financial reporting framework (`true and fair view`).',
          '**Qualified Opinion (`SA 705`):** Misstatement or inability to obtain sufficient appropriate audit evidence is **Material, NOT Pervasive** ("Except for...").',
          '**Adverse Opinion (`SA 705`):** Misstatement is **Both Material AND Pervasive** ("Do not present a true and fair view").',
          '**Disclaimer of Opinion (`SA 705`):** Inability to obtain sufficient appropriate audit evidence is **Both Material AND Pervasive** ("Auditor does not express an opinion").'
        ]
      },
      {
        heading: 'SA 701 (Key Audit Matters) & SA 706 (EOM / OM Paragraphs)',
        bullets: [
          '**Key Audit Matters (`SA 701`):** Mandatory for audits of listed entities — matters of most significance in the audit selected from matters communicated with Those Charged With Governance (TCWG). Never a substitute for a modified opinion.',
          '**Emphasis of Matter (`EOM` — SA 706):** Draws users\' attention to a matter **already appropriately presented or disclosed** in the financial statements that is fundamental to understanding (e.g., major litigation uncertainty, subsequent catastrophe).',
          '**Other Matter (`OM` — SA 706):** Refers to a matter **not presented or disclosed** in the financial statements that is relevant to users\' understanding of the audit, auditor\'s responsibilities, or report (e.g., prior period audited by predecessor auditor).'
        ]
      }
    ],
    tip: 'In exam case studies, build a quick **2×2 Matrix (Materiality vs. Pervasiveness)** before concluding between Qualified, Adverse, or Disclaimer, and never put a qualification inside an Emphasis of Matter paragraph!'
  },
  {
    title: 'AS 16 (Borrowing Costs), AS 19 (Leases) & AS 29 (Provisions)',
    level: 'Intermediate',
    subject: 'Paper-1: Advanced Accounting',
    keywords: 'as 16 as 19 as 29 borrowing costs qualifying asset capitalisation leases finance operating provisions contingent liability contingent asset',
    overview: 'AS 16, AS 19, and AS 29 govern three high-frequency Advanced Accounting areas: capitalising borrowing costs on qualifying assets (`AS 16`), classifying and accounting for leases (`AS 19`), and recognising provisions vs. disclosing contingencies (`AS 29`).',
    sections: [
      {
        heading: 'AS 16 — Borrowing Costs',
        bullets: [
          '**Qualifying Asset:** An asset that necessarily takes a **substantial period of time** (ordinarily 12 months) to get ready for its intended use or sale.',
          '**Capitalisation Rule:** Capitalise borrowing costs **directly attributable** to acquisition, construction, or production of a qualifying asset; reduce specific borrowing cost by any temporary investment income earned; compute **weighted average capitalisation rate** for general borrowings.',
          '**Commencement, Suspension & Cessation:** Begin when expenditure is incurred + borrowing costs incurred + activities in progress; **suspend** during extended interruption of active development; **cease** when substantially all activities are complete.'
        ]
      },
      {
        heading: 'AS 19 — Leases (Finance vs. Operating)',
        bullets: [
          '**Finance Lease:** Transfers substantially all risks and rewards incidental to ownership (e.g., ownership transfers, bargain purchase option, lease term covers major part of economic life, PV of MLP covers substantially all fair value). Lessee capitalises asset + lease liability at lower of **Fair Value** or **PV of Minimum Lease Payments**.',
          '**Operating Lease:** Lease payments recognised as expense/income on a **straight-line basis** over the lease term unless another systematic basis is more representative.'
        ]
      },
      {
        heading: 'AS 29 — Provisions, Contingent Liabilities & Contingent Assets',
        bullets: [
          '**Provision (Recognise in Balance Sheet):** Present obligation from past event + **Probable (>50%)** outflow of resources + reliable estimate.',
          '**Contingent Liability (Disclose in Notes):** Possible obligation OR present obligation where outflow is not probable/cannot be reliably estimated (ignore if **remote**).',
          '**Contingent Asset:** Neither recognised nor disclosed in financial statements unless inflow is **virtually certain** (disclosed only in Board\'s Report if probable).'
        ]
      }
    ],
    tip: 'In AS 29 problems, test **Present Obligation + Probable Outflow + Reliable Estimate** step-by-step; remember AS 29 prohibits creating provisions for future operating losses.'
  },
  {
    title: 'Residential Status & Scope of Total Income (Sections 5, 6 & 9)',
    level: 'Intermediate',
    subject: 'Paper-3A: Income-tax Law',
    keywords: 'residential status ror rnor non resident sec 5 sec 6 sec 9 deemed accrue arise 182 days 60 days 120 days 15 lakhs scope of total income',
    overview: 'Under the Income-tax Act, tax incidence depends on a person\'s **Residential Status** in India during the relevant Previous Year (`Section 6`) rather than citizenship, determining which global or Indian incomes fall within Scope of Total Income (`Section 5`).',
    sections: [
      {
        heading: 'Individual Residential Status (Section 6(1) & 6(1A))',
        bullets: [
          '**Basic Conditions:** Stay in India **(a)** >= **182 days** in the PY, **OR (b)** >= **60 days** in the PY AND >= **365 days** in the preceding 4 PYs.',
          '**Exceptions (182-day test only):** Indian citizen leaving India for employment outside India or as crew of an Indian ship; Indian citizen / PIO visiting India (**120 days** instead of 60 days applies if Indian-source total income > ₹15 lakhs -> status becomes RNOR).',
          '**Deemed Resident (`Sec. 6(1A)`):** Indian citizen with total Indian income > ₹15 lakhs who is not liable to tax in any other country is deemed **RNOR**.',
          '**ROR vs. RNOR (`Sec. 6(6)`):** Resident becomes **ROR** only if satisfying BOTH additional conditions: Resident in >= **2 out of 10** preceding PYs AND stay >= **730 days** in **7** preceding PYs.'
        ]
      },
      {
        heading: 'Scope of Total Income (Section 5 Matrix)',
        bullets: [
          '**Indian Income (Received/Deemed Received or Accrued/Deemed Accrued in India):** Taxable for **ALL** (`ROR`, `RNOR`, and `Non-Resident`).',
          '**Foreign Income Controlled from India:** Taxable for **ROR** and **RNOR**; **Not taxable** for Non-Resident.',
          '**Other Foreign Income:** Taxable **only for ROR**; **Not taxable** for `RNOR` and `NR`.'
        ]
      }
    ],
    tip: 'Count **both** day of arrival into India and day of departure from India as days stayed in India! State the Scope Matrix neatly in a 3-column table (`ROR | RNOR | NR`) for full step marks.'
  },
  {
    title: 'Capital Gains & Exemptions (Sections 45–55A, 54 Series)',
    level: 'Intermediate',
    subject: 'Paper-3A: Income-tax Law',
    keywords: 'capital gains stcg ltcg sec 45 sec 48 sec 50c sec 54 54ec 54f indexation cii holding period 12 24 months transfer',
    overview: 'Any profit or gain arising from the **transfer** of a **capital asset** effected in the Previous Year is chargeable to tax under the head **Capital Gains (`Section 45`)**, classified as Short-Term (`STCG`) or Long-Term (`LTCG`) based on holding period.',
    sections: [
      {
        heading: 'Holding Period & Computation (Sections 2(42A) & 48)',
        formula: 'Capital Gain = Full Value of Consideration − (Transfer Expenses + Cost of Acquisition + Cost of Improvement)',
        bullets: [
          '**12 Months Rule:** Listed securities (equity/preference/debentures), units of equity-oriented mutual funds, units of UTI, zero-coupon bonds -> Long-Term if held > **12 months**.',
          '**24 Months Rule:** Unlisted shares, immovable property (land/building), and other capital assets -> Long-Term if held > **24 months**.',
          '**Stamp Duty Value (`Sec. 50C`):** For land/building, if Stamp Duty Value > **110%** of declared sale consideration, Stamp Duty Value is taken as Full Value of Consideration.'
        ]
      },
      {
        heading: 'Key Exemptions (Sections 54, 54EC & 54F)',
        bullets: [
          '**Section 54 (Residential House -> Residential House):** Available to Individual/HUF on LTCG from transfer of residential house; invest capital gain in 1 residential house in India (1 yr before or 2 yrs after purchase / 3 yrs construction).',
          '**Section 54EC (Land/Building -> Specified Bonds):** Invest LTCG within **6 months** in NHAI/REC/PFC/IRFC 5-year bonds (max limit **₹50 lakhs**).',
          '**Section 54F (Any Long-Term Asset other than house -> Residential House):** Invest **Net Consideration** (proportionate exemption if partly invested); assessee must not own > 1 residential house on transfer date.'
        ]
      }
    ],
    tip: 'Always check whether **Section 54** requires investing **Capital Gain** while **Section 54F** requires investing **Net Sale Consideration** (`Exemption = LTCG × Amount Invested / Net Consideration`), and verify the **Capital Gains Account Scheme (CGAS)** deposit before the due date u/s 139(1)!'
  },
  {
    title: 'TDS, TCS & Advance Tax Compliance',
    level: 'Intermediate',
    subject: 'Paper-3A: Income-tax Law',
    keywords: 'tds tcs advance tax sec 192 194a 194c 194h 194i 194j 194ia 194q 206c 234b 234c threshold rates',
    overview: 'Tax Deducted at Source (`TDS`) and Tax Collected at Source (`TCS`) collect tax at the point of payment/receipt, while **Advance Tax** (`Sec. 208`) requires taxpayers whose estimated tax liability exceeds ₹10,000 to pay tax in four quarterly instalments.',
    sections: [
      {
        heading: 'High-Frequency TDS Sections & Rates',
        bullets: [
          '**Sec. 192 (Salary):** Slab rates on estimated annual income.',
          '**Sec. 194A (Interest other than securities):** **10%** (threshold ₹40,000 / ₹50,000 for senior citizens for banks; ₹5,000 others).',
          '**Sec. 194C (Contractors):** **1%** for Individual/HUF; **2%** for others (single payment > ₹30,000 or aggregate > ₹1,00,000).',
          '**Sec. 194I (Rent):** **2%** for Plant & Machinery; **10%** for Land/Building/Furniture (threshold ₹2,40,000 p.a.).',
          '**Sec. 194J (Professional / Technical Fees):** **2%** for Fees for Technical Services / Royalty for cinematography / Call centre; **10%** for Professional Services (threshold ₹30,000).',
          '**Sec. 194-IA (Immovable Property):** **1%** where consideration or SDV >= **₹50,00,000**.'
        ]
      },
      {
        heading: 'Advance Tax Instalments (Section 211)',
        bullets: [
          'On or before **15th June:** At least **15%** of advance tax.',
          'On or before **15th September:** At least **45%** (cumulative).',
          'On or before **15th December:** At least **75%** (cumulative).',
          'On or before **15th March:** **100%** of advance tax (44AD/44ADA presumptive taxpayers pay 100% by 15th March).'
        ]
      }
    ],
    tip: 'If the payee does **not furnish PAN (`Sec. 206AA`)**, TDS rate becomes higher of prescribed rate, rate in force, or **20%** (5% for Sec. 194-O/194Q). Also verify individual/HUF turnover limits (`₹1 Cr business / ₹50L profession` in preceding PY) for Sections 194A/194C/194H/194I/194J!'
  },
  {
    title: 'GST: Time, Place & Value of Supply (Sections 12–15)',
    level: 'Intermediate',
    subject: 'Paper-3B: Goods and Services Tax',
    keywords: 'time of supply place of supply value of supply sec 12 sec 13 sec 14 sec 15 transaction value subsidies discount rcm igst cgst sgst',
    overview: 'Time of Supply (`Sec. 12–14`) determines **when** GST is payable, Place of Supply (`Sec. 10–13 IGST Act`) determines **whether** supply is Inter-State (IGST) or Intra-State (CGST+SGST), and Value of Supply (`Sec. 15`) determines **on what amount** GST is calculated.',
    sections: [
      {
        heading: 'Time of Supply of Goods & Services (Sec. 12 & 13)',
        bullets: [
          '**Goods — Forward Charge (`Sec. 12(2)`):** Date of issue of invoice OR last date on which invoice ought to be issued u/s 31 (Note: No GST on advance received for supply of goods under forward charge via Notification 66/2017).',
          '**Services — Forward Charge (`Sec. 13(2)`):** If invoice issued within 30 days -> earlier of **Invoice Date** or **Date of Payment**; if NOT issued within 30 days -> earlier of **Date of Provision of Service** or **Date of Payment**.',
          '**Reverse Charge (RCM):** Goods (`Sec. 12(3)`) -> earliest of receipt of goods, payment date, or **31st day** from supplier invoice; Services (`Sec. 13(3)`) -> earlier of payment date or **61st day** from supplier invoice.'
        ]
      },
      {
        heading: 'Value of Supply (Section 15)',
        formula: 'Taxable Value = Transaction Value + Sec. 15(2) Inclusions − Sec. 15(3) Eligible Discounts',
        bullets: [
          '**Inclusions (`Sec. 15(2)`):** Non-GST taxes/duties, supplier expenses paid by recipient, incidental expenses (packing, freight before delivery), interest/late fee/penalty for delayed payment (at receipt), and **non-government subsidies** directly linked to price.',
          '**Exclusions (`Sec. 15(3)`):** Pre-supply discounts recorded in invoice; Post-supply discounts ONLY if agreed at/before supply + linked to invoice + recipient reverses proportionate ITC.'
        ]
      }
    ],
    tip: 'Check every subsidy carefully under `Sec. 15(2)(e)`: **Central/State Government subsidies** are EXCLUDED from taxable value, whereas **NGO/private/corporate subsidies** directly linked to price are INCLUDED!'
  },
  {
    title: 'Cost of Capital (WACC), Capital Structure & Leverages',
    level: 'Intermediate',
    subject: 'Paper-6A: Financial Management',
    keywords: 'cost of capital wacc kd ke kp kr capital structure net income noi mm approach leverages operating financial combined eps ebit',
    overview: 'Financial Management financing decisions balance debt and equity using **Cost of Capital (`WACC`)**, **Capital Structure Theories** (`NI`, `NOI`, `Traditional`, `MM`), and **Leverage Analysis** (`DOL`, `DFL`, `DCL`) to maximise shareholders\' wealth.',
    sections: [
      {
        heading: 'Specific Costs & WACC Formulas',
        formula: 'WACC (Ko) = (Wd × Kd) + (Wp × Kp) + (We × Ke) + (Wr × Kr)',
        bullets: [
          '**Redeemable Debt (`Kd`):** `[ I(1 − t) + (RV − NP)/n ] ÷ [ (RV + NP)/2 ]`.',
          '**Cost of Equity (`Ke`):** CAPM: `Rf + β(Rm − Rf)` OR Dividend Growth: `(D1 / P0) + g`.',
          '**Weights:** Market Value weights reflect true economic opportunity cost better than Book Value weights (split retained earnings & equity proportionally when using Market Value).'
        ]
      },
      {
        heading: 'Operating, Financial & Combined Leverage',
        bullets: [
          '**Operating Leverage (`DOL`):** `Contribution ÷ EBIT` (measures business/fixed operating cost risk).',
          '**Financial Leverage (`DFL`):** `EBIT ÷ [EBT − PD/(1−t)]` (measures financial/interest risk).',
          '**Combined Leverage (`DCL`):** `DOL × DFL = Contribution ÷ EBT` (measures % change in EPS for 1% change in Sales).'
        ]
      }
    ],
    tip: 'Always convert Interest into **after-tax (`I × (1 − t)`)** when computing `Kd`, never double-count Retained Earnings separately in Market Value WACC, and compute `EBIT-EPS Indifference Point` by equating EPS under both financing plans!'
  },
  {
    title: 'Working Capital Management & Capital Budgeting (NPV / IRR)',
    level: 'Intermediate',
    subject: 'Paper-6A: Financial Management',
    keywords: 'working capital operating cycle npv irr payback profitability index capital budgeting cash flows depreciation tax shield',
    overview: 'Investment Decisions (`Capital Budgeting`) evaluate long-term projects using discounted cash flow techniques (`NPV`, `IRR`, `PI`), while **Working Capital Management** balances liquidity and profitability across Receivables, Inventory, Payables, and Cash.',
    sections: [
      {
        heading: 'Capital Budgeting Cash Flows & Criteria',
        formula: 'NPV = Sum of PV of Future Cash Inflows − Initial Cash Outflow  |  CFAT = (PBT)(1−t) + Depreciation',
        bullets: [
          '**Relevant Cash Flows:** Incremental **after-tax** cash flows (ignore sunk costs; include opportunity costs & working capital introduced at Year 0 and released at project end).',
          '**Decision Rules:** Accept if **NPV > 0**, **PI > 1**, or **IRR > Cost of Capital (`Ko`)**. If mutually exclusive projects conflict in ranking, prefer **NPV** (reinvestment assumption at `Ko`).'
        ]
      },
      {
        heading: 'Operating Cycle & Working Capital Estimation',
        bullets: [
          '**Operating Cycle (`Days`):** `RM Storage + WIP Conversion + FG Storage + Debtors Collection − Creditors Payment Period`.',
          '**Cash Cost Basis:** Value WIP at 100% RM + 50% Labour/Overheads (unless specified), and value Finished Goods & Debtors at **Cost of Sales** (excluding depreciation on Cash Cost basis).'
        ]
      }
    ],
    tip: 'Don\'t forget to add back **Depreciation Tax Shield (`Dep × Tax Rate`)** when computing annual CFAT, and release **Working Capital + Salvage Value (adjusted for tax if block closes)** in the terminal year!'
  },
  {
    title: 'Overheads, Activity-Based Costing (ABC) & Cost Sheet',
    level: 'Intermediate',
    subject: 'Paper-4: Cost and Management Accounting',
    keywords: 'overheads absorption costing activity based costing abc cost driver cost pool cost sheet prime cost works cost cogs',
    overview: 'Cost accumulation classifies expenses via a **Cost Sheet** and assigns indirect costs either through **Traditional Overhead Absorption** (primary/secondary distribution + machine/labour hour rates) or **Activity-Based Costing (ABC)** using specific cost drivers.',
    sections: [
      {
        heading: 'Cost Sheet Hierarchy (ICAI Format)',
        formula: 'Prime Cost -> Works/Factory Cost -> Cost of Production -> COGS -> Cost of Sales -> Sales',
        bullets: [
          '**Prime Cost:** Direct Material Consumed (`Op. RM + Purchases − Cl. RM`) + Direct Labour + Direct Expenses.',
          '**Factory / Works Cost:** Prime Cost + Factory Overheads + Op. WIP − Cl. WIP.',
          '**Cost of Production:** Works Cost + Quality Control + R&D + Admin OH (related to production) − Scrap Credit.',
          '**Cost of Sales:** COP + Op. FG − Cl. FG + General Admin + Selling & Distribution Overheads.'
        ]
      },
      {
        heading: 'Activity-Based Costing (ABC) vs. Traditional Absorption',
        bullets: [
          '**Four Steps in ABC:** (1) Identify major activities, (2) Create homogeneous **Cost Pools**, (3) Select appropriate **Cost Drivers** (e.g., setups, purchase orders, inspections), (4) Assign overheads using `Cost Driver Rate × Activity Consumed`.',
          '**Why ABC:** Eliminates cross-subsidisation where high-volume simple products over-absorb overheads and low-volume complex products are under-costed.'
        ]
      }
    ],
    tip: 'Show **Reciprocal Service Department Re-apportionment** clearly using **Simultaneous Equation**, **Repeated Distribution**, or **Trial & Error Method**, and always present Cost per Unit alongside Total Cost in Cost Sheet!'
  },
  {
    title: 'Ind AS 109 (Financial Instruments) & Ind AS 115 / 116 (Revenue & Leases)',
    level: 'Final',
    subject: 'Paper-1: Financial Reporting',
    keywords: 'ind as 109 ind as 115 ind as 116 financial instruments ecl amortized cost fvtpl fvoci revenue recognition 5 step lease rou liability',
    overview: 'Ind AS 109, 115, and 116 represent the three highest-weightage Financial Reporting standards covering Financial Instruments (`Ind AS 109`), 5-Step Revenue Recognition (`Ind AS 115`), and Single On-Balance-Sheet Lessee Accounting (`Ind AS 116`).',
    sections: [
      {
        heading: 'Ind AS 109 — Classification & Impairment (ECL)',
        bullets: [
          '**Financial Assets (Business Model + SPPI Test):** (1) **Amortised Cost** (`Hold to Collect` + SPPI), (2) **FVOCI** (`Hold to Collect & Sell` + SPPI, or irrevocable election for non-trading equity), (3) **FVTPL** (residual / held for trading).',
          '**Compound Financial Instruments:** Split convertible bonds into **Liability Component** (PV of contractual cash flows at market rate for non-convertible debt) and **Equity Component** (residual).',
          '**Expected Credit Loss (`ECL`):** 12-month ECL (Stage 1) -> Lifetime ECL on significant credit risk increase (Stage 2/3); Simplified approach uses Lifetime ECL for trade receivables.'
        ]
      },
      {
        heading: 'Ind AS 115 (5-Step Revenue Model) & Ind AS 116 (Leases)',
        bullets: [
          '**Ind AS 115 Five Steps:** (1) Identify Contract, (2) Identify Performance Obligations (`PO`), (3) Determine Transaction Price (variable consideration, significant financing component), (4) Allocate Price based on Standalone Selling Price, (5) Recognise Revenue **over time** or at a **point in time** when control transfers.',
          '**Ind AS 116 (Lessee):** Recognise **Right-of-Use (ROU) Asset** + **Lease Liability** (at PV of lease payments discounted at implicit rate/IBR), depreciating ROU and unwinding interest via effective interest method (exemptions: <= 12 months short-term or low-value assets).'
        ]
      }
    ],
    tip: 'In **Ind AS 109** compound instrument & loan modification problems, prepare a complete **Effective Interest Rate (`EIR`) Amortisation Table** (`Opening | Interest @ EIR | Cash Paid | Closing`) year-by-year so every journal entry is verified.'
  },
  {
    title: 'Transfer Pricing, International Taxation & DTAA (Final Paper 4)',
    level: 'Final',
    subject: 'Paper-4: Direct Tax Laws and International Taxation',
    keywords: 'transfer pricing arm length price alp sec 92 associated enterprise international taxation dtaa sec 90 91 pe permanent establishment equalization',
    overview: 'International Taxation governs cross-border income (`Non-Resident Taxation`, `DTAA Relief Sec. 90/91`), while **Transfer Pricing (`Sections 92–92F`)** mandates that international transactions (and Specified Domestic Transactions) between **Associated Enterprises (`AE`)** be priced at the **Arm\'s Length Price (`ALP`)**.',
    sections: [
      {
        heading: 'Transfer Pricing Methods & Safe Harbours (Sec. 92C)',
        bullets: [
          '**Five Methods + Other Method:** (1) Comparable Uncontrolled Price (**CUP**), (2) Resale Price Method (**RPM**), (3) Cost Plus Method (**CPM**), (4) Profit Split Method (**PSM**), (5) Transactional Net Margin Method (**TNMM**), plus Rule 10AB.',
          '**Range & Tolerance Band:** Where > 5 comparables exist, apply **35th to 65th percentile** range (`median` if outside); otherwise arithmetic mean with **1% (wholesale trading) / 3% (others)** tolerance band.',
          '**Secondary Adjustment (`Sec. 92CE`):** Excess money arising from primary adjustment > ₹1 crore not repatriated within 90 days is treated as a **deemed loan** attracting imputed interest.'
        ]
      },
      {
        heading: 'Double Taxation Relief (Sections 90 & 91)',
        bullets: [
          '**Bilateral Relief (`Sec. 90`):** Apply **DTAA** vs. Income-tax Act — whichever is **more beneficial** to the assessee prevails.',
          '**Unilateral Relief (`Sec. 91`):** Where no DTAA exists, a Resident in India gets deduction equal to **lower of Indian rate of tax or Foreign rate of tax** on doubly taxed foreign income.'
        ]
      }
    ],
    tip: 'Notice in **Sec. 92(3)** that Transfer Pricing provisions **never apply if they reduce total income taxable in India** or increase loss! Always test the directional tax impact before proposing a downward adjustment.'
  },
  {
    title: 'Financial Statements of Not-for-Profit Organisations (NPO) & Bills of Exchange',
    level: 'Foundation',
    subject: 'Paper-1: Accounting',
    keywords: 'npo not for profit receipts payments income expenditure subscription fund accounting bills of exchange promissory note dishonour noting charges',
    overview: 'Not-for-Profit Organisations (`NPOs`) prepare a Receipts & Payments A/c (cash summary), Income & Expenditure A/c (accrual surplus/deficit), and Balance Sheet; **Bills of Exchange** govern negotiable credit instruments (`Negotiable Instruments Act, 1881`) and their accounting upon honour, discounting, endorsement, or dishonour.',
    sections: [
      {
        heading: 'NPO Core Statements & Adjustments',
        bullets: [
          '**Receipts & Payments vs. Income & Expenditure:** R&P records all cash/bank receipts & payments (capital + revenue, any period); I&E mirrors P&L on **accrual basis** (revenue items for **current year only** -> Surplus/Deficit added to Capital Fund).',
          '**Subscription Account:** `Current Year Subscription = Cash Received + Closing Outstanding − Opening Outstanding + Opening Advance − Closing Advance`.',
          '**Specific Funds:** Donations/incomes/expenses relating to a specific fund (e.g., Prize Fund, Tournament Fund) are adjusted directly inside that Fund on the Liability side (if fund turns negative, excess is debited to I&E).'
        ]
      },
      {
        heading: 'Bills of Exchange Accounting',
        bullets: [
          '**Due Date:** Bill Term + **3 Days of Grace** (if due date falls on public holiday -> preceding business day; emergency holiday -> succeeding day).',
          '**Dishonour & Noting Charges:** Recoverable from the **Drawee (`Acceptor`)** regardless of whether the bill was retained, discounted, sent for collection, or endorsed.'
        ]
      }
    ],
    tip: 'Prepare **T-accounts for Subscription A/c and Consumable Stores (Creditors + Stock)** in NPO questions to avoid sign errors between opening/closing outstanding and advances!'
  },
  {
    title: 'Theory of Demand, Supply & Price Determination in Markets',
    level: 'Foundation',
    subject: 'Paper-4: Business Economics',
    keywords: 'demand supply elasticity price determination perfect competition monopoly monopolistic oligopoly kinked demand equilibrium',
    overview: 'Microeconomics analyses consumer behaviour via Law of Demand & Elasticity, producer behaviour via Cost & Production functions, and **Price Determination (`MR = MC`)** across Perfect Competition, Monopoly, Monopolistic Competition, and Oligopoly.',
    sections: [
      {
        heading: 'Elasticity Formulas & Market Equilibria',
        formula: 'Profit Maximisation Condition (All Markets): MR = MC  and  MC cuts MR from below',
        bullets: [
          '**Price Elasticity of Demand (`Ed`):** `% Change in Quantity Demanded ÷ % Change in Price`; Arc Elasticity `[(Q2−Q1)/(Q2+Q1)] × [(P2+P1)/(P2−P1)]`.',
          '**Perfect Competition:** Large buyers/sellers, homogeneous product, firm is **Price Taker (`AR = MR = Price`)**; earns **normal profit only (`AR = LAC`)** in long run.',
          '**Monopoly & Monopolistic Competition:** Downward-sloping AR & MR (`AR > MR`); **Price Discrimination** in monopoly works when elasticities differ across sub-markets (`MR1 = MR2 = MC`).',
          '**Oligopoly:** Interdependence -> Sweezy\'s **Kinked Demand Curve** (upper segment elastic, lower segment inelastic -> price rigidity).'
        ]
      }
    ],
    tip: 'Memorise the **Short-Run Shut-Down Point (`P < AVC`)** and remember that in **Monopolistic Competition**, firms earn normal profit in the long run while operating with **excess capacity**.'
  }
];

function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DoubtDecoderModule = {
  chatHistory: [],
  _fuseInstance: null,
  _indexedDocs: null,
  _pdfTextCache: new Map(),

  invalidateIndex() {
    this._fuseInstance = null;
    this._indexedDocs = null;
  },

  /**
   * Build and cache a Fuse.js search index over built-in CA concepts, uploaded handouts,
   * syllabus units, chapters, illustrations, mock questions, and past paper metadata.
   */
  getSearchEngine() {
    if (typeof window !== 'undefined') {
      window.cajsResetDecoderCache = () => this.invalidateIndex();
    }

    if (this._fuseInstance && this._indexedDocs) {
      return { fuse: this._fuseInstance, docs: this._indexedDocs };
    }

    const docs = [];
    const seenKeys = new Set();
    const chapterMetaById = new Map();

    CA_KNOWLEDGE_CARDS.forEach((card, idx) => {
      const sectionText = (card.sections || [])
        .map(s => `${s.heading} ${s.intro || ''} ${(s.bullets || []).join(' ')}`)
        .join(' ');
      docs.push({
        id: `concept_${idx}`,
        kind: 'concept',
        title: card.title,
        level: card.level,
        subject: card.subject,
        keywords: card.keywords,
        summary: `${card.overview} ${sectionText}`,
        card,
        priority: 'High'
      });
    });

    Object.entries(SYLLABUS_DATA || {}).forEach(([datasetKey, subjects]) => {
      if (!Array.isArray(subjects)) return;
      const level = datasetKey.split('_')[0];
      subjects.forEach(sub => {
        (sub.chapters || []).forEach(ch => {
          chapterMetaById.set(ch.id, { name: ch.name, subject: sub.subject, level, weightage: ch.weightage });
          const cleanNotes = stripHtml(ch.notes);
          const chKey = `ch::${level}::${ch.id}`;
          if (!seenKeys.has(chKey)) {
            seenKeys.add(chKey);
            const unitNames = (ch.units || []).map(u => u.name).filter(Boolean).join(', ');
            const illustrations = ch.illustrations || [];
            const illusText = illustrations.map(ill => `${ill.q} ${ill.a}`).join(' ');

            const unitDetails = (ch.units || []).map(u => ({
              name: u.name,
              notes: stripHtml(u.notes)
            })).filter(u => u.name);

            docs.push({
              id: chKey,
              chapterId: ch.id,
              kind: 'chapter',
              title: ch.name,
              level,
              subject: sub.subject,
              priority: ch.weightage || 'Medium',
              keywords: `${ch.name} ${unitNames} ${sub.subject}`,
              summary: cleanNotes || `Core chapter in ${sub.subject} (CA ${level}).`,
              unitNames,
              unitDetails,
              pdfUrls: ch.pdfUrls || [],
              illustrations,
              illusText
            });
          }

          (ch.units || []).forEach((unit, uIdx) => {
            const unitName = unit?.name || '';
            if (!unitName) return;
            const unitKey = `unit::${level}::${ch.id}::${uIdx}`;
            if (seenKeys.has(unitKey)) return;
            seenKeys.add(unitKey);

            const unitNotes = stripHtml(unit.notes || ch.notes);
            const allChapterUnits = (ch.units || []).map(u => ({ name: u.name, notes: stripHtml(u.notes) })).filter(u => u.name);
            docs.push({
              id: unitKey,
              chapterId: ch.id,
              kind: 'unit',
              title: unitName,
              parentChapter: ch.name,
              level,
              subject: sub.subject,
              priority: ch.weightage || 'Medium',
              keywords: `${unitName} ${ch.name} ${sub.subject}`,
              summary: unitNotes || stripHtml(ch.notes),
              chapterNotes: cleanNotes,
              unitDetails: allChapterUnits,
              pdfUrls: unit.url ? [unit.url, ...(ch.pdfUrls || [])] : (ch.pdfUrls || []),
              illustrations: ch.illustrations || []
            });
          });
        });
      });
    });

    // Index any study materials uploaded by the user inside Syllabus Explorer
    Object.entries(State.uploadedMaterials || {}).forEach(([chId, files]) => {
      if (!Array.isArray(files)) return;
      const meta = chapterMetaById.get(chId) || { name: 'Uploaded Study Guide', subject: 'Syllabus Upload', level: State.user?.examLevel || 'Intermediate' };
      files.forEach((file, fIdx) => {
        const rawText = String(file?.text || '').trim();
        if (!rawText) {
          docs.push({
            id: `uploaded_${chId}_${fIdx}_meta`,
            kind: 'uploaded',
            chapterId: chId,
            title: file.name,
            parentChapter: meta.name,
            level: meta.level,
            subject: meta.subject,
            keywords: `${file.name} ${meta.name} ${meta.subject}`,
            summary: `Uploaded file "${file.name}" attached to ${meta.name}.`,
            excerpt: ''
          });
          return;
        }
        // Chunk uploaded text into ~700 char passages for accurate Fuse.js paragraph retrieval
        const chunkSize = 700;
        for (let pos = 0, cIdx = 0; pos < rawText.length && cIdx < 60; pos += chunkSize, cIdx++) {
          const slice = rawText.slice(pos, pos + chunkSize).trim();
          if (slice.length < 30) continue;
          docs.push({
            id: `uploaded_${chId}_${fIdx}_${cIdx}`,
            kind: 'uploaded',
            chapterId: chId,
            title: file.name,
            parentChapter: meta.name,
            level: meta.level,
            subject: meta.subject,
            keywords: `${file.name} ${meta.name} ${slice.slice(0, 220)}`,
            summary: slice,
            excerpt: slice
          });
        }
      });
    });

    (MOCK_QUESTIONS || []).forEach((q, idx) => {
      docs.push({
        id: q.id || `mq_${idx}`,
        kind: 'question',
        title: q.chapter || q.subject,
        level: (q.subject || '').includes('Ind AS') ? 'Final' : 'Foundation',
        subject: q.subject || 'CA Practice',
        priority: q.difficulty || 'Medium',
        keywords: `${q.subject} ${q.chapter} ${q.question}`,
        summary: q.question,
        answer: q.answer,
        notes: q.notes || ''
      });
    });

    ['PYQ', 'RTP', 'MTP'].forEach(type => {
      ((MOCK_PAPERS && MOCK_PAPERS[type]) || []).forEach(paper => {
        docs.push({
          id: paper.id,
          kind: 'paper',
          title: paper.title,
          level: paper.level,
          subject: paper.subject,
          priority: type,
          keywords: `${paper.title} ${paper.subject} ${paper.month} ${paper.year} ${type}`,
          summary: `${paper.title} (${paper.month} ${paper.year}) for CA ${paper.level}. Open the **PYQ, RTP & MTP** tab to inspect or attempt this paper.`
        });
      });
    });

    this._indexedDocs = docs;
    this._fuseInstance = new Fuse(docs, {
      includeScore: true,
      shouldSort: true,
      threshold: 0.35,
      ignoreLocation: true,
      fieldNormWeight: 0.2,
      minMatchCharLength: 2,
      keys: [
        { name: 'title', weight: 0.42 },
        { name: 'keywords', weight: 0.35 },
        { name: 'summary', weight: 0.13 },
        { name: 'illusText', weight: 0.05 },
        { name: 'subject', weight: 0.05 }
      ]
    });

    return { fuse: this._fuseInstance, docs };
  },

  extractKeywords(queryText) {
    const tokens = String(queryText || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 1 && !STOP_WORDS.has(w));
    return tokens.length > 0 ? tokens.join(' ') : String(queryText || '').trim();
  },

  validateCaQuery(queryText) {
    const text = String(queryText || '').trim();
    if (!text) return null;

    // 1. Validate Ind AS references first (before plain AS check)
    const indAsMatches = [...text.matchAll(/\bInd[\s-]*AS[\s-]*(\d+)\b/gi)];
    for (const m of indAsMatches) {
      const num = parseInt(m[1], 10);
      if (!VALID_ICAI_IND_AS.has(num)) {
        const prefix = num >= 100 ? '101–117' : '1–41';
        return {
          valid: false,
          code: `Ind AS ${num}`,
          message: `This is not a valid ICAI question — **there is no Ind AS ${num}** notified under Indian Accounting Standards.`,
          suggestion: `Valid Ind AS numbers are within **Ind AS ${prefix}** (for example: Ind AS 1, 2, 7, 12, 16, 19, 36, 37, 38, 103, 109, 110, 115, 116).`
        };
      }
    }

    // 2. Validate SA (Standards on Auditing) references
    const saMatches = [...text.matchAll(/\bSA[\s-]*(\d+)\b/gi)];
    for (const m of saMatches) {
      const num = parseInt(m[1], 10);
      if (!VALID_ICAI_SA.has(num)) {
        const seriesStart = Math.floor(num / 100) * 100;
        const nearby = [...VALID_ICAI_SA].filter(n => Math.floor(n / 100) * 100 === seriesStart).map(n => `SA ${n}`);
        const nearbyNote = nearby.length > 0
          ? `Valid ICAI Standards in the **${seriesStart}-series** are: **${nearby.join(', ')}**.`
          : `Valid ICAI Standards on Auditing fall in series **SA 200–299, 300–450, 500–580, 600–620, 700–720, and 800–810**.`;
        return {
          valid: false,
          code: `SA ${num}`,
          message: `This is not a valid ICAI question — **there is no SA ${num}** in the ICAI Standards on Auditing.`,
          suggestion: nearbyNote
        };
      }
    }

    // 3. Validate plain AS (Accounting Standards) references (skip Ind AS matches)
    const cleanedNoInd = text.replace(/\bInd[\s-]*AS[\s-]*\d+\b/gi, ' ');
    const asMatches = [...cleanedNoInd.matchAll(/\bAS[\s-]*(\d+)\b/gi)];
    for (const m of asMatches) {
      const num = parseInt(m[1], 10);
      if (WITHDRAWN_ICAI_AS.has(num)) {
        return {
          valid: false,
          code: `AS ${num}`,
          message: `**AS ${num}** is no longer an active ICAI Accounting Standard.`,
          suggestion: WITHDRAWN_ICAI_AS.get(num)
        };
      }
      if (!VALID_ICAI_AS.has(num)) {
        return {
          valid: false,
          code: `AS ${num}`,
          message: `This is not a valid ICAI question — **there is no AS ${num}** in ICAI Accounting Standards.`,
          suggestion: `Active ICAI Accounting Standards are **AS 1–5, 7, 9–29** (e.g., AS 2, AS 3, AS 10, AS 13, AS 16, AS 19, AS 26, AS 29).`
        };
      }
    }

    // 4. Validate SQC, SRE, SAE, SRS references
    for (const [prefix, validSet] of Object.entries(VALID_OTHER_ENGAGEMENT_STDS)) {
      const re = new RegExp(`\\b${prefix}[\\s-]*(\\d+)\\b`, 'gi');
      for (const m of text.matchAll(re)) {
        const num = parseInt(m[1], 10);
        if (!validSet.has(num)) {
          return {
            valid: false,
            code: `${prefix} ${num}`,
            message: `This is not a valid ICAI question — **there is no ${prefix} ${num}** issued by ICAI.`,
            suggestion: `Valid **${prefix}** standards in ICAI are: **${[...validSet].map(n => `${prefix} ${n}`).join(', ')}**.`
          };
        }
      }
    }

    return { valid: true };
  },

  formatInvalidQuestionAnswer(validation) {
    return [
      '### 🤖 AI Mentor Answer',
      `#### ⚠️ Not a Correct / Valid ICAI Question (${validation.code})\n${validation.message}`,
      validation.suggestion ? `#### ✅ Valid ICAI References\n*   ${validation.suggestion}\n*   Please check the standard number and ask again.` : '',
      '---\n*✨ Generated by CA TUTOR JS AI Mentor.*'
    ].filter(Boolean).join('\n\n');
  },

  searchKnowledge(queryText) {
    const { fuse } = this.getSearchEngine();
    const userLevel = State.user?.examLevel || 'Intermediate';
    const cleaned = this.extractKeywords(queryText);
    const queryTokens = cleaned.split(/\s+/).filter(Boolean);
    const specificTokens = queryTokens.filter(t => !GENERIC_TOKENS.has(t));
    const numericCodes = [...String(queryText || '').matchAll(/\b\d{2,4}\b/g)]
      .map(m => m[0])
      .filter(n => !/^20(2[0-9]|1[0-9])$/.test(n)); // Exclude exam years like 2025/2013 unless part of specific match

    const candidateHits = new Map();
    const collectHits = (hits) => {
      hits.forEach(h => {
        if (!h || !h.item) return;
        const prev = candidateHits.get(h.item.id);
        if (!prev || (h.score ?? 1) < (prev.score ?? 1)) {
          candidateHits.set(h.item.id, h);
        }
      });
    };

    collectHits(fuse.search(queryText.trim(), { limit: 15 }));
    if (cleaned && cleaned !== queryText.trim().toLowerCase()) {
      collectHits(fuse.search(cleaned, { limit: 20 }));
    }
    queryTokens.filter(t => t.length >= 2).slice(0, 6).forEach(token => {
      collectHits(fuse.search(token, { limit: 10 }));
    });

    const ranked = [...candidateHits.values()].map(hit => {
      const item = hit.item;
      const titleAndKw = `${item.title || ''} ${item.keywords || ''}`.toLowerCase();
      const haystack = `${titleAndKw} ${item.summary || ''} ${item.subject || ''}`.toLowerCase();

      let matchedCount = 0;
      let titleKwMatches = 0;
      queryTokens.forEach(tok => {
        if (haystack.includes(tok)) matchedCount++;
        if (titleAndKw.includes(tok)) titleKwMatches++;
      });

      const specificMatched = specificTokens.length === 0
        ? true
        : specificTokens.some(tok => titleAndKw.includes(tok) || haystack.includes(tok));

      // If user explicitly asked about a numeric section/standard code (e.g. 750 or 999),
      // require exact token-boundary match so bogus numbers don't match substrings like "1999".
      const numberMatched = numericCodes.length === 0
        ? true
        : numericCodes.some(num => new RegExp(`\\b${num}\\b`).test(haystack));

      const coverage = queryTokens.length > 0 ? matchedCount / queryTokens.length : 0;
      const titleCoverage = queryTokens.length > 0 ? titleKwMatches / queryTokens.length : 0;
      const exactPhraseBonus = titleAndKw.includes(cleaned) ? 0.35 : 0;
      const levelBonus = item.level === userLevel ? 0.08 : 0;
      const kindBonus = item.kind === 'concept' ? 0.22 : item.kind === 'unit' ? 0.06 : item.kind === 'chapter' ? 0.03 : 0;
      const fuseSim = Math.max(0, 1 - (hit.score ?? 0.5));

      const relevance = (titleCoverage * 0.45) + (coverage * 0.25) + (fuseSim * 0.20) + exactPhraseBonus + levelBonus + kindBonus;
      return { item, relevance, specificMatched: specificMatched && numberMatched, titleCoverage };
    });

    return ranked
      .filter(r => r.specificMatched)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 8);
  },

  formatConceptCard(card) {
    const blocks = [`### 🤖 AI Mentor Answer`];
    blocks.push(`#### ${card.title}\n${card.overview}`);

    (card.sections || []).forEach(sec => {
      const secLines = [`#### ${sec.heading}`];
      if (sec.intro) secLines.push(sec.intro);
      if (sec.formula) secLines.push(`$$${sec.formula}$$`);
      if (sec.note) secLines.push(sec.note);

      if (sec.bullets?.length) {
        secLines.push(sec.bullets.map(b => `*   ${b}`).join('\n'));
      }

      if (sec.subgroups?.length) {
        sec.subgroups.forEach(sg => {
          secLines.push(`**${sg.label}**\n${sg.bullets.map(b => `*   ${b}`).join('\n')}`);
        });
      }

      blocks.push('---');
      blocks.push(secLines.join('\n\n'));
    });

    if (card.tip) {
      blocks.push('---');
      blocks.push(`#### 💡 CA Exam Tip\n> ${card.tip}`);
    }

    return blocks;
  },

  findRelevantIllustrations(illustrations, queryText, maxCount = 3) {
    if (!Array.isArray(illustrations) || illustrations.length === 0) return [];
    const cleaned = this.extractKeywords(queryText);
    const tokens = cleaned.split(/\s+/).filter(t => t.length >= 3 && !GENERIC_TOKENS.has(t));
    if (tokens.length === 0) return illustrations.slice(0, maxCount);

    const scored = illustrations.map(ill => {
      const hay = `${ill.q || ''} ${ill.a || ''}`.toLowerCase();
      const hits = tokens.filter(t => hay.includes(t)).length;
      return { ill, hits };
    });

    const matched = scored.filter(s => s.hits > 0).sort((a, b) => b.hits - a.hits).map(s => s.ill);
    return matched.slice(0, maxCount);
  },

  cleanPdfNoise(text) {
    return String(text || '')
      .replace(/©\s*The\s*Institute\s*of\s*Chartered\s*Accountants\s*of\s*India/gi, ' ')
      .replace(/SUGGESTED\s+ANSWERS?\s*:?\s*[A-Z\s&-]{0,40}/gi, ' ')
      .replace(/PAPER\s*[–-]\s*\d+\s*:\s*[A-Za-z\s,&-]+/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  },

  trimToCleanBoundary(slice) {
    let s = String(slice || '').trim();
    // Avoid starting mid-word if there's an early space
    if (s.length > 80 && !/^[A-Z0-9(\[]/.test(s)) {
      const firstSpace = s.indexOf(' ');
      if (firstSpace > 0 && firstSpace < 24) s = s.slice(firstSpace + 1).trim();
    }
    // End cleanly at sentence boundary or last space
    const lastPeriod = s.lastIndexOf('.');
    if (lastPeriod > s.length * 0.65) {
      s = s.slice(0, lastPeriod + 1).trim();
    } else {
      const lastSpace = s.lastIndexOf(' ');
      if (lastSpace > s.length * 0.7) s = s.slice(0, lastSpace).trim() + '...';
    }
    return s;
  },

  searchUploadedMaterials(queryText) {
    const cleaned = this.extractKeywords(queryText);
    const tokens = cleaned.split(/\s+/).filter(t => t.length >= 2 && !GENERIC_TOKENS.has(t));
    const uploadedDocs = (this._indexedDocs || []).filter(d => d.kind === 'uploaded' && d.excerpt);
    if (uploadedDocs.length === 0) return [];

    const subFuse = new Fuse(uploadedDocs, {
      includeScore: true,
      ignoreLocation: true,
      threshold: 0.48,
      minMatchCharLength: 2,
      keys: ['title', 'parentChapter', 'excerpt']
    });
    const hits = subFuse.search(cleaned || queryText, { limit: 6 });
    return hits
      .filter(h => {
        if (!h?.item?.excerpt) return false;
        const lower = h.item.excerpt.toLowerCase();
        return tokens.length === 0 || tokens.some(t => lower.includes(t));
      })
      .slice(0, 2)
      .map(h => h.item);
  },

  async extractPdfText(url, maxPages = 16) {
    if (typeof window === 'undefined' || !window.pdfjsLib || !url) return '';
    if (this._pdfTextCache.has(url)) return this._pdfTextCache.get(url);

    const readDoc = async (disableWorker) => {
      if (!disableWorker) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      const encoded = url.startsWith('http') ? url : encodeURI(url);
      const pdf = await window.pdfjsLib.getDocument({ url: encoded, disableWorker }).promise;
      const limit = Math.min(pdf.numPages || 0, maxPages);
      const pages = [];
      for (let i = 1; i <= limit; i++) {
        const page = await pdf.getPage(i);
        const tc = await page.getTextContent();
        const line = tc.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
        if (line) pages.push(line);
      }
      return pages.join('\n').trim();
    };

    const task = (async () => {
      try {
        const txt = await readDoc(false);
        this._pdfTextCache.set(url, txt);
        return txt;
      } catch (e) {
        try {
          const txt = await readDoc(true);
          this._pdfTextCache.set(url, txt);
          return txt;
        } catch (err2) {
          this._pdfTextCache.set(url, '');
          return '';
        }
      }
    })();

    const timeout = new Promise(res => setTimeout(() => res(''), 5500));
    return Promise.race([task, timeout]);
  },

  splitPdfPassages(text, sourceLabel, kindLabel) {
    const clean = this.cleanPdfNoise(text);
    if (clean.length < 40) return [];
    const chunks = [];
    const step = 750;
    const width = 980;
    for (let pos = 0; pos < clean.length && chunks.length < 48; pos += step) {
      const excerpt = this.trimToCleanBoundary(clean.slice(pos, pos + width));
      if (excerpt.length >= 40) {
        chunks.push({ sourceLabel, kindLabel, excerpt });
      }
    }
    return chunks;
  },

  async searchSameOriginPdf(primary, queryText) {
    const urls = (primary?.pdfUrls || []).filter(u => u && (u.startsWith('./') || u.startsWith('/')));
    if (urls.length === 0) return [];

    const text = await this.extractPdfText(urls[0], 15);
    if (!text) return [];
    const chunks = this.splitPdfPassages(text, primary.title || 'Syllabus PDF', 'Study Material');
    if (chunks.length === 0) return [];
    const pdfFuse = new Fuse(chunks, { includeScore: true, ignoreLocation: true, threshold: 0.45, keys: ['excerpt'] });
    const cleaned = this.extractKeywords(queryText);
    return pdfFuse.search(cleaned || queryText, { limit: 2 }).map(h => h.item.excerpt);
  },

  selectCandidatePapers(queryText, primary) {
    const userLevel = primary?.level || State.user?.examLevel || 'Intermediate';
    const targetSubject = (primary?.subject || '').toLowerCase();
    const qLower = String(queryText || '').toLowerCase();
    const cleaned = this.extractKeywords(queryText);
    const tokens = cleaned.split(/\s+/).filter(t => t.length >= 3);

    const subjectAliases = [
      { match: /account|as[\s-]?\d|ind as|brs|depreciation|partnership|cash flow|inventory|inventories|reconstruction|buy.?back|branch/i, key: 'account' },
      { match: /contract|sale of goods|unpaid seller|company|companies|llp|fema|negotiable|general clauses|statute|incorporat/i, key: 'law' },
      { match: /income.?tax|tds|tcs|capital gain|pgbp|salary|salaries|house property|residential|deduction|assessment|transfer pricing/i, key: 'tax' },
      { match: /gst|input tax credit|itc|supply|e.?way|customs/i, key: 'gst' },
      { match: /cost|variance|marginal|standard costing|overheads|budget|process|abc|service costing/i, key: 'cost' },
      { match: /audit|sa[\s-]?\d|vouching|verification|ethics|bank audit|forensic|nbcf/i, key: 'audit' },
      { match: /fm|wacc|cost of capital|leverage|working capital|dividend|npv|irr|derivative|portfolio|mutual fund|merger|strategic|swot/i, key: 'fm' },
      { match: /economic|demand|supply|elasticity|national income|money market|fiscal|business cycle/i, key: 'economic' },
      { match: /math|probability|regression|correlation|index number|annuity|time value|logical/i, key: 'quantitative' }
    ];
    const inferredKey = subjectAliases.find(a => a.match.test(qLower))?.key || '';

    const paperMatchesSubject = (p) => {
      const pSub = `${p.subject || ''} ${p.title || ''}`.toLowerCase();
      if (targetSubject) {
        const subPrefix = targetSubject.split(':')[0].trim().replace(/([0-9])[ab]$/i, '$1');
        const subCore = (targetSubject.split(':')[1] || targetSubject).split('(')[0].trim();
        if (subPrefix && pSub.includes(subPrefix)) return true;
        if (subCore && pSub.includes(subCore.slice(0, 12))) return true;
      }
      if (inferredKey && pSub.includes(inferredKey)) return true;
      if (inferredKey === 'gst' && pSub.includes('tax')) return true;
      if (inferredKey === 'fm' && (pSub.includes('financial management') || pSub.includes('strategic') || pSub.includes('afm'))) return true;
      return tokens.some(t => pSub.includes(t));
    };

    const scorePaper = (p) => {
      let s = (parseInt(p.year, 10) || 2024) * 10;
      if (p.level === userLevel) s += 500;
      if (paperMatchesSubject(p)) s += 300;
      if (qLower.includes(String(p.type || '').toLowerCase())) s += 150;
      if (p.year && qLower.includes(String(p.year))) s += 100;
      if (p.month && qLower.includes(String(p.month).toLowerCase())) s += 80;
      return s;
    };

    const wave1 = [];
    const wave2 = [];
    const caps = { PYQ: 3, RTP: 2, MTP: 2 };
    for (const type of ['PYQ', 'RTP', 'MTP']) {
      let list = ((MOCK_PAPERS && MOCK_PAPERS[type]) || [])
        .filter(p => p.level === userLevel)
        .filter(p => paperMatchesSubject(p) || tokens.length === 0)
        .sort((a, b) => scorePaper(b) - scorePaper(a));

      if (list.length === 0) {
        list = ((MOCK_PAPERS && MOCK_PAPERS[type]) || []).filter(p => p.level === userLevel);
      }
      if (list[0]) wave1.push(list[0]);
      list.slice(1, caps[type]).forEach(p => wave2.push(p));
    }
    return { wave1, wave2 };
  },

  async searchPyqRtpMtpAndAnswers(queryText, primary) {
    if (typeof window === 'undefined' || !window.pdfjsLib) return [];
    const { wave1, wave2 } = this.selectCandidatePapers(queryText, primary);
    if (wave1.length === 0 && wave2.length === 0) return [];

    const cleaned = this.extractKeywords(queryText);
    const queryTokens = cleaned.split(/\s+/).filter(Boolean);
    const specificTokens = queryTokens.filter(t => t.length >= 2 && !GENERIC_TOKENS.has(t));
    const checkTokens = specificTokens.length > 0 ? specificTokens : queryTokens.filter(t => t.length >= 2);

    const loadWavePassages = async (papers) => {
      const passages = [];
      await Promise.all(papers.map(async (paper) => {
        const ansUrl = PyqMtpModule.getAnswerUrl(paper);
        const ansText = ansUrl ? await this.extractPdfText(ansUrl, 16) : '';
        if (ansText) {
          passages.push(...this.splitPdfPassages(ansText, `${paper.title} — Official Suggested Answer`, `${paper.type} Answer`));
        } else if (paper.pdfUrl) {
          const qText = await this.extractPdfText(paper.pdfUrl, 12);
          if (qText) {
            passages.push(...this.splitPdfPassages(qText, `${paper.title}`, paper.type));
          }
        }
      }));
      return passages;
    };

    const scorePassages = (passages) => {
      if (passages.length === 0) return [];
      const paperFuse = new Fuse(passages, {
        includeScore: true,
        ignoreLocation: true,
        fieldNormWeight: 0.2,
        threshold: 0.45,
        minMatchCharLength: 2,
        keys: ['excerpt']
      });

      const hits = paperFuse.search(cleaned || queryText, { limit: 12 });
      return hits
        .map(h => {
          const lower = h.item.excerpt.toLowerCase();
          const tokenHits = checkTokens.filter(t => lower.includes(t)).length;
          return { ...h.item, score: h.score ?? 1, tokenHits };
        })
        .filter(h => checkTokens.length === 0 ? h.score <= 0.42 : h.tokenHits >= 1)
        .sort((a, b) => (b.tokenHits - a.tokenHits) || (a.score - b.score));
    };

    let allPassages = await loadWavePassages(wave1);
    let ranked = scorePassages(allPassages);

    if (ranked.length < 2 && wave2.length > 0) {
      const morePassages = await loadWavePassages(wave2);
      allPassages = allPassages.concat(morePassages);
      ranked = scorePassages(allPassages);
    }

    const seenSources = new Set();
    const unique = [];
    for (const item of ranked) {
      if (seenSources.has(item.sourceLabel)) continue;
      seenSources.add(item.sourceLabel);
      unique.push(item);
      if (unique.length >= 3) break;
    }
    return unique;
  },

  async searchExternalReference(queryText) {
    if (typeof fetch !== 'function') return null;
    const cleaned = this.extractKeywords(queryText);
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 3500) : null;

    const queryTokens = cleaned.split(/\s+/).filter(t => t.length >= 3 && !GENERIC_TOKENS.has(t));

    const trySearch = async (term) => {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(term)}&srlimit=4&format=json&origin=*`;
      const res = await fetch(searchUrl, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) return null;
      const data = await res.json();
      const results = data?.query?.search || [];
      if (results.length === 0) return null;

      // Pick the first title that matches at least one key token cleanly
      const bestHit = results.find(r => {
        const hay = `${r.title || ''} ${r.snippet || ''}`.toLowerCase();
        return queryTokens.length === 0 || queryTokens.some(t => hay.includes(t));
      }) || results[0];

      const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestHit.title)}`;
      const sumRes = await fetch(summaryUrl, controller ? { signal: controller.signal } : undefined);
      if (!sumRes.ok) return null;
      const sumData = await sumRes.json();
      if (!sumData?.extract) return null;

      return {
        title: sumData.title || bestHit.title,
        extract: sumData.extract
      };
    };

    try {
      const first = await trySearch(cleaned || queryText);
      if (first) return first;
      return await trySearch(`${cleaned} accounting`);
    } catch (e) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  },

  async buildHybridAnswer(queryText) {
    const validation = this.validateCaQuery(queryText);
    if (validation && !validation.valid) {
      return this.formatInvalidQuestionAnswer(validation);
    }

    const baseText = this.formatFuseAnswer(queryText);
    const rankedMatches = this.searchKnowledge(queryText);
    const primary = rankedMatches[0]?.item || null;

    const uploadedExcerpts = this.searchUploadedMaterials(queryText);
    const [pdfExcerpts, paperMatches] = await Promise.all([
      this.searchSameOriginPdf(primary, queryText),
      this.searchPyqRtpMtpAndAnswers(queryText, primary)
    ]);

    const uploadedLength = uploadedExcerpts.reduce((sum, u) => sum + (u.excerpt?.length || 0), 0);
    const hasDetailedCard = Boolean(primary && (primary.kind === 'concept' || uploadedLength >= 350));

    // Fetch clean detailed explanation externally when topic lacks a full multi-section local card
    const citesSpecificNumber = /\b(section|sec|rule|clause|para|regulation)\s*\d+\b/i.test(queryText);
    const externalRef = (hasDetailedCard || (citesSpecificNumber && rankedMatches.length === 0 && paperMatches.length === 0))
      ? null
      : await this.searchExternalReference(queryText);

    if (rankedMatches.length === 0 && paperMatches.length === 0 && uploadedExcerpts.length === 0) {
      if (externalRef) {
        return [
          '### 🤖 AI Mentor Answer',
          `#### Overview of ${externalRef.title}\n${externalRef.extract}`,
          '---\n*✨ Generated by CA TUTOR JS AI Mentor.*'
        ].join('\n\n');
      }
      return baseText;
    }

    if (rankedMatches.length === 0 && paperMatches.length > 0) {
      const blocks = [
        '### 🤖 AI Mentor Answer',
        ...(externalRef ? [`#### Overview of ${externalRef.title}\n${externalRef.extract}`, '---'] : []),
        `#### 📝 From ICAI PYQ, RTP, MTP & Suggested Answers\n${paperMatches.map(m => `*   **[${m.sourceLabel}]:** ${m.excerpt}`).join('\n')}`,
        '---\n*✨ Generated by CA TUTOR JS AI Mentor.*'
      ];
      return blocks.join('\n\n');
    }

    const extraBlocks = [];

    if (externalRef && primary && (primary.kind === 'chapter' || primary.kind === 'unit')) {
      extraBlocks.push(`#### 📘 Detailed Concept Explanation (${externalRef.title})\n${externalRef.extract}`);
    }

    if (uploadedExcerpts.length > 0) {
      const lines = uploadedExcerpts.map(u => `*   **${u.title}** (${u.parentChapter}): ${u.excerpt}`);
      extraBlocks.push(`#### 📄 From Your Uploaded Study Material\n${lines.join('\n')}`);
    }

    if (pdfExcerpts.length > 0) {
      const lines = pdfExcerpts.map(txt => `*   ${txt}`);
      extraBlocks.push(`#### 📖 From Syllabus Study Material\n${lines.join('\n')}`);
    }

    if (paperMatches.length > 0) {
      const lines = paperMatches.map(m => `*   **[${m.sourceLabel}]:** ${m.excerpt}`);
      extraBlocks.push(`#### 📝 From ICAI PYQ, RTP, MTP & Suggested Answers\n${lines.join('\n')}`);
    }

    if (extraBlocks.length === 0) return baseText;

    const footerMarker = '\n\n---\n*✨ Generated';
    const idx = baseText.lastIndexOf(footerMarker);
    if (idx !== -1) {
      return baseText.slice(0, idx) + '\n\n---\n\n' + extraBlocks.join('\n\n---\n\n') + baseText.slice(idx);
    }
    return baseText + '\n\n---\n\n' + extraBlocks.join('\n\n---\n\n');
  },

  formatFuseAnswer(queryText) {
    const userLevel = State.user?.examLevel || 'Intermediate';
    const rankedMatches = this.searchKnowledge(queryText);

    if (rankedMatches.length === 0) {
      return `### 🤖 AI Mentor Answer

#### ⚠️ Not a Valid CA Question or No Match Found
*"${queryText}"* does not match any valid ICAI Standard, Act provision, syllabus chapter, uploaded handout, or PYQ/RTP/MTP paper in **CA ${userLevel}**.

---

#### Please Check Your Question & Try Valid Topics Like:
*   *"What is income tax?"*
*   *"Explain AS-2 Valuation of Inventories"*
*   *"What is cash flow statement?"*
*   *"How does GST Input Tax Credit work?"*
*   *"Explain SA 700 / SA 315 / SA 500"*`;
    }

    const primaryEntry = rankedMatches[0];
    const primary = primaryEntry.item;

    let parts;
    if (primary.kind === 'concept' && primary.card) {
      parts = this.formatConceptCard(primary.card);
    } else if (primary.kind === 'uploaded') {
      parts = [
        `### 🤖 AI Mentor Answer`,
        `#### 📄 From Your Uploaded Study Material: ${primary.title}\n**Chapter:** ${primary.parentChapter} · **Subject:** ${primary.subject}`,
        '---',
        `#### Detailed Study Extract\n${primary.summary}`
      ];
    } else if (primary.kind === 'unit' || primary.kind === 'chapter') {
      const priorityBadge = primary.priority === 'High' ? '🟢 High Weightage' : primary.priority === 'Low' ? '🔴 Low Weightage' : '🟡 Medium Weightage';
      parts = [
        `### 🤖 AI Mentor Answer`,
        `#### ${primary.title}${primary.parentChapter ? ` (${primary.parentChapter})` : ''}\n**Level:** CA ${primary.level} · **Subject:** ${primary.subject} · **Priority:** ${priorityBadge}`,
        '---',
        `#### Concept Overview\n${primary.summary}`
      ];
      if (primary.chapterNotes && primary.chapterNotes !== primary.summary) {
        parts.push(`#### Chapter Scope & Core Framework\n${primary.chapterNotes}`);
      }
      if (primary.unitDetails && primary.unitDetails.length > 0) {
        const unitLines = primary.unitDetails.slice(0, 6).map(u =>
          u.notes ? `*   **${u.name}:** ${u.notes}` : `*   **${u.name}**`
        );
        parts.push(`#### Key Syllabus Units & Coverage\n${unitLines.join('\n')}`);
      } else if (primary.unitNames) {
        parts.push(`#### Key Syllabus Units Covered\n${primary.unitNames.split(',').map(u => `*   ${u.trim()}`).join('\n')}`);
      }
      const matchedIllus = this.findRelevantIllustrations(primary.illustrations, queryText, 3);
      if (matchedIllus.length > 0) {
        parts.push('---');
        const illusBlocks = matchedIllus.map((ill, idx) =>
          `**Example ${idx + 1}: ${ill.q}**\n*   **Solution:** ${ill.a}`
        );
        parts.push(`#### 💡 Practical Illustrations from ICAI Study Material\n${illusBlocks.join('\n\n')}`);
      }
      parts.push('---');
      parts.push(`#### 💡 CA Exam Tip\n> Structure answers for **${primary.title}** with clear section/standard references in bold headings, show step-by-step working notes for every computation, and revise past PYQ/RTP/MTP adjustments carefully.`);
    } else if (primary.kind === 'question') {
      parts = [
        `### 🤖 AI Mentor Answer`,
        `#### Practice Question — ${primary.title}\n**Question:** ${primary.summary}`,
        '---',
        `#### Solution & Explanation\n*   **Correct Answer:** ${primary.answer}${primary.notes ? `\n*   **Explanation:** ${primary.notes}` : ''}`
      ];
    } else {
      parts = [
        `### 🤖 AI Mentor Answer`,
        `#### ${primary.title}\n${primary.summary}`
      ];
    }

    parts.push(`---\n*✨ Generated by CA TUTOR JS AI Mentor.*`);
    return parts.join('\n\n');
  },

  render(container) {
    if (this.chatHistory.length === 0) {
      this.chatHistory.push({
        sender: 'ai',
        text: `### 🎓 Welcome to the CA-JS Doubt Decoder!

I am your personal AI Study Mentor for your **CA ${State.user?.examLevel || 'Intermediate'} syllabus**, study materials, illustrations, and PYQs.

**Examples:**
*   What is income tax?
*   Explain AS-2 Valuation of Inventories.
*   How does GST Input Tax Credit work?
*   What are the rights of an Unpaid Seller?
*   Explain depreciation under Companies Act 2013.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }

    const messagesHtml = this.chatHistory.map(msg => `
      <div class="chat-bubble ${msg.sender}">
        ${this.parseMarkdown(msg.text)}
        <span style="font-size:9px;opacity:0.6;display:block;text-align:right;margin-top:6px;">
          ${msg.timestamp}
        </span>
      </div>
    `).join('');

    container.innerHTML = `
      <header class="app-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div class="header-title-container">
          <h1 class="header-branding">Doubt Decoder</h1>
          <span class="header-subtitle">24/7 study mentor trained on your CA exam syllabus & study materials</span>
        </div>
      </header>

      <div class="chat-container">
        <div class="chat-header">
          <div class="chat-avatar">AI</div>
          <div>
            <h4 style="font-size:14px;font-weight:600;">CA-JS doubt decoder</h4>
            <span style="font-size:11px;color:var(--pastel-green-dark);font-weight:500;">● Online & ready to assist</span>
          </div>
        </div>

        <div class="chat-messages" id="chat-messages-box">
          ${messagesHtml}
        </div>

        <form id="chat-input-form" class="chat-input-bar">
          <input type="text" class="chat-input" id="chat-input-field"
            placeholder="Ask a doubt (e.g. Explain AS-2 Valuation of Inventories)..."
            required autocomplete="off">
          <button type="submit" class="btn btn-primary" style="padding:12px 20px;">Send</button>
        </form>
      </div>
    `;

    this.scrollToBottom();

    const chatForm = container.querySelector('#chat-input-form');
    const chatInput = container.querySelector('#chat-input-field');
    const messagesBox = container.querySelector('#chat-messages-box');

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const queryText = chatInput.value.trim();
      if (!queryText) return;

      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      this.chatHistory.push({ sender: 'user', text: queryText, timestamp: timeStr });

      chatInput.value = '';
      this.renderStream(messagesBox);
      this.showTypingIndicator(messagesBox);

      this.generateAIResponse(queryText, messagesBox);
    });
  },

  renderStream(box) {
    box.innerHTML = this.chatHistory.map(msg => `
      <div class="chat-bubble ${msg.sender}">
        ${this.parseMarkdown(msg.text)}
        <span style="font-size:9px;opacity:0.6;display:block;text-align:right;margin-top:6px;">
          ${msg.timestamp}
        </span>
      </div>
    `).join('');
    this.scrollToBottom();
  },

  showTypingIndicator(box) {
    const indicator = document.createElement('div');
    indicator.id = 'chat-typing-indicator';
    indicator.className = 'typing-indicator';
    indicator.innerHTML = `
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    `;
    box.appendChild(indicator);
    this.scrollToBottom();
  },

  async generateAIResponse(queryText, box) {
    let replyText = '';
    try {
      replyText = await this.buildHybridAnswer(queryText);
      const isInvalid = replyText.includes('Not a Correct / Valid ICAI Question') || replyText.includes('Not a Valid CA Question');
      if (!isInvalid) State.addPoints(5);
    } catch (err) {
      console.error('Doubt Decoder error:', err);
      replyText = `### 🤖 AI Mentor Answer\n\n#### Study Search Notice\nI encountered an issue while reading one of the PDF study sources, so here is the best local syllabus match:\n\n${this.formatFuseAnswer(queryText)}`;
    } finally {
      const indicator = document.getElementById('chat-typing-indicator');
      if (indicator) indicator.remove();
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    this.chatHistory.push({ sender: 'ai', text: replyText, timestamp: timeStr });
    this.renderStream(box);
  },

  scrollToBottom() {
    const box = document.getElementById('chat-messages-box');
    if (box) box.scrollTop = box.scrollHeight;
  },

  formatInline(text) {
    return String(text || '')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:var(--pastel-purple-dark);font-weight:600;text-decoration:underline;">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code style="background:rgba(139,92,246,0.08);padding:1px 6px;border-radius:5px;font-size:12px;">$1</code>');
  },

  parseMarkdown(text) {
    const lines = String(text || '').split('\n');
    const out = [];
    let listType = null;
    let listItems = [];

    const flushList = () => {
      if (!listType || listItems.length === 0) return;
      out.push(`<${listType} style="margin:6px 0 10px 0;padding-left:20px;line-height:1.6;">${listItems.join('')}</${listType}>`);
      listType = null;
      listItems = [];
    };

    lines.forEach(rawLine => {
      const line = rawLine.trim();
      if (!line) {
        flushList();
        return;
      }

      if (line === '---') {
        flushList();
        out.push('<hr style="border:none;border-top:1px solid rgba(0,0,0,0.08);margin:12px 0;">');
        return;
      }

      if (line.startsWith('### ')) {
        flushList();
        out.push(`<h3 class="header-branding" style="font-size:17px;margin:0 0 10px 0;">${this.formatInline(line.slice(4))}</h3>`);
        return;
      }

      if (line.startsWith('#### ')) {
        flushList();
        out.push(`<h4 style="font-size:14px;font-weight:800;color:var(--text-main);margin:10px 0 6px 0;">${this.formatInline(line.slice(5))}</h4>`);
        return;
      }

      if (line.startsWith('$$') && line.endsWith('$$')) {
        flushList();
        const expr = line.slice(2, -2).trim();
        out.push(`<div style="margin:8px 0;padding:10px 14px;border-radius:10px;background:rgba(139,92,246,0.07);border:1px solid rgba(139,92,246,0.18);font-weight:700;font-size:13.5px;text-align:center;color:var(--pastel-purple-dark);">${this.formatInline(expr)}</div>`);
        return;
      }

      if (line.startsWith('> ')) {
        flushList();
        out.push(`<blockquote style="margin:8px 0;padding:10px 14px;border-left:3.5px solid var(--pastel-purple-dark);background:rgba(139,92,246,0.06);border-radius:8px;font-size:13px;line-height:1.55;">${this.formatInline(line.slice(2))}</blockquote>`);
        return;
      }

      const ulMatch = line.match(/^[\*\-]\s+(.*)$/);
      if (ulMatch) {
        if (listType && listType !== 'ul') flushList();
        listType = 'ul';
        listItems.push(`<li style="font-size:13px;margin-bottom:5px;">${this.formatInline(ulMatch[1])}</li>`);
        return;
      }

      const olMatch = line.match(/^\d+\.\s+(.*)$/);
      if (olMatch) {
        if (listType && listType !== 'ol') flushList();
        listType = 'ol';
        listItems.push(`<li style="font-size:13px;margin-bottom:5px;">${this.formatInline(olMatch[1])}</li>`);
        return;
      }

      flushList();
      out.push(`<p style="margin:0 0 8px 0;font-size:13.5px;line-height:1.6;">${this.formatInline(line)}</p>`);
    });

    flushList();
    return out.join('');
  }
};
