import { DOMAIN_1 } from './domain1';
import { DOMAIN_2 } from './domain2';
import { DOMAIN_3 } from './domain3';
import { DOMAIN_4 } from './domain4';
import { DOMAIN_5 } from './domain5';
import { DOMAIN_AI } from './domainAI';
import type { DomainId, DomainSection, FlashcardItem, PracticeQuestion, ReelItem } from '../types';

export const DOMAINS: DomainSection[] = [
  DOMAIN_1,
  DOMAIN_2,
  DOMAIN_3,
  DOMAIN_4,
  DOMAIN_5,
  DOMAIN_AI,
];

export const DOMAIN_MAP: Record<DomainId, DomainSection> = {
  d1: DOMAIN_1,
  d2: DOMAIN_2,
  d3: DOMAIN_3,
  d4: DOMAIN_4,
  d5: DOMAIN_5,
  ai: DOMAIN_AI,
};

export const ALL_PRACTICE_QUESTIONS: PracticeQuestion[] = DOMAINS.flatMap(
  (d) => d.practiceQuestions
);

export const ALL_REELS: Array<{ domain: DomainSection; reel: ReelItem; index: number }> =
  DOMAINS.flatMap((domain) =>
    domain.reels.map((reel, index) => ({ domain, reel, index }))
  );

export const TOTAL_REELS_COUNT = ALL_REELS.length;
export const TOTAL_PRACTICE_COUNT = ALL_PRACTICE_QUESTIONS.length;

/**
 * Matches a practice question topic back to the best-matching study reel index
 * inside that domain so missed questions link directly to the concept reel.
 */
export function findRelatedReelIndex(domainId: DomainId, topic: string): number {
  const domain = DOMAIN_MAP[domainId];
  if (!domain) return 0;
  const tokens = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !['vs', 'and', 'the', 'of', 'in'].includes(w));

  let bestIdx = 1; // skip cover reel #0 by default
  let bestScore = -1;

  domain.reels.forEach((reel, idx) => {
    if (reel.kind === 'cover' || reel.kind === 'self-check' || reel.kind === 'quick-review') return;
    const haystack = [
      reel.title,
      reel.chapter,
      ...(reel.tags ?? []),
      reel.lead ?? '',
    ]
      .join(' ')
      .toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 2;
    }
    if (reel.kind === 'pdf-check') score -= 0.5; // prefer concept/table/diagram reels over check reels
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return Math.min(bestIdx, domain.reels.length - 1);
}

// Curated + PDF Self-Check Flashcards across all 6 sections
export const FLASHCARDS: FlashcardItem[] = [
  // Domain 1
  { id: 'fc-d1-01', domainId: 'd1', category: 'CIA Triad', front: 'Which CIA goal does a replay attack primarily threaten?', back: 'Integrity — an attacker resends a captured legitimate login/session without sitting in the middle.', pageRef: 'p.27' },
  { id: 'fc-d1-02', domainId: 'd1', category: 'Non-repudiation', front: 'What is non-repudiation and what are 4 methods to achieve it?', back: 'Prevents someone from falsely denying an action. Methods: paper signatures, digital signatures (encryption-based), biometrics, and video surveillance.', pageRef: 'p.29' },
  { id: 'fc-d1-03', domainId: 'd1', category: 'AAA', front: 'Distinguish Identification, Authentication, Authorization, and Accounting.', back: 'Identification = claim (username); Authentication = proof (password/MFA); Authorization = check permissions (ACLs); Accounting = log activity for investigations.', pageRef: 'p.33' },
  { id: 'fc-d1-04', domainId: 'd1', category: 'MFA', front: 'Is Password + Security Question or Fingerprint + Iris Scan considered MFA?', back: 'NO. Password + security question are both "something you know." Fingerprint + iris are both "something you are." MFA requires 2+ DIFFERENT factor categories.', pageRef: 'p.43' },
  { id: 'fc-d1-05', domainId: 'd1', category: 'Passwords', front: 'What is current NIST guidance on password length, complexity, and expiration?', back: 'At least 15 characters; do NOT force complexity rules; check against compromised/common password lists; expire only if compromised.', pageRef: 'p.38' },
  { id: 'fc-d1-06', domainId: 'd1', category: 'Privacy', front: 'What is an employee\'s reasonable expectation of privacy on company email/networks?', back: 'None — the employer may monitor any activity on its computers and network, even personal emails.', pageRef: 'p.49' },
  { id: 'fc-d1-07', domainId: 'd1', category: 'Privacy (PMF)', front: 'Name the 9 AICPA Privacy Management Framework (PMF) components in order.', back: '1. Management · 2. Agreement, notice, communication · 3. Collection & creation · 4. Use, retention, disposal · 5. Access · 6. Disclosure to third parties · 7. Security for privacy · 8. Data integrity & quality · 9. Monitoring & enforcement.', pageRef: 'p.50' },
  { id: 'fc-d1-08', domainId: 'd1', category: 'Risk', front: 'What is the goal of risk management in terms of inherent, control, residual risk, and tolerance?', back: 'Keep Residual Risk + Control Risk below the organization\'s Risk Tolerance.', pageRef: 'p.70' },
  { id: 'fc-d1-09', domainId: 'd1', category: 'Governance', front: 'Is PCI DSS a law? And which governance documents are mandatory vs. optional?', back: 'PCI DSS is a self-regulatory standard enforced by banks (NOT a law). Policies, standards, and procedures are MANDATORY; guidelines are OPTIONAL.', pageRef: 'pp.77, 81' },
  { id: 'fc-d1-10', domainId: 'd1', category: 'Frameworks', front: 'Compare NIST CSF 2.0 and NIST RMF.', back: 'CSF 2.0 = program-level, 6 functions (Govern, Identify, Protect, Detect, Respond, Recover). RMF = system-level, 7 cyclical steps (Prepare, Categorize, Select, Implement, Assess, Authorize, Monitor).', pageRef: 'pp.77–79' },
  { id: 'fc-d1-11', domainId: 'd1', category: 'Controls', front: 'What are the 3 control purposes and 3 mechanisms of action?', back: 'Purpose: Preventive, Detective, Corrective. Mechanism: Technical (= Logical), Administrative, Physical.', pageRef: 'pp.87–89' },
  { id: 'fc-d1-12', domainId: 'd1', category: 'Ethics', front: 'Due Care vs. Due Diligence?', back: 'Due Care = "doing the right thing" (deploying controls, writing policies). Due Diligence = "doing the homework" (auditing, scanning, verifying controls work).', pageRef: 'p.94' },
  { id: 'fc-d1-13', domainId: 'd1', category: 'ISC2 Canons', front: 'Who has standing to file a complaint under each of the 4 ISC2 Canons?', back: 'Canons I & II: Anyone. Canon III (service to principals): ONLY the employer or client. Canon IV (advance/protect profession): Any certified or licensed professional subscribing to an ethics code.', pageRef: 'p.97' },

  // Domain 2
  { id: 'fc-d2-01', domainId: 'd2', category: 'GRC', front: 'Compare COBIT, ISO 31000, and ISO 27001.', back: 'COBIT (ISACA) = IT governance & business alignment. ISO 31000 = all types of organizational risk (not just IT). ISO 27001 = ISMS requirements.', pageRef: 'p.109' },
  { id: 'fc-d2-02', domainId: 'd2', category: 'BCP / BIA', front: 'What does a Business Impact Analysis (BIA) start with and output?', back: 'Starts with mission-essential functions → traces back to critical IT systems → runs risk assessment → outputs a prioritized list of risks and impacts.', pageRef: 'p.116' },
  { id: 'fc-d2-03', domainId: 'd2', category: 'Redundancy', front: 'Distinguish High Availability (HA), Fault Tolerance (FT), and Load Balancing.', back: 'HA = multiple systems for redundancy. FT = single system resilient to component failure (dual PSU, RAID, NIC teaming). Load Balancing = spreads workload across servers for scalability.', pageRef: 'p.120' },
  { id: 'fc-d2-04', domainId: 'd2', category: 'RAID', front: 'RAID 1 vs. RAID 5 minimum disks — and is RAID a backup?', back: 'RAID 1 (mirroring) = min 2 disks. RAID 5 (striping with parity) = min 3 disks. RAID is fault tolerance, NOT a backup.', pageRef: 'p.124' },
  { id: 'fc-d2-05', domainId: 'd2', category: 'DR Metrics', front: 'Define RTO, RPO, and RSL.', back: 'RTO = max downtime (target time to restore). RPO = max data loss window. RSL = % of service that must stay available during a disaster.', pageRef: 'p.131' },
  { id: 'fc-d2-06', domainId: 'd2', category: 'Backups', front: 'Full backup Sunday, failure Friday morning. How do Differential vs. Incremental restores differ?', back: 'Differential: Sunday full + Thursday differential (2 restores). Incremental: Sunday full + Mon, Tue, Wed, Thu incrementals in order (5 restores).', pageRef: 'p.134' },
  { id: 'fc-d2-07', domainId: 'd2', category: 'DR Sites', front: 'Compare Hot, Warm, and Cold DR sites.', back: 'Hot: full equipment & live data (moments, highest cost). Warm: hardware/software, lacks live data (hours–days). Cold: empty shell with power/racks/HVAC (weeks–months, lowest cost).', pageRef: 'p.136' },
  { id: 'fc-d2-08', domainId: 'd2', category: 'DR Testing', front: 'List the 5 DR plan tests from least to most disruptive.', back: '1. Read-through (checklist) → 2. Walk-through (tabletop) → 3. Simulation → 4. Parallel test → 5. Full interruption.', pageRef: 'p.138' },
  { id: 'fc-d2-09', domainId: 'd2', category: 'Awareness', front: 'Name the 6 social engineering principles and differentiate Training vs. Awareness.', back: 'Principles: Authority/trust, Intimidation, Consensus/social proof, Scarcity, Urgency, Familiarity/liking. Training teaches detailed skills; Awareness reminds staff of lessons already learned.', pageRef: 'pp.144–148' },
  { id: 'fc-d2-10', domainId: 'd2', category: 'Metrics', front: 'KPI vs. KRI, and Dashboard vs. Scorecard vs. Report?', back: 'KPI = lagging ("how did we do?", e.g. MTTD/MTTR). KRI = leading ("what might go wrong?", e.g. unpatched critical vulns). Dashboard = real-time; Scorecard = periodic vs framework (e.g. CSF for board); Report = detailed narrative.', pageRef: 'pp.156–159' },

  // Domain 3
  { id: 'fc-d3-01', domainId: 'd3', category: 'IAM Lifecycle', front: 'What are the 4 stages of the identity life cycle (R-P-R-D)?', back: '1. Roles definition → 2. Provisioning → 3. Review (recertification/attestation) → 4. Deprovisioning.', pageRef: 'p.166' },
  { id: 'fc-d3-02', domainId: 'd3', category: 'Account Hygiene', front: 'Differentiate Orphaned Account, Dormant Account, and Privilege Creep.', back: 'Orphaned = departed user never deprovisioned. Dormant = unused for an extended period. Privilege creep = accumulated unneeded permissions over time (often from copying another user\'s access).', pageRef: 'p.169' },
  { id: 'fc-d3-03', domainId: 'd3', category: 'Deprovisioning', front: 'When an employee leaves, why disable first instead of deleting immediately?', back: 'Disable immediately to block access/sabotage, but retain data for legal, regulatory, or business retention periods before permanent deletion.', pageRef: 'p.170' },
  { id: 'fc-d3-04', domainId: 'd3', category: 'IAM Tools', front: 'What do NIST SP 800-63, ISO/IEC 24760, AD, IAM, and PAM provide?', back: 'NIST 800-63 = digital identity guidelines. ISO 24760 = identity framework. AD = directory service. IAM = automation/SSO/MFA. PAM = credential vault, rotation, session recording for privileged accounts.', pageRef: 'pp.170–171' },
  { id: 'fc-d3-05', domainId: 'd3', category: 'Logical Controls', front: 'Least Privilege vs. Separation of Duties?', back: 'Least Privilege = minimum permissions for current job (transferred employee keeping old access violates PoLP). Separation of Duties = splitting sensitive tasks across 2 people so fraud requires collusion (e.g. adding vendors vs approving payments).', pageRef: 'pp.175–176' },
  { id: 'fc-d3-06', domainId: 'd3', category: 'Access Models', front: 'Compare MAC, DAC, and RBAC.', back: 'MAC = OS decides via security labels (strictest). DAC = resource owner decides via ACLs (most common). RBAC = admins assign permissions to roles and users to roles.', pageRef: 'p.177' },

  // Domain 4
  { id: 'fc-d4-01', domainId: 'd4', category: 'Protocols', front: 'Compare IP, TCP, UDP, and ICMP.', back: 'IP = Layer 3 routing/packets. TCP = reliable, ordered, retransmits. UDP = fast, low overhead, no guarantee (streaming). ICMP = housekeeping (ping, path discovery).', pageRef: 'p.186' },
  { id: 'fc-d4-02', domainId: 'd4', category: 'OSI Model', front: 'Name all 7 OSI layers from Layer 7 down to Layer 1.', back: '7. Application · 6. Presentation (encryption/encoding) · 5. Session · 4. Transport (TCP/UDP) · 3. Network (IP) · 2. Data-Link · 1. Physical.', pageRef: 'p.188' },
  { id: 'fc-d4-03', domainId: 'd4', category: 'IP Addressing', front: 'What are the 3 rules for a valid host IPv4 address, and what does 169.254.x.x mean?', back: '1) No octet > 255. 2) First octet never 127 (loopback). 3) First octet never > 223 (224–239 multicast, 240–255 experimental). 169.254.x.x = APIPA (could not reach DHCP server).', pageRef: 'pp.191–192' },
  { id: 'fc-d4-04', domainId: 'd4', category: 'Wi-Fi Security', front: 'Which Wi-Fi standards are insecure vs. secure, and what does WPA3 add?', back: 'Insecure: Open, WEP, WPA (TKIP). Secure: WPA2 (AES-CCMP) and WPA3 (CCMP + SAE key exchange).', pageRef: 'p.199' },
  { id: 'fc-d4-05', domainId: 'd4', category: 'ICS & IoT', front: 'Define SCADA, DCS, and PLC — and state the #1 control for ICS/IoT.', back: 'SCADA = wide-area pipelines/grids. DCS = distributed plant controllers (refineries). PLC = specific industrial process (assembly lines). #1 control: isolate on segmented networks behind firewalls.', pageRef: 'p.201' },
  { id: 'fc-d4-06', domainId: 'd4', category: 'Ports', front: 'Match ports: 20/21, 22, 25, 53, 80, 443, 587, 3389.', back: '20/21 FTP · 22 SSH · 25 SMTP · 53 DNS · 80 HTTP · 443 HTTPS · 587 Secure SMTP · 3389 RDP.', pageRef: 'p.209' },
  { id: 'fc-d4-07', domainId: 'd4', category: 'Architecture', front: 'Where does a public web server go, and how do VLANs differ from Microsegmentation?', back: 'Public web server goes in the DMZ (screened subnet). VLANs logically group systems across switch ports; microsegmentation isolates individual workloads for Zero Trust.', pageRef: 'pp.210–212' },
  { id: 'fc-d4-08', domainId: 'd4', category: 'Cloud', front: 'Name the 5 NIST cloud characteristics and who manages the OS in SaaS, PaaS, and IaaS.', back: '5 characteristics: On-demand self-service, Broad network access, Resource pooling, Rapid elasticity, Measured service. OS managed by Vendor in SaaS & PaaS; Customer in IaaS.', pageRef: 'pp.217, 222' },

  // Domain 5
  { id: 'fc-d5-01', domainId: 'd5', category: 'Cryptography', front: 'Symmetric vs. Asymmetric encryption (key formula, algorithms, and key-pair rule)?', back: 'Symmetric (AES): fast, 1 shared key, n(n-1)/2 keys. Asymmetric (RSA): slower, 2 keys/user. Encrypt for Alice with Alice\'s PUBLIC key; Alice decrypts with Alice\'s PRIVATE key.', pageRef: 'pp.231–234' },
  { id: 'fc-d5-02', domainId: 'd5', category: 'Hashing & Quantum', front: '4 properties of a hash, insecure hashes, and what is HNDL?', back: 'One-way, fixed length, unique (collision resistant), repeatable. Insecure: MD5 & SHA-1. HNDL = Harvest Now, Decrypt Later (capture RSA/ECC traffic now to break with future quantum computers; counter with PQC & crypto agility).', pageRef: 'pp.236–239' },
  { id: 'fc-d5-03', domainId: 'd5', category: 'Sanitization', front: 'Compare NIST SP 800-88 Clear, Purge, and Destroy.', back: 'Clear = overwrite/factory reset (reusable). Purge = deeper sanitization incl. cryptographic erasure (reusable). Destroy = shred/pulverize/melt/incinerate (media unusable).', pageRef: 'p.246' },
  { id: 'fc-d5-04', domainId: 'd5', category: 'Data Masking', front: 'Compare Static Masking, Dynamic Masking, Tokenization, Anonymization, and Pseudonymization.', back: 'Static = permanent fake copy (test DB). Dynamic = real-time by role. Tokenization = meaningless tokens + vault. Anonymization = permanent/irreversible. Pseudonymization = artificial IDs with separate mapping table (reversible, still needs controls).', pageRef: 'p.248' },
  { id: 'fc-d5-05', domainId: 'd5', category: 'SecOps & CTI', front: 'Logging 3 attributes, SIEM 2 functions, and CTI 3 levels?', back: 'Logging: Accountability (who), Traceability (connect dots), Auditability (document). SIEM: central tamper-resistant collection + correlation. CTI: Strategic (execs), Operational (campaigns), Tactical (IoCs).', pageRef: 'pp.255–259' },
  { id: 'fc-d5-06', domainId: 'd5', category: 'Threat Frameworks', front: 'Compare MITRE ATT&CK, Cyber Kill Chain (7 stages), and Diamond Model (4 vertices).', back: 'ATT&CK = Tactics (why), Techniques (how), Procedures (exact tools). Kill Chain = Recon, Weaponization, Delivery, Exploitation, Installation, C2, Actions. Diamond = Adversary, Capability, Infrastructure, Victim.', pageRef: 'pp.260–265' },
  { id: 'fc-d5-07', domainId: 'd5', category: 'Incident Response', front: 'What are the 4 NIST IR phases and a first responder\'s #1 priority?', back: '1. Preparation · 2. Detection & Analysis · 3. Containment, Eradication & Recovery · 4. Post-Incident Activity. First responder #1 technical priority: CONTAIN the damage (isolate network, keep running for evidence).', pageRef: 'pp.271, 279' },
  { id: 'fc-d5-08', domainId: 'd5', category: 'Assets & Testing', front: 'Essential pre-change step, EOL/EOS risk, and Static vs. Dynamic analysis?', back: 'Always create a tested rollback plan before any change. EOL/EOS = no security patches (use compensating controls). Static = code without running; Dynamic = running app. Tailgating counter: mantraps.', pageRef: 'pp.286–299' },

  // AI Chapter
  { id: 'fc-ai-01', domainId: 'ai', category: 'AI Concepts', front: 'Differentiate AI, ML, Model, Training Data, Inference, and LLM.', back: 'ML learns from training data to tune a mathematical Model; Inference runs it on new inputs; LLMs are trained on massive text to generate/summarize/code.', pageRef: 'p.304' },
  { id: 'fc-ai-02', domainId: 'ai', category: 'AI Threats', front: 'Hallucination vs. Model Poisoning vs. Model Drift?', back: 'Hallucination = plausible false LLM output (control: human verification). Model Poisoning = adversary tampers with training data (control: access control, FIM, checksums, versioning). Model Drift = natural decline as real-world data shifts (control: monitor & retrain).', pageRef: 'pp.306–308' },
  { id: 'fc-ai-03', domainId: 'ai', category: 'AI Access & Auth', front: 'How do AI service accounts and AI-enhanced authentication work?', back: 'AI service accounts need formal lifecycle, least privilege, periodic reviews, and prompt disabling when retired. AI-enhanced auth uses ML behavioral analysis (e.g. impossible travel) as a risk-adaptive layer over MFA.', pageRef: 'pp.308–309' },
  { id: 'fc-ai-04', domainId: 'ai', category: 'AI Net & SecOps', front: 'How does AI impact Network Security and SecOps (SIEM & workspace)?', back: 'AI firewalls/IDS detect baseline deviations; segment AI dev from production (Zero Trust). AI SIEM reduces alert fatigue. Prevent data leakage to public AI via acceptable-use policies and awareness training.', pageRef: 'pp.310–311' },
];
