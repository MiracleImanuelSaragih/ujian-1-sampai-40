# CLAUDE.md: Ujian 1–40

## Project notes
- Static site on GitHub Pages (`index.html`, `app.js`, `style.css`, `sw.js`). No build step.
- Backend: Supabase. Login uses Supabase Auth (email + password); the question table `public.soal` is readable only by logged-in users (RLS, SELECT only). Sign-ups are disabled.
- Only the Supabase publishable key and project URL appear in `app.js`. Never add the `secret` or `service_role` key.
- Question content must never be committed to this public repo (no `soal.js` or similar). Edit questions in the Supabase Table Editor.
- Login emails use a domain the owner controls (`@miracleimanuelsaragih.github.io`). Do not switch to a domain the owner does not control.
- Per-user progress lives in `localStorage` on the user's device only. Do not store anything sensitive there.
- The Content Security Policy is in a `<meta>` tag in `index.html`. If a new external origin is needed, add only that origin.

## General security considerations during development

Security is part of every change, not a separate task. Apply these rules to all code you write or modify. If a request conflicts with a rule, stop and explain the risk instead of working around it.

### Secrets
- Never hard-code secrets: API keys, passwords, tokens, private keys, connection strings. Load them from environment variables or a secret manager.
- Never commit `.env` files, credential files or private keys. Make sure `.gitignore` covers them before creating them.
- Only keys designed to be public may appear in client-side code (for example a Supabase publishable/anon key, a Firebase web config, a Stripe publishable key). Admin, service-role and secret keys stay on the server.
- Git history is permanent. Deleting a file does not remove a leaked secret: rotate the secret, then tell the user.
- Never print secrets, session tokens or passwords in logs, error messages or console output.

### Input and output
- Treat all external data as untrusted: user input, URL parameters, headers, cookies, uploaded files, API responses, database rows, `localStorage`.
- Validate input on the server: type, length, format and allowed values. Client-side validation is for convenience only.
- **XSS:** escape data before inserting it into HTML. Prefer `textContent` or framework auto-escaping over `innerHTML` and `dangerouslySetInnerHTML`. If raw HTML is unavoidable, sanitise it with a vetted library such as DOMPurify.
- **SQL injection:** use parameterised queries or the ORM's query builder. Never build SQL by string concatenation.
- **Command injection:** never pass user input to a shell. Use argument arrays (`subprocess.run([...])`, `execFile`) with `shell=False`.
- **Path traversal:** never build file paths from user input without normalising them and checking they stay inside the allowed directory.
- **SSRF:** when the server fetches a URL that a user supplied, allow-list the hosts and block internal addresses (`localhost`, `169.254.169.254`, private IP ranges).
- No `eval`, `new Function`, `pickle.loads`, `yaml.load` (use `safe_load`) or other deserialisation of untrusted data.

### Authentication and authorisation
- Check authorisation on the server for every request and every object: verify that the current user may act on *this* record, not just that they are logged in.
- Never rely on hidden UI, client-side checks or obscure URLs for access control.
- Database row-level security (Supabase, Firebase rules, Postgres RLS) must be on for every table or collection reachable from the client. Default to deny, then grant the narrowest access needed.
- Hash passwords with bcrypt, scrypt or Argon2. Never store or compare plain-text passwords.
- Login and reset errors must not reveal whether an account exists. Rate-limit login, sign-up, password reset and OTP endpoints.
- Session cookies: `HttpOnly`, `Secure`, `SameSite=Lax` or `Strict`. Expire and rotate sessions on login and logout.
- Emails tied to accounts must use domains the owner controls. Whoever owns an email domain can reset the passwords of its accounts.

### Web security
- Set a Content Security Policy. Never use `*` or `'unsafe-eval'`, and never remove the policy to make something work; add only the specific origin that's needed.
- Add `integrity` and `crossorigin` to scripts and stylesheets loaded from CDNs, and pin their versions.
- CORS: allow-list specific origins. Never combine `Access-Control-Allow-Origin: *` with credentials.
- Protect state-changing requests against CSRF (SameSite cookies, CSRF tokens). Never change state on `GET`.
- Serve over HTTPS only. Redirect HTTP to HTTPS and set HSTS where you control headers.
- Uploads: check type and size on the server, store files outside the web root under generated names, and never execute them.

### Dependencies
- Add a dependency only when needed. Prefer well-maintained packages, and check the exact package name to avoid typosquats.
- Pin versions and commit the lockfile.
- After adding or upgrading packages, run the ecosystem's audit (`npm audit`, `pip-audit`, `cargo audit`, ...) and report high or critical findings.

### Data and privacy
- Collect and store only the data that's needed. Never put personal or sensitive data in URLs, logs or analytics.
- Error responses sent to users must not include stack traces, SQL or internal paths.
- Never store sensitive data in `localStorage`. Assume anything on the client can be read and modified.

### Infrastructure and configuration
- Least privilege for every API key, database role, cloud IAM policy and service account.
- Don't expose admin panels, debug modes or database ports to the internet. Turn off debug mode in production.
- Never disable TLS verification, security headers, RLS, auth checks or tests to make something work.
- Public repositories: assume every file and every past commit is visible to everyone.

### Before you finish any change
1. Scan the diff for secrets. Investigate every match:
   ```bash
   git diff HEAD | grep -nEi 'sb_secret_|service_role|sk_live_|eyJ[a-zA-Z0-9_-]{20,}\.|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|(password|passwd|token|secret|api_?key)[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"']{4,}'
   ```
2. Review every new input path: is the input validated, and is it escaped or parameterised where it is used?
3. Review every new endpoint, query or table: is authorisation enforced on the server, per object?
4. New dependency or external script: pinned version, audit run, `integrity` set, Content Security Policy updated.
5. Run the tests and exercise the changed feature. In a browser, check the console for security errors.
6. End your reply with a `Security:` line, either "no security impact" or a short list of what changed: new inputs, endpoints, tables, permissions, dependencies, stored data.
