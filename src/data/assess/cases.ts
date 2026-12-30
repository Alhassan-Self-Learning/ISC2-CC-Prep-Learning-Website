import type { CaseStudy } from './types';

/** Fictional organizations. Each case has a few exhibits and four questions that rely on them. */
export const CASES: CaseStudy[] = [
  {
    id: 'clinic-controls',
    title: 'A clinic reviews its controls',
    domainId: 'd1',
    summary: 'Classify controls, name the risk treatment and spot the gap in a small clinic.',
    background: [
      'Harbor Lane Clinic is a US health care provider with 60 staff. After a laptop was stolen from a car, the clinic asked you to help review how it manages risk.',
      'The laptop held appointment lists and patient notes. Nobody could say whether its disk was encrypted.',
    ],
    exhibits: [
      {
        title: 'Current controls',
        table: {
          headers: ['Control', 'In place', 'Last checked'],
          rows: [
            ['Written security policy', 'Yes', 'When it was written, 3 years ago'],
            ['Firewall at the clinic', 'Yes', 'Never'],
            ['Front door camera', 'Yes', 'Never'],
            ['Nightly backups', 'Yes', 'Restores never tested'],
            ['Laptop disk encryption', 'Unknown', 'Never'],
          ],
        },
      },
      {
        title: 'Decision from the practice manager',
        text: [
          '"We will turn on disk encryption for every laptop this month. We are also buying an insurance policy that pays our costs if patient data is ever exposed."',
        ],
      },
    ],
    questions: [
      {
        id: 'case-1-1', domainId: 'd1', topic: 'Privacy', lesson: 'd1-r11',
        question: 'What kind of information was on the stolen laptop, and which regulation governs it?',
        choices: ['Protected health information, governed by HIPAA', 'Cardholder data, governed by PCI DSS', 'Customer financial records, governed by GLBA', 'Public information, with no regulation'],
        correctIndex: 0,
        why: 'Patient notes held by a US health care provider are protected health information, which HIPAA regulates.',
      },
      {
        id: 'case-1-2', domainId: 'd1', topic: 'Due care and due diligence', lesson: 'd1-r21',
        question: 'Look at the "Last checked" column. Which statement best describes the clinic?',
        choices: ['It shows due diligence but not due care', 'It shows due care but not due diligence', 'It shows both', 'It shows neither, because an incident happened'],
        correctIndex: 1,
        why: 'The clinic put sensible protections in place, which is due care. It never checked that they work, so due diligence is missing.',
      },
      {
        id: 'case-1-3', domainId: 'd1', topic: 'Risk treatment', lesson: 'd1-r15',
        question: 'Which two risk treatments does the practice manager\'s decision combine?',
        choices: ['Avoid and accept', 'Mitigate and transfer', 'Transfer and avoid', 'Accept and mitigate'],
        correctIndex: 1,
        why: 'Encryption reduces the impact of a theft, which is mitigation. Insurance shifts the cost to another party, which is transfer.',
      },
      {
        id: 'case-1-4', domainId: 'd1', topic: 'Control types', lesson: 'd1-r19',
        question: 'How is the written security policy classified by its mechanism of action?',
        choices: ['Technical', 'Physical', 'Administrative', 'Detective'],
        correctIndex: 2,
        why: 'Policies work through management and people, so they are administrative. Detective is a purpose, not a mechanism.',
      },
    ],
  },
  {
    id: 'warehouse-recovery',
    title: 'A warehouse plans for disaster',
    domainId: 'd2',
    summary: 'Read recovery targets and a backup schedule, then decide what is realistic.',
    background: [
      'Northgate Parts ships car parts from one warehouse. Its order system runs on a single server in the back office. A burst pipe nearly reached it last winter.',
      'Management has now written down what it expects from a recovery.',
    ],
    exhibits: [
      {
        title: 'Recovery targets',
        table: {
          headers: ['Target', 'Value'],
          rows: [
            ['Order system back in service within', '4 hours'],
            ['Most order data that may be lost', '24 hours of orders'],
            ['Share of orders to handle during a disaster', '50%'],
          ],
        },
      },
      {
        title: 'Backup schedule',
        table: {
          headers: ['Day', 'Backup at 23:00'],
          rows: [
            ['Sunday', 'Full'],
            ['Monday to Saturday', 'Differential'],
          ],
        },
      },
      {
        title: 'Recovery site',
        text: ['A rented room with racks, power, cabling and cooling. There are no servers and no data in it.'],
      },
    ],
    questions: [
      {
        id: 'case-2-1', domainId: 'd2', topic: 'Recovery metrics', lesson: 'd2-r08',
        question: 'Which metric does "24 hours of orders" express?',
        choices: ['Recovery time objective', 'Recovery point objective', 'Recovery service level', 'Mean time to respond'],
        correctIndex: 1,
        why: 'The recovery point objective is how much data, measured in time, the organization can afford to lose.',
      },
      {
        id: 'case-2-2', domainId: 'd2', topic: 'Backups', lesson: 'd2-r08',
        question: 'The server fails on Thursday at 09:00. Which backups do you restore?',
        choices: ['Sunday full, then Monday, Tuesday and Wednesday', 'Wednesday only', 'Sunday full, then Wednesday', 'Sunday full only'],
        correctIndex: 2,
        why: 'A differential holds everything changed since the last full backup, so you need only the full backup and the latest differential.',
      },
      {
        id: 'case-2-3', domainId: 'd2', topic: 'Recovery sites', lesson: 'd2-r09',
        question: 'Can the recovery site meet the 4-hour target?',
        choices: ['Yes, it is a hot site', 'Yes, it is a warm site and backups are available', 'No, it is a cold site that takes weeks or months to activate', 'No, because only full interruption tests prove that'],
        correctIndex: 2,
        why: 'Power, racks and cooling without servers or data make a cold site. It is the cheapest option and by far the slowest to bring up.',
      },
      {
        id: 'case-2-4', domainId: 'd2', topic: 'Single point of failure', lesson: 'd2-r05',
        question: 'Management wants the order system to survive the loss of any one server. What should you recommend?',
        choices: ['A second power supply in the current server', 'RAID 5 in the current server', 'A cluster of two or more servers', 'More frequent backups'],
        correctIndex: 2,
        why: 'The single server is a single point of failure. Several servers give high availability, while RAID and power supplies only make one server harder to break.',
      },
    ],
  },
  {
    id: 'access-review',
    title: 'The quarterly access review',
    domainId: 'd3',
    summary: 'Work through an account list and decide what each problem is and how to fix it.',
    background: [
      'You support the quarterly access review at Meridian Credit, a lender with 400 staff. HR has supplied the current status of each person, and the system owner has exported the accounts.',
    ],
    exhibits: [
      {
        title: 'Accounts under review',
        table: {
          headers: ['Account', 'HR status', 'Last sign-in', 'Permissions'],
          rows: [
            ['j.ortiz', 'Left 5 months ago', '5 months ago', 'Loan approval'],
            ['p.nair', 'Active, moved from Payments to Training', 'Today', 'Training portal, payment approval'],
            ['l.chen', 'Active, Accounts', 'Today', 'Create vendors, approve vendor payments'],
            ['s.haddad.test', 'Active, Lending', '13 months ago', 'Loan system, read only'],
          ],
        },
      },
    ],
    questions: [
      {
        id: 'case-3-1', domainId: 'd3', topic: 'Account problems', lesson: 'd3-r03',
        question: 'What is the correct description of the j.ortiz account, and what should happen to it?',
        choices: ['Dormant; leave it until the next review', 'Orphaned; disable it now and delete it after the retention period', 'Orphaned; delete it now', 'Privileged; move it to a vault'],
        correctIndex: 1,
        why: 'The owner has left but the account was never deprovisioned, so it is orphaned. Disable it first, because records may have to be kept.',
      },
      {
        id: 'case-3-2', domainId: 'd3', topic: 'Least privilege', lesson: 'd3-r06',
        question: 'Which principle does the p.nair account break?',
        choices: ['Separation of duties', 'Least privilege', 'Non-repudiation', 'Defense in depth'],
        correctIndex: 1,
        why: 'Payment approval is no longer needed after the move to Training. Holding more access than the job requires breaks least privilege.',
      },
      {
        id: 'case-3-3', domainId: 'd3', topic: 'Separation of duties', lesson: 'd3-r06',
        question: 'Why is the l.chen account the most serious fraud risk in the list?',
        choices: ['It has not been used recently', 'It belongs to someone who left', 'One person can invent a vendor and then pay it', 'It can sign in to the training portal'],
        correctIndex: 2,
        why: 'Creating vendors and approving their payments should be split between two people, so that fraud needs collusion.',
      },
      {
        id: 'case-3-4', domainId: 'd3', topic: 'Role-based access', lesson: 'd3-r07',
        question: 'Which change would best prevent the p.nair problem from happening again?',
        choices: ['Let file owners decide who gets access', 'Assign permissions through roles and swap the role when someone moves', 'Copy permissions from a colleague in the new team', 'Ask staff to report access they no longer need'],
        correctIndex: 1,
        why: 'With role-based access, moving a person to a new role removes the old permissions with it. Copying a colleague is how privilege creep starts.',
      },
    ],
  },
  {
    id: 'school-network',
    title: 'A school redesigns its network',
    domainId: 'd4',
    summary: 'Use a firewall rule list and a device inventory to secure a flat network.',
    background: [
      'Eastfield School has one flat network. Staff laptops, the public website, door controllers and guest phones all share it. You have been asked to propose something safer.',
    ],
    exhibits: [
      {
        title: 'Rules from the internet to the web server',
        table: {
          headers: ['Rule', 'Port', 'Action'],
          rows: [
            ['1', '80', 'Allow'],
            ['2', '443', 'Allow'],
            ['3', '3389', 'Allow'],
            ['4', 'Any other', 'Block'],
          ],
        },
      },
      {
        title: 'Notes from the site visit',
        text: [
          'Office Wi-Fi uses WPA2 with one shared key, last changed four years ago.',
          'The door controllers cannot be patched. The vendor no longer supports them.',
          'One classroom PC shows the address 169.254.18.7 and cannot reach anything.',
        ],
      },
    ],
    questions: [
      {
        id: 'case-4-1', domainId: 'd4', topic: 'Ports', lesson: 'd4-r08',
        question: 'Which rule exposes remote administration of the server to the whole internet?',
        choices: ['Rule 1', 'Rule 2', 'Rule 3', 'Rule 4'],
        correctIndex: 2,
        why: 'Port 3389 is Remote Desktop Protocol. Administrators should reach it through a VPN, not from the open internet.',
      },
      {
        id: 'case-4-2', domainId: 'd4', topic: 'Segmentation', lesson: 'd4-r06',
        question: 'What is the best protection for the door controllers?',
        choices: ['Give them static public addresses', 'Put them on their own segment behind a firewall', 'Move them to the guest Wi-Fi', 'Install antivirus on them'],
        correctIndex: 1,
        why: 'Embedded devices that cannot be patched should be isolated, so a compromise cannot spread to the rest of the network.',
      },
      {
        id: 'case-4-3', domainId: 'd4', topic: 'Network zones', lesson: 'd4-r08',
        question: 'Where should the public web server go in the new design?',
        choices: ['On the intranet, next to the file server', 'In the DMZ', 'On the guest network', 'On the same segment as the door controllers'],
        correctIndex: 1,
        why: 'The DMZ holds systems the public must reach and keeps them apart from internal ones.',
      },
      {
        id: 'case-4-4', domainId: 'd4', topic: 'DHCP and APIPA', lesson: 'd4-r04',
        question: 'What does the address on the classroom PC tell you?',
        choices: ['It has a valid static address', 'It is using a loopback address', 'It could not reach a DHCP server', 'It is receiving multicast traffic'],
        correctIndex: 2,
        why: 'A system gives itself a 169.254 address when no DHCP server answers.',
      },
    ],
  },
  {
    id: 'finance-incident',
    title: 'An incident in Finance',
    domainId: 'd5',
    summary: 'Read a short log extract and make the first responder\'s decisions.',
    background: [
      'You are a junior analyst at Alder Freight. It is 14:20 on a Tuesday, and the SIEM has raised a high-priority alert for a workstation in Finance called FIN-07.',
    ],
    exhibits: [
      {
        title: 'Correlated events',
        log: [
          '13:52  mail     FIN-07  opened attachment "invoice_4471"',
          '13:53  endpoint FIN-07  document started a script',
          '13:55  endpoint FIN-07  new program set to run at startup',
          '14:01  firewall FIN-07  outbound to 203.0.113.44 every 60 s',
          '14:18  files    FIN-07  read 2,140 files on the payroll share',
        ],
      },
      {
        title: 'From the incident response plan',
        text: [
          'First responders may isolate a workstation without asking for approval.',
          'Legal decides whether customers or authorities must be notified.',
        ],
      },
    ],
    questions: [
      {
        id: 'case-5-1', domainId: 'd5', topic: 'Containment', lesson: 'd5-r08',
        question: 'What should you do first?',
        choices: ['Email the Finance manager and wait for a reply', 'Disconnect FIN-07 from the network and leave it running', 'Reinstall FIN-07 from a clean image', 'Turn FIN-07 off at the wall'],
        correctIndex: 1,
        why: 'Containing the damage comes first, and the plan allows it. Leaving the machine on preserves evidence in memory.',
      },
      {
        id: 'case-5-2', domainId: 'd5', topic: 'Kill chain', lesson: 'd5-r07',
        question: 'Which Cyber Kill Chain stage does the 13:55 event match?',
        choices: ['Delivery', 'Installation', 'Command and control', 'Reconnaissance'],
        correctIndex: 1,
        why: 'Setting a program to run at startup gives the attacker a persistent foothold, which is installation. Delivery was the attachment.',
      },
      {
        id: 'case-5-3', domainId: 'd5', topic: 'Threat intelligence', lesson: 'd5-r06',
        question: 'You share the address 203.0.113.44 so others can block it. What is it an example of?',
        choices: ['An indicator of compromise, used in tactical intelligence', 'A trend, used in strategic intelligence', 'A security baseline', 'A compensating control'],
        correctIndex: 0,
        why: 'Malicious addresses, domains and file hashes are indicators of compromise. They feed tools such as a SIEM or IDS.',
      },
      {
        id: 'case-5-4', domainId: 'd5', topic: 'Incident response phases', lesson: 'd5-r08',
        question: 'A week later the team meets to discuss why the attachment got through. Which phase is this?',
        choices: ['Preparation', 'Detection and analysis', 'Containment, eradication and recovery', 'Post-incident activity'],
        correctIndex: 3,
        why: 'A lessons-learned meeting is post-incident activity. What it finds then feeds back into preparation.',
      },
    ],
  },
  {
    id: 'ai-assistant',
    title: 'An AI assistant goes live',
    domainId: 'ai',
    summary: 'Review how a support team uses AI and match each finding to a risk and a control.',
    background: [
      'Brightwell Insurance added two AI tools last year. One model flags suspicious claims. The other is a public chatbot that the support team started using on its own.',
      'You are helping with a first review of both.',
    ],
    exhibits: [
      {
        title: 'Findings',
        table: {
          headers: ['No.', 'Finding'],
          rows: [
            ['1', 'Agents paste full customer letters into the public chatbot to get a summary.'],
            ['2', 'The claims model caught 91% of fraud at launch and 74% last month. Nothing in the system was changed.'],
            ['3', 'The claims model runs under an account with full administrator rights.'],
            ['4', 'The chatbot quoted a policy clause to a customer. The clause does not exist.'],
          ],
        },
      },
    ],
    questions: [
      {
        id: 'case-6-1', domainId: 'ai', topic: 'Data leakage', lesson: 'ai-r05',
        question: 'Which controls best address finding 1?',
        choices: ['Checksums on the training data', 'An acceptable-use policy for AI tools and awareness training', 'Retraining the model each month', 'A second chatbot as a backup'],
        correctIndex: 1,
        why: 'The risk is data leakage caused by how people use the tool, so the controls are clear rules and trained staff.',
      },
      {
        id: 'case-6-2', domainId: 'ai', topic: 'Model drift', lesson: 'ai-r04',
        question: 'What most likely explains finding 2?',
        choices: ['Model poisoning', 'Hallucination', 'Model drift', 'Prompt injection'],
        correctIndex: 2,
        why: 'A gradual decline with no change to the system points to drift: real claims no longer look like the training data. Thresholds should trigger a review or retraining.',
      },
      {
        id: 'case-6-3', domainId: 'ai', topic: 'AI service accounts', lesson: 'ai-r04',
        question: 'What should change for finding 3?',
        choices: ['Give the account only the permissions the model needs, and review them regularly', 'Share the account with the support team', 'Exclude it from access reviews because it is not a person', 'Nothing, because models need administrator rights'],
        correctIndex: 0,
        why: 'AI service accounts follow the same life cycle as any other identity: least privilege, periodic review and prompt removal.',
      },
      {
        id: 'case-6-4', domainId: 'ai', topic: 'Hallucination', lesson: 'ai-r03',
        question: 'What is finding 4 called, and what is the main control?',
        choices: ['Algorithmic bias; more diverse training data', 'Hallucination; a person checks the output before it is used', 'Data leakage; full-disk encryption', 'Model drift; a backup of the model'],
        correctIndex: 1,
        why: 'A plausible but invented answer is a hallucination. Human verification protects the integrity of what customers are told.',
      },
    ],
  },
];
