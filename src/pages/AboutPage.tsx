import { useTier } from '@/hooks/useTier';

export function AboutPage() {
  useTier(1);
  return (
    <article className="prose-recon max-w-3xl space-y-4">
      <h1>About Recon Academy</h1>
      <p>
        Recon Academy is a free, open, gamified introduction to <em>web
        reconnaissance</em>. It is built for beginners who want to understand
        what the open internet says about itself, using only tools that
        already ship on a normal desktop OS.
      </p>

      <h2>Intent</h2>
      <p>
        Information about public infrastructure is, by design, public.
        Knowing how to find that information is a baseline skill for site
        reliability engineers, defenders, journalists, security researchers,
        bug bounty hunters, and curious learners. We treat that skill as
        worth teaching openly, without gatekeeping and without pretending
        it is exotic.
      </p>
      <p>
        We also treat <em>action on someone else's systems</em> as
        categorically different from reading public data. Active recon
        without authorization is out of scope, both for this curriculum
        and for civil law in most places. The lessons below say this
        plainly and repeatedly.
      </p>

      <h2>Tools in scope</h2>
      <p>Every example sticks to tools that ship with a typical OS:</p>
      <ul>
        <li><code>dig</code>, <code>nslookup</code>, <code>host</code> for DNS</li>
        <li><code>whois</code> for registration metadata</li>
        <li><code>curl</code>, <code>wget</code> for HTTP</li>
        <li><code>openssl s_client</code> for TLS introspection</li>
        <li><code>ping</code>, <code>traceroute</code> / <code>tracert</code> for reachability</li>
        <li><code>nc</code> (netcat) for raw TCP / banner grabbing</li>
        <li>Browser DevTools (Network, Sources, Application, Console)</li>
        <li><code>grep</code>, <code>awk</code>, <code>sed</code>, <code>jq</code> for parsing output</li>
        <li><code>bash</code>, <code>python3</code> for stitching it all together</li>
      </ul>
      <p>
        No third-party tool installation is ever required to complete a
        lesson. If a vendor product would help, we mention it as context
        but never assume it.
      </p>

      <h2>Safe practice targets</h2>
      <p>
        Pick targets that are explicitly fine to query. The lessons reference:
      </p>
      <ul>
        <li><a href="https://example.com">example.com</a> - reserved for documentation by IANA</li>
        <li><a href="https://www.iana.org">iana.org</a> - the registry itself, comfortable with documentation queries</li>
        <li><a href="https://scanme.nmap.org">scanme.nmap.org</a> - Nmap's purpose-built scan target</li>
        <li>Your own domains, VPS, and home lab</li>
        <li>Published bug bounty programs, where you have read the scope carefully</li>
        <li>Hands-on platforms: Hack The Box, TryHackMe, PortSwigger Web Security Academy</li>
      </ul>
      <blockquote>
        If a target is not on a list like that, treat it as out of scope.
        "It looked open" is not consent.
      </blockquote>

      <h2>What NOT to do</h2>
      <p>
        These are non-negotiable, both inside this curriculum and outside it.
        They mostly come down to <em>respect for consent and infrastructure</em>:
      </p>
      <ul>
        <li><strong>No unauthorized targets.</strong> If a target is not on the list above or in a published scope, it is out of scope. Curiosity is not consent.</li>
        <li><strong>No denial of service, ever.</strong> Volumetric scanning, brute-force loops, fork bombs, or anything that degrades availability is off-limits, even on systems you have permission to test, unless that permission explicitly covers DoS.</li>
        <li><strong>No data exfiltration without explicit, written permission.</strong> Even on a target inside scope, pulling data out, archiving it, or sharing it is its own conversation that the program owner has to authorize first. "I had read access" is not the same as "I am allowed to keep a copy."</li>
        <li><strong>No pivoting beyond scope.</strong> A foothold on one in-scope asset does not authorize you to chain into adjacent infrastructure.</li>
        <li><strong>No social engineering of real people without consent.</strong> Phishing your colleagues, calling vendor support pretending to be someone, or impersonating staff is its own tier of activity that needs its own rules of engagement.</li>
        <li><strong>No "I was just looking" once you find something serious.</strong> A real finding triggers responsible disclosure, not deeper exploration.</li>
      </ul>

      <h2>How content is authored</h2>
      <p>
        Every lesson is a single Markdown file with a YAML frontmatter
        block declaring its tier, order, prerequisites, and challenge
        definitions. Challenge answers are stored as SHA-256 hashes
        produced by <code>scripts/hash-answer.mjs</code> - no plaintext
        answer ever lives in the repo. See the project README for the
        full schema.
      </p>

      <h2>License and contribution</h2>
      <p>
        Content and code are intended to be permissively licensed once a
        license file lands. The codebase is small enough that you can read
        the whole thing in an afternoon - and you should, before you trust
        it on your own laptop.
      </p>
    </article>
  );
}
