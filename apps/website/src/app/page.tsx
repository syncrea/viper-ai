import { theme } from '../lib/theme';
import {
  getSite,
  getPhases,
  getPrinciples,
  getCommands,
  getMcpTools,
  getHarness,
  getIntegrations,
  getFaq,
} from '../lib/content';
import { SITE_VERSION } from '../lib/version';
import { ViperWordmark } from '../components/ViperWordmark';
import { GradText } from '../components/GradText';
import { TypingTerminal } from '../components/TypingTerminal';
import { Section } from '../components/Section';
import { PhaseStrip } from '../components/PhaseStrip';
import { InstallBar } from '../components/InstallBar';

function inlineCode(text: string, codeColor: string) {
  return text.split(/(`[^`]+`)/).map((chunk, i) =>
    chunk.startsWith('`') && chunk.endsWith('`') ? (
      <span key={i} style={{ color: codeColor }}>
        {chunk.slice(1, -1)}
      </span>
    ) : (
      <span key={i}>{chunk}</span>
    ),
  );
}

export default function HomePage() {
  const site = getSite();
  const phases = getPhases();
  const principles = getPrinciples();
  const commands = getCommands();
  const mcp = getMcpTools();
  const harness = getHarness();
  const integrations = getIntegrations();
  const faq = getFaq();

  return (
    <div
      className="page-root"
      style={{
        background: theme.bg,
        color: theme.text,
        fontFamily: '"Geist Mono", ui-monospace, monospace',
        fontSize: 14,
        lineHeight: 1.6,
      }}
    >
      {/* NAV */}
      <div
        className="pad-nav nav-row"
        style={{
          borderBottom: `1px solid ${theme.border}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <ViperWordmark size={20} weight={800} letterSpacing={-0.02} />
          <span
            style={{
              color: theme.muted,
              fontSize: 11,
              letterSpacing: '0.16em',
            }}
          >
            {SITE_VERSION} · {site.versionLabel}
          </span>
        </div>
        <div className="nav-links">
          {site.nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              style={{ color: theme.muted, textDecoration: 'none' }}
            >
              {n.label}
            </a>
          ))}
          <a
            href={site.github}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: theme.text, textDecoration: 'none' }}
          >
            ↗ github
          </a>
        </div>
      </div>

      {/* HERO */}
      <section
        className="pad-hero"
        style={{
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.06,
            pointerEvents: 'none',
            backgroundImage: `repeating-linear-gradient(0deg, ${theme.text} 0 1px, transparent 1px 4px)`,
            maskImage:
              'radial-gradient(ellipse at 70% 30%, black 0%, transparent 60%)',
            WebkitMaskImage:
              'radial-gradient(ellipse at 70% 30%, black 0%, transparent 60%)',
          }}
        />
        <div className="grid-hero">
          <div>
            <div
              style={{
                color: theme.yellow,
                fontSize: 11,
                letterSpacing: '0.2em',
                marginBottom: 28,
              }}
            >
              {site.hero.kicker}
            </div>
            <div style={{ marginBottom: 28 }}>
              <ViperWordmark
                size="clamp(64px, 14vw, 148px)"
                weight={900}
                letterSpacing={-0.05}
              />
            </div>
            <p
              style={{
                fontFamily: '"Geist Mono", monospace',
                color: theme.text,
                fontSize: 19,
                lineHeight: 1.5,
                margin: '0 0 12px',
                maxWidth: 540,
                fontWeight: 500,
              }}
            >
              {site.hero.headline}
            </p>
            <p
              style={{
                color: theme.muted,
                fontSize: 14,
                lineHeight: 1.65,
                margin: '0 0 36px',
                maxWidth: 540,
              }}
            >
              {site.hero.subhead}
            </p>
            <InstallBar command={site.hero.installCommand} size="sm" />
            <div
              style={{
                marginTop: 16,
                color: theme.muted,
                fontSize: 11.5,
                letterSpacing: '0.06em',
              }}
            >
              {site.hero.metaLine}
            </div>
          </div>
          <TypingTerminal lines={site.terminal.lines} />
        </div>
      </section>

      {/* PHASES */}
      <Section
        id="phases"
        numId={phases.section.id}
        kicker={phases.section.kicker}
        title={phases.section.title}
      >
        <p
          style={{
            color: theme.muted,
            fontSize: 14,
            lineHeight: 1.7,
            maxWidth: 720,
            marginTop: 0,
            marginBottom: 40,
          }}
        >
          {inlineCode(phases.section.intro, theme.accent)}
        </p>
        <PhaseStrip phases={phases.phases} />
        <div
          style={{
            marginTop: 32,
            padding: '20px 24px',
            background: theme.surface,
            border: `1px dashed ${theme.border}`,
            borderRadius: 4,
            color: theme.muted,
            fontSize: 12.5,
            lineHeight: 1.7,
            fontFamily: '"Geist Mono", monospace',
          }}
        >
          {phases.section.flow.map((row, i) => (
            <div key={i}>
              <span style={{ color: theme.yellow }}>{row.label}</span>
              {'  '}
              <span style={{ color: theme.text }}>{row.value}</span>
            </div>
          ))}
        </div>
      </Section>

      {/* PRINCIPLES */}
      <Section
        id="principles"
        numId={principles.section.id}
        kicker={principles.section.kicker}
        title={principles.section.title}
      >
        <div
          className="grid-two-col"
          style={{
            background: theme.border,
          }}
        >
          {principles.principles.map((p, i) => (
            <div
              key={p.name}
              style={{ background: theme.bg, padding: '32px 28px' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 14,
                  marginBottom: 16,
                }}
              >
                <span
                  style={{
                    color: theme.yellow,
                    fontSize: 11,
                    letterSpacing: '0.16em',
                  }}
                >
                  #0{i + 1}
                </span>
                <h3
                  style={{
                    fontFamily: '"Geist Mono", monospace',
                    fontWeight: 700,
                    fontSize: 17,
                    color: theme.text,
                    margin: 0,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {p.name}
                </h3>
              </div>
              <p
                style={{
                  color: theme.muted,
                  fontSize: 13.5,
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                {p.blurb}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* CLI */}
      <section
        id="cli"
        className="pad-section"
        style={{
          borderTop: `1px solid ${theme.border}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 24,
            marginBottom: 36,
          }}
        >
          <span
            style={{
              color: theme.yellow,
              fontSize: 11,
              letterSpacing: '0.18em',
            }}
          >
            {commands.section.id}
          </span>
          <span
            style={{
              color: theme.muted,
              fontSize: 11,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            {commands.section.kicker}
          </span>
        </div>
        <h2
          style={{
            fontFamily: '"Geist Mono", monospace',
            fontWeight: 700,
            fontSize: 30,
            color: theme.text,
            margin: '0 0 12px',
            letterSpacing: '-0.02em',
          }}
        >
          {commands.section.title}
        </h2>
        <p
          style={{
            color: theme.muted,
            fontSize: 14,
            lineHeight: 1.65,
            margin: '0 0 40px',
            maxWidth: 720,
          }}
        >
          {inlineCode(commands.section.intro, theme.text)}
        </p>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0,
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
            overflow: 'hidden',
          }}
        >
          {commands.commands.map((c, i) => (
            <div
              key={c.name}
              className="grid-cli-row"
              style={{
                borderTop: i > 0 ? `1px solid ${theme.border}` : 'none',
              }}
            >
              <div
                style={{
                  padding: '22px 22px',
                  borderRight: `1px solid ${theme.border}`,
                  background: theme.surface,
                }}
              >
                <div
                  style={{
                    color: theme.text,
                    fontSize: 14.5,
                    fontWeight: 700,
                    marginBottom: 4,
                  }}
                >
                  {c.name}
                </div>
                <div
                  style={{
                    color: theme.muted,
                    fontSize: 11,
                    lineHeight: 1.55,
                  }}
                >
                  {c.flags}
                </div>
                <div
                  style={{
                    color: theme.faint,
                    fontSize: 13,
                    lineHeight: 1.6,
                    marginTop: 12,
                  }}
                >
                  {c.desc}
                </div>
              </div>
              <pre
                className="cli-example"
                style={{
                  margin: 0,
                  padding: '22px 24px',
                  color: theme.text,
                  fontFamily: '"Geist Mono", monospace',
                  fontSize: 12.5,
                  lineHeight: 1.7,
                  background: theme.bg,
                  whiteSpace: 'pre',
                }}
              >
                {c.example.replace(/\n$/, '')}
              </pre>
            </div>
          ))}
        </div>
      </section>

      {/* MCP */}
      <Section
        id="mcp"
        numId={mcp.section.id}
        kicker={mcp.section.kicker}
        title={mcp.section.title}
      >
        <div
          className="grid-two-col"
          style={{
            background: theme.border,
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
          }}
        >
          {mcp.tools.map((t) => (
            <div
              key={t.name}
              style={{ background: theme.bg, padding: '18px 22px' }}
            >
              <div
                style={{
                  color: theme.accent,
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                {t.name}
              </div>
              <div
                style={{
                  color: theme.muted,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                }}
              >
                {t.desc}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            marginTop: 28,
            padding: '18px 22px',
            background: theme.surface,
            border: `1px dashed ${theme.border}`,
            borderRadius: 4,
            color: theme.muted,
            fontSize: 12.5,
            lineHeight: 1.7,
          }}
        >
          {inlineCode(mcp.section.outro, theme.text)}
        </div>
      </Section>

      {/* INTEGRATIONS */}
      <Section
        id="integrations"
        numId={integrations.section.id}
        kicker={integrations.section.kicker}
        title={integrations.section.title}
      >
        <div className="grid-integrations">
          {integrations.integrations.map((it) => {
            const isShipping = it.status === 'shipping';
            return (
              <div
                key={it.name}
                style={{
                  background: isShipping ? theme.surface : theme.bg,
                  border: `1px solid ${
                    isShipping ? theme.borderStrong : theme.border
                  }`,
                  borderRadius: 4,
                  padding: '24px 26px',
                  opacity: isShipping ? 1 : 0.72,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}
                >
                  <span
                    style={{
                      color: theme.text,
                      fontSize: 17,
                      fontWeight: 700,
                    }}
                  >
                    {it.name}
                  </span>
                  <span
                    style={{
                      color: isShipping ? theme.bg : theme.muted,
                      background: isShipping ? theme.yellow : 'transparent',
                      border: isShipping ? 'none' : `1px solid ${theme.border}`,
                      padding: '3px 9px',
                      fontSize: 10,
                      letterSpacing: '0.14em',
                      borderRadius: 2,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {it.status}
                  </span>
                </div>
                <div
                  style={{
                    color: theme.muted,
                    fontSize: 13,
                    lineHeight: 1.65,
                  }}
                >
                  {it.blurb}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* HARNESS / VHF */}
      <Section
        id="harness"
        numId={harness.section.id}
        kicker={harness.section.kicker}
        title={harness.section.title}
      >
        <div
          style={{
            color: theme.muted,
            fontSize: 13.5,
            lineHeight: 1.75,
            maxWidth: 720,
            marginBottom: 32,
            whiteSpace: 'pre-wrap',
          }}
        >
          {harness.intro.trim()}
        </div>

        <div
          style={{
            marginBottom: 40,
            padding: '20px 24px',
            background: theme.surface,
            border: `1px solid ${theme.borderStrong}`,
            borderRadius: 4,
          }}
        >
          <div
            style={{
              color: theme.yellow,
              fontSize: 11,
              letterSpacing: '0.16em',
              marginBottom: 14,
            }}
          >
            PURPOSE
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 20,
              color: theme.text,
              fontSize: 13,
              lineHeight: 1.7,
            }}
          >
            {harness.purpose.map((p) => (
              <li key={p} style={{ marginBottom: 8 }}>
                {inlineCode(p, theme.accent)}
              </li>
            ))}
          </ul>
        </div>

        <div
          style={{
            color: theme.muted,
            fontSize: 11,
            letterSpacing: '0.14em',
            marginBottom: 12,
          }}
        >
          ARTIFACT KINDS
        </div>
        <div
          className="grid-harness-artifacts"
          style={{
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
            overflow: 'hidden',
            marginBottom: 36,
          }}
        >
          <div
            className="grid-harness-artifacts-head"
            style={{
              display: 'grid',
              gridTemplateColumns: '100px 120px 1fr 1.4fr',
              gap: 1,
              background: theme.border,
              fontSize: 10,
              letterSpacing: '0.12em',
              color: theme.faint,
            }}
          >
            {['KIND', 'STANDARD', 'SCHEMA', 'DESCRIPTION'].map((h) => (
              <div
                key={h}
                style={{
                  padding: '10px 14px',
                  background: theme.surface,
                }}
              >
                {h}
              </div>
            ))}
          </div>
          {harness.artifactKinds.map((row) => (
            <div
              key={row.kind}
              className="grid-harness-artifacts-row"
              style={{
                display: 'grid',
                gridTemplateColumns: '100px 120px 1fr 1.4fr',
                gap: 1,
                background: theme.border,
                fontSize: 12,
              }}
            >
              {[
                { key: 'kind', val: row.kind, accent: true },
                { key: 'standard', val: row.standard, accent: false },
                { key: 'schema', val: row.schema, accent: false },
                { key: 'description', val: row.description, accent: false },
              ].map((cell) => (
                <div
                  key={cell.key}
                  style={{
                    padding: '12px 14px',
                    background: theme.bg,
                    color: cell.accent ? theme.accent : theme.muted,
                    lineHeight: 1.55,
                    fontFamily: cell.accent
                      ? '"Geist Mono", monospace'
                      : 'inherit',
                  }}
                >
                  {cell.val}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div
          style={{
            color: theme.muted,
            fontSize: 13,
            lineHeight: 1.7,
            marginBottom: 36,
            whiteSpace: 'pre-wrap',
          }}
        >
          {inlineCode(harness.schemasNote.trim(), theme.text)}
        </div>

        <div
          style={{
            color: theme.muted,
            fontSize: 11,
            letterSpacing: '0.14em',
            marginBottom: 12,
          }}
        >
          V1 TRANSFORMERS
        </div>
        <div
          className="grid-two-col"
          style={{
            background: theme.border,
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
            marginBottom: 36,
          }}
        >
          {harness.targets.map((t) => (
            <div
              key={t.id}
              style={{ background: theme.bg, padding: '18px 22px' }}
            >
              <div
                style={{
                  color: theme.accent,
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 4,
                }}
              >
                {t.id}
              </div>
              <div
                style={{
                  color: theme.faint,
                  fontSize: 11,
                  marginBottom: 8,
                }}
              >
                {t.transformer}
              </div>
              <div
                style={{
                  color: theme.muted,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                }}
              >
                {t.note}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: '22px 26px',
            background: theme.surface,
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
            marginBottom: 36,
          }}
        >
          <div
            style={{
              color: theme.yellow,
              fontSize: 11,
              letterSpacing: '0.16em',
              marginBottom: 10,
            }}
          >
            SDK / PACKAGE
          </div>
          <pre
            style={{
              margin: '0 0 14px',
              padding: '14px 18px',
              background: theme.bg,
              border: `1px solid ${theme.border}`,
              borderRadius: 4,
              color: theme.text,
              fontSize: 13,
              overflowX: 'auto',
            }}
          >
            {harness.npm.install}
          </pre>
          <div style={{ color: theme.muted, fontSize: 12.5, lineHeight: 1.65 }}>
            Package:{' '}
            <span style={{ color: theme.text }}>{harness.npm.package}</span>
            <br />
            {harness.npm.note}
          </div>
        </div>

        <div
          className="grid-two-col"
          style={{
            background: theme.border,
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
            marginBottom: 36,
          }}
        >
          {harness.api.map((entry) => (
            <div
              key={entry.name}
              style={{ background: theme.bg, padding: '16px 20px' }}
            >
              <div
                style={{
                  color: theme.text,
                  fontSize: 12.5,
                  fontWeight: 600,
                  marginBottom: 6,
                  fontFamily: '"Geist Mono", monospace',
                }}
              >
                {entry.name}
              </div>
              <div
                style={{
                  color: theme.muted,
                  fontSize: 12,
                  lineHeight: 1.6,
                }}
              >
                {entry.desc}
              </div>
            </div>
          ))}
        </div>

        {harness.examples.map((ex) => (
          <div key={ex.title} style={{ marginBottom: 28 }}>
            <div
              style={{
                color: theme.muted,
                fontSize: 11,
                letterSpacing: '0.12em',
                marginBottom: 10,
              }}
            >
              {ex.title.toUpperCase()}
            </div>
            <pre
              className="cli-example"
              style={{
                margin: 0,
                padding: '20px 24px',
                background: theme.bg,
                border: `1px solid ${theme.border}`,
                borderRadius: 4,
                color: theme.text,
                fontSize: 12,
                lineHeight: 1.65,
                whiteSpace: 'pre',
              }}
            >
              {ex.code.replace(/\n$/, '')}
            </pre>
          </div>
        ))}

        <div
          style={{
            marginTop: 8,
            padding: '18px 22px',
            background: theme.surface,
            border: `1px dashed ${theme.border}`,
            borderRadius: 4,
            color: theme.muted,
            fontSize: 12.5,
            lineHeight: 1.7,
          }}
        >
          {inlineCode(harness.cliNote.trim(), theme.text)}
        </div>
      </Section>

      {/* FAQ */}
      <Section
        id="faq"
        numId={faq.section.id}
        kicker={faq.section.kicker}
        title={faq.section.title}
      >
        <div
          style={{
            border: `1px solid ${theme.border}`,
            borderRadius: 4,
            overflow: 'hidden',
          }}
        >
          {faq.items.map((f, i) => (
            <details
              key={i}
              open={i === 0}
              style={{
                borderTop: i > 0 ? `1px solid ${theme.border}` : 'none',
                background: theme.bg,
              }}
            >
              <summary
                style={{
                  padding: '20px 24px',
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 18,
                  color: theme.text,
                  fontSize: 14.5,
                  fontWeight: 600,
                  userSelect: 'none',
                }}
              >
                <span
                  style={{
                    color: theme.yellow,
                    fontSize: 11,
                    letterSpacing: '0.16em',
                    minWidth: 32,
                  }}
                >
                  Q.0{i + 1}
                </span>
                <span style={{ flex: 1 }}>{f.q}</span>
                <span
                  style={{
                    color: theme.muted,
                    fontSize: 13,
                    marginLeft: 'auto',
                  }}
                >
                  ›
                </span>
              </summary>
              <div
                style={{
                  padding: '0 24px 22px 74px',
                  color: theme.muted,
                  fontSize: 13.5,
                  lineHeight: 1.75,
                }}
              >
                {f.a}
              </div>
            </details>
          ))}
        </div>
      </Section>

      {/* INSTALL CTA */}
      <section
        id="install"
        className="pad-cta"
        style={{
          borderTop: `1px solid ${theme.border}`,
          textAlign: 'left',
        }}
      >
        <div
          style={{
            color: theme.yellow,
            fontSize: 11,
            letterSpacing: '0.2em',
            marginBottom: 24,
          }}
        >
          {site.install.kicker}
        </div>
        <h2
          style={{
            fontFamily: '"Geist Mono", monospace',
            fontWeight: 700,
            fontSize: 44,
            color: theme.text,
            margin: '0 0 24px',
            letterSpacing: '-0.025em',
            lineHeight: 1.1,
            maxWidth: 820,
          }}
        >
          {site.install.headline}{' '}
          <GradText>{site.install.headlineAccent}</GradText>
        </h2>
        <p
          style={{
            color: theme.muted,
            fontSize: 14.5,
            lineHeight: 1.65,
            margin: '0 0 36px',
            maxWidth: 620,
          }}
        >
          {site.install.body.split(/(\/viper)/).map((chunk, i) =>
            chunk === '/viper' ? (
              <span key={i} style={{ color: theme.accent }}>
                {chunk}
              </span>
            ) : (
              <span key={i}>{chunk}</span>
            ),
          )}
        </p>
        <InstallBar command={site.install.command} size="lg" maxWidth={720} />
      </section>

      {/* FOOTER */}
      <footer
        className="pad-footer"
        style={{
          borderTop: `1px solid ${theme.border}`,
        }}
      >
        <div className="footer-row">
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                marginBottom: 14,
              }}
            >
              <ViperWordmark size={14} weight={800} letterSpacing={-0.02} />
              <span
                style={{
                  color: theme.muted,
                  fontSize: 11.5,
                  letterSpacing: '0.06em',
                }}
              >
                {SITE_VERSION} · {site.license} · syncrea/viper-ai
              </span>
            </div>
            <div
              style={{
                color: theme.faint,
                fontSize: 11.5,
                letterSpacing: '0.04em',
                lineHeight: 1.8,
              }}
            >
              Built by{' '}
              <a
                href={site.syncrea}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: theme.text,
                  textDecoration: 'none',
                  borderBottom: `1px solid ${theme.borderStrong}`,
                  paddingBottom: 1,
                }}
              >
                Syncrea GmbH
              </a>{' '}
              — a Swiss software studio.
            </div>
          </div>
          <div className="footer-links">
            <a
              href={site.github}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: theme.muted, textDecoration: 'none' }}
            >
              github ↗
            </a>
            <a
              href={site.npm}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: theme.muted, textDecoration: 'none' }}
            >
              npm ↗
            </a>
            <a
              href={site.syncrea}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: theme.muted, textDecoration: 'none' }}
            >
              syncrea.ch ↗
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
