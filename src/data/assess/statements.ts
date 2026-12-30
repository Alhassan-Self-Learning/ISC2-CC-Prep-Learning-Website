import type { DomainId } from '../../types';
import type { AssessQuestion } from './types';

type Row = [topic: string, statement: string, isTrue: boolean, why: string, lesson: string];

const ROWS: Record<DomainId, Row[]> = {
  d1: [
    ['MFA', 'A password plus a security question counts as multi-factor authentication.', false, 'Both are something you know, so it is one factor used twice.', 'd1-r09'],
    ['Regulations', 'PCI DSS is a law.', false, 'It is a self-regulatory program enforced by the banks that provide card access.', 'd1-r17'],
    ['Governance', 'Following a guideline is optional.', true, 'Policies, standards and procedures are mandatory. Guidelines are advice.', 'd1-r18'],
    ['Threats', 'A replay attack requires the attacker to sit between the user and the server.', false, 'That describes a man-in-the-middle. A replay resends something captured earlier.', 'd1-r04'],
    ['Risk', 'If there is no matching vulnerability, a threat does not create a risk.', true, 'Risk exists only when a threat and a vulnerability are both present.', 'd1-r14'],
    ['Controls', '"Logical controls" and "technical controls" mean the same thing.', true, 'The two words are interchangeable on the exam.', 'd1-r19'],
    ['Passwords', 'NIST recommends forcing everyone to change passwords every 90 days.', false, 'Current guidance is to change a password only if it is compromised.', 'd1-r08'],
    ['Ethics', 'Only an employer or client can file a complaint under Canon III.', true, 'Canon III is about service to principals, so only principals have standing.', 'd1-r22'],
  ],
  d2: [
    ['RAID', 'RAID 5 removes the need for backups.', false, 'RAID tolerates a failed disk. It does not protect against losing the whole server.', 'd2-r06'],
    ['Backups', 'Restoring from differential backups needs at most two restores.', true, 'You need the last full backup and the latest differential.', 'd2-r08'],
    ['Disaster recovery', 'Disaster recovery is finished once the hot site is running.', false, 'It ends when operations are back to normal in the primary environment.', 'd2-r08'],
    ['Testing', 'A parallel test shuts down the primary site.', false, 'The primary stays live. Only a full interruption test shuts it down.', 'd2-r09'],
    ['Metrics', 'A key risk indicator looks ahead to what might go wrong.', true, 'KRIs are leading indicators. KPIs look back at performance.', 'd2-r14'],
    ['Continuity', 'A business impact analysis starts with mission-essential functions.', true, 'It then traces those functions back to the systems they depend on.', 'd2-r05'],
    ['Availability', 'Load balancing and high availability have the same goal.', false, 'Load balancing spreads work for scale. High availability keeps the service up when something fails.', 'd2-r06'],
    ['Phishing', 'Whaling is phishing aimed at senior executives.', true, 'It is a form of spear phishing with a high-value target.', 'd2-r12'],
  ],
  d3: [
    ['Deprovisioning', 'When someone leaves, their account should be deleted the same day.', false, 'Disable it immediately, then delete it after the retention period.', 'd3-r03'],
    ['Accounts', 'A dormant account belongs to someone who has left.', false, 'That is an orphaned account. A dormant one is simply unused for a long time.', 'd3-r03'],
    ['Access models', 'Under mandatory access control, even administrators cannot change permissions.', true, 'The operating system enforces the labels.', 'd3-r07'],
    ['Access reviews', 'An access review is a preventive control.', false, 'It finds access that is already wrong, so it is detective.', 'd3-r03'],
    ['Identities', 'Service accounts and IoT devices need the same life cycle management as people.', true, 'Nonhuman identities can be abused just like human ones.', 'd3-r02'],
    ['Separation of duties', 'Separation of duties means fraud would require two people to work together.', true, 'No single person holds both halves of a sensitive operation.', 'd3-r06'],
  ],
  d4: [
    ['Protocols', 'UDP resends packets that are lost on the way.', false, 'TCP does that. UDP gives up reliability for speed.', 'd4-r02'],
    ['Addressing', '127.0.0.1 can be assigned to a server on the office network.', false, 'Addresses starting with 127 are loopback and always mean this computer.', 'd4-r04'],
    ['Wi-Fi', 'WPA2 is still considered secure.', true, 'WPA2 and WPA3 are secure. Open, WEP and WPA are not.', 'd4-r05'],
    ['Zones', 'A public website belongs on the intranet if employees use it too.', false, 'Anything the public must reach belongs in the DMZ.', 'd4-r08'],
    ['Cloud', 'In IaaS the customer patches the operating system.', true, 'The vendor handles it only in PaaS and SaaS.', 'd4-r11'],
    ['Cloud scaling', 'Adding memory to an existing server is horizontal scaling.', false, 'That is vertical scaling. Horizontal scaling adds more servers.', 'd4-r10'],
    ['VLANs', 'Computers in different cities can share a VLAN.', true, 'A VLAN groups systems logically, whatever their physical location.', 'd4-r08'],
    ['Zero Trust', 'Zero Trust trusts users once they are inside the network.', false, 'Its rule is never trust, always verify, for every request.', 'd4-r07'],
  ],
  d5: [
    ['Encryption', 'To send Alice a secret message, you encrypt it with your own private key.', false, 'Use Alice\'s public key, so only her private key can decrypt it.', 'd5-r02'],
    ['Hashing', 'A hash can be reversed with the right key.', false, 'Hash functions are one-way and use no key.', 'd5-r03'],
    ['Hashing', 'SHA-1 is no longer considered secure.', true, 'MD5 and SHA-1 should both be avoided.', 'd5-r03'],
    ['Privacy techniques', 'Pseudonymized data can be linked back to a person.', true, 'A separate mapping table makes it possible, so the data still needs protection.', 'd5-r05'],
    ['Incident response', 'The first priority of a first responder is to notify senior management.', false, 'Containing the damage comes first.', 'd5-r08'],
    ['Change management', 'A rollback plan is written after a change has failed.', false, 'It must be developed and tested before the change.', 'd5-r10'],
    ['Testing', 'Dynamic analysis tests an application while it is running.', true, 'Static analysis examines the code without running it.', 'd5-r11'],
    ['Sanitization', 'Media that has been purged can be used again.', true, 'Only destruction makes media unusable.', 'd5-r04'],
  ],
  ai: [
    ['Model drift', 'Model drift is caused by an attacker changing the training data.', false, 'That is poisoning. Drift happens naturally as real-world data changes.', 'ai-r04'],
    ['Verification', 'Output from an LLM should be checked by a person before it is relied on.', true, 'Models can produce plausible answers that are false.', 'ai-r03'],
    ['Governance', 'AI systems fall outside a normal GRC program.', false, 'AI is an asset with the same oversight as other technology.', 'ai-r03'],
    ['Backups', 'A backup of an AI system should include its training data.', true, 'Without it, the model might have to be retrained from scratch.', 'ai-r04'],
    ['Authentication', 'Behavioral analysis replaces multi-factor authentication.', false, 'It adds a layer on top of MFA.', 'ai-r04'],
    ['Inference', 'Using a trained model on new data is called inference.', true, 'Training is the stage before that.', 'ai-r02'],
  ],
};

export const STATEMENTS: AssessQuestion[] = (Object.keys(ROWS) as DomainId[]).flatMap((domainId) =>
  ROWS[domainId].map(([topic, statement, isTrue, why, lesson], i) => ({
    id: `tf-${domainId}-${i + 1}`,
    domainId,
    topic,
    question: statement,
    choices: ['True', 'False'],
    correctIndex: isTrue ? 0 : 1,
    why,
    lesson,
    fixedOrder: true,
  })),
);
