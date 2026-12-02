import { ArrowLeft } from "lucide-react";
import { useNavigate } from "../router";

export type LegalKind = "privacy" | "terms" | "editorial";

const CONTENT: Record<
  LegalKind,
  {
    eyebrow: string;
    title: string;
    sections: Array<{ heading: string; body?: string; items?: string[] }>;
  }
> = {
  privacy: {
    eyebrow: "Privacy",
    title: "Your reading stays yours.",
    sections: [
      {
        heading: "Who we are",
        body: "The Ink Home is an independent essay publication. This policy explains what happens to information when you read, save, draft or ask a question on theinkhome.live. The site has no accounts and no contact form; the only way to send us a message is by email. Privacy questions can be sent to hello@theinkhome.com.",
      },
      {
        heading: "What you give us",
        items: [
          "If you email us, we receive your email address, your message and anything you attach. Your email provider and ours also process that message.",
          "If you use the Ink Assistant, the message you type and basic page context (the page type, and the title and author of the story you are reading) are sent through our server to Groq to generate a reply.",
          "We do not ask for your name, address, phone number, payment details or government identifiers, and we do not operate user accounts.",
        ],
      },
      {
        heading: "What stays in your browser",
        body: "The following are stored in this browser's local storage and are not uploaded to our servers:",
        items: [
          "Your chosen theme and paper palette.",
          "Stories you liked or saved, and your reading list.",
          "Drafts written at The Desk, plus their titles and timestamps.",
          "Ink Assistant conversation threads kept on this device.",
          "Your cookie consent choice.",
        ],
      },
      {
        heading: "What is collected automatically",
        body: "Our hosting provider records standard request metadata such as IP address, user agent, requested URL, timestamp, response status and request ID. We use this for security, abuse prevention, debugging and reliability. We do not combine it with reading behaviour to build profiles.",
      },
      {
        heading: "Cookies and similar storage",
        body: "The Ink Home itself does not set advertising cookies. It uses essential local storage (not cookies) for the preferences listed above. Optional analytics is loaded only after you allow it.",
        items: [
          "Strictly necessary: theme, saved/liked stories, Desk drafts, assistant threads and your consent record. Always active because the site cannot work without them.",
          "Analytics: Vercel Analytics, only after you opt in. It reports aggregate page views and Web Vitals and is designed not to use cookies or cross-site identifiers.",
          "Marketing: no marketing or advertising tool is integrated today. The preference exists so a future integration cannot silently assume consent.",
        ],
      },
      {
        heading: "Analytics and your consent",
        body: "You can accept all optional storage, reject it, or choose categories in the cookie banner or the Cookie preferences link in the footer. Rejecting analytics does not limit reading, saving or drafting. You can change your choice at any time; the site remembers it on this device.",
      },
      {
        heading: "Third-party services",
        body: "We rely on a small number of processors and content sources:",
        items: [
          "Vercel — hosting, serverless functions and, with consent, Vercel Analytics.",
          "Medium — stories are published there and rendered here from Medium's public RSS feed. Story images are loaded from Medium's image CDN; Medium may set its own cookie (for example _cfuvid) when serving an image. That is governed by Medium's privacy policy, not ours.",
          "Groq — generates Ink Assistant replies from the message you send.",
          "Upstash — optional shared cache for the public RSS archive. It stores publication data, not your reading history.",
          "Your email provider and ours — when you choose to email hello@theinkhome.com.",
        ],
      },
      {
        heading: "How long we keep information",
        body: "Local storage stays until you clear it in your browser or use the site's controls. Emails remain in our inbox for as long as needed to answer you and keep a record of editorial correspondence. Server logs are retained only as long as needed for security and reliability, subject to our hosting provider's retention settings. We do not keep Ink Assistant conversations on our servers after the request is completed.",
      },
      {
        heading: "Security",
        body: "The site is served over HTTPS. AI credentials stay on the server, requests are validated and rate-limited, and third-party content is sanitised before display. No system is perfectly secure, so please do not send sensitive personal, financial or medical information through the assistant or by email.",
      },
      {
        heading: "Your rights and choices",
        body: "Depending on where you live, you may have rights to access, correct, delete, restrict or object to processing of your personal data, and to withdraw consent. Because the site has no accounts, the fastest way to clear local data is to clear site data in your browser. For email correspondence or other requests, contact hello@theinkhome.com; we may need to verify that a request relates to you. You also have the right to complain to your local data-protection authority.",
      },
      {
        heading: "Children",
        body: "The Ink Home is intended for a general readership and is not directed at children under 13. We do not knowingly collect personal information from children. If you believe a child has sent us personal information, contact us and we will delete it.",
      },
      {
        heading: "International visitors",
        body: "The site is operated from Bangladesh and uses service providers in other countries, so information may be processed outside your country. Where required, we rely on appropriate safeguards offered by those providers. This policy is written to be transparent about those transfers; it is not a claim of certification under any particular framework.",
      },
      {
        heading: "Changes to this policy",
        body: "We will update this page when our practices change and revise the date below. Material changes will be highlighted on the site. Continuing to use the site after an update means you accept the revised policy.",
      },
      {
        heading: "Contact",
        body: "Privacy questions, access requests and deletion requests: hello@theinkhome.com.",
      },
      {
        heading: "Legal review note",
        body: "This policy is a good-faith description of the site's actual practices. It is not legal advice. Bangladesh's data-protection framework is still developing, and visitors may be entitled to rights under other laws. Have qualified counsel review this policy before relying on it as a compliance statement.",
      },
    ],
  },
  terms: {
    eyebrow: "Terms",
    title: "Read freely, credit fairly.",
    sections: [
      {
        heading: "Acceptance",
        body: "By using theinkhome.live you agree to these terms. If you do not agree, please do not use the site. These terms apply to the website; they do not replace Medium's terms for content you read on Medium.",
      },
      {
        heading: "What this site is",
        body: "The Ink Home is an independent editorial publication. It mirrors essays published on Medium, offers a local drafting tool and an AI assistant, and provides information about contributing. It does not sell products, process payments or host user accounts.",
      },
      {
        heading: "Reading and sharing",
        body: "You may read, link to and share our stories for personal, non-commercial use. Short quotations with clear attribution and a link to the original are welcome. Republishing a full essay, mirroring the archive, or using the content to train a commercial model without written permission is not allowed.",
      },
      {
        heading: "Intellectual property",
        body: "Each essay remains the property of its author and is used here with permission or through the publication's public feed. The site design, code, branding and original editorial material belong to The Ink Home. Third-party images, fonts and quotations remain the property of their respective owners. Nothing on this site transfers ownership to you.",
      },
      {
        heading: "Contributor submissions",
        body: "If you pitch or submit work, you keep ownership of your writing. By submitting, you confirm that the work is yours, that you have the rights to any images or quotations it contains, and that it does not infringe anyone else's rights. You grant The Ink Home permission to edit, publish and promote the accepted piece, and to keep it in the archive. Tell us before submitting if AI tools contributed to the work.",
      },
      {
        heading: "The Desk",
        body: "Drafts written at The Desk are stored only in your browser. They are not uploaded, backed up or published by us, and we cannot recover them if you clear site data. Export your work before clearing your browser.",
      },
      {
        heading: "Ink Assistant",
        body: "The assistant provides general information about the publication and writing. Its replies may be inaccurate or incomplete, and they are not legal, medical, financial or professional advice. Do not send confidential information. You are responsible for checking anything you rely on.",
      },
      {
        heading: "Prohibited uses",
        items: [
          "Attempting to break, overload or bypass the site's security, rate limits or access controls.",
          "Scraping the archive at scale, or republishing it in bulk, without written permission.",
          "Uploading or transmitting malware, unlawful material, or content that infringes another person's rights.",
          "Impersonating an author, editor or another person.",
          "Using the site in a way that violates applicable law.",
        ],
      },
      {
        heading: "External links and third-party content",
        body: "The site links to Medium and other third-party destinations. We do not control those sites and are not responsible for their content, availability or privacy practices. Story text and images may change or disappear if the original Medium post does.",
      },
      {
        heading: "No warranty",
        body: "The site is provided as-is and as-available. We work to keep the archive accurate and available, but we do not guarantee uninterrupted access, completeness, or that third-party feeds remain online.",
      },
      {
        heading: "Limitation of liability",
        body: "To the fullest extent permitted by law, The Ink Home and its editors are not liable for indirect, incidental or consequential loss arising from your use of the site, including loss of drafts or reliance on assistant output. Nothing in these terms excludes rights that cannot be excluded by law.",
      },
      {
        heading: "Changes",
        body: "We may update these terms as the site changes. The revised version will be posted here with a new date. Continuing to use the site after an update means you accept the revised terms.",
      },
      {
        heading: "Governing law",
        body: "These terms are governed by the laws of Bangladesh. Disputes are subject to the jurisdiction of the courts of Bangladesh, unless mandatory consumer law in your country gives you another forum.",
      },
      {
        heading: "Contact",
        body: "Questions about these terms: hello@theinkhome.com.",
      },
      {
        heading: "Legal review note",
        body: "These terms describe how the publication operates today. They are not legal advice and should be reviewed by qualified counsel, particularly the submission licence, liability and governing-law clauses, before they are relied on in a dispute.",
      },
    ],
  },
  editorial: {
    eyebrow: "Editorial policy",
    title: "How we choose what we publish.",
    sections: [
      {
        heading: "Independence",
        body: "The Ink Home is editorially independent. We publish essays on technology, culture, creativity, relationships, productivity and mental health, and we keep editorial decisions separate from any commercial relationship.",
      },
      {
        heading: "Submissions",
        body: "We read every submission. Send drafts or pitches to hello@theinkhome.com with a short introduction and a link to your writing. We respond to work we can publish; expect a reply within two weeks.",
      },
      {
        heading: "Edits",
        body: "We edit lightly. The goal is to protect your voice, not replace it. You will always see and approve substantive changes before anything is published.",
      },
      {
        heading: "Artificial intelligence",
        body: "Essays must be your own words. The Ink Assistant on this site is a tool for readers and writers — it never publishes, never rewrites your work without asking, and its suggestions are always optional. Any AI-assisted work must be disclosed to the editors before submission.",
      },
    ],
  },
};

export default function LegalPage({ kind }: { kind: LegalKind }) {
  const navigate = useNavigate();
  const { eyebrow, title, sections } = CONTENT[kind];

  return (
    <section className="pb-28 pt-28 sm:pt-36">
      <div className="shell measure-wide">
        <button
          type="button"
          onClick={() => navigate("/about")}
          className="group mb-10 flex items-center gap-2 text-[13px] text-ink-faint transition-colors hover:text-ink"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          Back to the publication
        </button>

        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-ink">
          {title}
        </h1>

        <div className="mt-12 space-y-10 border-t border-line pt-10">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-[1.3rem] font-semibold text-ink">{section.heading}</h2>
              {section.body && (
                <p className="mt-3 text-[15.5px] leading-relaxed text-ink-soft">{section.body}</p>
              )}
              {section.items && (
                <ul className="mt-3 space-y-2 pl-5 text-[15.5px] leading-relaxed text-ink-soft">
                  {section.items.map((item) => (
                    <li key={item} className="list-disc">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <p className="mt-14 border-t border-line pt-6 text-[13px] text-ink-faint">
          Last updated December 2026 ·{" "}
          <a
            href="mailto:hello@theinkhome.com"
            className="underline decoration-accent underline-offset-4 hover:text-ink"
          >
            hello@theinkhome.com
          </a>
        </p>
      </div>
    </section>
  );
}
