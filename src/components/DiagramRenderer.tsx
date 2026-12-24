import React from 'react';

interface DiagramProps {
  id: string;
}

export const DiagramRenderer: React.FC<DiagramProps> = ({ id }) => {
  switch (id) {
    case 'cia-triad':
      return (
        <svg viewBox="0 0 420 220" width="100%" role="img" aria-label="The CIA Triad">
          <polygon
            points="210,24 65,190 355,190"
            fill="var(--dom-soft)"
            stroke="var(--dom)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="210" cy="134" r="36" fill="var(--surface)" stroke="var(--dom)" strokeWidth="2" />
          <text x="210" y="131" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">INFO</text>
          <text x="210" y="145" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">SECURITY</text>

          <rect x="132" y="8" width="156" height="30" rx="8" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.8" />
          <text x="210" y="27" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700">Confidentiality</text>

          <rect x="16" y="176" width="124" height="30" rx="8" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.8" />
          <text x="78" y="195" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700">Integrity</text>

          <rect x="280" y="176" width="124" height="30" rx="8" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.8" />
          <text x="342" y="195" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="700">Availability</text>
        </svg>
      );

    case 'access-control-flow':
      return (
        <svg viewBox="0 0 560 150" width="100%" role="img" aria-label="Access Control Process">
          {[
            { x: 10, n: '1', t: 'Identification', s: 'Claim (Username / ID)' },
            { x: 148, n: '2', t: 'Authentication', s: 'Proof (Password / MFA)' },
            { x: 286, n: '3', t: 'Authorization', s: 'Check Permissions / ACL' },
            { x: 424, n: '4', t: 'Accounting', s: 'Log & Audit Activity' },
          ].map((b, i) => (
            <g key={b.n}>
              <rect x={b.x} y="30" width="124" height="86" rx="10" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.8" />
              <circle cx={b.x + 22} cy="52" r="11" fill="var(--dom-soft)" />
              <text x={b.x + 22} y="56" textAnchor="middle" fill="var(--dom)" fontSize="11" fontWeight="700">{b.n}</text>
              <text x={b.x + 12} y="82" fill="var(--ink)" fontSize="11.5" fontWeight="700">{b.t}</text>
              <text x={b.x + 12} y="100" fill="var(--ink-muted)" fontSize="9.5">{b.s}</text>
              {i < 3 && (
                <path d={`M ${b.x + 126} 73 L ${b.x + 144} 73`} stroke="var(--dom)" strokeWidth="2" markerEnd="url(#arr)" />
              )}
            </g>
          ))}
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--dom)" />
            </marker>
          </defs>
        </svg>
      );

    case 'privacy-spectrum':
      return (
        <svg viewBox="0 0 540 135" width="100%" role="img" aria-label="Reasonable Expectation of Privacy">
          <defs>
            <linearGradient id="privGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--danger)" stopOpacity="0.25" />
              <stop offset="50%" stopColor="var(--warn)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--success)" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <rect x="20" y="54" width="500" height="22" rx="11" fill="url(#privGrad)" stroke="var(--border-strong)" />
          {[
            { x: 35, l1: 'NONE', l2: 'Public social media', l3: '& Work systems' },
            { x: 265, l1: 'MODERATE', l2: 'Private email / IM', l3: '(risk if unencrypted)' },
            { x: 460, l1: 'STRONG', l2: 'Gov / Healthcare', l3: '(Taxes, PHI)' },
          ].map((p) => (
            <g key={p.l1}>
              <circle cx={p.x + 25} cy="65" r="7" fill="var(--dom)" />
              <text x={p.x + 25} y="38" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">{p.l1}</text>
              <text x={p.x + 25} y="98" textAnchor="middle" fill="var(--ink-secondary)" fontSize="10">{p.l2}</text>
              <text x={p.x + 25} y="113" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">{p.l3}</text>
            </g>
          ))}
        </svg>
      );

    case 'risk-lifecycle-eq':
      return (
        <svg viewBox="0 0 540 185" width="100%" role="img" aria-label="Risk Lifecycle and Equation">
          {/* Left: Risk Lifecycle */}
          <rect x="10" y="10" width="250" height="165" rx="12" fill="var(--surface)" stroke="var(--border)" />
          <text x="135" y="30" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontWeight="700">CONTINUOUS LIFECYCLE</text>
          {[
            { x: 75, y: 42, t: '1. Identify' },
            { x: 155, y: 84, t: '2. Assess' },
            { x: 75, y: 126, t: '3. Treat' },
            { x: 18, y: 84, t: '4. Monitor' },
          ].map((s) => (
            <g key={s.t}>
              <rect x={s.x} y={s.y} width="94" height="30" rx="7" fill="var(--dom-soft)" stroke="var(--dom)" strokeWidth="1.4" />
              <text x={s.x + 47} y={s.y + 19} textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">{s.t}</text>
            </g>
          ))}

          {/* Right: Threat + Vulnerability = Risk */}
          <rect x="275" y="10" width="255" height="165" rx="12" fill="var(--surface)" stroke="var(--border)" />
          <text x="402" y="30" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontWeight="700">RISK EQUATION</text>
          <rect x="292" y="48" width="96" height="44" rx="8" fill="var(--danger-soft)" stroke="var(--danger)" />
          <text x="340" y="68" textAnchor="middle" fill="var(--danger)" fontSize="11" fontWeight="700">THREAT</text>
          <text x="340" y="83" textAnchor="middle" fill="var(--ink-muted)" fontSize="9">External / Internal</text>

          <text x="402" y="75" textAnchor="middle" fill="var(--ink)" fontSize="16" fontWeight="700">+</text>

          <rect x="416" y="48" width="98" height="44" rx="8" fill="var(--warn-soft)" stroke="var(--warn)" />
          <text x="465" y="68" textAnchor="middle" fill="var(--warn)" fontSize="10.5" fontWeight="700">VULNERABILITY</text>
          <text x="465" y="83" textAnchor="middle" fill="var(--ink-muted)" fontSize="9">Weakness you control</text>

          <text x="402" y="114" textAnchor="middle" fill="var(--ink)" fontSize="14" fontWeight="700">=</text>

          <rect x="332" y="122" width="140" height="36" rx="8" fill="var(--dom-soft)" stroke="var(--dom)" strokeWidth="1.8" />
          <text x="402" y="145" textAnchor="middle" fill="var(--dom)" fontSize="13" fontWeight="700">RISK</text>
        </svg>
      );

    case 'risk-matrix-residual':
      return (
        <svg viewBox="0 0 560 195" width="100%" role="img" aria-label="Qualitative Risk Matrix and Residual Risk">
          {/* Matrix */}
          <text x="148" y="18" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontWeight="700">IMPACT →</text>
          <text x="14" y="108" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontWeight="700" transform="rotate(-90 14 108)">LIKELIHOOD</text>
          {['LOW', 'MED', 'HIGH'].map((col, ci) => (
            <text key={col} x={82 + ci * 68} y="34" textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="700">{col}</text>
          ))}
          {[
            { row: 'HIGH', cells: [{ t: 'MED', c: 'var(--warn-soft)', b: 'var(--warn)' }, { t: 'HIGH', c: 'var(--danger-soft)', b: 'var(--danger)' }, { t: 'CRIT', c: 'var(--danger)', b: 'var(--danger)', inv: true }] },
            { row: 'MED', cells: [{ t: 'LOW', c: 'var(--success-soft)', b: 'var(--success)' }, { t: 'MED', c: 'var(--warn-soft)', b: 'var(--warn)' }, { t: 'HIGH', c: 'var(--danger-soft)', b: 'var(--danger)' }] },
            { row: 'LOW', cells: [{ t: 'LOW', c: 'var(--success-soft)', b: 'var(--success)' }, { t: 'LOW', c: 'var(--success-soft)', b: 'var(--success)' }, { t: 'MED', c: 'var(--warn-soft)', b: 'var(--warn)' }] },
          ].map((r, ri) => (
            <g key={r.row}>
              <text x="36" y={62 + ri * 44} textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">{r.row}</text>
              {r.cells.map((cell, ci) => (
                <g key={ci}>
                  <rect x={52 + ci * 68} y={42 + ri * 44} width="60" height="36" rx="6" fill={cell.c} stroke={cell.b} strokeWidth="1.3" />
                  <text x={82 + ci * 68} y={64 + ri * 44} textAnchor="middle" fill={cell.inv ? 'var(--on-danger)' : 'var(--ink)'} fontSize="10" fontWeight="700">{cell.t}</text>
                </g>
              ))}
            </g>
          ))}

          {/* Inherent -> Controls -> Control + Residual */}
          <rect x="280" y="38" width="76" height="128" rx="8" fill="var(--dom-soft)" stroke="var(--dom)" strokeWidth="1.6" />
          <text x="318" y="96" textAnchor="middle" fill="var(--ink)" fontSize="10.5" fontWeight="700">INHERENT</text>
          <text x="318" y="112" textAnchor="middle" fill="var(--ink)" fontSize="10.5" fontWeight="700">RISK</text>

          <path d="M 366 102 L 424 102" stroke="var(--ink-secondary)" strokeWidth="2.5" />
          <rect x="368" y="80" width="60" height="44" rx="8" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="398" y="99" textAnchor="middle" fill="var(--ink)" fontSize="9" fontWeight="700">CONTROLS</text>
          <text x="398" y="113" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.5">APPLIED</text>

          <rect x="440" y="38" width="108" height="128" rx="8" fill="var(--surface)" stroke="var(--border-strong)" />
          <rect x="440" y="94" width="108" height="32" fill="var(--info-soft)" stroke="var(--info)" />
          <text x="494" y="114" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">CONTROL RISK</text>
          <rect x="440" y="126" width="108" height="40" rx="4" fill="var(--danger-soft)" stroke="var(--danger)" />
          <text x="494" y="150" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">RESIDUAL RISK</text>
          <text x="494" y="70" textAnchor="middle" fill="var(--success)" fontSize="9" fontWeight="700">Risk Reduced</text>
        </svg>
      );

    case 'nist-csf-rmf':
      return (
        <svg viewBox="0 0 560 190" width="100%" role="img" aria-label="NIST CSF 2.0 and NIST RMF">
          <text x="140" y="18" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">NIST CSF 2.0 (6 Core Functions)</text>
          <rect x="92" y="28" width="96" height="26" rx="6" fill="var(--dom)" />
          <text x="140" y="45" textAnchor="middle" fill="var(--on-accent)" fontSize="10.5" fontWeight="700">GOVERN</text>
          {['Identify', 'Protect', 'Detect', 'Respond', 'Recover'].map((fn, i) => (
            <g key={fn}>
              <rect x={12 + i * 52} y="70" width="48" height="74" rx="7" fill="var(--dom-soft)" stroke="var(--dom)" />
              <text x={36 + i * 52} y="110" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">{fn}</text>
            </g>
          ))}
          <text x="140" y="168" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">Program-level cybersecurity lifecycle</text>

          <line x1="286" y1="14" x2="286" y2="178" stroke="var(--border)" strokeDasharray="4 4" />

          <text x="424" y="18" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">NIST RMF (7 Cyclical Steps)</text>
          {['1. Prepare', '2. Categorize', '3. Select', '4. Implement', '5. Assess', '6. Authorize', '7. Monitor'].map((st, i) => {
            const col = i < 4 ? 0 : 1;
            const row = i < 4 ? i : i - 4;
            return (
              <g key={st}>
                <rect x={304 + col * 124} y={32 + row * 34} width="114" height="26" rx="6" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.4" />
                <text x={361 + col * 124} y={49 + row * 34} textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="600">{st}</text>
              </g>
            );
          })}
          <text x="424" y="176" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">System-level risk management cycle</text>
        </svg>
      );

    case 'spof-progression':
      return (
        <svg viewBox="0 0 560 155" width="100%" role="img" aria-label="Single Point of Failure Elimination">
          {[
            { x: 10, t: 'Stage 1: SPOF', l1: '1 Firewall', l2: '1 Web Server', bad: true },
            { x: 148, t: 'Stage 2: Cluster', l1: '1 Firewall (SPOF)', l2: 'Web Cluster (HA)', bad: false },
            { x: 286, t: 'Stage 3: HA FW', l1: 'Firewall Pair', l2: 'Web Cluster', bad: false },
            { x: 424, t: 'Stage 4: Redundant', l1: 'Dual ISP + FW Pair', l2: 'Multi-Node Cluster', bad: false, best: true },
          ].map((st) => (
            <g key={st.t}>
              <rect
                x={st.x}
                y="16"
                width="124"
                height="122"
                rx="10"
                fill={st.bad ? 'var(--danger-soft)' : st.best ? 'var(--success-soft)' : 'var(--surface)'}
                stroke={st.bad ? 'var(--danger)' : st.best ? 'var(--success)' : 'var(--dom)'}
                strokeWidth="1.6"
              />
              <text x={st.x + 62} y="38" textAnchor="middle" fill="var(--ink)" fontSize="10.5" fontWeight="700">{st.t}</text>
              <rect x={st.x + 12} y="52" width="100" height="30" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
              <text x={st.x + 62} y="71" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.2" fontWeight="600">{st.l1}</text>
              <rect x={st.x + 12} y="92" width="100" height="30" rx="6" fill="var(--surface)" stroke="var(--border-strong)" />
              <text x={st.x + 62} y="111" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.2" fontWeight="600">{st.l2}</text>
            </g>
          ))}
        </svg>
      );

    case 'raid-levels':
      return (
        <svg viewBox="0 0 540 165" width="100%" role="img" aria-label="RAID 1 vs RAID 5">
          {/* RAID 1 */}
          <rect x="12" y="12" width="228" height="142" rx="10" fill="var(--surface)" stroke="var(--border)" />
          <text x="126" y="34" textAnchor="middle" fill="var(--dom)" fontSize="11.5" fontWeight="700">RAID 1 — Mirroring (Min 2 Disks)</text>
          {[0, 1].map((d) => (
            <g key={d}>
              <rect x={44 + d * 94} y="48" width="70" height="86" rx="8" fill="var(--dom-soft)" stroke="var(--dom)" />
              <text x={79 + d * 94} y="66" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Disk {d + 1}</text>
              {['A1', 'A2', 'A3'].map((blk, bi) => (
                <g key={blk}>
                  <rect x={54 + d * 94} y={73 + bi * 18} width="50" height="14" rx="3" fill="var(--surface)" />
                  <text x={79 + d * 94} y={83 + bi * 18} textAnchor="middle" fill="var(--ink)" fontSize="9">{blk}</text>
                </g>
              ))}
            </g>
          ))}

          {/* RAID 5 */}
          <rect x="256" y="12" width="272" height="142" rx="10" fill="var(--surface)" stroke="var(--border)" />
          <text x="392" y="34" textAnchor="middle" fill="var(--dom)" fontSize="11.5" fontWeight="700">RAID 5 — Striping + Parity (Min 3 Disks)</text>
          {[
            ['A1', 'B1', 'Cp'],
            ['A2', 'Bp', 'C1'],
            ['Ap', 'B2', 'C2'],
          ].map((cols, d) => (
            <g key={d}>
              <rect x={274 + d * 82} y="48" width="70" height="86" rx="8" fill="var(--dom-soft)" stroke="var(--dom)" />
              <text x={309 + d * 82} y="66" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Disk {d + 1}</text>
              {cols.map((blk, bi) => {
                const isParity = blk.endsWith('p');
                return (
                  <g key={blk}>
                    <rect x={284 + d * 82} y={73 + bi * 18} width="50" height="14" rx="3" fill={isParity ? 'var(--warn-soft)' : 'var(--surface)'} stroke={isParity ? 'var(--warn)' : 'none'} />
                    <text x={309 + d * 82} y={83 + bi * 18} textAnchor="middle" fill="var(--ink)" fontSize="9" fontWeight={isParity ? '700' : '400'}>{blk}</text>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      );

    case 'identity-lifecycle':
      return (
        <svg viewBox="0 0 540 130" width="100%" role="img" aria-label="Identity Life Cycle R-P-R-D">
          {[
            { x: 12, n: '1', t: 'Roles Definition', s: 'Blueprint by job function' },
            { x: 146, n: '2', t: 'Provisioning', s: 'Create & grant PoLP' },
            { x: 280, n: '3', t: 'Review', s: 'Recertify & prune creep' },
            { x: 414, n: '4', t: 'Deprovisioning', s: 'Disable now, delete later' },
          ].map((st, i) => (
            <g key={st.n}>
              <rect x={st.x} y="24" width="116" height="82" rx="10" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.8" />
              <text x={st.x + 58} y="48" textAnchor="middle" fill="var(--dom)" fontSize="11" fontWeight="700">{st.n}. {st.t}</text>
              <text x={st.x + 58} y="74" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.2">{st.s}</text>
              {i < 3 && <line x1={st.x + 118} y1="65" x2={st.x + 142} y2="65" stroke="var(--dom)" strokeWidth="2" />}
            </g>
          ))}
        </svg>
      );

    case 'windows-acl':
      return (
        <svg viewBox="0 0 520 155" width="100%" role="img" aria-label="Windows DAC Access Control List">
          <rect x="20" y="10" width="480" height="136" rx="10" fill="var(--surface)" stroke="var(--border-strong)" />
          <rect x="20" y="10" width="480" height="28" rx="10" fill="var(--bg-subtle)" />
          <text x="36" y="29" fill="var(--ink)" fontSize="11" fontWeight="700">Quarterly_Report.xlsx — Properties → Security (DAC ACL)</text>
          <text x="36" y="56" fill="var(--ink-muted)" fontSize="10" fontWeight="700">Group or user</text>
          <text x="275" y="56" fill="var(--ink-muted)" fontSize="10" fontWeight="700">Read</text>
          <text x="345" y="56" fill="var(--ink-muted)" fontSize="10" fontWeight="700">Modify</text>
          <text x="420" y="56" fill="var(--ink-muted)" fontSize="10" fontWeight="700">Full Control</text>
          {[
            { u: 'File Owner (Alice)', r: 'Allow', m: 'Allow', f: 'Allow' },
            { u: 'Finance Analysts', r: 'Allow', m: 'Allow', f: '—' },
            { u: 'Auditors (Read-Only)', r: 'Allow', m: '—', f: '—' },
          ].map((row, i) => (
            <g key={row.u}>
              <line x1="30" y1={66 + i * 26} x2="490" y2={66 + i * 26} stroke="var(--border)" />
              <text x="36" y={84 + i * 26} fill="var(--ink)" fontSize="10.5" fontWeight="600">{row.u}</text>
              <text x="288" y={84 + i * 26} textAnchor="middle" fill="var(--success)" fontSize="10.5" fontWeight="700">{row.r}</text>
              <text x="360" y={84 + i * 26} textAnchor="middle" fill={row.m === 'Allow' ? 'var(--success)' : 'var(--ink-muted)'} fontSize="10.5" fontWeight="700">{row.m}</text>
              <text x="448" y={84 + i * 26} textAnchor="middle" fill={row.f === 'Allow' ? 'var(--success)' : 'var(--ink-muted)'} fontSize="10.5" fontWeight="700">{row.f}</text>
            </g>
          ))}
        </svg>
      );

    case 'osi-model':
      return (
        <svg viewBox="0 0 540 230" width="100%" role="img" aria-label="OSI 7 Layer Model">
          {[
            { n: 7, name: 'Application', job: 'User interaction · HTTP, SMTP, SSH' },
            { n: 6, name: 'Presentation', job: 'Formatting, encoding, encryption/decryption' },
            { n: 5, name: 'Session', job: 'Establish, maintain, terminate sessions' },
            { n: 4, name: 'Transport', job: 'Reliable (TCP) or best-effort (UDP)' },
            { n: 3, name: 'Network', job: 'Routing across networks · IP' },
            { n: 2, name: 'Data-Link', job: 'Node-to-node transfer on same segment' },
            { n: 1, name: 'Physical', job: 'Bits over cables, radio waves, fiber' },
          ].map((l, i) => (
            <g key={l.n}>
              <rect x="16" y={8 + i * 31} width="508" height="26" rx="6" fill={i % 2 === 0 ? 'var(--dom-soft)' : 'var(--surface)'} stroke="var(--border)" />
              <rect x="16" y={8 + i * 31} width="34" height="26" rx="6" fill="var(--dom)" />
              <text x="33" y={25 + i * 31} textAnchor="middle" fill="var(--on-accent)" fontSize="11" fontWeight="700">L{l.n}</text>
              <text x="64" y={25 + i * 31} fill="var(--ink)" fontSize="11" fontWeight="700">{l.name}</text>
              <text x="172" y={25 + i * 31} fill="var(--ink-secondary)" fontSize="10.2">{l.job}</text>
            </g>
          ))}
        </svg>
      );

    case 'ip-swap':
      return (
        <svg viewBox="0 0 540 135" width="100%" role="img" aria-label="Source and Destination IP Address Swap">
          <rect x="16" y="34" width="118" height="64" rx="10" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.6" />
          <text x="75" y="61" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">Client Host</text>
          <text x="75" y="79" textAnchor="middle" fill="var(--dom)" fontSize="10" fontFamily="monospace">10.15.100.240</text>

          <rect x="406" y="34" width="118" height="64" rx="10" fill="var(--surface)" stroke="var(--dom)" strokeWidth="1.6" />
          <text x="465" y="61" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="700">Web Server</text>
          <text x="465" y="79" textAnchor="middle" fill="var(--dom)" fontSize="10" fontFamily="monospace">198.51.100.12</text>

          <rect x="156" y="20" width="228" height="36" rx="7" fill="var(--dom-soft)" stroke="var(--dom)" />
          <text x="270" y="36" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">REQUEST →</text>
          <text x="270" y="50" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9" fontFamily="monospace">SRC: 10.15.100.240 | DST: 198.51.100.12</text>

          <rect x="156" y="76" width="228" height="36" rx="7" fill="var(--surface)" stroke="var(--border-strong)" />
          <text x="270" y="92" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">← REPLY (Addresses Swap)</text>
          <text x="270" y="106" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9" fontFamily="monospace">SRC: 198.51.100.12 | DST: 10.15.100.240</text>
        </svg>
      );

    case 'firewall-dmz-vlan':
      return (
        <svg viewBox="0 0 560 190" width="100%" role="img" aria-label="Border Firewall Three Zones and VLANs">
          {/* Three-zone border firewall */}
          <rect x="12" y="12" width="268" height="168" rx="10" fill="var(--surface)" stroke="var(--border)" />
          <text x="146" y="30" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5" fontWeight="700">3-ZONE BORDER FIREWALL</text>

          <rect x="106" y="44" width="80" height="36" rx="7" fill="var(--danger-soft)" stroke="var(--danger)" strokeWidth="1.6" />
          <text x="146" y="66" textAnchor="middle" fill="var(--danger)" fontSize="10.5" fontWeight="700">FIREWALL</text>

          <rect x="22" y="44" width="66" height="36" rx="7" fill="var(--success-soft)" stroke="var(--success)" />
          <text x="55" y="66" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Intranet</text>

          <rect x="204" y="44" width="66" height="36" rx="7" fill="var(--bg-subtle)" stroke="var(--border-strong)" />
          <text x="237" y="66" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Internet</text>

          <rect x="86" y="114" width="120" height="46" rx="8" fill="var(--warn-soft)" stroke="var(--warn)" strokeWidth="1.5" />
          <text x="146" y="134" textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="700">DMZ (Screened)</text>
          <text x="146" y="149" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.8">Public Web & Mail</text>

          <line x1="88" y1="62" x2="106" y2="62" stroke="var(--ink-secondary)" strokeWidth="2" />
          <line x1="186" y1="62" x2="204" y2="62" stroke="var(--ink-secondary)" strokeWidth="2" />
          <line x1="146" y1="80" x2="146" y2="114" stroke="var(--ink-secondary)" strokeWidth="2" />

          {/* VLAN logical spanning cities */}
          <rect x="294" y="12" width="254" height="168" rx="10" fill="var(--surface)" stroke="var(--border)" />
          <text x="421" y="30" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5" fontWeight="700">VLANs SPAN PHYSICAL LOCATIONS</text>
          <rect x="308" y="42" width="106" height="44" rx="7" fill="var(--bg-subtle)" stroke="var(--border)" />
          <text x="361" y="61" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">San Francisco</text>
          <text x="361" y="76" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.5">IT · HR · Sales</text>

          <rect x="428" y="42" width="106" height="44" rx="7" fill="var(--bg-subtle)" stroke="var(--border)" />
          <text x="481" y="61" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">New York</text>
          <text x="481" y="76" textAnchor="middle" fill="var(--ink-muted)" fontSize="8.5">IT · HR · Sales</text>

          {[
            { x: 312, t: 'VLAN 10: IT' },
            { x: 386, t: 'VLAN 20: HR' },
            { x: 460, t: 'VLAN 30: Sales' },
          ].map((v) => (
            <g key={v.t}>
              <rect x={v.x} y="114" width="68" height="44" rx="7" fill="var(--dom-soft)" stroke="var(--dom)" />
              <text x={v.x + 34} y="140" textAnchor="middle" fill="var(--ink)" fontSize="8.8" fontWeight="700">{v.t}</text>
            </g>
          ))}
          <text x="421" y="104" textAnchor="middle" fill="var(--dom)" fontSize="8.8">Logically isolated at switch ports</text>
        </svg>
      );

    case 'symmetric-asymmetric':
      return (
        <svg viewBox="0 0 540 165" width="100%" role="img" aria-label="Symmetric vs Asymmetric Key Scaling">
          <rect x="12" y="12" width="248" height="140" rx="10" fill="var(--surface)" stroke="var(--border)" />
          <text x="136" y="34" textAnchor="middle" fill="var(--dom)" fontSize="11" fontWeight="700">Symmetric: n(n-1)/2 Keys</text>
          <circle cx="136" cy="64" r="15" fill="var(--dom-soft)" stroke="var(--dom)" />
          <text x="136" y="68" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Alice</text>
          <circle cx="72" cy="120" r="15" fill="var(--dom-soft)" stroke="var(--dom)" />
          <text x="72" y="124" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Bob</text>
          <circle cx="200" cy="120" r="15" fill="var(--dom-soft)" stroke="var(--dom)" />
          <text x="200" y="124" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Carol</text>
          <line x1="124" y1="74" x2="84" y2="109" stroke="var(--dom)" strokeWidth="1.6" />
          <line x1="148" y1="74" x2="188" y2="109" stroke="var(--dom)" strokeWidth="1.6" />
          <line x1="87" y1="120" x2="185" y2="120" stroke="var(--dom)" strokeWidth="1.6" />
          <text x="136" y="144" textAnchor="middle" fill="var(--ink-muted)" fontSize="9">3 people = 3 keys · 10k = ~50M keys</text>

          <rect x="276" y="12" width="252" height="140" rx="10" fill="var(--surface)" stroke="var(--border)" />
          <text x="402" y="34" textAnchor="middle" fill="var(--dom)" fontSize="11" fontWeight="700">Asymmetric: Public + Private Pair</text>
          <rect x="292" y="52" width="100" height="58" rx="8" fill="var(--info-soft)" stroke="var(--info)" />
          <text x="342" y="75" textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="700">Bob Encrypts</text>
          <text x="342" y="92" textAnchor="middle" fill="var(--info)" fontSize="9" fontWeight="600">Alice's Public Key</text>

          <text x="404" y="85" textAnchor="middle" fill="var(--ink)" fontSize="14">→</text>

          <rect x="416" y="52" width="100" height="58" rx="8" fill="var(--success-soft)" stroke="var(--success)" />
          <text x="466" y="75" textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="700">Alice Decrypts</text>
          <text x="466" y="92" textAnchor="middle" fill="var(--success)" fontSize="9" fontWeight="600">Alice's Private Key</text>
          <text x="402" y="138" textAnchor="middle" fill="var(--ink-muted)" fontSize="9">Only 2 keys per user (same pair!)</text>
        </svg>
      );

    case 'data-lifecycle-sanitization':
      return (
        <svg viewBox="0 0 560 185" width="100%" role="img" aria-label="Data Life Cycle and NIST SP 800-88 Sanitization">
          <text x="280" y="18" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontWeight="700">DATA LIFE CYCLE (6 STAGES)</text>
          {['Create', 'Store', 'Use', 'Share', 'Archive', 'Destroy'].map((s, i) => (
            <g key={s}>
              <rect x={14 + i * 90} y="28" width="76" height="32" rx="7" fill="var(--dom-soft)" stroke="var(--dom)" />
              <text x={52 + i * 90} y="48" textAnchor="middle" fill="var(--ink)" fontSize="10.5" fontWeight="700">{s}</text>
              {i < 5 && <text x={96 + i * 90} y="48" textAnchor="middle" fill="var(--ink-muted)" fontSize="11">→</text>}
            </g>
          ))}

          <line x1="16" y1="76" x2="544" y2="76" stroke="var(--border)" />
          <text x="280" y="95" textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontWeight="700">NIST SP 800-88 SANITIZATION DECISION FLOW</text>

          {[
            { x: 18, t: 'Reuse Media?', s: 'No → Destroy immediately', c: 'var(--bg-subtle)', b: 'var(--border-strong)' },
            { x: 158, t: 'Low / Internal', s: 'Clear (overwrite/reset)', c: 'var(--success-soft)', b: 'var(--success)' },
            { x: 298, t: 'Moderate / Leaving Org', s: 'Purge (incl. crypto erase)', c: 'var(--warn-soft)', b: 'var(--warn)' },
            { x: 438, t: 'High + Leaving Org', s: 'Destroy (shred/melt)', c: 'var(--danger-soft)', b: 'var(--danger)' },
          ].map((box) => (
            <g key={box.t}>
              <rect x={box.x} y="108" width="124" height="58" rx="8" fill={box.c} stroke={box.b} />
              <text x={box.x + 62} y="131" textAnchor="middle" fill="var(--ink)" fontSize="9.8" fontWeight="700">{box.t}</text>
              <text x={box.x + 62} y="150" textAnchor="middle" fill="var(--ink-secondary)" fontSize="8.8">{box.s}</text>
            </g>
          ))}
        </svg>
      );

    case 'killchain-diamond':
      return (
        <svg viewBox="0 0 560 205" width="100%" role="img" aria-label="Cyber Kill Chain and Diamond Model">
          {/* Left: 7 Kill Chain stages */}
          <text x="148" y="18" textAnchor="middle" fill="var(--ink)" fontSize="10.5" fontWeight="700">CYBER KILL CHAIN (7 STAGES)</text>
          {[
            '1. Reconnaissance',
            '2. Weaponization',
            '3. Delivery',
            '4. Exploitation',
            '5. Installation',
            '6. Command & Control (C2)',
            '7. Actions on Objective',
          ].map((st, i) => (
            <g key={st}>
              <rect x="20" y={28 + i * 24} width="254" height="20" rx="5" fill="var(--dom-soft)" stroke="var(--dom)" strokeWidth="1" />
              <text x="32" y={42 + i * 24} fill="var(--ink)" fontSize="9.8" fontWeight="600">{st}</text>
            </g>
          ))}

          {/* Right: Diamond Model */}
          <text x="424" y="18" textAnchor="middle" fill="var(--ink)" fontSize="10.5" fontWeight="700">DIAMOND MODEL (4 VERTICES)</text>
          <polygon points="424,42 520,112 424,182 328,112" fill="var(--dom-soft)" stroke="var(--dom)" strokeWidth="1.8" />
          <line x1="424" y1="42" x2="424" y2="182" stroke="var(--border-strong)" strokeDasharray="3 3" />
          <line x1="328" y1="112" x2="520" y2="112" stroke="var(--border-strong)" strokeDasharray="3 3" />

          <rect x="378" y="28" width="92" height="24" rx="6" fill="var(--surface)" stroke="var(--dom)" />
          <text x="424" y="44" textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="700">Adversary</text>

          <rect x="378" y="170" width="92" height="24" rx="6" fill="var(--surface)" stroke="var(--dom)" />
          <text x="424" y="186" textAnchor="middle" fill="var(--ink)" fontSize="10" fontWeight="700">Victim</text>

          <rect x="288" y="100" width="88" height="24" rx="6" fill="var(--surface)" stroke="var(--dom)" />
          <text x="332" y="116" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Infrastructure</text>

          <rect x="472" y="100" width="80" height="24" rx="6" fill="var(--surface)" stroke="var(--dom)" />
          <text x="512" y="116" textAnchor="middle" fill="var(--ink)" fontSize="9.5" fontWeight="700">Capability</text>
        </svg>
      );

    case 'nist-ir-lifecycle':
      return (
        <svg viewBox="0 0 560 135" width="100%" role="img" aria-label="NIST Incident Response Life Cycle">
          {[
            { x: 12, n: '1', t: 'Preparation', s: 'Plan, team, retainers' },
            { x: 148, n: '2', t: 'Detection & Analysis', s: 'SIEM, triage, scope' },
            { x: 284, n: '3', t: 'Contain, Eradicate', s: '& Recover (1 phase!)' },
            { x: 420, n: '4', t: 'Post-Incident', s: 'Lessons → Preparation' },
          ].map((p, i) => (
            <g key={p.n}>
              <rect x={p.x} y="24" width="124" height="72" rx="10" fill="var(--dom-soft)" stroke="var(--dom)" strokeWidth="1.6" />
              <text x={p.x + 62} y="49" textAnchor="middle" fill="var(--ink)" fontSize="10.2" fontWeight="700">{p.n}. {p.t}</text>
              <text x={p.x + 62} y="70" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.2">{p.s}</text>
              {i < 3 && <text x={p.x + 130} y="64" fill="var(--dom)" fontSize="13" fontWeight="700">→</text>}
            </g>
          ))}
          <path d="M 482 96 L 482 118 L 74 118 L 74 98" fill="none" stroke="var(--dom)" strokeWidth="1.6" strokeDasharray="4 3" />
          <text x="280" y="114" textAnchor="middle" fill="var(--ink-muted)" fontSize="9">Feedback loop improves Preparation</text>
        </svg>
      );

    case 'asset-change-lifecycle':
      return (
        <svg viewBox="0 0 560 170" width="100%" role="img" aria-label="Asset Lifecycle and Change Management">
          <text x="280" y="18" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.8" fontWeight="700">ASSET LIFECYCLE (6 STAGES)</text>
          {['1. Plan/Procure', '2. Deploy', '3. Operate', '4. Monitor', '5. EOL / EOS', '6. Dispose'].map((s, i) => (
            <g key={s}>
              <rect x={12 + i * 90} y="28" width="82" height="34" rx="7" fill="var(--surface)" stroke="var(--dom)" />
              <text x={53 + i * 90} y="49" textAnchor="middle" fill="var(--ink)" fontSize="9" fontWeight="700">{s}</text>
            </g>
          ))}

          <line x1="16" y1="82" x2="544" y2="82" stroke="var(--border)" />
          <text x="280" y="102" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.8" fontWeight="700">CHANGE MANAGEMENT PROCESS (6 STEPS)</text>
          {['1. Request', '2. Evaluate', '3. Approve (CAB)', '4. Implement', '5. Document', '6. Rollback Plan'].map((s, i) => (
            <g key={s}>
              <rect x={12 + i * 90} y="114" width="82" height="38" rx="7" fill={i === 5 ? 'var(--warn-soft)' : 'var(--dom-soft)'} stroke={i === 5 ? 'var(--warn)' : 'var(--dom)'} />
              <text x={53 + i * 90} y="137" textAnchor="middle" fill="var(--ink)" fontSize="8.8" fontWeight="700">{s}</text>
            </g>
          ))}
        </svg>
      );

    default:
      return null;
  }
};
