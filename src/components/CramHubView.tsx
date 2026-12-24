import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, ExternalLink, Lightbulb, Sparkles } from 'lucide-react';
import { DOMAINS } from '../data';
import type { DomainId } from '../types';

interface CramHubViewProps {
  onExit: () => void;
  onJumpToReel: (domainId: DomainId, reelIndex: number) => void;
}

type CramTab = 'traps' | 'know-cold' | 'ports-ip' | 'frameworks';

export const CramHubView: React.FC<CramHubViewProps> = ({ onExit, onJumpToReel }) => {
  const [tab, setTab] = useState<CramTab>('traps');

  const allCallouts = DOMAINS.flatMap((d) =>
    d.reels.flatMap((r, idx) => {
      const items = [];
      if (r.callout) items.push({ domain: d, reel: r, idx, callout: r.callout });
      if (r.secondaryCallout) items.push({ domain: d, reel: r, idx, callout: r.secondaryCallout });
      return items;
    })
  ).filter((item) => ['trap', 'tip', 'memory'].includes(item.callout.variant));

  return (
    <div className="subview-shell">
      <header className="subview-header">
        <div className="subview-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button className="btn btn-outline btn-sm" onClick={onExit}>
              <ArrowLeft size={15} />
              <span>Hub</span>
            </button>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>
                Exam Cram & Cheat Sheets
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                High-yield traps, memory hooks, ports & framework comparisons across all 6 PDFs
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="subview-body">
        <div className="pill-row">
          <button className={`filter-pill ${tab === 'traps' ? 'active' : ''}`} onClick={() => setTab('traps')}>
            Exam Traps & Memory Hooks ({allCallouts.length})
          </button>
          <button className={`filter-pill ${tab === 'know-cold' ? 'active' : ''}`} onClick={() => setTab('know-cold')}>
            Things to Know Cold (All 6 PDFs)
          </button>
          <button className={`filter-pill ${tab === 'ports-ip' ? 'active' : ''}`} onClick={() => setTab('ports-ip')}>
            Ports, OSI, IPv4 & Crypto
          </button>
          <button className={`filter-pill ${tab === 'frameworks' ? 'active' : ''}`} onClick={() => setTab('frameworks')}>
            Frameworks & Models Matrix
          </button>
        </div>

        {tab === 'traps' && (
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            {allCallouts.map((entry, i) => {
              const Icon =
                entry.callout.variant === 'trap'
                  ? AlertTriangle
                  : entry.callout.variant === 'memory'
                    ? Sparkles
                    : Lightbulb;
              return (
                <div
                  key={i}
                  className={`callout-box ${entry.callout.variant} domain-${entry.domain.id}`}
                  style={{ marginTop: 0 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <div className="callout-title" style={{ marginBottom: 0 }}>
                      <Icon size={14} />
                      <span>
                        {entry.callout.title} · {entry.domain.shortLabel}
                      </span>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => onJumpToReel(entry.domain.id, entry.idx)}
                    >
                      <span>Open Reel</span>
                      <ExternalLink size={12} />
                    </button>
                  </div>
                  <p className="callout-body">{entry.callout.body}</p>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'know-cold' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {DOMAINS.map((d) => {
              const qrIdx = d.reels.findIndex((r) => r.kind === 'quick-review');
              const qr = qrIdx >= 0 ? d.reels[qrIdx] : null;
              if (!qr || !qr.numberedList) return null;
              return (
                <div key={d.id} className={`quiz-card domain-${d.id}`}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.85rem',
                      gap: '0.5rem',
                    }}
                  >
                    <div>
                      <span className="domain-badge" style={{ marginBottom: '0.35rem' }}>
                        {d.shortLabel}
                      </span>
                      <h3 className="section-heading">{qr.title}</h3>
                    </div>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => onJumpToReel(d.id, qrIdx)}
                    >
                      View in Reels <ExternalLink size={12} />
                    </button>
                  </div>
                  <ol className="reel-numbered" style={{ marginBottom: 0 }}>
                    {qr.numberedList.map((line, li) => (
                      <li key={li}>
                        <span className="reel-num-index">{li + 1}</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'ports-ip' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="quiz-card">
              <h3 className="section-heading" style={{ marginBottom: '0.85rem' }}>
                Essential Exam Ports & Ranges
              </h3>
              <div className="reel-table-wrap" style={{ marginBottom: 0 }}>
                <table className="reel-table">
                  <thead>
                    <tr>
                      <th>Port</th>
                      <th>Protocol / Service</th>
                      <th>Range Category</th>
                      <th>Key Exam Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>20 / 21</td><td>FTP</td><td>Well-known (0–1,023)</td><td>File transfer</td></tr>
                    <tr><td>22</td><td>SSH</td><td>Well-known</td><td>Encrypted remote shell</td></tr>
                    <tr><td>25</td><td>SMTP</td><td>Well-known</td><td>Standard email transfer</td></tr>
                    <tr><td>53</td><td>DNS</td><td>Well-known</td><td>Domain name to IP resolution</td></tr>
                    <tr><td>80</td><td>HTTP</td><td>Well-known</td><td>Unencrypted web (block to force HTTPS)</td></tr>
                    <tr><td>443</td><td>HTTPS</td><td>Well-known</td><td>Encrypted web traffic (TLS)</td></tr>
                    <tr><td>587</td><td>Secure SMTP</td><td>Well-known</td><td>Encrypted mail submission</td></tr>
                    <tr><td>1433 / 1521</td><td>SQL Server / Oracle</td><td>Registered (1,024–49,151)</td><td>Vendor database ports</td></tr>
                    <tr><td>3389</td><td>RDP</td><td>Registered</td><td>Remote Desktop Protocol</td></tr>
                    <tr><td>49,152–65,535</td><td>Dynamic / Ephemeral</td><td>Dynamic</td><td>Temporary client app ports</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="quiz-card">
              <h3 className="section-heading" style={{ marginBottom: '0.85rem' }}>
                IPv4 Validation & Cryptography Quick Reference
              </h3>
              <ul className="reel-bullets" style={{ marginBottom: 0 }}>
                <li><span className="reel-bullet-label">Valid IPv4 Host Rules:</span> No octet &gt; 255 · First octet NEVER 127 (loopback) · First octet NEVER &gt; 223 (224–239 multicast, 240–255 experimental).</li>
                <li><span className="reel-bullet-label">169.254.x.x (APIPA):</span> Self-assigned when DHCP server is unreachable.</li>
                <li><span className="reel-bullet-label">Wi-Fi Security:</span> Open, WEP, WPA (TKIP) = Insecure · WPA2 (AES-CCMP) & WPA3 (CCMP + SAE) = Secure.</li>
                <li><span className="reel-bullet-label">Symmetric vs Asymmetric:</span> AES = shared key, fast, n(n-1)/2 keys · RSA = public/private pair, slower, 2 keys/user (encrypt with recipient&apos;s public key, decrypt with recipient&apos;s private key).</li>
                <li><span className="reel-bullet-label">Hashes:</span> MD5 (128-bit) & SHA-1 (160-bit) = INSECURE · SHA-2 (224/256/384/512) & SHA-3 (Keccak) = secure.</li>
              </ul>
            </div>
          </div>
        )}

        {tab === 'frameworks' && (
          <div className="quiz-card">
            <h3 className="section-heading" style={{ marginBottom: '0.85rem' }}>
              Master Frameworks, Standards & Models Matrix
            </h3>
            <div className="reel-table-wrap" style={{ marginBottom: 0 }}>
              <table className="reel-table">
                <thead>
                  <tr>
                    <th>Standard / Model</th>
                    <th>Domain</th>
                    <th>Core Exam Fact</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>AICPA PMF</td><td>D1</td><td>9 components: Management → Agreement/notice → Collection → Use/retention/disposal → Access → Disclosure → Security → Integrity/quality → Monitoring.</td></tr>
                  <tr><td>NIST CSF 2.0</td><td>D1 / D2</td><td>Program-level, 6 core functions: Govern, Identify, Protect, Detect, Respond, Recover.</td></tr>
                  <tr><td>NIST RMF</td><td>D1 / D2</td><td>System-level, 7 cyclical steps: Prepare, Categorize, Select, Implement, Assess, Authorize, Monitor.</td></tr>
                  <tr><td>COBIT (ISACA)</td><td>D2</td><td>Enterprise IT governance & business alignment.</td></tr>
                  <tr><td>ISO 31000 / 27001 / 27002</td><td>D1 / D2</td><td>31000 = all org risk · 27001 = ISMS requirements · 27002 = detailed controls.</td></tr>
                  <tr><td>NIST SP 800-63 / ISO 24760</td><td>D3</td><td>800-63 = Digital Identity Guidelines · 24760 = international identity lifecycle framework.</td></tr>
                  <tr><td>MAC / DAC / RBAC</td><td>D3</td><td>MAC = OS + labels (strictest) · DAC = owner + ACLs (most common) · RBAC = roles.</td></tr>
                  <tr><td>NIST SP 800-88</td><td>D5</td><td>Media sanitization: Clear (overwrite) → Purge (crypto erase) → Destroy (physical, no reuse).</td></tr>
                  <tr><td>NIST SP 800-61 Rev. 2</td><td>D5</td><td>4 IR phases: Preparation · Detection & Analysis · Containment, Eradication & Recovery · Post-Incident Activity.</td></tr>
                  <tr><td>ATT&CK / Kill Chain / Diamond</td><td>D5</td><td>ATT&CK = TTPs · Kill Chain = 7 stages (R-W-D-E-I-C-A) · Diamond = Adversary, Capability, Infrastructure, Victim.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
