# HeadDeck

**A modern, open-source web interface for Headscale management.**

HeadDeck is an independent, community-driven web application for managing [Headscale](https://github.com/juanfont/headscale) through a responsive dashboard. It provides a browser-based interface for everyday network administration while keeping Headscale as the source of truth.

Built with Next.js and TypeScript, HeadDeck communicates with the Headscale management API from the server. It does not require a separate application backend or database.

> **Status — v0.3.0:** HeadDeck is available as a public Docker image for Linux AMD64 and ARM64. Core management features have been manually exercised against Headscale v0.29.7, and the container build and runtime have been tested. Browser-based device registration has also been manually tested in local and deployed environments, including authentication redirects and shared-hostname prefix hosting. Broader compatibility testing, a formal security review, and comprehensive production deployment validation are still pending. This is an early community release, not a production-readiness guarantee.

> **Development branch:** Automatic API selection for Headscale v0.29.x and v0.30.x is implemented here. Native API integration targets v0.30.0-alpha.1; complete dual-version runtime verification is pending. The published v0.3.0 image predates these changes.

## Preview

![HeadDeck dashboard in dark mode](docs/screenshots/dashboard.png)

Explore the interface in the [screenshots gallery](#screenshots) below.

## Features

- **Dashboard:** Total and online node counts, user counts, approved route counts, online/offline summaries, and recently registered nodes.
- **Nodes:** Browse, search, sort, and paginate nodes; inspect details; rename, expire, and delete nodes; manage tags and approved routes.
- **Device onboarding**: Register new devices through a guided workflow using interactive authentication or single-use pre-authentication keys. Generate Tailscale connection commands directly from HeadDeck.
- **Browser-based device registration:** Optionally redirect Headscale-generated registration links to HeadDeck, sign in as an administrator, and authorize devices under an existing Headscale user. Registration links are preserved through login.
- **Users:** Browse and manage Headscale users, including creating, renaming, and deleting users.
- **Pre-authentication keys:** Create keys with configurable user, expiration, reusability, ephemeral behavior, and tags; inspect key records, expire and remove keys on legacy servers, or revoke keys on native servers. Newly created secrets are displayed once.
- **API keys:** Create and inspect Headscale API keys; expire/delete on legacy servers or revoke on native servers. Newly created secrets are displayed once.
- **Access policies:** Edit Headscale policies with a visual editor or HuJSON editor; manage groups, tag owners, and ACL rules; format and validate drafts and publish policies to Headscale.
- **Settings:** Inspect the configured Headscale endpoint, detected version and API generation, manually test API connectivity, sign out, switch between light/dark/system themes, and view application information.
- **Authentication:** Sign in using a Headscale API key, with Auth.js JWT-based sessions and protected application routes.
- **Manual refresh:** Refresh Nodes, Users, Pre-authentication Keys, API Keys, and Access Policies without reloading the browser. Unsaved access policy drafts are protected from manual refresh.

HeadDeck uses the Headscale management API for persistent network state. It does not maintain its own copy of nodes, users, or policies in a separate database.

## Screenshots

Screenshots of the HeadDeck interface in dark mode, with an additional light-mode dashboard preview.

### Dashboard

![HeadDeck dashboard — dark mode](docs/screenshots/dashboard.png)

### Dashboard — light mode

![HeadDeck dashboard — light mode](docs/screenshots/dashboard_light.png)

### Nodes

![HeadDeck node management](docs/screenshots/nodes.png)

### Users

![HeadDeck user management](docs/screenshots/users.png)

### Pre-authentication keys

![HeadDeck pre-authentication key management](docs/screenshots/preauth-keys.png)

### API keys

![HeadDeck API key management](docs/screenshots/api-keys.png)

### Access policies

![HeadDeck access policy editor](docs/screenshots/access-policies.png)

### Settings

![HeadDeck settings](docs/screenshots/settings.png)

## Authentication and sessions

HeadDeck uses an existing **Headscale API key** to authenticate an administrator:

1. Enter the API key on the HeadDeck login page.
2. HeadDeck verifies it against the configured Headscale server.
3. Auth.js creates a JWT-based session. HeadDeck's server-side API client uses the credential from that session when calling Headscale.
4. Signing out ends the HeadDeck browser session; **it does not revoke or expire the underlying Headscale API key**.

The session is configured with an eight-hour maximum age. The API key is retained in the protected Auth.js JWT session token and is not deliberately exposed through the client-facing session callback or stored in browser local storage. Keep `AUTH_SECRET` confidential and use HTTPS for deployed instances.

Each HeadDeck deployment connects to **one Headscale server**, configured by the administrator through `HEADSCALE_URL`. Users cannot switch the server from the login or Settings page.

## Technology stack

- [Next.js](https://nextjs.org/) and [React](https://react.dev/) — Application framework and UI
- [TypeScript](https://www.typescriptlang.org/) — Type safety
- [Tailwind CSS](https://tailwindcss.com/) — Styling
- [shadcn/ui](https://ui.shadcn.com/) and [Base UI](https://base-ui.com/) — UI components and primitives
- [Auth.js](https://authjs.dev/) (NextAuth v5) — Authentication and sessions
- [Zod](https://zod.dev/) — API response and data validation
- [pnpm](https://pnpm.io/) — Package management

## Project structure

```text
headdeck/
├── admin/                 # Next.js application, UI, server actions, and Headscale API client
├── shared/                # Shared Zod schemas, types, and utilities
└── README.md
```

The Next.js server handles authenticated communication with Headscale. Interactive UI components invoke server actions where appropriate; there is no separate HeadDeck API service or application database.

## Docker deployment (recommended)

Prebuilt images are published to [GitHub Container Registry](https://github.com/orgs/headdeck/packages/container/package/headdeck) for `linux/amd64` and `linux/arm64`.

```bash
docker pull ghcr.io/headdeck/headdeck:0.3.0
```

Use a versioned tag for reproducible deployments. The latest tag may change as new releases are published.

Starting with v0.2.3, the Docker image uses a minimal Alpine 3.24 runtime with Node.js 26, runs as a non-root user, and excludes package managers and build tools from the final image.

### Docker Compose

Use the repository `docker-compose.yml` and copy `.env.example` to `.env`:

```bash
cp .env.example .env
openssl rand -base64 32
```

Set `AUTH_SECRET` to the generated value and configure the URLs in `.env` before starting. Do not commit `.env`. The Compose file injects it using `env_file`.

```yaml
services:
  admin:
    image: ghcr.io/headdeck/headdeck:latest
    container_name: admin
    restart: unless-stopped
    env_file:
      - .env
    ports:
      - "3000:3000"
```

The existing port mapping is preserved for compatibility with remote reverse proxies. Restrict access to port 3000 using network controls. For a proxy on the same host, prefer `"127.0.0.1:3000:3000"`. Do not expose the upstream directly to untrusted networks. Forward the original host and scheme through trusted ingress.

```bash
docker compose up -d
```

Open the configured public HeadDeck URL and use **Settings → Test Connection** after signing in. Use a versioned image tag for reproducibility; `latest` does not necessarily contain development-branch features.

### Headscale running on the Docker host

On Linux, add this to the `admin` service if Headscale is reachable through the host gateway:

```yaml
    extra_hosts:
      - "host.docker.internal:host-gateway"
```

Example `.env` for shared-hostname prefix hosting (replace the secret):

```dotenv
HEADSCALE_URL=http://host.docker.internal:8080
HEADSCALE_EXTERNAL_URL=https://network.example.com
AUTH_SECRET=replace-with-a-strong-random-secret
AUTH_URL=https://network.example.com
AUTH_TRUST_HOST=true
BASE_PATH=/admin
NEXT_TELEMETRY_DISABLED=1
```

The Headscale listener must accept connections from the Docker network. Prefer HTTPS when traffic crosses an untrusted network. `HEADSCALE_EXTERNAL_URL` must be reachable by onboarding clients.

### Container health

The development image includes a Docker health check against `GET /api/health` on the internal listening port. It returns `{"status":"ok"}` without authentication or Headscale access. It checks application liveness, not Headscale readiness. It requires no reverse-proxy route and does not automatically restart an unhealthy container. Use Settings to check Headscale connectivity separately.

### Hosting under a URL prefix (runtime `BASE_PATH`)

Starting with v0.1.4, HeadDeck can be served at a prefix such as `https://network.example.com/admin/` without rebuilding the Docker image. Set the **server-only**, runtime environment variable `BASE_PATH` to the public path prefix; do not use `NEXT_PUBLIC_BASE_PATH` or configure Next.js's build-time `basePath`.

For example, when Headscale and HeadDeck share `network.example.com`, add this to the Compose `.env` file:

```dotenv
AUTH_SECRET=replace-with-a-strong-random-secret
BASE_PATH=/admin
```

The Compose example above passes `BASE_PATH` into the container. Set `HEADSCALE_URL=https://network.example.com` and `AUTH_URL=https://network.example.com` in `.env` for this deployment. **Do not append `/admin` to `AUTH_URL` or `HEADSCALE_URL`.** If using `env_file: .env` instead, ensure the required variables are actually passed into the container; a Compose `.env` file alone is used for substitution and is not automatically injected as container environment variables.

| `BASE_PATH` | Public HeadDeck URL |
| --- | --- |
| Unset or empty | `https://headdeck.example.com/` |
| `/admin` | `https://network.example.com/admin/` |
| `/headdeck` | `https://network.example.com/headdeck/` |

The reverse proxy **must remove the prefix** before forwarding requests to HeadDeck. The application continues to use internal routes such as `/nodes`, while generating prefixed browser navigation and login/logout redirects at runtime.

#### Example Nginx: Headscale and HeadDeck on one hostname

The following is an illustrative HTTPS `server` block. It assumes Nginx can reach Headscale at `127.0.0.1:8080` and HeadDeck at `127.0.0.1:3000`. Adapt upstream addresses and certificate paths to your deployment. The HeadDeck container's port binding in the Compose example works when Nginx is on the same host.

```nginx
server {
    listen 443 ssl;
    server_name network.example.com;

    ssl_certificate /etc/letsencrypt/live/network.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/network.example.com/privkey.pem;

    # Next.js assets are requested at the domain root.
    location ^~ /_next/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Auth.js endpoints are also rooted at /api/auth/.
    # Do not forward these to Headscale.
    location ^~ /api/auth/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location = /admin {
        return 301 /admin/;
    }

    location /admin/ {
        # Trailing slash strips /admin/ before forwarding to HeadDeck.
        proxy_pass http://127.0.0.1:3000/;
        proxy_redirect ~^(/.*)$ /admin$1;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Optional: open Headscale registration links in HeadDeck.
    location ~ ^/register/(hskey-authreq-[A-Za-z0-9_-]+)$ {
        return 302 /admin/register/$1;
    }

    # All other paths remain with Headscale, including its /api/v1/ and /api/headscale/v0/ APIs.
    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

This is a starting example, **not a complete hardened reverse-proxy configuration**. Preserve the TLS, access-control, WebSocket, and other settings required by your Headscale deployment. If you protect `/admin/` with an external authentication gateway, separately assess the root-level `/api/auth/` endpoints and avoid breaking Auth.js callbacks. Never expose the HeadDeck upstream directly to untrusted networks.

**Important limitations:** Prefix hosting is not fully path-isolated: `/_next/` and `/api/auth/` remain reserved at the hostname root. Check for collisions with other applications before using a shared hostname. The documented `/admin` deployment has been manually exercised for authentication and navigation, but not every administrative write operation or reverse-proxy combination has been validated. After changing `BASE_PATH`, recreate the container and test sign-in, sign-out, navigation, and management actions.

### Custom browser-based device registration

Starting with v0.3.0, HeadDeck can handle interactive device registration links generated by Headscale. This feature is optional and does not require changes to Headscale itself, additional environment variables, or a separate authentication service.

When a Tailscale client connects to Headscale using interactive authentication, Headscale provides a registration URL similar to:

```text
https://headscale.example.com/register/hskey-authreq-EXAMPLE
```

HeadDeck provides a corresponding registration page at `/register/<authId>` (under `BASE_PATH` when configured).

The registration workflow is:

1. Connect the Tailscale client to your Headscale server, for example:

   ```bash
   tailscale up --login-server=https://headscale.example.com
   ```

2. Open the registration URL provided by the Tailscale client.
3. If the reverse proxy is configured to redirect registration links, the browser opens HeadDeck's registration page.
4. Sign in with a Headscale API key if you do not already have an active HeadDeck session. HeadDeck preserves the registration destination through login.
5. Select an existing Headscale user and click **Register Device**.
6. After successful registration, return to the Tailscale client or select **View Nodes** in HeadDeck.

HeadDeck uses the existing authenticated Headscale management API to authorize the device. This is an **administrator-driven registration workflow**, not a public self-service registration portal or an OIDC login replacement. The person opening the registration page must have an authenticated HeadDeck session to authorize a device.

#### Example Nginx: separate Headscale and HeadDeck hostnames

If Headscale is available at `https://headscale.example.com` and HeadDeck at `https://headdeck.example.com`, add the following location to the existing Headscale HTTPS `server` block:

```nginx
location ~ ^/register/(hskey-authreq-[A-Za-z0-9_-]+)$ {
    return 302 https://headdeck.example.com/register/$1;
}
```

This example assumes HeadDeck is hosted at the root of its own hostname. Keep the existing Headscale proxy configuration and configure the HeadDeck hostname to forward requests to the HeadDeck application.

#### Example Nginx: shared hostname with `BASE_PATH`

If Headscale and HeadDeck share `https://network.example.com` and HeadDeck uses `BASE_PATH=/admin`, add the following location to the existing HTTPS `server` block (also included in the shared-hostname example above):

```nginx
location ~ ^/register/(hskey-authreq-[A-Za-z0-9_-]+)$ {
    return 302 /admin/register/$1;
}
```

Adjust the destination if you use a different `BASE_PATH`. Keep the existing prefix-stripping proxy configuration and authentication protections for HeadDeck.

After updating Nginx, validate and reload its configuration:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Test with a fresh registration request, including when signed out of HeadDeck. If an external authentication gateway is used, ensure it preserves the original registration destination after authentication.

Without the optional redirect, Headscale's default registration flow remains unchanged. Administrators can also manually open the corresponding HeadDeck registration URL using the authentication ID provided by Headscale.

### Headscale servers using an internal CA

If Headscale uses a private CA, add the following to the `admin` service in `docker-compose.yml`, retaining the existing `env_file`:

```yaml
    volumes:
      - ./certs/root-ca.pem:/etc/headdeck/ca/root-ca.pem:ro
```

Add to `.env`:

```dotenv
NODE_EXTRA_CA_CERTS=/etc/headdeck/ca/root-ca.pem
```

Supply a readable PEM-encoded CA bundle and recreate the container. Node.js reads this setting at process startup. Headscale should present required intermediate certificates. Never disable TLS verification with `NODE_TLS_REJECT_UNAUTHORIZED=0`.

`HEADSCALE_URL` must be reachable from inside the HeadDeck container. The application does not need a separate database or persistent application-data volume.

## Getting started

### Prerequisites for source development

- A Node.js version supported by the Next.js version in this repository
- pnpm
- A reachable Headscale server with a compatible management API
- A Headscale API key authorized to perform the management operations you intend to use

### Clone and install for development

```bash
git clone https://github.com/headdeck/headdeck.git
cd headdeck
pnpm install --frozen-lockfile
pnpm --filter @headdeck/shared build
```

### Configure development environment variables

Create `admin/.env.local`:

```dotenv
HEADSCALE_URL=https://headscale.example.com
AUTH_SECRET=replace-with-a-strong-random-secret
AUTH_URL=http://localhost:3000
```

### Environment variable reference

All application configuration is server-side unless explicitly noted. Docker Compose reads `.env` through `env_file`; source development uses `admin/.env.local`.

| Variable | Required / default | Purpose |
| --- | --- | --- |
| `HEADSCALE_URL` | Required | Internal Headscale origin, including port if needed. Must be reachable from HeadDeck. |
| `HEADSCALE_EXTERNAL_URL` | Optional; falls back to `HEADSCALE_URL` | Client-reachable URL used in onboarding commands. |
| `BASE_PATH` | Optional; empty | Public path prefix, e.g. `/admin`; proxy must strip it. |
| `AUTH_SECRET` | Required | Strong random secret protecting Auth.js session tokens. |
| `AUTH_URL` | Set explicitly | Public HeadDeck origin without path prefix. The credential helper uses its HTTPS scheme to select secure cookies. Use `http://localhost:3000` for local HTTP. |
| `AUTH_TRUST_HOST` | Deployment-dependent | Set `true` only for trusted ingress that validates host headers. Auth.js may infer trust from other configuration. |
| `NEXT_TELEMETRY_DISABLED` | Docker: `1` | Disable Next.js telemetry. |
| `NODE_EXTRA_CA_CERTS` | Optional; unset | Absolute path to additional PEM CA certificates readable by Node.js at startup. |
| `NODE_ENV` | Docker: `production` | Runtime mode; normally managed by Next.js outside Docker. |
| `PORT` | Docker: `3000` | Standalone HTTP listener port; adjust container port mapping if changed. |
| `HOSTNAME` | Docker: `0.0.0.0` | Standalone listener address; retain for normal container networking. |

Build-only settings: `NEXT_PUBLIC_APP_VERSION` is generated from `admin/package.json` by Next.js configuration; `CI=true` and `PNPM_CONF_CONFIRM_MODULES_PURGE=false` are set in the Docker builder. These are not required deployment settings. Auth.js and Node.js have other framework-level settings; the table covers HeadDeck's explicit configuration and relevant deployment controls.

`HEADSCALE_API_PREFIX` is obsolete in the development branch and ignored by the version-aware transport. Keep it for older images if needed; remove it after upgrading. Generate `AUTH_SECRET` using `openssl rand -base64 32` or `pnpm dlx auth secret`. Never put an API key in public environment variables. Recreate the container after changing `.env`.

### Run locally

From the repository root:

```bash
pnpm --filter @headdeck/admin dev
```

Open [http://localhost:3000](http://localhost:3000), sign in with a Headscale API key, and use **Settings → Test Connection** to confirm that the server can reach Headscale with the current credential.

### Build

From the repository root:

```bash
pnpm --filter @headdeck/shared build
pnpm --filter @headdeck/admin build
```

A multi-platform production Docker image has been built and its runtime manually tested. Production hosting, HTTPS termination, and reverse-proxy configuration should still be validated for each deployment before exposing HeadDeck to users.

The CI workflow builds the shared package, typechecks admin and builds the production application on pull requests and pushes to `master`. The separate tag-triggered publishing workflow remains unchanged.

## Compatibility

The published v0.3.0 release was manually tested against Headscale v0.29.7. The development branch discovers the server using `GET /version` and selects the API automatically:

| Headscale version | API prefix | Status |
| --- | --- | --- |
| v0.29.x | `/api/v1` | Legacy compatibility implemented; migration regression testing pending |
| v0.30.x | `/api/headscale/v0` | Native compatibility implemented against v0.30.0-alpha.1; full runtime testing pending |

Other version families are rejected rather than guessed. Future v0.30 prereleases or stable releases may change the API contract. Settings displays the detected version and API generation. API-key authentication remains supported; OAuth login is not implemented.

Native key revocation retains records until Headscale removes them. Native user deletion is deliberately blocked when dependent nodes or key records exist. Native policy writes and node mutations use revision checks where supported; legacy policy conflict detection is best effort. Native registration and SSH authentication request handling are implemented, but full end-to-end verification is pending.

## Security considerations

HeadDeck can perform sensitive network-administration operations. Deploy it with the same care as other privileged administrative interfaces.

- Headscale API requests and API-key retrieval are performed server-side.
- Authentication uses Auth.js JWT-based sessions; the Headscale API key is held in the protected session token.
- The client-facing session does not intentionally include the Headscale API key.
- No separate HeadDeck application database or browser local-storage credential store is required.
- Signing out clears the application session, **not** the Headscale API key on the server.
- Use HTTPS, a strong `AUTH_SECRET`, and appropriately scoped/restricted network access to the HeadDeck application and Headscale API.
- Avoid using production credentials in development or publicly reachable test deployments.
- Browser-based device registration requires an authenticated administrator. Registration and login pages use no-referrer and no-store headers; deployment administrators should consider temporary registration IDs when configuring reverse-proxy access logs and external authentication gateways.

**A formal security review and comprehensive production deployment validation are still outstanding.** A successful container build and manual functional testing do not constitute an independent security audit.

For responsible disclosure, see the [Security Policy](SECURITY.md). Please report security vulnerabilities privately rather than opening public GitHub issues.

## Development roadmap

### Phase 1 — Interface

- [x] Dashboard layout and navigation
- [x] Dashboard, Nodes, and Users pages
- [x] Pre-authentication Keys and API Keys pages
- [x] Access Policies visual and HuJSON editors
- [x] Settings and appearance controls
- [x] API-key login page

### Phase 2 — Headscale integration

- [x] API-key authentication and protected sessions
- [x] Server-side Headscale API client
- [x] Live dashboard and node information
- [x] User and node management
- [x] Pre-authentication key management
- [x] API key management
- [x] Access policy editing and publishing
- [x] Connection testing and sign-out
- [x] Guided device registration and onboarding
- [x] Browser-based device registration with login destination preservation
- [x] Manual refresh controls for administration pages

### Phase 3 — Release readiness

- [ ] Broader integration and end-to-end testing
- [ ] Security and accessibility review
- [ ] Responsive layout verification across target devices
- [x] Production Docker build and initial container runtime testing
- [x] Initial public Docker image release (AMD64 and ARM64)
- [x] Runtime-configurable URL prefix with initial shared-hostname Nginx example
- [x] Initial browser-based registration testing with shared-hostname hosting and external authentication
- [ ] Broader production deployment and reverse-proxy validation

## Contributing

Contributions, bug reports, feature suggestions, and discussions are welcome. Please use [GitHub Issues](https://github.com/headdeck/headdeck/issues) for bugs and feature requests, but report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

HeadDeck is licensed under the [Apache License, Version 2.0](LICENSE). See the [LICENSE](LICENSE) file for details.

## Links

- **Website:** https://headdeck.org
- **GitHub:** https://github.com/headdeck/headdeck
- **Contact:** contact@headdeck.org

---

HeadDeck is an independent community project and is **not an official Headscale application**.
