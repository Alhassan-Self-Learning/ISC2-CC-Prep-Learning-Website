import React, { useState } from 'react';
import { AlertTriangle, ExternalLink, Lightbulb, Sparkles } from 'lucide-react';
import { DOMAINS } from '../data';
import { DomainFilter, PageHeader } from './ui';
import type { DomainId } from '../types';

interface CramHubViewProps {
  onJumpToReel: (domainId: DomainId, reelIndex: number) => void;
}

type CramTab = 'traps' | 'know-cold' | 'ports-ip' | 'frameworks';

const TABS: Array<{ id: CramTab; label: string }> = [
  { id: 'traps', label: 'Traps and hooks' },
  { id: 'know-cold', label: 'Know cold' },
  { id: 'ports-ip', label: 'Ports and crypto' },
  { id: 'frameworks', label: 'Frameworks' },
];

export const CramHubView: React.FC<CramHubViewProps> = ({ onJumpToReel }) => {
  const [tab, setTab] = useState<CramTab>('traps');
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all');

  const allCallouts = DOMAINS.flatMap((d) =>
    d.reels.flatMap((r, idx) => {
      const items = [];
      if (r.callout) items.push({ domain: d, reel: r, idx, callout: r.callout });
      if (r.secondaryCallout) items.push({ domain: d, reel: r, idx, callout: r.secondaryCallout });
      return items;
    }),
  ).filter((item) => ['trap', 'tip', 'memory'].includes(item.callout.variant));
  const inFilter = (id: DomainId) => domainFilter === 'all' || domainFilter === id;

  return (
    <div className="page">
      <PageHeader
        title="Exam cram"
        sub="The last-week review: traps, memory hooks and cheat sheets."
      />

      <div className="segmented tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'active' : ''}
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === 'traps' || tab === 'know-cold') && (
        <DomainFilter value={domainFilter} onChange={setDomainFilter} />
      )}

      {tab === 'traps' && (
        <div className="callout-grid">
          {allCallouts
            .filter((entry) => inFilter(entry.domain.id))
            .map((entry) => {
              const Icon =
                entry.callout.variant === 'trap'
                  ? AlertTriangle
                  : entry.callout.variant === 'memory'
                    ? Sparkles
                    : Lightbulb;
              return (
                <article
                  key={`${entry.reel.id}-${entry.callout.title}`}
                  className={`callout-box ${entry.callout.variant}`}
                >
                  <h2 className="callout-title">
                    <Icon size={18} aria-hidden="true" />
                    <span>{entry.callout.title}</span>
                  </h2>
                  <p className="callout-body">{entry.callout.body}</p>
                  <button
                    className="callout-link"
                    onClick={() => onJumpToReel(entry.domain.id, entry.idx)}
                  >
                    {entry.domain.shortLabel}, reel {entry.idx + 1}
                    <ExternalLink size={14} aria-hidden="true" />
                  </button>
                </article>
              );
            })}
        </div>
      )}

      {tab === 'know-cold' && (
        <div className="stack">
          {DOMAINS.filter((d) => inFilter(d.id)).map((d) => {
            const qrIdx = d.reels.findIndex((r) => r.kind === 'quick-review');
            const qr = qrIdx >= 0 ? d.reels[qrIdx] : null;
            if (!qr || !qr.numberedList) return null;
            return (
              <section key={d.id} className={`card domain-${d.id}`}>
                <div className="card-top">
                  <div>
                    <span className="chip chip-dom">{d.shortLabel}</span>
                    <h2 className="card-title">{qr.title}</h2>
                  </div>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => onJumpToReel(d.id, qrIdx)}
                  >
                    Open reel <ExternalLink size={14} aria-hidden="true" />
                  </button>
                </div>
                <ol className="reel-numbered">
                  {qr.numberedList.map((line, li) => (
                    <li key={li}>
                      <span className="reel-num-index">{li + 1}</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      )}

      {tab === 'ports-ip' && (
        <div className="stack">
          <div className="card">
            <h2 className="card-title">Essential Exam Ports & Ranges</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Port</th>
                    <th>Protocol / Service</th>
                    <th>Range Category</th>
                    <th>Key Exam Detail</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>20 / 21</td>
                    <td>FTP</td>
                    <td>Well-known (0–1,023)</td>
                    <td>File transfer</td>
                  </tr>
                  <tr>
                    <td>22</td>
                    <td>SSH</td>
                    <td>Well-known</td>
                    <td>Encrypted remote shell</td>
                  </tr>
                  <tr>
                    <td>25</td>
                    <td>SMTP</td>
                    <td>Well-known</td>
                    <td>Standard email transfer</td>
                  </tr>
                  <tr>
                    <td>53</td>
                    <td>DNS</td>
                    <td>Well-known</td>
                    <td>Domain name to IP resolution</td>
                  </tr>
                  <tr>
                    <td>80</td>
                    <td>HTTP</td>
                    <td>Well-known</td>
                    <td>Unencrypted web (block to force HTTPS)</td>
                  </tr>
                  <tr>
                    <td>443</td>
                    <td>HTTPS</td>
                    <td>Well-known</td>
                    <td>Encrypted web traffic (TLS)</td>
                  </tr>
                  <tr>
                    <td>587</td>
                    <td>Secure SMTP</td>
                    <td>Well-known</td>
                    <td>Encrypted mail submission</td>
                  </tr>
                  <tr>
                    <td>1433 / 1521</td>
                    <td>SQL Server / Oracle</td>
                    <td>Registered (1,024–49,151)</td>
                    <td>Vendor database ports</td>
                  </tr>
                  <tr>
                    <td>3389</td>
                    <td>RDP</td>
                    <td>Registered</td>
                    <td>Remote Desktop Protocol</td>
                  </tr>
                  <tr>
                    <td>49,152–65,535</td>
                    <td>Dynamic / Ephemeral</td>
                    <td>Dynamic</td>
                    <td>Temporary client app ports</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">IPv4 Validation & Cryptography Quick Reference</h2>
            <ul className="reel-bullets">
              <li>
                <strong className="marked">Valid IPv4 Host Rules:</strong> No octet &gt; 255 · First
                octet NEVER 127 (loopback) · First octet NEVER &gt; 223 (224–239 multicast, 240–255
                experimental).
              </li>
              <li>
                <strong className="marked">169.254.x.x (APIPA):</strong> Self-assigned when DHCP
                server is unreachable.
              </li>
              <li>
                <strong className="marked">Wi-Fi Security:</strong> Open, WEP, WPA (TKIP) = Insecure
                · WPA2 (AES-CCMP) & WPA3 (CCMP + SAE) = Secure.
              </li>
              <li>
                <strong className="marked">Symmetric vs Asymmetric:</strong> AES = shared key, fast,
                n(n-1)/2 keys · RSA = public/private pair, slower, 2 keys/user (encrypt with
                recipient&apos;s public key, decrypt with recipient&apos;s private key).
              </li>
              <li>
                <strong className="marked">Hashes:</strong> MD5 (128-bit) & SHA-1 (160-bit) =
                INSECURE · SHA-2 (224/256/384/512) & SHA-3 (Keccak) = secure.
              </li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'frameworks' && (
        <div className="card">
          <h2 className="card-title">Master Frameworks, Standards & Models Matrix</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Standard / Model</th>
                  <th>Domain</th>
                  <th>Core Exam Fact</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>AICPA PMF</td>
                  <td>D1</td>
                  <td>
                    9 components: Management → Agreement/notice → Collection →
                    Use/retention/disposal → Access → Disclosure → Security → Integrity/quality →
                    Monitoring.
                  </td>
                </tr>
                <tr>
                  <td>NIST CSF 2.0</td>
                  <td>D1 / D2</td>
                  <td>
                    Program-level, 6 core functions: Govern, Identify, Protect, Detect, Respond,
                    Recover.
                  </td>
                </tr>
                <tr>
                  <td>NIST RMF</td>
                  <td>D1 / D2</td>
                  <td>
                    System-level, 7 cyclical steps: Prepare, Categorize, Select, Implement, Assess,
                    Authorize, Monitor.
                  </td>
                </tr>
                <tr>
                  <td>COBIT (ISACA)</td>
                  <td>D2</td>
                  <td>Enterprise IT governance & business alignment.</td>
                </tr>
                <tr>
                  <td>ISO 31000 / 27001 / 27002</td>
                  <td>D1 / D2</td>
                  <td>
                    31000 = all org risk · 27001 = ISMS requirements · 27002 = detailed controls.
                  </td>
                </tr>
                <tr>
                  <td>NIST SP 800-63 / ISO 24760</td>
                  <td>D3</td>
                  <td>
                    800-63 = Digital Identity Guidelines · 24760 = international identity lifecycle
                    framework.
                  </td>
                </tr>
                <tr>
                  <td>MAC / DAC / RBAC</td>
                  <td>D3</td>
                  <td>
                    MAC = OS + labels (strictest) · DAC = owner + ACLs (most common) · RBAC = roles.
                  </td>
                </tr>
                <tr>
                  <td>NIST SP 800-88</td>
                  <td>D5</td>
                  <td>
                    Media sanitization: Clear (overwrite) → Purge (crypto erase) → Destroy
                    (physical, no reuse).
                  </td>
                </tr>
                <tr>
                  <td>NIST SP 800-61 Rev. 2</td>
                  <td>D5</td>
                  <td>
                    4 IR phases: Preparation · Detection & Analysis · Containment, Eradication &
                    Recovery · Post-Incident Activity.
                  </td>
                </tr>
                <tr>
                  <td>ATT&CK / Kill Chain / Diamond</td>
                  <td>D5</td>
                  <td>
                    ATT&CK = TTPs · Kill Chain = 7 stages (R-W-D-E-I-C-A) · Diamond = Adversary,
                    Capability, Infrastructure, Victim.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
