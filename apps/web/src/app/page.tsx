import Link from "next/link";

import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { ArrowRightIcon, CheckIcon, ShieldIcon } from "@/components/ui/icons";
import { GoalArc } from "@/components/landing/goal-arc";

const trustItems = [
  {
    title: "Self-custodial",
    body: "You interact through your own wallet. ArcVault never takes custody.",
  },
  {
    title: "No yield, no investment",
    body: "ArcVault records deposits. It does not invest, lend, or generate returns.",
  },
  {
    title: "No custody, no lock-up",
    body: "Your recorded principal is withdrawable. Not a bank, not a custody service.",
  },
];

export default function Home() {
  return (
    <div className="page-shell">
      <AppHeader />
      <main id="main-content">
        {/* Hero with signature goal-arc visual */}
        <section className="landing-hero container-wide">
          <div className="landing-hero__copy">
            <span className="landing-hero__label">Arc Testnet MVP</span>
            <h1>Build a saving habit onchain.</h1>
            <p className="landing-hero__lead">
              Create a personal saving challenge on Arc Testnet. Check in with
              daily USDC deposits and keep the right to withdraw your recorded
              principal whenever you choose. No yield, no custody, no lock-up.
            </p>
            <div className="landing-hero__actions">
              <Link
                href="/dashboard"
                className="btn btn--primary landing-hero__cta"
              >
                <span>Open app</span>
                <ArrowRightIcon />
              </Link>
              <Link href="#flow" className="text-link text-link--soft">
                <span>How it works</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>

          <div
            className="promise-card"
            aria-label="ArcVault saving progress visualization"
          >
            <div className="promise-card__head">
              <span>Saving progress</span>
              <ShieldIcon />
            </div>
            <GoalArc percent={62} />
            <dl>
              <div>
                <dt>Your recorded principal</dt>
                <dd>Withdrawable in full at any time</dd>
              </div>
              <div>
                <dt>Platform fee</dt>
                <dd>Shown separately before confirmation</dd>
              </div>
              <div>
                <dt>Network gas</dt>
                <dd>Separate, variable, network-controlled</dd>
              </div>
            </dl>
            <span className="promise-card__note">
              No yield. No early-exit penalty.
            </span>
          </div>
        </section>

        {/* Narrative: ownership and transparency (replaces spec-style cards) */}
        <section className="narrative-section container-wide">
          <div className="narrative-grid">
            <div className="narrative-copy">
              <span className="eyebrow">Ownership</span>
              <h2>Your habit. Your wallet. Your principal.</h2>
              <p>
                ArcVault is a savings-habit tool, not a financial product. You
                deposit USDC from your own wallet into a contract you can
                verify. The contract records your principal — it never invests
                it.
              </p>
            </div>
            <div className="narrative-trust">
              {trustItems.map((item) => (
                <div key={item.title}>
                  <CheckIcon />
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product flow */}
        <section className="flow-section container-wide" id="flow">
          <div className="flow-grid">
            <div className="flow-intro">
              <span className="eyebrow">How it works</span>
              <h2>A challenge with clear edges.</h2>
              <p>
                Choose a daily amount, required saving days, and a completion
                window. One valid daily deposit counts as that day{"\u2019"}s
                check-in. Missing a day can end a streak without taking away
                your principal.
              </p>
            </div>
            <ol className="flow-steps">
              <li>
                <span className="flow-step__num">1</span>
                <div className="flow-step__body">
                  <strong>Create a goal</strong>
                  <p>
                    Choose the daily amount and duration before signing
                    anything.
                  </p>
                </div>
              </li>
              <li>
                <span className="flow-step__num">2</span>
                <div className="flow-step__body">
                  <strong>Deposit USDC</strong>
                  <p>
                    Approve and deposit once per UTC day. The contract — not
                    your device clock — determines a valid day.
                  </p>
                </div>
              </li>
              <li>
                <span className="flow-step__num">3</span>
                <div className="flow-step__body">
                  <strong>Monitor progress</strong>
                  <p>
                    Watch your streak, completed days, and recorded principal
                    update from onchain reads.
                  </p>
                </div>
              </li>
              <li>
                <span className="flow-step__num">4</span>
                <div className="flow-step__body">
                  <strong>Withdraw principal</strong>
                  <p>
                    Continue, complete, or withdraw all recorded principal and
                    end the challenge. No penalty.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* Testnet disclosure — concise, not a legal wall */}
        <section className="disclosure-section container-wide">
          <div className="disclosure-card">
            <h2>Testnet MVP</h2>
            <p>
              Deployed and source-verified on Arc Testnet. Testnet assets have
              no real-world value — do not send real assets.
            </p>
          </div>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
