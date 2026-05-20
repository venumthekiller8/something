/**
 * Tips of the day. Static array; one is picked uniformly at random per
 * Home page mount. Keep entries short - one or two sentences. Tone:
 * neutral, factual, never gatekeeping.
 */

export const TIPS: readonly string[] = [
  'Information about public infrastructure is, by design, public. Treat acting on someone else\'s systems as the line that needs authorization.',
  '`dig +short example.com` is the single most useful DNS one-liner. It strips the noise and gives you just the answers.',
  '`whois iana.org | head -20` surfaces registrar, contacts, and dates without the long wall of comments at the end.',
  '`curl -sI https://example.com` prints just the headers. Add `-L` to follow redirects, `-v` to see the whole conversation.',
  'Certificate Transparency (crt.sh) is a passive subdomain goldmine. Every TLS cert your target ever requested is in there.',
  'A 301 redirect is a fingerprint. Old hostnames that 301 to a new one tell you which infrastructure was retired.',
  '`jq` is your best friend the moment a tool starts emitting JSON. Practice `.[] | .field` until it is muscle memory.',
  'The Wayback Machine remembers endpoints that have been deleted from production. `web.archive.org/cdx` is queryable from `curl`.',
  'Browser DevTools is a recon platform. The Network panel, Sources panel, and Application panel each see things the others miss.',
  'Notes beat memory. Every recon session leaves you with a mental graph of names, IPs, and behaviors. Write it down.',
  'Stay inside scope. A bug bounty program lists exact assets and behaviors. "It looked open" is not consent.',
  'TLS Subject Alternative Names (SANs) often list every hostname a cert covers. Use `openssl s_client -connect host:443 -servername host` and read the cert.',
];

export function pickTip(seed?: number): string {
  if (TIPS.length === 0) return '';
  const i =
    typeof seed === 'number'
      ? Math.abs(seed) % TIPS.length
      : Math.floor(Math.random() * TIPS.length);
  return TIPS[i];
}
